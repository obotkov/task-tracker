# Task Tracker

Простой self-hosted канбан-трекер: доски, столбцы, карточки с обложками, вход по паролю или passkey.

- Доски — создаются кнопкой «+» на главном экране
- Столбцы — у новой доски один столбец «Задачи», остальные добавляются с указанием заголовка
- Карточки — заголовок, описание и изображение-обложка; перетаскиваются между столбцами (мышью или долгим нажатием на телефоне)
- Вход — логин и пароль, выданные при установке, плюс passkey (Face ID, Touch ID, Windows Hello, ключи безопасности)

Стек: Node.js 24 (встроенный SQLite), Express, SimpleWebAuthn, ванильный JS без сборки, Caddy для HTTPS.

## Установка одной командой

На чистом сервере с Debian 12+ или Ubuntu 22.04+:

```bash
curl -fsSL https://raw.githubusercontent.com/obotkov/task-tracker/main/install.sh | sudo bash
```

Скрипт установит Node.js, Caddy, настроит systemd-сервис и HTTPS, создаст администратора и выведет адрес, логин и пароль. Данные для входа также сохраняются в `/root/task-tracker-credentials.txt`.

Без своего домена трекер будет доступен по адресу вида `https://203-0-113-10.sslip.io` — это бесплатный wildcard-DNS, указывающий на IP сервера, поэтому HTTPS и passkey работают сразу.

### Свой домен

Направьте A-запись домена на сервер и укажите его при установке:

```bash
curl -fsSL https://raw.githubusercontent.com/obotkov/task-tracker/main/install.sh | sudo DOMAIN=tasks.example.com bash
```

### Параметры

| Переменная   | По умолчанию       | Описание |
|--------------|--------------------|----------|
| `DOMAIN`     | `<ip>.sslip.io`    | Домен трекера |
| `ADMIN_USER` | `admin`            | Логин первого пользователя |
| `APP_PORT`   | `3000`             | Внутренний порт приложения |
| `NO_HTTPS`   | —                  | `1` — без Caddy, по HTTP на `APP_PORT` (passkey работать не будут) |
| `BRANCH`     | `main`             | Ветка репозитория |

Порты 80 и 443 должны быть открыты — они нужны Caddy для выпуска сертификата.

## Управление

```bash
sudo task-tracker update                 # обновить до последней версии (данные сохраняются)
sudo task-tracker reset-password admin   # выдать новый пароль
sudo task-tracker add-user anna          # добавить пользователя
sudo task-tracker logs                   # логи
sudo task-tracker status                 # состояние сервиса
```

Где что лежит:

- `/opt/task-tracker` — код приложения
- `/var/lib/task-tracker` — база данных (`tracker.db`) и загруженные изображения (`uploads/`). Для резервной копии достаточно этой папки.
- `/etc/caddy/sites/task-tracker.caddy` — настройка HTTPS

## Passkey

После входа по паролю на главном экране появится предложение настроить passkey, или откройте «Настройки» (иконка человека в правом верхнем углу). Там же переключается тема оформления: «Бумага» или «Классика». Passkey работают только по HTTPS и привязаны к домену: если сменить домен, их нужно добавить заново.

## Локальная разработка

```bash
npm install
npm run create-admin   # выведет логин и пароль
npm start              # http://localhost:3000
```

Настройки читаются из переменных окружения или файла `.env`: `PORT`, `HOST`, `ORIGIN`, `DATA_DIR`, `MAX_UPLOAD_MB`.
