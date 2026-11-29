// Task Tracker — vanilla JS single-page app (no build step)

const $app = document.getElementById('app');

// ---------- helpers ----------

const ICONS = {
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  key: '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  user: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
  kanban: '<path d="M6 5v11"/><path d="M12 5v6"/><path d="M18 5v14"/>',
  text: '<path d="M15 18H3"/><path d="M17 6H3"/><path d="M21 12H3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  upload: '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
};

function icon(name) {
  const span = document.createElement('span');
  span.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  return span.firstChild;
}

// Tiny hyperscript: h('div', { class: 'x', onclick }, child, 'text', ...)
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function api(method, url, body) {
  const opts = { method, headers: { 'X-Requested-With': 'tracker' }, credentials: 'same-origin' };
  if (body instanceof FormData) opts.body = body;
  else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/api/login') && !url.startsWith('/api/passkeys/login')) {
      state.user = null;
      navigate('/login');
    }
    throw new ApiError(data.error || `Ошибка ${res.status}`, res.status);
  }
  return data;
}

function toast(message, type = 'info') {
  const el = h('div', { class: `toast ${type}` }, message);
  document.getElementById('toasts').append(el);
  setTimeout(() => el.remove(), 3500);
}

const fail = (err) => toast(err.message || String(err), 'error');

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} ${one}`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} ${few}`;
  return `${n} ${many}`;
}

function formatDate(ts) {
  if (!ts) return '—';
  return new Date(ts * 1000).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}

const coverUrl = (name) => `/uploads/${encodeURIComponent(name)}`;

function autosize(el) {
  const fit = () => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; };
  el.addEventListener('input', fit);
  requestAnimationFrame(fit);
  return el;
}

function pickImage() {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif' });
    input.addEventListener('change', () => resolve(input.files[0] || null));
    input.click();
  });
}

const passkeysSupported = () => !!(window.PublicKeyCredential && window.SimpleWebAuthnBrowser);

function defaultPasskeyName() {
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Устройство';
  const br = /Edg\//.test(ua) ? 'Edge' : /YaBrowser/.test(ua) ? 'Yandex' : /Firefox/.test(ua) ? 'Firefox'
    : /Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
  return br ? `${os} · ${br}` : os;
}

function passkeyError(err) {
  if (err?.name === 'NotAllowedError') return 'Операция отменена';
  if (err?.name === 'InvalidStateError') return 'Этот passkey уже добавлен на этом устройстве';
  if (err?.name === 'SecurityError') return 'Passkey работают только по HTTPS на настроенном домене';
  return err?.message || 'Не удалось выполнить операцию';
}

async function registerPasskey() {
  const { startRegistration } = window.SimpleWebAuthnBrowser;
  const options = await api('POST', '/api/passkeys/register/options');
  let response;
  try {
    response = await startRegistration({ optionsJSON: options });
  } catch (err) {
    throw new Error(passkeyError(err));
  }
  await api('POST', '/api/passkeys/register/verify', { response, name: defaultPasskeyName() });
}

// ---------- themes ----------

const THEMES = [
  { id: 'paper', name: 'Бумага', hint: 'Тёплый холст, синие акценты' },
  { id: 'classic', name: 'Классика', hint: 'Строгий монохром' },
];

function applyTheme(theme) {
  if (!THEMES.some((t) => t.id === theme)) theme = 'paper';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('tt_theme', theme); } catch {}
  const color = getComputedStyle(document.documentElement).getPropertyValue('--theme-color').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

// ---------- board colors ----------

const BOARD_COLORS = [
  { id: 1, name: 'Жёлтый' }, { id: 2, name: 'Коралловый' }, { id: 3, name: 'Голубой' }, { id: 4, name: 'Тёмно-синий' },
  { id: 5, name: 'Синий' }, { id: 6, name: 'Коричневый' }, { id: 7, name: 'Зелёный' }, { id: 8, name: 'Серый' },
];

// Explicit color wins; otherwise a stable automatic accent derived from the id
const colorAttrs = (b) => (b.color ? { 'data-color': b.color } : { 'data-accent': (b.id % 6) + 1 });

function openColorPicker(anchor, board, onChange) {
  const pick = async (color) => {
    closeMenu?.();
    if (color === (board.color ?? null)) return;
    try {
      await api('PATCH', `/api/boards/${board.id}`, { color });
      board.color = color;
      onChange();
    } catch (err) { fail(err); }
  };
  openPopover(anchor, h('div', { class: 'menu color-picker', role: 'dialog', 'aria-label': 'Цвет доски' },
    h('div', { class: 'color-picker-title' }, 'Цвет доски'),
    h('div', { class: 'swatches' },
      BOARD_COLORS.map((c) => h('button', {
        class: 'swatch', 'data-color': c.id, title: c.name, 'aria-label': c.name,
        'aria-pressed': String(board.color === c.id), onclick: () => pick(c.id),
      }, board.color === c.id && icon('check')))),
    h('button', { class: 'color-auto', 'aria-pressed': String(!board.color), onclick: () => pick(null) },
      h('span', { class: 'swatch-mini', ...colorAttrs({ id: board.id }) }), 'Автоматически')));
}

// ---------- overlays: menu, modal, confirm ----------

let closeMenu = null;

function openMenu(anchor, items) {
  openPopover(anchor, h('div', { class: 'menu', role: 'menu' },
    items.map((it) => h('button', {
      class: it.danger ? 'danger' : '', role: 'menuitem',
      onclick: () => { closeMenu(); it.action(); },
    }, icon(it.icon), it.label))));
}

function openPopover(anchor, menu) {
  closeMenu?.();
  document.body.append(menu);
  const r = anchor.getBoundingClientRect();
  const left = Math.min(Math.max(8, r.right - menu.offsetWidth), window.innerWidth - menu.offsetWidth - 8);
  let top = r.bottom + 6;
  if (top + menu.offsetHeight > window.innerHeight - 8) top = r.top - menu.offsetHeight - 6;
  Object.assign(menu.style, { left: `${left}px`, top: `${top}px` });
  const onDown = (e) => { if (!menu.contains(e.target) && !anchor.contains(e.target)) closeMenu(); };
  const onKey = (e) => { if (e.key === 'Escape') closeMenu(); };
  setTimeout(() => document.addEventListener('pointerdown', onDown));
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', () => closeMenu?.(), { once: true });
  closeMenu = () => {
    menu.remove();
    document.removeEventListener('pointerdown', onDown);
    document.removeEventListener('keydown', onKey);
    closeMenu = null;
  };
}

function openModal(content, { narrow = false, onClose } = {}) {
  const modal = h('div', { class: `modal card${narrow ? ' narrow' : ''}`, role: 'dialog', 'aria-modal': 'true' }, content);
  const backdrop = h('div', { class: 'modal-backdrop' }, modal);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    backdrop.remove();
    document.removeEventListener('keydown', onKey);
    onClose?.();
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && !closeMenu && document.querySelector('.modal-backdrop:last-of-type') === backdrop) close();
  };
  backdrop.addEventListener('pointerdown', (e) => { if (e.target === backdrop) backdrop.dataset.down = '1'; });
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop && backdrop.dataset.down) close(); delete backdrop.dataset.down; });
  document.addEventListener('keydown', onKey);
  document.body.append(backdrop);
  return { close, modal };
}

function confirmDialog({ title, message, confirmLabel = 'Удалить', danger = true }) {
  return new Promise((resolve) => {
    let result = false;
    const ok = h('button', { class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, onclick: () => { result = true; m.close(); } }, confirmLabel);
    const m = openModal([
      h('div', { class: 'modal-body' }, h('h2', { class: 'subheading' }, title), message && h('p', { class: 'muted', style: { margin: 0 } }, message)),
      h('div', { class: 'modal-foot' },
        h('button', { class: 'btn btn-secondary', onclick: () => m.close() }, 'Отмена'), ok),
    ], { narrow: true, onClose: () => resolve(result) });
    ok.focus();
  });
}

// ---------- router ----------

const state = { user: null, passkeys: [] };

function navigate(path, replace = false) {
  if (location.pathname !== path) history[replace ? 'replaceState' : 'pushState']({}, '', path);
  route();
}

window.addEventListener('popstate', route);
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-link]');
  if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
    e.preventDefault();
    navigate(a.getAttribute('href'));
  }
});

async function loadMe() {
  try {
    const me = await api('GET', '/api/me');
    state.user = me.user;
    state.passkeys = me.passkeys;
    applyTheme(me.user.theme);
  } catch {
    state.user = null;
  }
}

let routeToken = 0;

async function route() {
  const token = ++routeToken;
  closeMenu?.();
  document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove());
  const path = location.pathname;

  if (state.user === null && path !== '/login') await loadMe();
  if (token !== routeToken) return;

  if (!state.user) {
    if (path !== '/login') history.replaceState({}, '', '/login');
    return renderLogin();
  }
  if (path === '/login') return navigate('/', true);

  const boardMatch = path.match(/^\/b\/(\d+)$/);
  if (boardMatch) return renderBoard(Number(boardMatch[1]), token);
  if (path === '/settings') return renderSettings();
  if (path !== '/') history.replaceState({}, '', '/');
  return renderBoards(token);
}

// ---------- shell ----------

function topbar(crumbs = []) {
  return h('header', { class: 'topbar' },
    h('div', { class: 'topbar-inner' },
      h('a', { class: 'brand', href: '/', 'data-link': true },
        h('div', { class: 'brand-mark' }, icon('kanban')), h('span', {}, 'Task Tracker')),
      h('nav', { class: 'crumbs', 'aria-label': 'Навигация' },
        crumbs.map((c, i) => [
          icon('chevron'),
          i === crumbs.length - 1
            ? h('span', { class: 'current' }, c.label)
            : h('a', { href: c.href, 'data-link': true }, c.label),
        ])),
      h('div', { class: 'topbar-actions' },
        h('a', { class: 'icon-btn', href: '/settings', 'data-link': true, title: 'Настройки', 'aria-label': 'Настройки' }, icon('user')),
        h('button', { class: 'icon-btn', title: 'Выйти', 'aria-label': 'Выйти', onclick: logout }, icon('logout')))));
}

async function logout() {
  await api('POST', '/api/logout').catch(() => {});
  state.user = null;
  navigate('/login');
}

function mount(...nodes) {
  $app.replaceChildren(...nodes);
}

// ---------- login ----------

function renderLogin() {
  document.title = 'Вход — Task Tracker';
  const error = h('p', { class: 'form-error', role: 'alert' });
  const username = h('input', { class: 'input', name: 'username', autocomplete: 'username webauthn', required: true, autocapitalize: 'none', spellcheck: 'false' });
  const password = h('input', { class: 'input', name: 'password', type: 'password', autocomplete: 'current-password', required: true });
  const submit = h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, 'Войти');

  const onSubmit = async (e) => {
    e.preventDefault();
    error.textContent = '';
    submit.disabled = true;
    try {
      await api('POST', '/api/login', { username: username.value, password: password.value });
      await loadMe();
      navigate('/');
    } catch (err) {
      error.textContent = err.message;
      password.select();
    } finally {
      submit.disabled = false;
    }
  };

  const passkeyBtn = passkeysSupported() && h('button', {
    class: 'btn btn-outline btn-block', type: 'button',
    onclick: async () => {
      error.textContent = '';
      passkeyBtn.disabled = true;
      try {
        const { startAuthentication } = window.SimpleWebAuthnBrowser;
        const options = await api('POST', '/api/passkeys/login/options');
        let response;
        try {
          response = await startAuthentication({ optionsJSON: options });
        } catch (err) {
          throw new Error(passkeyError(err));
        }
        await api('POST', '/api/passkeys/login/verify', { response });
        await loadMe();
        navigate('/');
      } catch (err) {
        error.textContent = err.message;
      } finally {
        passkeyBtn.disabled = false;
      }
    },
  }, icon('key'), 'Войти с passkey');

  mount(h('main', { class: 'auth-page' },
    h('div', { class: 'card auth-card' },
      h('div', { class: 'auth-head' },
        h('div', { class: 'brand-mark' }, icon('kanban')),
        h('h1', { class: 'heading-sm' }, 'Вход в трекер'),
        h('p', { class: 'muted' }, 'Используйте логин и пароль, выданные при установке.')),
      h('form', { onsubmit: onSubmit },
        h('div', { class: 'field' }, h('label', {}, 'Логин'), username),
        h('div', { class: 'field' }, h('label', {}, 'Пароль'), password),
        error,
        submit,
        passkeyBtn && [h('div', { class: 'divider' }, 'или'), passkeyBtn]))));
  username.focus();
}

// ---------- boards list ----------

async function renderBoards(token) {
  document.title = 'Доски — Task Tracker';
  mount(topbar([{ label: 'Доски' }]), h('div', { class: 'loading' }, 'Загрузка…'));
  let boards;
  try {
    boards = await api('GET', '/api/boards');
  } catch (err) {
    return fail(err);
  }
  if (token !== routeToken) return;

  const grid = h('div', { class: 'boards-grid' });

  const newTile = () => h('button', { class: 'board-new', onclick: showForm },
    h('span', { class: 'plus' }, icon('plus')), 'Новая доска');

  function showForm() {
    const input = h('input', { class: 'input', placeholder: 'Название доски', maxlength: 100, required: true });
    const form = h('form', {
      class: 'card board-form',
      onsubmit: async (e) => {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) return input.focus();
        try {
          const board = await api('POST', '/api/boards', { name });
          navigate(`/b/${board.id}`);
        } catch (err) { fail(err); }
      },
    },
    h('div', { class: 'field' }, h('label', {}, 'Новая доска'), input),
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-secondary btn-sm', type: 'button', onclick: () => form.replaceWith(newTile()) }, 'Отмена'),
      h('button', { class: 'btn btn-primary btn-sm', type: 'submit' }, 'Создать')));
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') form.replaceWith(newTile()); });
    grid.firstChild.replaceWith(form);
    input.focus();
  }

  grid.append(newTile());
  const drawTile = (b) => {
    // A chosen color takes priority over the latest card cover
    const cover = b.cover && !b.color
      ? h('div', { class: 'tile-cover', style: { backgroundImage: `url("${coverUrl(b.cover)}")` } })
      : h('div', { class: 'tile-cover empty', ...colorAttrs(b) }, h('span'), h('span'), h('span'));
    const colorBtn = h('button', {
      class: 'tile-color-btn', title: 'Цвет доски', 'aria-label': `Цвет доски «${b.name}»`,
      onclick: () => openColorPicker(colorBtn, b, () => tile.replaceWith(drawTile(b))),
    }, icon('palette'));
    const tile = h('div', { class: 'tile-wrap' },
      h('a', { class: 'card board-tile', href: `/b/${b.id}`, 'data-link': true },
        cover,
        h('div', { class: 'tile-body' },
          h('div', { class: 'tile-name' }, b.name),
          h('div', { class: 'tile-meta' },
            `${plural(b.column_count, 'столбец', 'столбца', 'столбцов')} · ${plural(b.card_count, 'карточка', 'карточки', 'карточек')}`))),
      colorBtn);
    return tile;
  };
  for (const b of boards) grid.append(drawTile(b));

  const showPasskeyNotice = passkeysSupported() && state.passkeys.length === 0 && !localStorage.getItem('tt_pk_dismissed');
  const notice = showPasskeyNotice && h('div', { class: 'card notice' },
    h('div', { class: 'notice-icon' }, icon('key')),
    h('div', { class: 'notice-text' },
      h('strong', {}, 'Входите быстрее с passkey'),
      h('span', {}, 'Face ID, Touch ID или ключ безопасности вместо пароля.')),
    h('div', { class: 'notice-actions' },
      h('button', { class: 'btn btn-secondary btn-sm', onclick: () => { try { localStorage.setItem('tt_pk_dismissed', '1'); } catch {} notice.remove(); } }, 'Позже'),
      h('button', {
        class: 'btn btn-primary btn-sm',
        onclick: async (e) => {
          e.currentTarget.disabled = true;
          try {
            await registerPasskey();
            await loadMe();
            notice.remove();
            toast('Passkey добавлен');
          } catch (err) { fail(err); e.target.disabled = false; }
        },
      }, 'Настроить passkey')));

  mount(topbar([{ label: 'Доски' }]),
    h('main', { class: 'page' },
      notice,
      h('div', { class: 'page-head' },
        h('div', {},
          h('h1', { class: 'display' }, 'Доски'),
          h('p', { class: 'lede' }, boards.length ? plural(boards.length, 'доска', 'доски', 'досок') : 'Создайте первую доску, чтобы начать'))),
      grid));
}

// ---------- board view ----------

const boardUi = { board: null, composerColumn: null, composerDraft: '', composerFile: null };

async function renderBoard(id, token) {
  mount(topbar([{ label: 'Доски', href: '/' }, { label: '…' }]), h('div', { class: 'loading' }, 'Загрузка…'));
  let board;
  try {
    board = await api('GET', `/api/boards/${id}`);
  } catch (err) {
    if (err.status === 404) { toast('Доска не найдена', 'error'); return navigate('/', true); }
    return fail(err);
  }
  if (token !== routeToken) return;
  if (boardUi.board?.id !== board.id) Object.assign(boardUi, { composerColumn: null, composerDraft: '', composerFile: null });
  boardUi.board = board;
  drawBoard();
}

async function reloadBoard() {
  try {
    boardUi.board = await api('GET', `/api/boards/${boardUi.board.id}`);
    drawBoard();
  } catch (err) { fail(err); }
}

function drawBoard() {
  const board = boardUi.board;
  document.title = `${board.name} — Task Tracker`;
  const scrollLeft = document.querySelector('.columns')?.scrollLeft || 0;

  const title = h('h1', { class: 'board-title', title: 'Переименовать', onclick: editTitle }, board.name);

  function editTitle() {
    const input = h('input', { class: 'input board-title-input', value: board.name, maxlength: 100 });
    let done = false;
    const save = async (commit) => {
      if (done) return;
      done = true;
      const name = input.value.trim();
      if (commit && name && name !== board.name) {
        try {
          await api('PATCH', `/api/boards/${board.id}`, { name });
          board.name = name;
        } catch (err) { fail(err); }
      }
      drawBoard();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') save(true);
      if (e.key === 'Escape') save(false);
    });
    input.addEventListener('blur', () => save(true));
    title.replaceWith(input);
    input.select();
  }

  const colorDot = h('button', {
    class: 'board-color-dot', ...colorAttrs(board), title: 'Цвет доски', 'aria-label': 'Цвет доски',
    onclick: () => openColorPicker(colorDot, board, drawBoard),
  });

  const menuBtn = h('button', {
    class: 'icon-btn', 'aria-label': 'Действия с доской',
    onclick: () => openMenu(menuBtn, [
      { icon: 'pencil', label: 'Переименовать', action: editTitle },
      { icon: 'palette', label: 'Цвет доски', action: () => openColorPicker(colorDot, board, drawBoard) },
      {
        icon: 'trash', label: 'Удалить доску', danger: true,
        action: async () => {
          const ok = await confirmDialog({ title: 'Удалить доску?', message: `Доска «${board.name}» и все её карточки будут удалены без возможности восстановления.` });
          if (!ok) return;
          try {
            await api('DELETE', `/api/boards/${board.id}`);
            toast('Доска удалена');
            navigate('/');
          } catch (err) { fail(err); }
        },
      },
    ]),
  }, icon('more'));

  const columnsEl = h('div', { class: 'columns' },
    board.columns.map(drawColumn),
    drawNewColumn());

  mount(
    topbar([{ label: 'Доски', href: '/' }, { label: board.name }]),
    h('main', { class: 'board-page' },
      h('div', { class: 'board-head' }, colorDot, title, menuBtn),
      columnsEl));
  columnsEl.scrollLeft = scrollLeft;

  const composer = columnsEl.querySelector('.composer textarea');
  if (composer) composer.focus();
}

function drawColumn(col, index) {
  const titleEl = h('div', { class: 'column-title', title: 'Переименовать', onclick: editTitle, 'data-accent': (index % 6) + 1 }, col.title);
  const titleWrap = h('div', { class: 'column-title-wrap' }, titleEl);
  const head = h('div', { class: 'column-head' },
    titleWrap,
    h('span', { class: 'badge' }, col.cards.length));

  function editTitle() {
    const input = h('input', { class: 'input column-title-input', value: col.title, maxlength: 100 });
    let done = false;
    const save = async (commit) => {
      if (done) return;
      done = true;
      const t = input.value.trim();
      if (commit && t && t !== col.title) {
        try {
          await api('PATCH', `/api/columns/${col.id}`, { title: t });
          col.title = t;
        } catch (err) { fail(err); }
      }
      drawBoard();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') save(true);
      if (e.key === 'Escape') save(false);
    });
    input.addEventListener('blur', () => save(true));
    titleWrap.replaceWith(input);
    input.select();
  }

  const menuBtn = h('button', {
    class: 'icon-btn', 'aria-label': 'Действия со столбцом',
    onclick: () => openMenu(menuBtn, [
      { icon: 'plus', label: 'Добавить карточку', action: () => openComposer(col.id) },
      { icon: 'pencil', label: 'Переименовать', action: editTitle },
      {
        icon: 'trash', label: 'Удалить столбец', danger: true,
        action: async () => {
          const ok = await confirmDialog({
            title: 'Удалить столбец?',
            message: col.cards.length
              ? `Столбец «${col.title}» и ${plural(col.cards.length, 'карточка', 'карточки', 'карточек')} в нём будут удалены.`
              : `Столбец «${col.title}» будет удалён.`,
          });
          if (!ok) return;
          try {
            await api('DELETE', `/api/columns/${col.id}`);
            await reloadBoard();
          } catch (err) { fail(err); }
        },
      },
    ]),
  }, icon('more'));
  head.append(menuBtn);

  const list = h('div', { class: 'column-cards', 'data-column': col.id }, col.cards.map(drawTask));

  const foot = h('div', { class: 'column-foot' });
  if (boardUi.composerColumn === col.id) list.append(drawComposer(col));
  else foot.append(h('button', { class: 'btn btn-ghost', onclick: () => openComposer(col.id) }, icon('plus'), 'Добавить карточку'));

  return h('section', { class: 'card column', 'data-column-id': col.id }, head, list, foot);
}

function openComposer(columnId) {
  if (boardUi.composerColumn !== columnId) Object.assign(boardUi, { composerDraft: '', composerFile: null });
  boardUi.composerColumn = columnId;
  drawBoard();
  const list = document.querySelector(`.column-cards[data-column="${columnId}"]`);
  list?.scrollTo({ top: list.scrollHeight });
}

function closeComposer() {
  Object.assign(boardUi, { composerColumn: null, composerDraft: '', composerFile: null });
  drawBoard();
}

function drawComposer(col) {
  const textarea = autosize(h('textarea', {
    class: 'textarea', rows: 2, maxlength: 300, placeholder: 'Заголовок карточки',
    value: boardUi.composerDraft,
  }));
  textarea.addEventListener('input', () => { boardUi.composerDraft = textarea.value; });

  const previewSlot = h('div');
  const drawPreview = () => {
    const file = boardUi.composerFile;
    if (!file) return previewSlot.replaceChildren();
    const url = URL.createObjectURL(file);
    previewSlot.replaceChildren(h('div', { class: 'composer-preview' },
      h('img', { src: url, alt: '', onload: () => URL.revokeObjectURL(url) }),
      h('button', {
        class: 'icon-btn', type: 'button', 'aria-label': 'Убрать изображение',
        onclick: () => { boardUi.composerFile = null; drawPreview(); textarea.focus(); },
      }, icon('x'))));
  };
  drawPreview();

  const submitBtn = h('button', { class: 'btn btn-primary btn-sm', type: 'submit' }, 'Добавить');

  const submit = async () => {
    const title = textarea.value.trim();
    if (!title) return textarea.focus();
    const fd = new FormData();
    fd.append('title', title);
    if (boardUi.composerFile) fd.append('cover', boardUi.composerFile);
    submitBtn.disabled = true;
    try {
      const card = await api('POST', `/api/columns/${col.id}/cards`, fd);
      col.cards.push(card);
      boardUi.composerDraft = '';
      boardUi.composerFile = null;
      drawBoard();
      const list = document.querySelector(`.column-cards[data-column="${col.id}"]`);
      list?.scrollTo({ top: list.scrollHeight });
    } catch (err) {
      fail(err);
      submitBtn.disabled = false;
    }
  };

  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
    if (e.key === 'Escape') closeComposer();
  });

  return h('form', { class: 'composer', onsubmit: (e) => { e.preventDefault(); submit(); } },
    textarea,
    previewSlot,
    h('div', { class: 'composer-row' },
      submitBtn,
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Отмена', onclick: closeComposer }, icon('x')),
      h('span', { class: 'spacer' }),
      h('button', {
        class: 'btn btn-ghost btn-sm', type: 'button', title: 'Обложка карточки',
        onclick: async () => {
          const file = await pickImage();
          if (file) { boardUi.composerFile = file; drawPreview(); }
          textarea.focus();
        },
      }, icon('image'), 'Обложка')));
}

function drawTask(card) {
  const el = h('article', { class: 'task', tabindex: 0, 'data-card': card.id },
    card.cover && h('img', { class: 'task-cover', src: coverUrl(card.cover), alt: '', loading: 'lazy', draggable: false }),
    h('div', { class: 'task-body' },
      h('div', { class: 'task-title' }, card.title),
      card.description && h('div', { class: 'task-meta', title: 'Есть описание' }, icon('text'))));
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') openCard(card.id); });
  enableDrag(el, card);
  return el;
}

function drawNewColumn() {
  const wrap = h('div', { class: 'column-new' });
  const showButton = () => wrap.replaceChildren(
    h('button', { class: 'btn', onclick: showForm }, icon('plus'), 'Добавить столбец'));

  function showForm() {
    const input = h('input', { class: 'input', placeholder: 'Заголовок столбца', maxlength: 100 });
    const form = h('form', {
      class: 'card',
      onsubmit: async (e) => {
        e.preventDefault();
        const title = input.value.trim();
        if (!title) return input.focus();
        try {
          const col = await api('POST', `/api/boards/${boardUi.board.id}/columns`, { title });
          boardUi.board.columns.push(col);
          drawBoard();
          const cols = document.querySelector('.columns');
          cols.scrollLeft = cols.scrollWidth;
        } catch (err) { fail(err); }
      },
    },
    input,
    h('div', { class: 'composer-row' },
      h('button', { class: 'btn btn-primary btn-sm', type: 'submit' }, 'Добавить столбец'),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Отмена', onclick: showButton }, icon('x'))));
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') showButton(); });
    wrap.replaceChildren(form);
    input.focus();
  }

  showButton();
  return wrap;
}

// ---------- drag and drop (pointer events: works with mouse and touch) ----------

function enableDrag(el, card) {
  el.addEventListener('pointerdown', (down) => {
    if (down.button !== 0 || down.target.closest('button, a, input, textarea')) return;
    const isTouch = down.pointerType !== 'mouse';
    const startX = down.clientX, startY = down.clientY;
    let dragging = false, ghost, placeholder, offsetX, offsetY, longPress, autoScroll, lastX, lastY;

    const begin = () => {
      dragging = true;
      const r = el.getBoundingClientRect();
      offsetX = startX - r.left;
      offsetY = startY - r.top;
      ghost = el.cloneNode(true);
      ghost.classList.add('drag-ghost');
      Object.assign(ghost.style, { width: `${r.width}px`, left: `${r.left}px`, top: `${r.top}px` });
      placeholder = el;
      placeholder.classList.add('placeholder');
      placeholder.style.height = `${r.height}px`;
      document.body.append(ghost);
      document.body.classList.add('dragging');
      if (isTouch && navigator.vibrate) navigator.vibrate(10);
      autoScroll = setInterval(scrollEdges, 16);
    };

    const scrollEdges = () => {
      if (lastX === undefined) return;
      const cols = document.querySelector('.columns');
      if (cols) {
        const r = cols.getBoundingClientRect();
        if (lastX < r.left + 48) cols.scrollLeft -= 12;
        else if (lastX > r.right - 48) cols.scrollLeft += 12;
      }
      const list = placeholder?.parentElement;
      if (list) {
        const r = list.getBoundingClientRect();
        if (lastY < r.top + 32) list.scrollTop -= 10;
        else if (lastY > r.bottom - 32) list.scrollTop += 10;
      }
    };

    const place = (x, y) => {
      ghost.style.left = `${x - offsetX}px`;
      ghost.style.top = `${y - offsetY}px`;
      const target = document.elementFromPoint(x, y);
      const column = target?.closest('.column');
      if (!column) return;
      const list = column.querySelector('.column-cards');
      const siblings = [...list.querySelectorAll('.task:not(.placeholder)')];
      const before = siblings.find((s) => {
        const r = s.getBoundingClientRect();
        return y < r.top + r.height / 2;
      });
      const composer = list.querySelector('.composer');
      if (before) { if (placeholder.nextSibling !== before) list.insertBefore(placeholder, before); }
      else if (composer) list.insertBefore(placeholder, composer);
      else if (placeholder.parentElement !== list || placeholder.nextSibling) list.append(placeholder);
    };

    const onMove = (e) => {
      lastX = e.clientX; lastY = e.clientY;
      if (!dragging) {
        const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
        if (isTouch) { if (dist > 8) cleanup(); return; } // finger scrolls instead
        if (dist < 5) return;
        begin();
      }
      e.preventDefault();
      place(e.clientX, e.clientY);
    };

    const onUp = async () => {
      const wasDragging = dragging;
      const list = placeholder?.parentElement;
      cleanup();
      if (!wasDragging) return openCard(card.id);
      const columnId = Number(list.dataset.column);
      const index = [...list.querySelectorAll('.task')].indexOf(el);
      el.classList.remove('placeholder');
      el.style.height = '';
      // Update local model
      const board = boardUi.board;
      for (const c of board.columns) c.cards = c.cards.filter((k) => k.id !== card.id);
      const target = board.columns.find((c) => c.id === columnId);
      card.column_id = columnId;
      target.cards.splice(index, 0, card);
      drawBoard();
      try {
        await api('POST', `/api/cards/${card.id}/move`, { column_id: columnId, index });
      } catch (err) {
        fail(err);
        reloadBoard();
      }
    };

    const preventTouchScroll = (e) => { if (dragging) e.preventDefault(); };

    function cleanup() {
      clearTimeout(longPress);
      clearInterval(autoScroll);
      ghost?.remove();
      document.body.classList.remove('dragging');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      document.removeEventListener('touchmove', preventTouchScroll);
      el.removeEventListener('contextmenu', preventCtx);
      dragging = false;
    }

    const onCancel = () => {
      const was = dragging;
      cleanup();
      if (was) drawBoard();
    };
    const preventCtx = (e) => e.preventDefault();

    if (isTouch) {
      longPress = setTimeout(() => { begin(); place(startX, startY); }, 280);
      el.addEventListener('contextmenu', preventCtx);
    }
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    document.addEventListener('touchmove', preventTouchScroll, { passive: false });
  });
}

// ---------- card modal ----------

function findCard(id) {
  for (const col of boardUi.board.columns) {
    const card = col.cards.find((k) => k.id === id);
    if (card) return { card, col };
  }
  return {};
}

function openCard(id) {
  const { card, col } = findCard(id);
  if (!card) return;
  let dirty = false;

  const replaceCard = (updated) => {
    Object.assign(card, updated);
    dirty = true;
  };

  const coverSlot = h('div');
  const drawCover = () => {
    if (!card.cover) return coverSlot.replaceChildren();
    coverSlot.replaceChildren(h('div', { class: 'modal-cover' },
      h('img', { src: coverUrl(card.cover), alt: '' }),
      h('div', { class: 'modal-cover-actions' },
        h('button', { class: 'btn btn-sm', onclick: changeCover }, icon('image'), 'Заменить'),
        h('button', {
          class: 'btn btn-sm', onclick: async () => {
            try {
              replaceCard(await api('DELETE', `/api/cards/${card.id}/cover`));
              drawCover(); drawDropzone();
            } catch (err) { fail(err); }
          },
        }, icon('trash'), 'Убрать'))));
  };

  const uploadCoverFile = async (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('cover', file);
    try {
      replaceCard(await api('POST', `/api/cards/${card.id}/cover`, fd));
      drawCover(); drawDropzone();
    } catch (err) { fail(err); }
  };
  const changeCover = async () => uploadCoverFile(await pickImage());

  const dropSlot = h('div');
  const drawDropzone = () => {
    if (card.cover) return dropSlot.replaceChildren();
    const zone = h('div', { class: 'dropzone', role: 'button', tabindex: 0, onclick: changeCover },
      icon('upload'), 'Загрузить обложку');
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('over');
      uploadCoverFile(e.dataTransfer.files[0]);
    });
    zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); changeCover(); } });
    dropSlot.replaceChildren(zone);
  };

  const titleInput = autosize(h('textarea', { class: 'textarea input-plain card-title-input', rows: 1, maxlength: 300, value: card.title }));
  const descInput = autosize(h('textarea', { class: 'textarea card-desc', maxlength: 10000, placeholder: 'Добавьте описание…', value: card.description }));

  const save = async () => {
    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    if (!title) { titleInput.value = card.title; return; }
    if (title === card.title && description === card.description) return;
    try {
      replaceCard(await api('PATCH', `/api/cards/${card.id}`, { title, description }));
    } catch (err) { fail(err); }
  };
  titleInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); titleInput.blur(); } });
  titleInput.addEventListener('blur', save);
  descInput.addEventListener('blur', save);

  drawCover();
  drawDropzone();

  const m = openModal([
    coverSlot,
    h('div', { class: 'modal-body' },
      h('div', { class: 'modal-head' },
        h('div', {}, titleInput, h('div', { class: 'muted', style: { marginTop: '2px' } }, `в столбце «${col.title}» · создана ${formatDate(card.created_at)}`)),
        h('button', { class: 'icon-btn', 'aria-label': 'Закрыть', onclick: () => m.close() }, icon('x'))),
      dropSlot,
      h('div', { class: 'field' }, h('label', {}, 'Описание'), descInput),
      h('div', { class: 'modal-actions-row' },
        h('button', {
          class: 'btn btn-danger btn-sm', onclick: async () => {
            const ok = await confirmDialog({ title: 'Удалить карточку?', message: `«${card.title}» будет удалена без возможности восстановления.` });
            if (!ok) return;
            try {
              await api('DELETE', `/api/cards/${card.id}`);
              col.cards = col.cards.filter((k) => k.id !== card.id);
              m.close();
              drawBoard();
            } catch (err) { fail(err); }
          },
        }, icon('trash'), 'Удалить карточку'))),
  ], {
    onClose: async () => {
      await save();
      if (dirty) drawBoard();
    },
  });
}

// ---------- settings ----------

function renderSettings() {
  document.title = 'Настройки — Task Tracker';

  const themeSection = h('section', { class: 'card' });
  const drawThemes = () => {
    const current = state.user.theme || 'paper';
    themeSection.replaceChildren(
      h('div', { class: 'section-head' },
        h('div', {}, h('h2', { class: 'subheading' }, 'Оформление'), h('p', {}, 'Тема применяется ко всему трекеру и сохраняется в вашем профиле.'))),
      h('div', { class: 'section-body' },
        h('div', { class: 'theme-options', role: 'radiogroup', 'aria-label': 'Тема оформления' },
          THEMES.map((t) => h('button', {
            class: 'theme-option', role: 'radio', 'aria-checked': String(t.id === current),
            onclick: async () => {
              if (t.id === current) return;
              const previous = current;
              state.user.theme = t.id;
              applyTheme(t.id);
              drawThemes();
              try {
                await api('PUT', '/api/me/theme', { theme: t.id });
              } catch (err) {
                state.user.theme = previous;
                applyTheme(previous);
                drawThemes();
                fail(err);
              }
            },
          },
          h('div', { class: 'theme-preview', 'data-theme': t.id },
            h('div', { class: 'pv-title' }, h('i'), 'Доска'),
            h('div', { class: 'pv-cols' },
              h('div', { class: 'pv-col' }, h('b', {}, 'Задачи'), h('div', { class: 'pv-task cover' }), h('div', { class: 'pv-task' })),
              h('div', { class: 'pv-col' }, h('b', {}, 'В работе'), h('div', { class: 'pv-task' }), h('div', { class: 'pv-btn' }, 'Добавить')))),
          h('div', { class: 'theme-label' },
            h('div', {}, h('strong', {}, t.name), h('span', {}, t.hint)),
            h('span', { class: 'theme-check' }, icon('check'))))))));
  };
  drawThemes();

  const passkeySection = h('section', { class: 'card' });
  const drawPasskeys = () => {
    const addBtn = passkeysSupported() && h('button', {
      class: 'btn btn-primary btn-sm',
      onclick: async () => {
        addBtn.disabled = true;
        try {
          await registerPasskey();
          await loadMe();
          toast('Passkey добавлен');
          drawPasskeys();
        } catch (err) { fail(err); addBtn.disabled = false; }
      },
    }, icon('plus'), 'Добавить passkey');

    const list = state.passkeys.length
      ? h('ul', { class: 'passkey-list' }, state.passkeys.map((pk) => h('li', {},
        h('div', { class: 'pk-icon' }, icon('key')),
        h('div', { class: 'pk-text' },
          h('strong', {}, pk.name),
          h('span', {}, `Добавлен ${formatDate(pk.created_at)} · ${pk.last_used_at ? `последний вход ${formatDate(pk.last_used_at)}` : 'ещё не использовался'}`)),
        h('button', {
          class: 'icon-btn danger', 'aria-label': 'Удалить passkey', title: 'Удалить',
          onclick: async () => {
            const ok = await confirmDialog({ title: 'Удалить passkey?', message: `«${pk.name}» больше нельзя будет использовать для входа.` });
            if (!ok) return;
            try {
              await api('DELETE', `/api/passkeys/${encodeURIComponent(pk.id)}`);
              await loadMe();
              drawPasskeys();
            } catch (err) { fail(err); }
          },
        }, icon('trash')))))
      : h('p', { class: 'muted', style: { margin: 0 } }, passkeysSupported()
        ? 'Пока нет ни одного passkey.'
        : 'Этот браузер не поддерживает passkey.');

    passkeySection.replaceChildren(
      h('div', { class: 'section-head' },
        h('div', {}, h('h2', { class: 'subheading' }, 'Passkey'), h('p', {}, 'Вход по Face ID, Touch ID, Windows Hello или ключу безопасности.')),
        addBtn),
      h('div', { class: 'section-body' }, list));
  };
  drawPasskeys();

  const current = h('input', { class: 'input', type: 'password', autocomplete: 'current-password', required: true });
  const next = h('input', { class: 'input', type: 'password', autocomplete: 'new-password', minlength: 8, required: true });
  const pwError = h('p', { class: 'form-error', role: 'alert' });
  const pwForm = h('form', {
    class: 'form-grid',
    onsubmit: async (e) => {
      e.preventDefault();
      pwError.textContent = '';
      try {
        await api('POST', '/api/password', { current: current.value, next: next.value });
        pwForm.reset();
        toast('Пароль изменён');
      } catch (err) { pwError.textContent = err.message; }
    },
  },
  h('input', { type: 'text', autocomplete: 'username', value: state.user.username, hidden: true, readonly: true }),
  h('div', { class: 'field' }, h('label', {}, 'Текущий пароль'), current),
  h('div', { class: 'field' }, h('label', {}, 'Новый пароль'), next),
  pwError,
  h('div', { class: 'actions' }, h('button', { class: 'btn btn-secondary', type: 'submit' }, 'Сменить пароль')));

  mount(topbar([{ label: 'Настройки' }]),
    h('main', { class: 'page' },
      h('div', { class: 'page-head' },
        h('div', {}, h('h1', { class: 'display' }, 'Настройки'), h('p', { class: 'lede' }, `Вы вошли как ${state.user.username}`))),
      h('div', { class: 'settings' },
        themeSection,
        passkeySection,
        h('section', { class: 'card' },
          h('div', { class: 'section-head' }, h('div', {}, h('h2', { class: 'subheading' }, 'Пароль'))),
          h('div', { class: 'section-body' }, pwForm)),
        updatesSection())));
}

// ---------- updates ----------

const shortSha = (sha) => (sha ? sha.slice(0, 7) : '—');

function versionLabel(v) {
  if (!v?.sha) return 'Версия неизвестна';
  return v.date ? `Версия ${shortSha(v.sha)} от ${formatDate(v.date)}` : `Версия ${shortSha(v.sha)}`;
}

function updatesSection() {
  const section = h('section', { class: 'card' });
  const subtitle = h('p', {}, 'Загрузка…');
  const body = h('div', { class: 'section-body' });
  let info = null; // /api/system/version
  let pollTimer = null;

  section.append(
    h('div', { class: 'section-head' },
      h('div', {}, h('h2', { class: 'subheading' }, 'Обновления'), subtitle)),
    body);

  const checkBtn = () => h('button', { class: 'btn btn-secondary btn-sm', onclick: check }, 'Проверить обновления');

  function showIdle(extra) {
    body.replaceChildren(...[extra, h('div', { class: 'update-actions' }, checkBtn())].filter(Boolean));
  }

  async function check(e) {
    const btn = e?.currentTarget;
    if (btn) { btn.disabled = true; btn.textContent = 'Проверяю…'; }
    try {
      const res = await api('GET', '/api/system/updates');
      if (res.behind === 0) {
        showIdle(h('div', { class: 'update-status ok' }, icon('check'), 'Установлена последняя версия'));
        return;
      }
      const headline = res.behind
        ? `Доступно обновление: ${plural(res.behind, 'изменение', 'изменения', 'изменений')}`
        : `Доступна версия ${shortSha(res.latest.sha)}`;
      body.replaceChildren(
        h('div', { class: 'update-status available' }, icon('upload'), headline),
        h('ul', { class: 'commit-list' }, res.commits.map((c) => h('li', {},
          h('span', { class: 'commit-msg' }, c.message),
          h('span', { class: 'commit-meta' }, `${shortSha(c.sha)}${c.date ? ` · ${formatDate(Date.parse(c.date) / 1000)}` : ''}`)))),
        info.selfUpdate
          ? h('div', { class: 'update-actions' },
            h('button', { class: 'btn btn-primary btn-sm', onclick: startUpdate }, 'Обновить'),
            checkBtn())
          : h('p', { class: 'muted', style: { margin: 0 } },
            'Обновление из интерфейса работает на сервере, установленном через install.sh. Вручную: ',
            h('code', {}, 'sudo task-tracker update')));
    } catch (err) {
      showIdle(h('div', { class: 'update-status error' }, err.message));
    }
  }

  async function startUpdate() {
    const ok = await confirmDialog({
      title: 'Обновить трекер?',
      message: 'Сервер скачает новую версию и перезапустится. Трекер будет недоступен минуту-две, данные сохранятся.',
      confirmLabel: 'Обновить', danger: false,
    });
    if (!ok) return;
    try {
      await api('POST', '/api/system/update');
      showProgress('pending');
    } catch (err) { fail(err); }
  }

  function showProgress(stateName, log = '') {
    clearTimeout(pollTimer);
    const text = stateName === 'pending' ? 'Запускаю обновление…' : 'Идёт обновление. Трекер перезапустится, страница обновится сама.';
    body.replaceChildren(
      h('div', { class: 'update-status running' }, h('span', { class: 'spinner' }), text),
      log && h('pre', { class: 'update-log' }, log));
    const logEl = body.querySelector('.update-log');
    if (logEl) logEl.scrollTop = logEl.scrollHeight;
    const startedSha = info.version?.sha;
    const startedAt = Date.now();

    const poll = async () => {
      if (!section.isConnected) return;
      try {
        const [status, version] = await Promise.all([
          api('GET', '/api/system/update'),
          api('GET', '/api/system/version'),
        ]);
        if (status.state === 'failed') return showFailed(status.log);
        const changed = version.version?.sha && version.version.sha !== startedSha;
        if (status.state === 'success' && (changed || Date.now() - startedAt > 5000)) {
          toast('Трекер обновлён');
          setTimeout(() => location.reload(), 800);
          return;
        }
        if (status.state === 'pending' && Date.now() - startedAt > 60_000) {
          return showFailed('Обновление не запустилось. Проверьте на сервере: systemctl status task-tracker-update.path');
        }
        if (status.state === 'running') {
          const textEl = body.querySelector('.update-status');
          if (textEl) textEl.lastChild.textContent = 'Идёт обновление. Трекер перезапустится, страница обновится сама.';
          let pre = body.querySelector('.update-log');
          if (status.log) {
            if (!pre) { pre = h('pre', { class: 'update-log' }); body.append(pre); }
            pre.textContent = status.log;
            pre.scrollTop = pre.scrollHeight;
          }
        }
      } catch {
        // server is restarting — keep waiting
      }
      if (Date.now() - startedAt < 15 * 60_000) pollTimer = setTimeout(poll, 2000);
      else showFailed('Обновление идёт слишком долго. Проверьте журнал на сервере: /var/lib/task-tracker/update.log');
    };
    pollTimer = setTimeout(poll, 1500);
  }

  function showFailed(log) {
    showIdle(h('div', {},
      h('div', { class: 'update-status error' }, 'Обновление завершилось с ошибкой'),
      log && h('pre', { class: 'update-log' }, log)));
  }

  (async () => {
    try {
      info = await api('GET', '/api/system/version');
      subtitle.textContent = versionLabel(info.version);
      const status = await api('GET', '/api/system/update');
      if (status.state === 'pending' || status.state === 'running') showProgress(status.state, status.log);
      else showIdle();
    } catch (err) {
      subtitle.textContent = 'Не удалось получить версию';
      fail(err);
    }
  })();

  return section;
}

route();
