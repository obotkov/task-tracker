#!/usr/bin/env bash
# Task Tracker — one-command installer for Debian / Ubuntu servers.
#
#   curl -fsSL https://raw.githubusercontent.com/obotkov/task-tracker/main/install.sh | sudo bash
#
# On the first run the script asks for the tracker's domain (its A-record must point
# to this server). Re-running it — or `task-tracker update` — always keeps the domain,
# data, passwords and settings of the existing installation.
# To move the tracker to another domain: sudo task-tracker change-domain
#
# Optional environment variables:
#   ADMIN_USER=admin           login of the first user
#   APP_PORT=3000              internal port of the Node.js app
#   BRANCH=main                git branch to install

set -euo pipefail

APP_DIR="/opt/task-tracker"
DATA_DIR="/var/lib/task-tracker"
APP_USER="tasktracker"

bold() { printf '\033[1m%s\033[0m\n' "$*"; }
step() { printf '\n\033[1m→ %s\033[0m\n' "$*"; }
die()  { printf '\033[31mОшибка: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die "запустите установку от root (через sudo)."
command -v apt-get >/dev/null || die "поддерживаются только Debian / Ubuntu (apt)."
command -v systemctl >/dev/null || die "нужен systemd."

# Settings of an existing installation
PREV_DOMAIN=""
if [ -f "$APP_DIR/.env" ]; then
  prev() { sed -n "s/^$1=//p" "$APP_DIR/.env" | head -n 1; }
  APP_PORT="${APP_PORT:-$(prev PORT)}"
  BRANCH="${BRANCH:-$(prev BRANCH)}"
  PREV_DOMAIN="$(prev DOMAIN)"
  if [ -z "$PREV_DOMAIN" ]; then
    PREV_ORIGIN="$(prev ORIGIN)"
    case "$PREV_ORIGIN" in https://*) PREV_DOMAIN="${PREV_ORIGIN#https://}" ;; esac
  fi
fi

# ---------- step 1: domain ----------
normalize_domain() {
  printf '%s' "$1" | tr '[:upper:]' '[:lower:]' | sed -E 's#^[a-z]+://##; s#/.*$##; s/:[0-9]+$//; s/^[[:space:]]+//; s/[[:space:]]+$//'
}
valid_domain() {
  printf '%s' "$1" | grep -Eq '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'
}

# DOMAIN is only set explicitly by `task-tracker change-domain`
if [ -n "${DOMAIN:-}" ]; then
  DOMAIN="$(normalize_domain "$DOMAIN")"
elif [ -n "$PREV_DOMAIN" ]; then
  DOMAIN="$PREV_DOMAIN"
else
  ( exec </dev/tty ) 2>/dev/null || die "нет терминала для ввода домена. Запустите установку в интерактивной SSH-сессии."
  echo
  bold "Шаг 1. Домен трекера"
  echo "Укажите домен или поддомен, например tasks.example.com."
  echo "Его A-запись уже должна указывать на IP этого сервера — по нему будет выпущен HTTPS-сертификат."
  while :; do
    printf 'Домен: '
    read -r INPUT </dev/tty || die "ввод прерван"
    DOMAIN="$(normalize_domain "$INPUT")"
    valid_domain "$DOMAIN" && break
    echo "«${INPUT}» не похоже на домен, попробуйте ещё раз."
  done
fi
valid_domain "$DOMAIN" || die "некорректный домен: ${DOMAIN}"

ORIGIN="https://${DOMAIN}"
APP_HOST="127.0.0.1"
bold "Адрес: ${ORIGIN}"

REPO_URL="${REPO_URL:-https://github.com/obotkov/task-tracker.git}"
BRANCH="${BRANCH:-main}"
APP_PORT="${APP_PORT:-3000}"
ADMIN_USER="${ADMIN_USER:-admin}"
NODE_MAJOR=24
CREDS_FILE="/root/task-tracker-credentials.txt"

export DEBIAN_FRONTEND=noninteractive
# Ubuntu's needrestart: restart services automatically instead of asking, and keep quiet
export NEEDRESTART_MODE=a NEEDRESTART_SUSPEND=1

APT_LOG="$(mktemp)"
trap 'rm -f "$APT_LOG"' EXIT
apt_quiet() {
  if ! apt-get -qq -o Dpkg::Use-Pty=0 "$@" >"$APT_LOG" 2>&1; then
    cat "$APT_LOG" >&2
    die "apt-get $* завершился с ошибкой"
  fi
}

# ---------- base packages ----------
step "Устанавливаю системные пакеты"
apt_quiet update
apt_quiet install -y ca-certificates curl gnupg git debian-keyring debian-archive-keyring apt-transport-https

# ---------- Node.js ----------
node_major() { command -v node >/dev/null && node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0; }
if [ "$(node_major)" -lt "$NODE_MAJOR" ]; then
  step "Устанавливаю Node.js ${NODE_MAJOR} (это может занять пару минут)"
  install -d -m 755 /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" \
    > /etc/apt/sources.list.d/nodesource.list
  printf 'Package: nodejs\nPin: origin deb.nodesource.com\nPin-Priority: 600\n' > /etc/apt/preferences.d/nodesource
  apt_quiet update
  apt_quiet install -y nodejs
fi
bold "Node.js $(node -v)"

# Warn (don't block) if the domain doesn't point here yet
PUBLIC_IP="$(curl -4 -fsS --max-time 10 https://api.ipify.org 2>/dev/null || true)"
DOMAIN_IPS="$( (getent ahostsv4 "$DOMAIN" 2>/dev/null || true) | awk '{print $1}' | sort -u | tr '\n' ' ')"
if [ -z "$DOMAIN_IPS" ]; then
  echo "Внимание: ${DOMAIN} пока не резолвится. HTTPS заработает, когда DNS-запись начнёт действовать."
elif [ -n "$PUBLIC_IP" ] && ! printf '%s' " $DOMAIN_IPS" | grep -q " $PUBLIC_IP "; then
  echo "Внимание: ${DOMAIN} указывает на ${DOMAIN_IPS}, а IP этого сервера ${PUBLIC_IP}."
fi

# ---------- app code ----------
step "Загружаю приложение в ${APP_DIR}"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$DATA_DIR" --shell /usr/sbin/nologin "$APP_USER"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" fetch -q origin "$BRANCH"
  git -C "$APP_DIR" reset -q --hard "origin/$BRANCH"
else
  rm -rf "$APP_DIR"
  git clone -q --depth 1 --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi

git -C "$APP_DIR" log -1 --format='{"sha":"%H","date":%ct}' > "$APP_DIR/.version"
REMOTE_URL="$(git -C "$APP_DIR" remote get-url origin)"
GITHUB_REPO="$(printf '%s' "$REMOTE_URL" | sed -nE 's#^.*github\.com[:/]([^/]+/[^/]+)$#\1#p' | sed 's/\.git$//')"

step "Устанавливаю зависимости"
(cd "$APP_DIR" && npm ci --omit=dev --no-audit --no-fund --no-update-notifier --loglevel=error)

mkdir -p "$DATA_DIR/uploads"
chown -R "$APP_USER:$APP_USER" "$DATA_DIR"
chmod 750 "$DATA_DIR"

cat > "$APP_DIR/.env" <<EOF
PORT=${APP_PORT}
HOST=${APP_HOST}
DOMAIN=${DOMAIN}
ORIGIN=${ORIGIN}
DATA_DIR=${DATA_DIR}
BRANCH=${BRANCH}
REPO=${GITHUB_REPO:-obotkov/task-tracker}
SELF_UPDATE=1
EOF
chown root:"$APP_USER" "$APP_DIR/.env"
chmod 640 "$APP_DIR/.env"

# ---------- systemd ----------
step "Настраиваю сервис systemd"
cat > /etc/systemd/system/task-tracker.service <<EOF
[Unit]
Description=Task Tracker
After=network.target

[Service]
Type=simple
User=${APP_USER}
Group=${APP_USER}
WorkingDirectory=${APP_DIR}
ExecStart=$(command -v node) --disable-warning=ExperimentalWarning server/index.js
Restart=on-failure
RestartSec=3
Environment=NODE_ENV=production
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=${DATA_DIR}

[Install]
WantedBy=multi-user.target
EOF

# Self-update from the web UI: the app (unprivileged) creates DATA_DIR/update-request,
# this root-owned path unit notices it and runs the update.
cat > /etc/systemd/system/task-tracker-update.service <<EOF
[Unit]
Description=Task Tracker self-update

[Service]
Type=oneshot
ExecStartPre=/bin/rm -f ${DATA_DIR}/update-request
ExecStart=/bin/bash -c 'echo running > ${DATA_DIR}/update.state; if /usr/local/bin/task-tracker update > ${DATA_DIR}/update.log 2>&1; then echo success > ${DATA_DIR}/update.state; else echo failed > ${DATA_DIR}/update.state; fi'
TimeoutStartSec=30min
EOF
cat > /etc/systemd/system/task-tracker-update.path <<EOF
[Unit]
Description=Watch for Task Tracker update requests

[Path]
PathExists=${DATA_DIR}/update-request
Unit=task-tracker-update.service

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable -q task-tracker
systemctl enable -q task-tracker-update.path
systemctl start task-tracker-update.path
systemctl restart task-tracker

# ---------- Caddy (HTTPS) ----------
if ! command -v caddy >/dev/null; then
  step "Устанавливаю Caddy (автоматический HTTPS)"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt_quiet update
  apt_quiet install -y caddy
fi

step "Настраиваю Caddy для ${DOMAIN}"
mkdir -p /etc/caddy/sites
# One site file only: changing the domain replaces it, so the old address stops serving
cat > /etc/caddy/sites/task-tracker.caddy <<EOF
${DOMAIN} {
	encode zstd gzip
	@backup_upload path /api/backups/upload
	request_body @backup_upload {
		max_size 4GB
	}
	@regular not path /api/backups/upload
	request_body @regular {
		max_size 25MB
	}
	reverse_proxy 127.0.0.1:${APP_PORT}
}
EOF
# Replace the stock placeholder Caddyfile; otherwise just make sure our site is imported.
if [ ! -f /etc/caddy/Caddyfile ] || grep -q "The Caddyfile is an easy way" /etc/caddy/Caddyfile; then
  echo 'import sites/*.caddy' > /etc/caddy/Caddyfile
elif ! grep -q 'import sites/\*.caddy' /etc/caddy/Caddyfile; then
  printf '\nimport sites/*.caddy\n' >> /etc/caddy/Caddyfile
fi
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || die "конфигурация Caddy некорректна: проверьте /etc/caddy/Caddyfile"
systemctl enable -q caddy
systemctl reload caddy 2>/dev/null || systemctl restart caddy

if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp >/dev/null
  ufw allow 443/tcp >/dev/null
fi

# ---------- helper command ----------
cat > /usr/local/bin/task-tracker <<'EOF'
#!/usr/bin/env bash
set -e
APP_DIR=/opt/task-tracker
run_cli() { cd "$APP_DIR" && runuser -u tasktracker -- node --disable-warning=ExperimentalWarning server/cli.js "$@"; }
case "${1:-}" in
  update)
    BRANCH="$(sed -n 's/^BRANCH=//p' "$APP_DIR/.env" | head -n 1)"
    BRANCH="${BRANCH:-main}"
    git -C "$APP_DIR" fetch -q origin "$BRANCH"
    git -C "$APP_DIR" reset -q --hard "origin/$BRANCH"
    exec bash "$APP_DIR/install.sh" ;;
  change-domain)
    CURRENT="$(sed -n 's/^DOMAIN=//p' "$APP_DIR/.env" | head -n 1)"
    NEW="${2:-}"
    if [ -z "$NEW" ]; then
      echo "Текущий домен: ${CURRENT:-не задан}"
      echo "A-запись нового домена должна указывать на IP этого сервера."
      printf 'Новый домен: '
      read -r NEW </dev/tty
    fi
    [ -n "$NEW" ] || { echo "Домен не указан"; exit 1; }
    echo "Passkey привязаны к домену: после смены их нужно будет добавить заново."
    DOMAIN="$NEW" exec bash "$APP_DIR/install.sh" ;;
  backup)          run_cli backup ;;
  restore)
    [ -f "${2:-}" ] || { echo "Укажите файл: task-tracker restore /путь/к/копии.tar.gz"; exit 1; }
    TMP="/var/lib/task-tracker/tmp/cli-restore-$$.tar.gz"
    install -o tasktracker -g tasktracker -m 600 "$2" "$TMP"
    trap 'rm -f "$TMP"' EXIT
    run_cli restore "$TMP" ;;
  reset-password)  run_cli reset-password "${2:-admin}" ;;
  add-user)        run_cli create-admin "${2:?укажите логин}" ;;
  logs)            journalctl -u task-tracker -f ;;
  status)          systemctl status task-tracker ;;
  restart)         systemctl restart task-tracker ;;
  *) echo "Использование: task-tracker {update|change-domain [домен]|backup|restore <файл>|reset-password [логин]|add-user <логин>|logs|status|restart}" ;;
esac
EOF
chmod 755 /usr/local/bin/task-tracker

# ---------- admin account ----------
step "Создаю учётную запись администратора"
CLI_OUT="$(cd "$APP_DIR" && runuser -u "$APP_USER" -- node --disable-warning=ExperimentalWarning server/cli.js create-admin "$ADMIN_USER")"
NEW_PASSWORD="$(printf '%s\n' "$CLI_OUT" | sed -n 's/^PASSWORD=//p')"
if [ -n "$NEW_PASSWORD" ]; then
  umask 077
  printf 'URL: %s\nЛогин: %s\nПароль: %s\n' "$ORIGIN" "$ADMIN_USER" "$NEW_PASSWORD" > "$CREDS_FILE"
fi
systemctl restart task-tracker

# ---------- health check ----------
step "Проверяю, что приложение запустилось"
for _ in $(seq 1 30); do
  curl -fsS "http://127.0.0.1:${APP_PORT}/api/health" >/dev/null 2>&1 && break
  sleep 1
done
curl -fsS "http://127.0.0.1:${APP_PORT}/api/health" >/dev/null 2>&1 || die "приложение не отвечает. Логи: journalctl -u task-tracker -n 50"

printf 'Жду выпуска HTTPS-сертификата'
HTTPS_OK=""
for _ in $(seq 1 45); do
  if curl -fsS --max-time 5 "${ORIGIN}/api/health" >/dev/null 2>&1; then HTTPS_OK=1; break; fi
  printf '.'; sleep 2
done
echo
if [ -z "$HTTPS_OK" ]; then
  echo "Сертификат ещё не готов. Проверьте, что ${DOMAIN} указывает на этот сервер и порты 80/443 открыты."
  echo "Логи Caddy: journalctl -u caddy -n 50"
fi

echo
echo "┌──────────────────────────────────────────────────────────────"
echo "│  Task Tracker установлен"
echo "│"
echo "│  Адрес:   ${ORIGIN}"
if [ -n "$NEW_PASSWORD" ]; then
echo "│  Логин:   ${ADMIN_USER}"
echo "│  Пароль:  ${NEW_PASSWORD}"
echo "│"
echo "│  Данные для входа также сохранены в ${CREDS_FILE}"
else
echo "│  Пользователь «${ADMIN_USER}» уже существует — пароль не менялся."
echo "│  Сбросить пароль:  sudo task-tracker reset-password ${ADMIN_USER}"
fi
echo "│"
echo "│  После входа откройте «Настройки», чтобы добавить passkey."
echo "│  Управление: sudo task-tracker {update|change-domain|backup|restore|reset-password|logs|status}"
echo "└──────────────────────────────────────────────────────────────"
