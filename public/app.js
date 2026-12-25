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
  bold: '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
  italic: '<path d="M19 4h-9"/><path d="M14 20H5"/><path d="M15 4 9 20"/>',
  strike: '<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><path d="M4 12h16"/>',
  heading: '<path d="M6 12h12"/><path d="M6 20V4"/><path d="M18 20V4"/>',
  list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
  listOrdered: '<path d="M10 12h11"/><path d="M10 18h11"/><path d="M10 6h11"/><path d="M4 10h2"/><path d="M4 6h1v4"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
  checklist: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>',
  quote: '<path d="M17 6H3"/><path d="M21 12H8"/><path d="M21 18H8"/><path d="M3 12v6"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  restore: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  gantt: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M7 7h7"/><path d="M11 12h8"/><path d="M8 17h5"/>',
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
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

const MODES = [
  { id: 'light', name: 'Светлая' },
  { id: 'dark', name: 'Тёмная' },
  { id: 'system', name: 'Как в системе' },
];

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
let currentMode = (() => { try { return localStorage.getItem('tt_mode') || 'system'; } catch { return 'system'; } })();

function syncMode() {
  const dark = currentMode === 'dark' || (currentMode === 'system' && darkQuery.matches);
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  const color = getComputedStyle(document.documentElement).getPropertyValue('--theme-color').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

// Follow the OS switching between light and dark while the page is open
darkQuery.addEventListener('change', () => { if (currentMode === 'system') syncMode(); });

function applyTheme(theme, mode = currentMode) {
  if (!THEMES.some((t) => t.id === theme)) theme = 'paper';
  if (!MODES.some((m) => m.id === mode)) mode = 'system';
  currentMode = mode;
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('tt_theme', theme);
    localStorage.setItem('tt_mode', mode);
  } catch {}
  syncMode();
}

// ---------- board colors ----------

const BOARD_COLORS = [
  { id: 1, name: 'Жёлтый' }, { id: 2, name: 'Коралловый' }, { id: 3, name: 'Голубой' }, { id: 4, name: 'Тёмно-синий' },
  { id: 5, name: 'Синий' }, { id: 6, name: 'Коричневый' }, { id: 7, name: 'Зелёный' }, { id: 8, name: 'Серый' },
];

// Explicit color wins; otherwise a stable automatic accent derived from the id
const isCustomColor = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const colorAttrs = (b) => {
  if (isCustomColor(b.color)) return { 'data-color': 'custom', style: `--c: ${b.color}` };
  return b.color ? { 'data-color': b.color } : { 'data-accent': (b.id % 6) + 1 };
};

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
    customColorRow(board, pick),
    h('button', { class: 'color-auto', 'aria-pressed': String(!board.color), onclick: () => pick(null) },
      h('span', { class: 'swatch-mini', ...colorAttrs({ id: board.id }) }), 'Автоматически')));
}

// «Свой цвет»: native color picker plus a hex field
function customColorRow(board, pick) {
  const current = isCustomColor(board.color) ? board.color : '';
  const native = h('input', { type: 'color', class: 'custom-native', value: current || '#7c5cff', 'aria-label': 'Выбрать свой цвет' });
  const swatch = h('label', {
    class: `custom-swatch${current ? ' filled' : ''}`, title: 'Выбрать свой цвет',
    style: current ? `--c: ${current}` : null, 'aria-pressed': String(Boolean(current)),
  }, native, !current && icon('plus'));
  const hex = h('input', {
    class: 'input custom-hex', value: current, placeholder: '#7c5cff', maxlength: 7, spellcheck: 'false',
    'aria-label': 'Цвет в формате HEX', autocomplete: 'off',
  });
  const preview = (value) => {
    swatch.classList.add('filled');
    swatch.style.setProperty('--c', value);
    swatch.querySelector('svg')?.remove();
  };
  const normalizeHex = (v) => {
    let s = v.trim().replace(/^#?/, '#').toLowerCase();
    if (/^#[0-9a-f]{3}$/.test(s)) s = `#${[...s.slice(1)].map((ch) => ch + ch).join('')}`;
    return /^#[0-9a-f]{6}$/.test(s) ? s : null;
  };
  native.addEventListener('input', () => { hex.value = native.value; preview(native.value); });
  native.addEventListener('change', () => pick(native.value));
  hex.addEventListener('input', () => {
    const v = normalizeHex(hex.value);
    hex.classList.toggle('invalid', Boolean(hex.value.trim()) && !v);
    if (v) { preview(v); native.value = v; }
  });
  hex.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const v = normalizeHex(hex.value);
    if (v) pick(v);
    else hex.classList.add('invalid');
  });
  const apply = h('button', {
    class: 'btn btn-secondary btn-sm custom-apply', type: 'button',
    onclick: () => {
      const v = normalizeHex(hex.value);
      if (v) pick(v);
      else { hex.classList.add('invalid'); hex.focus(); }
    },
  }, 'OK');
  return h('div', { class: 'custom-color' },
    h('div', { class: 'custom-color-label' }, 'Свой цвет'),
    h('div', { class: 'custom-color-row' }, swatch, hex, apply));
}

// ---------- overlays: menu, modal, confirm ----------

let closeMenu = null;

function openMenu(anchor, items) {
  openPopover(anchor, h('div', { class: 'menu', role: 'menu' },
    items.map((it) => h('button', {
      class: [it.danger && 'danger', it.active && 'active'].filter(Boolean).join(' '),
      role: it.active === undefined ? 'menuitem' : 'menuitemradio',
      'aria-checked': it.active === undefined ? null : String(it.active),
      onclick: () => { closeMenu(); it.action(); },
    }, icon(it.icon), h('span', { class: 'menu-label' }, it.label), it.active && h('span', { class: 'menu-check' }, icon('check'))))));
}

function openPopover(anchor, menu) {
  closeMenu?.();
  document.body.append(menu);
  const r = anchor.getBoundingClientRect();
  const left = Math.min(Math.max(8, r.right - menu.offsetWidth), window.innerWidth - menu.offsetWidth - 8);
  let top = r.bottom + 6;
  if (top + menu.offsetHeight > window.innerHeight - 8) top = r.top - menu.offsetHeight - 6;
  top = Math.max(8, Math.min(top, window.innerHeight - menu.offsetHeight - 8));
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
    applyTheme(me.user.theme, me.user.mode);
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
        modeButton(),
        h('a', { class: 'icon-btn', href: '/settings', 'data-link': true, title: 'Настройки', 'aria-label': 'Настройки' }, icon('user')),
        h('button', { class: 'icon-btn', title: 'Выйти', 'aria-label': 'Выйти', onclick: logout }, icon('logout')))));
}

const MODE_ICONS = { light: 'sun', dark: 'moon', system: 'monitor' };

// Light / dark / system switch in the top bar
function modeButton() {
  const btn = h('button', {
    class: 'icon-btn', title: 'Режим оформления', 'aria-label': 'Режим оформления', 'aria-haspopup': 'menu',
    onclick: () => openMenu(btn, MODES.map((m) => ({
      icon: MODE_ICONS[m.id], label: m.name, active: m.id === currentMode,
      action: () => setMode(m.id),
    }))),
  }, icon(MODE_ICONS[currentMode]));
  return btn;
}

async function setMode(mode) {
  if (mode === currentMode) return;
  const previous = currentMode;
  const apply = (m) => {
    if (state.user) state.user.mode = m;
    applyTheme(document.documentElement.dataset.theme, m);
    // Refresh icons and the Settings switch, if open
    document.querySelectorAll('.topbar-actions [aria-label="Режим оформления"]').forEach((b) => b.replaceWith(modeButton()));
    if (location.pathname === '/settings') route();
  };
  apply(mode);
  try {
    await api('PUT', '/api/me/theme', { mode });
  } catch (err) {
    apply(previous);
    fail(err);
  }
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
  if (boardUi.board?.id !== board.id) Object.assign(boardUi, { composerColumn: null, composerDraft: '', composerFile: null, ganttScroll: undefined });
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
      ...(board.columns.some((c) => countDone(c.cards)) ? [
        { icon: 'check', label: `Архивировать выполненные (${board.columns.reduce((n, c) => n + countDone(c.cards), 0)})`, action: () => archiveDoneCards() },
      ] : []),
      { icon: 'archive', label: 'Архив карточек', action: () => openArchive(board) },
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

  const view = boardView(board.id);
  const viewSwitch = h('div', { class: 'segmented board-view-switch', role: 'radiogroup', 'aria-label': 'Вид доски' },
    [{ id: 'board', name: 'Доска', icon: 'kanban' }, { id: 'gantt', name: 'Гант', icon: 'gantt' }].map((v) => h('button', {
      class: 'segment', role: 'radio', 'aria-checked': String(v.id === view),
      onclick: () => {
        if (v.id === view) return;
        try { localStorage.setItem(`tt_view_${board.id}`, v.id); } catch {}
        boardUi.ganttScroll = undefined;
        drawBoard();
      },
    }, icon(v.icon), v.name)));
  const head = h('div', { class: 'board-head' }, colorDot, title, menuBtn, h('span', { class: 'spacer' }), viewSwitch);

  if (view === 'gantt') {
    mount(
      topbar([{ label: 'Доски', href: '/' }, { label: board.name }]),
      h('main', { class: 'board-page' }, head, drawGantt(board)));
    return;
  }

  const columnsEl = h('div', { class: `columns${labelsExpanded ? ' labels-expanded' : ''}` },
    board.columns.map(drawColumn),
    drawNewColumn());

  mount(
    topbar([{ label: 'Доски', href: '/' }, { label: board.name }]),
    h('main', { class: 'board-page' }, head, columnsEl));
  columnsEl.scrollLeft = scrollLeft;

  const composer = columnsEl.querySelector('.composer textarea');
  if (composer) composer.focus();
}

function boardView(boardId) {
  try { return localStorage.getItem(`tt_view_${boardId}`) === 'gantt' ? 'gantt' : 'board'; } catch { return 'board'; }
}

function drawColumn(col, index) {
  const titleEl = h('div', { class: 'column-title', title: 'Переименовать', onclick: editTitle, 'data-accent': (col.id % 6) + 1 }, col.title);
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
      ...(index > 0 ? [{ icon: 'arrowLeft', label: 'Сдвинуть влево', action: () => moveColumn(col, index - 1) }] : []),
      ...(index < boardUi.board.columns.length - 1 ? [{ icon: 'arrowRight', label: 'Сдвинуть вправо', action: () => moveColumn(col, index + 1) }] : []),
      ...(col.cards.length ? [
        ...(countDone(col.cards) ? [{ icon: 'check', label: `Архивировать выполненные (${countDone(col.cards)})`, action: () => archiveDoneCards(col) }] : []),
        { icon: 'archive', label: 'Архивировать все карточки', action: () => archiveColumnCards(col) },
        { icon: 'trash', label: 'Удалить все карточки', danger: true, action: () => deleteColumnCards(col) },
      ] : []),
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

  const section = h('section', { class: 'card column', 'data-column-id': col.id }, head, list, foot);
  head.title = 'Перетащите, чтобы поменять порядок столбцов';
  enableColumnDrag(section, head, col);
  return section;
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
      taskLabels(card),
      h('div', { class: 'task-title-row' },
        doneToggle(card),
        h('div', { class: 'task-title' }, card.title)),
      taskMeta(card)));
  if (card.done_at) el.classList.add('done');
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') openCard(card.id); });
  enableDrag(el, card);
  return el;
}

// ---------- done status ----------

async function setCardDone(card, done) {
  const previous = card.done_at;
  card.done_at = done ? Math.floor(Date.now() / 1000) : null;
  drawBoard();
  try {
    card.done_at = (await api('PATCH', `/api/cards/${card.id}`, { done })).done_at;
  } catch (err) {
    card.done_at = previous;
    drawBoard();
    fail(err);
  }
}

// Round check mark before the card title
function doneToggle(card) {
  const done = Boolean(card.done_at);
  const label = done ? 'Вернуть в работу' : 'Отметить выполненной';
  return h('button', {
    class: 'done-toggle', type: 'button', title: label, 'aria-label': label, 'aria-pressed': String(done),
    onclick: (e) => { e.stopPropagation(); setCardDone(card, !done); },
    onkeydown: (e) => e.stopPropagation(), // Enter here must not open the card
  }, icon('check'));
}

// «Выполнено» button in the card dialog
function doneButton(card, onChange) {
  const btn = h('button', { class: 'btn btn-sm done-btn', type: 'button' });
  const draw = () => {
    btn.setAttribute('aria-pressed', String(Boolean(card.done_at)));
    btn.replaceChildren(icon('check'), card.done_at ? 'Выполнено' : 'Отметить выполненной');
  };
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    await setCardDone(card, !card.done_at);
    btn.disabled = false;
    draw();
    onChange();
  });
  draw();
  return btn;
}

const countDone = (cards) => cards.filter((k) => k.done_at).length;

// scope: a column, or the whole board when omitted
async function archiveDoneCards(col) {
  try {
    const { count } = col
      ? await api('POST', `/api/columns/${col.id}/archive-cards`, { only_done: true })
      : await api('POST', `/api/boards/${boardUi.board.id}/archive-done`);
    await reloadBoard();
    toast(`${plural(count, 'карточка перемещена', 'карточки перемещены', 'карточек перемещено')} в архив`);
  } catch (err) { fail(err); }
}

function taskMeta(card) {
  if (!card.description && !card.start_date && !card.due_date) return null;
  const progress = card.description && taskProgress(card.description);
  return h('div', { class: 'task-meta' },
    dateBadge(card),
    card.description && h('span', { title: 'Есть описание' }, icon('text')),
    progress && h('span', { class: `task-progress${progress.done === progress.total ? ' done' : ''}`, title: 'Чек-лист' },
      icon('checklist'), `${progress.done}/${progress.total}`));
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

// ---------- labels ----------

const LABEL_COLORS = [
  { id: 'green', name: 'Зелёный' }, { id: 'yellow', name: 'Жёлтый' }, { id: 'orange', name: 'Оранжевый' },
  { id: 'red', name: 'Красный' }, { id: 'purple', name: 'Фиолетовый' }, { id: 'blue', name: 'Синий' },
  { id: 'sky', name: 'Голубой' }, { id: 'lime', name: 'Салатовый' }, { id: 'pink', name: 'Розовый' },
  { id: 'gray', name: 'Серый' },
];
const labelColorName = (id) => LABEL_COLORS.find((c) => c.id === id)?.name || id;
const labelTitle = (l) => l.name || `${labelColorName(l.color)} метка`;

// Board-wide: compact color bars or expanded chips with text (remembered per browser)
let labelsExpanded = (() => { try { return localStorage.getItem('tt_labels_expanded') === '1'; } catch { return false; } })();

function toggleLabelsExpanded() {
  labelsExpanded = !labelsExpanded;
  try { localStorage.setItem('tt_labels_expanded', labelsExpanded ? '1' : '0'); } catch {}
  document.querySelector('.columns')?.classList.toggle('labels-expanded', labelsExpanded);
}

function cardLabels(card) {
  const labels = boardUi.board?.labels || [];
  return labels.filter((l) => card.label_ids?.includes(l.id));
}

function taskLabels(card) {
  const labels = cardLabels(card);
  if (!labels.length) return null;
  const row = h('div', {
    class: 'task-labels', title: labelsExpanded ? 'Свернуть метки' : 'Показать названия меток',
    onclick: (e) => { e.stopPropagation(); toggleLabelsExpanded(); },
  }, labels.map((l) => h('span', { class: 'label-chip', 'data-label': l.color, 'aria-label': labelTitle(l) },
    h('span', { class: 'label-text' }, l.name))));
  return row;
}

async function setCardLabel(card, label, on) {
  const ids = new Set(card.label_ids || []);
  if (on) ids.add(label.id); else ids.delete(label.id);
  card.label_ids = [...ids];
  try {
    await api(on ? 'PUT' : 'DELETE', `/api/cards/${card.id}/labels/${label.id}`);
  } catch (err) {
    if (on) ids.delete(label.id); else ids.add(label.id);
    card.label_ids = [...ids];
    throw err;
  }
}

// The «Метки» popover: search, toggle, create, edit, delete
function openLabelsPicker(anchor, card, onChange) {
  const board = boardUi.board;
  const pop = h('div', { class: 'menu labels-pop', role: 'dialog', 'aria-label': 'Метки' });
  let query = '';

  const header = (title, back) => h('div', { class: 'labels-pop-head' },
    back ? h('button', { class: 'icon-btn', 'aria-label': 'Назад', onclick: back }, icon('chevronLeft')) : h('span', { class: 'pop-spacer' }),
    h('strong', {}, title),
    h('button', { class: 'icon-btn', 'aria-label': 'Закрыть', onclick: () => closeMenu?.() }, icon('x')));

  function list() {
    const search = h('input', { class: 'input', placeholder: 'Искать метки…', value: query, 'aria-label': 'Искать метки' });
    const rows = h('div', { class: 'label-rows' });
    const drawRows = () => {
      const q = query.trim().toLowerCase();
      const items = board.labels.filter((l) => !q || l.name.toLowerCase().includes(q) || labelColorName(l.color).toLowerCase().includes(q));
      rows.replaceChildren(...(items.length ? items.map((l) => {
        const checked = card.label_ids?.includes(l.id);
        const toggle = async () => {
          try { await setCardLabel(card, l, !checked); onChange(); drawRows(); } catch (err) { fail(err); }
        };
        return h('div', { class: 'label-row' },
          h('input', { type: 'checkbox', class: 'label-check', checked, 'aria-label': labelTitle(l), onchange: toggle }),
          h('button', { class: 'label-bar', 'data-label': l.color, title: labelTitle(l), onclick: toggle }, l.name),
          h('button', { class: 'icon-btn', 'aria-label': `Изменить метку ${labelTitle(l)}`, onclick: () => editor(l) }, icon('pencil')));
      }) : [h('p', { class: 'muted labels-empty' }, 'Ничего не найдено')]));
    };
    search.addEventListener('input', () => { query = search.value; drawRows(); });
    drawRows();
    pop.replaceChildren(
      header('Метки'),
      search,
      h('div', { class: 'labels-caption' }, 'Метки'),
      rows,
      h('button', { class: 'btn btn-secondary btn-block labels-create', onclick: () => editor(null) }, 'Создать новую метку'));
    search.focus();
  }

  function editor(label) {
    let name = label?.name || query.trim();
    let color = label?.color || LABEL_COLORS.find((c) => !board.labels.some((l) => l.color === c.id))?.id || 'green';
    const preview = h('div', { class: 'label-preview' });
    const drawPreview = () => {
      preview.replaceChildren(h('span', { class: 'label-bar static', 'data-label': color }, name));
    };
    const input = h('input', { class: 'input', placeholder: 'Название (необязательно)', maxlength: 50, value: name, 'aria-label': 'Название метки' });
    input.addEventListener('input', () => { name = input.value; drawPreview(); });
    const swatches = h('div', { class: 'label-swatches', role: 'radiogroup', 'aria-label': 'Цвет метки' });
    const drawSwatches = () => swatches.replaceChildren(...LABEL_COLORS.map((c) => h('button', {
      class: 'label-swatch', 'data-label': c.id, role: 'radio', title: c.name, 'aria-label': c.name,
      'aria-checked': String(c.id === color),
      onclick: () => { color = c.id; drawSwatches(); drawPreview(); },
    }, c.id === color && icon('check'))));
    drawSwatches();
    drawPreview();

    const save = async () => {
      try {
        if (label) {
          Object.assign(label, await api('PATCH', `/api/labels/${label.id}`, { name: name.trim(), color }));
        } else {
          const created = await api('POST', `/api/boards/${board.id}/labels`, { name: name.trim(), color });
          board.labels.push(created);
          await setCardLabel(card, created, true);
        }
        query = '';
        onChange();
        list();
      } catch (err) { fail(err); }
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });

    const remove = label && (async () => {
      const used = board.columns.reduce((n, c) => n + c.cards.filter((k) => k.label_ids?.includes(label.id)).length, 0);
      const ok = await confirmDialog({
        title: 'Удалить метку?',
        message: used ? `Метка «${labelTitle(label)}» будет снята с ${plural(used, 'карточки', 'карточек', 'карточек')}.` : `Метка «${labelTitle(label)}» будет удалена.`,
      });
      if (!ok) return;
      try {
        await api('DELETE', `/api/labels/${label.id}`);
        board.labels = board.labels.filter((l) => l.id !== label.id);
        for (const c of board.columns) for (const k of c.cards) k.label_ids = (k.label_ids || []).filter((id) => id !== label.id);
        onChange();
      } catch (err) { fail(err); }
    });

    pop.replaceChildren(
      header(label ? 'Изменить метку' : 'Новая метка', list),
      preview,
      h('div', { class: 'field' }, h('label', {}, 'Название'), input),
      h('div', { class: 'field' }, h('label', {}, 'Цвет'), swatches),
      h('div', { class: 'labels-edit-actions' },
        h('button', { class: 'btn btn-primary btn-sm', onclick: save }, label ? 'Сохранить' : 'Создать'),
        remove && h('button', { class: 'btn btn-danger btn-sm', onclick: remove }, 'Удалить')));
    input.focus();
  }

  openPopover(anchor, pop);
  list();
}

function cardLabelsSection(card, onChange) {
  const wrap = h('div', { class: 'card-labels-section' });
  const draw = () => {
    const labels = cardLabels(card);
    const addBtn = h('button', {
      class: 'label-add', 'aria-label': 'Добавить метку', title: 'Метки',
      onclick: () => openLabelsPicker(addBtn, card, () => { draw(); onChange(); }),
    }, icon('plus'));
    wrap.replaceChildren(
      h('label', {}, 'Метки'),
      h('div', { class: 'card-labels' },
        labels.map((l) => h('button', {
          class: 'label-chip big', 'data-label': l.color, title: labelTitle(l),
          onclick: () => openLabelsPicker(addBtn, card, () => { draw(); onChange(); }),
        }, h('span', { class: 'label-text' }, l.name))),
        addBtn));
  };
  draw();
  return wrap;
}

// ---------- archive ----------

async function archiveColumnCards(col) {
  try {
    const { count } = await api('POST', `/api/columns/${col.id}/archive-cards`);
    col.cards = [];
    drawBoard();
    toast(`${plural(count, 'карточка перемещена', 'карточки перемещены', 'карточек перемещено')} в архив`);
  } catch (err) { fail(err); }
}

async function deleteColumnCards(col) {
  const ok = await confirmDialog({
    title: 'Удалить все карточки?',
    message: `${plural(col.cards.length, 'карточка', 'карточки', 'карточек')} из столбца «${col.title}» будут удалены без возможности восстановления. Если они могут понадобиться, лучше отправить их в архив.`,
    confirmLabel: 'Удалить все',
  });
  if (!ok) return;
  try {
    const { count } = await api('DELETE', `/api/columns/${col.id}/cards`);
    col.cards = [];
    drawBoard();
    toast(`Удалено: ${plural(count, 'карточка', 'карточки', 'карточек')}`);
  } catch (err) { fail(err); }
}

function openArchive(board) {
  const list = h('div', { class: 'archive-list' }, h('p', { class: 'muted', style: { margin: 0 } }, 'Загрузка…'));
  const count = h('span', { class: 'badge' }, '…');
  const clearBtn = h('button', { class: 'btn btn-danger btn-sm', hidden: true, onclick: clearAll }, icon('trash'), 'Очистить архив');
  let items = [];

  const draw = () => {
    count.textContent = items.length;
    clearBtn.hidden = !items.length;
    if (!items.length) {
      list.replaceChildren(h('div', { class: 'archive-empty' },
        h('div', { class: 'archive-empty-icon' }, icon('archive')),
        h('strong', {}, 'В архиве пусто'),
        h('span', {}, 'Карточки попадают сюда кнопкой «В архив» в карточке или из меню столбца → «Архивировать все карточки».')));
      return;
    }
    list.replaceChildren(...items.map((card) => h('div', { class: 'archive-item' },
      card.cover
        ? h('img', { class: 'archive-thumb', src: coverUrl(card.cover), alt: '', loading: 'lazy' })
        : h('div', { class: 'archive-thumb empty' }, icon('text')),
      h('div', { class: 'archive-text' },
        h('strong', {}, card.title),
        h('span', {}, `из «${card.column_title}» · в архиве с ${formatDateTime(card.archived_at)}`)),
      h('div', { class: 'archive-actions' },
        h('button', { class: 'btn btn-secondary btn-sm', title: 'Вернуть на доску', onclick: () => restore(card) }, icon('restore'), 'Вернуть'),
        h('button', { class: 'icon-btn danger', title: 'Удалить навсегда', 'aria-label': 'Удалить навсегда', onclick: () => remove(card) }, icon('trash'))))));
  };

  async function load() {
    try {
      items = await api('GET', `/api/boards/${board.id}/archive`);
      draw();
    } catch (err) { fail(err); }
  }

  async function restore(card) {
    try {
      await api('POST', `/api/cards/${card.id}/unarchive`);
      items = items.filter((k) => k.id !== card.id);
      draw();
      await reloadBoard();
      toast(`«${card.title}» возвращена в «${card.column_title}»`);
    } catch (err) { fail(err); }
  }

  async function remove(card) {
    const ok = await confirmDialog({ title: 'Удалить карточку?', message: `«${card.title}» будет удалена без возможности восстановления.` });
    if (!ok) return;
    try {
      await api('DELETE', `/api/cards/${card.id}`);
      items = items.filter((k) => k.id !== card.id);
      draw();
    } catch (err) { fail(err); }
  }

  async function clearAll() {
    const ok = await confirmDialog({
      title: 'Очистить архив?',
      message: `${plural(items.length, 'карточка', 'карточки', 'карточек')} будут удалены без возможности восстановления.`,
      confirmLabel: 'Очистить',
    });
    if (!ok) return;
    try {
      await api('DELETE', `/api/boards/${board.id}/archive`);
      items = [];
      draw();
    } catch (err) { fail(err); }
  }

  const m = openModal([
    h('div', { class: 'modal-body archive-modal' },
      h('div', { class: 'modal-head' },
        h('div', {},
          h('h2', { class: 'subheading archive-title' }, icon('archive'), 'Архив', count),
          h('div', { class: 'muted', style: { marginTop: '2px' } }, `Доска «${board.name}»`)),
        h('button', { class: 'icon-btn', 'aria-label': 'Закрыть', onclick: () => m.close() }, icon('x'))),
      list,
      h('div', { class: 'archive-foot' }, clearBtn)),
  ]);
  load();
}

// ---------- dates ----------
// Cards store calendar days as 'YYYY-MM-DD'; all math is done in UTC days.

const DAY_MS = 86400000;
const pad2 = (n) => String(n).padStart(2, '0');
const parseDay = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const toDay = (t) => new Date(t).toISOString().slice(0, 10);
const addDays = (s, n) => toDay(parseDay(s) + n * DAY_MS);
const diffDays = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY_MS);
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const weekdayMon0 = (s) => (new Date(parseDay(s)).getUTCDay() + 6) % 7;

function fmtDay(s, forceYear = false) {
  const sameYear = s.slice(0, 4) === todayStr().slice(0, 4);
  return new Date(parseDay(s)).toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'short', timeZone: 'UTC', ...(forceYear || !sameYear ? { year: 'numeric' } : {}),
  }).replace(' г.', '');
}

function dateRangeText(card) {
  const { start_date: s, due_date: e } = card;
  if (s && e) return s === e ? fmtDay(e) : `${fmtDay(s)} – ${fmtDay(e)}`;
  if (e) return `до ${fmtDay(e)}`;
  if (s) return `с ${fmtDay(s)}`;
  return '';
}

function dueStatus(card) {
  if (card.done_at) return 'done';
  if (!card.due_date) return '';
  const left = diffDays(todayStr(), card.due_date);
  if (left < 0) return 'overdue';
  if (left <= 1) return 'soon';
  return '';
}

function dateBadge(card) {
  if (!card.start_date && !card.due_date) return null;
  const status = dueStatus(card);
  const title = status === 'done' ? 'Выполнено' : status === 'overdue' ? 'Срок прошёл' : status === 'soon' ? 'Срок скоро' : 'Даты';
  return h('span', { class: `task-date ${status}`, title }, icon('calendar'), dateRangeText(card));
}

// Calendar popover in the app's own style (replaces the browser's native picker).
// opts: value, onPick(day|null), rangeStart / rangeEnd (to tint the range), title
function openDatePicker(anchor, opts) {
  const today = todayStr();
  let view = (opts.value || today).slice(0, 7); // 'YYYY-MM' shown
  let focus = opts.value || today;
  const pop = h('div', { class: 'menu date-pop', role: 'dialog', 'aria-label': opts.title || 'Выбор даты' });
  const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  const pick = (day) => { closeMenu?.(); opts.onPick(day); };
  const shiftMonth = (n) => {
    const [y, m] = view.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    view = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`;
  };

  function draw() {
    const [y, m] = view.split('-').map(Number);
    const firstOfMonth = `${view}-01`;
    const gridStart = addDays(firstOfMonth, -weekdayMon0(firstOfMonth));
    const { rangeStart: rs, rangeEnd: re } = opts;
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = addDays(gridStart, i);
      const inMonth = d.slice(0, 7) === view;
      const cls = ['date-cell'];
      if (!inMonth) cls.push('other');
      if (d === today) cls.push('today');
      if (d === opts.value) cls.push('selected');
      if (rs && re && d >= rs && d <= re) {
        cls.push('in-range');
        if (d === rs) cls.push('range-start');
        if (d === re) cls.push('range-end');
      }
      if (weekdayMon0(d) >= 5) cls.push('weekend');
      cells.push(h('button', {
        class: cls.join(' '), type: 'button', 'data-day': d, tabindex: d === focus ? 0 : -1,
        'aria-label': fmtDay(d, true), 'aria-pressed': String(d === opts.value),
        onclick: () => pick(d),
      }, String(+d.slice(8, 10))));
    }
    const grid = h('div', { class: 'date-grid', role: 'grid' }, cells);
    grid.addEventListener('keydown', (e) => {
      const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (!(e.key in steps)) return;
      e.preventDefault();
      focus = addDays(focus, steps[e.key]);
      if (focus.slice(0, 7) !== view) view = focus.slice(0, 7);
      draw();
      pop.querySelector(`[data-day="${focus}"]`)?.focus();
    });

    pop.replaceChildren(
      h('div', { class: 'date-head' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Предыдущий месяц', onclick: () => { shiftMonth(-1); draw(); } }, icon('chevronLeft')),
        h('strong', { class: 'date-month' }, `${MONTHS[m - 1]} ${y}`),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Следующий месяц', onclick: () => { shiftMonth(1); draw(); } }, icon('chevron'))),
      h('div', { class: 'date-weekdays' }, WEEKDAYS.map((w, i) => h('span', { class: i >= 5 ? 'weekend' : '' }, w))),
      grid,
      h('div', { class: 'date-foot' },
        h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => pick(today) }, 'Сегодня'),
        opts.value && h('button', { class: 'btn btn-ghost btn-sm date-clear', type: 'button', onclick: () => pick(null) }, 'Убрать')));
  }

  draw();
  openPopover(anchor, pop);
  pop.querySelector(`[data-day="${focus}"]`)?.focus();
}

// «Даты» block in the card dialog
function cardDatesSection(card, save) {
  const clear = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => commit(null, null) }, 'Очистить');
  const startField = h('button', { class: 'input date-field', type: 'button', 'aria-label': 'Дата начала' });
  const dueField = h('button', { class: 'input date-field', type: 'button', 'aria-label': 'Срок' });

  const sync = () => {
    const fill = (btn, value, placeholder) => btn.replaceChildren(
      icon('calendar'),
      h('span', { class: value ? 'date-value' : 'date-placeholder' }, value ? fmtDay(value, true) : placeholder));
    fill(startField, card.start_date, 'Не задано');
    fill(dueField, card.due_date, 'Не задан');
    dueField.classList.toggle('overdue', dueStatus(card) === 'overdue');
    clear.hidden = !card.start_date && !card.due_date;
  };

  async function commit(s, e) {
    try { await save({ start_date: s, due_date: e }); } catch (err) { fail(err); }
    sync();
  }

  startField.addEventListener('click', () => openDatePicker(startField, {
    title: 'Дата начала', value: card.start_date,
    rangeStart: card.start_date, rangeEnd: card.due_date,
    onPick: (s) => {
      let e = card.due_date;
      if (s && e && s > e) e = s; // keep the range valid
      commit(s, e);
    },
  }));
  dueField.addEventListener('click', () => openDatePicker(dueField, {
    title: 'Срок', value: card.due_date,
    rangeStart: card.start_date, rangeEnd: card.due_date,
    onPick: (e) => {
      let s = card.start_date;
      if (s && e && s > e) s = e;
      commit(s, e);
    },
  }));

  sync();
  const section = h('div', { class: 'card-dates-section' },
    h('div', { class: 'card-dates-head' }, h('label', {}, 'Даты'), clear),
    h('div', { class: 'card-dates' },
      h('div', { class: 'field' }, h('span', { class: 'date-caption' }, 'Начало'), startField),
      h('span', { class: 'date-dash' }, '—'),
      h('div', { class: 'field' }, h('span', { class: 'date-caption' }, 'Срок'), dueField)));
  return { el: section, refresh: sync };
}

// ---------- gantt ----------

const GANTT_ZOOMS = [
  { id: 'day', name: 'Дни', width: 36, span: 2, pad: 7 },
  { id: 'week', name: 'Недели', width: 16, span: 6, pad: 21 },
  { id: 'month', name: 'Месяцы', width: 5, span: 13, pad: 60 },
];
let ganttZoom = (() => { try { return localStorage.getItem('tt_gantt_zoom') || 'day'; } catch { return 'day'; } })();
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];

function drawGantt(board) {
  const zoom = GANTT_ZOOMS.find((z) => z.id === ganttZoom) || GANTT_ZOOMS[0];
  const W = zoom.width;
  const LEFT = window.matchMedia('(max-width: 640px)').matches ? 150 : 260;
  const today = todayStr();
  const range = (c) => [c.start_date || c.due_date, c.due_date || c.start_date];

  // Visible range: all dated cards plus today, padded, and at least the screen width
  let min = today;
  let max = today;
  for (const col of board.columns) for (const c of col.cards) {
    if (!c.start_date && !c.due_date) continue;
    const [s, e] = range(c);
    if (s < min) min = s;
    if (e > max) max = e;
  }
  let first = addDays(min, -zoom.pad);
  if (zoom.id !== 'day') first = addDays(first, -weekdayMon0(first)); // start on a Monday
  const minDays = Math.ceil((window.innerWidth - LEFT) / W) + 7;
  const days = Math.max(diffDays(first, addDays(max, zoom.pad * 2)) + 1, minDays);
  const xOf = (day) => diffDays(first, day) * W;

  // ----- header -----
  const months = [];
  const dayCells = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(first, i);
    if (i === 0 || d.endsWith('-01')) {
      // Segment spans the whole month so its label can stick to the left edge while scrolling
      let len = 1;
      while (i + len < days && !addDays(d, len).endsWith('-01')) len++;
      months.push(h('div', { class: 'gantt-month', style: `left:${i * W}px;width:${len * W}px` },
        h('span', {}, zoom.id === 'month' ? `${MONTHS[+d.slice(5, 7) - 1].slice(0, 3)} ${d.slice(2, 4)}` : `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`)));
    }
    const wd = weekdayMon0(d);
    if (zoom.id === 'day' || (zoom.id === 'week' && wd === 0)) {
      dayCells.push(h('div', {
        class: `gantt-day${wd >= 5 && zoom.id === 'day' ? ' weekend' : ''}${d === today ? ' today' : ''}`,
        style: `left:${i * W}px;width:${zoom.id === 'day' ? W : W * 7}px`,
      }, String(+d.slice(8, 10))));
    }
  }
  const head = h('div', { class: 'gantt-head' },
    h('div', { class: 'gantt-corner' }, 'Задача'),
    h('div', { class: 'gantt-scale', style: `width:${days * W}px` },
      h('div', { class: 'gantt-months' }, months),
      h('div', { class: `gantt-days${zoom.id === 'month' ? ' hidden' : ''}` }, dayCells)));

  // Track background: day lines + weekend shading, aligned to the first day
  const weekendOffset = -weekdayMon0(first) * W;
  const trackStyle = `width:${days * W}px;--w:${W}px;--weekend-offset:${weekendOffset}px`;

  // ----- rows -----
  const rows = [];
  const undated = [];
  board.columns.forEach((col, ci) => {
    const dated = col.cards.filter((c) => c.start_date || c.due_date);
    col.cards.filter((c) => !c.start_date && !c.due_date).forEach((c) => undated.push({ card: c, col }));
    if (!dated.length) return;
    rows.push(h('div', { class: 'gantt-row group' },
      h('div', { class: 'gantt-label' },
        h('span', { class: 'column-title', 'data-accent': (col.id % 6) + 1 }, col.title),
        h('span', { class: 'gantt-count' }, dated.length)),
      h('div', { class: `gantt-track zoom-${zoom.id}`, style: trackStyle })));
    for (const card of dated) rows.push(ganttRow(card, col));
  });
  if (undated.length) {
    rows.push(h('div', { class: 'gantt-row group' },
      h('div', { class: 'gantt-label' }, h('span', { class: 'gantt-undated-title' }, 'Без дат'), h('span', { class: 'gantt-count' }, undated.length)),
      h('div', { class: `gantt-track zoom-${zoom.id}`, style: trackStyle },
        h('span', { class: 'gantt-hint' }, 'Нажмите на шкалу в строке задачи, чтобы назначить даты'))));
    for (const { card, col } of undated) rows.push(ganttRow(card, col));
  }

  function ganttRow(card, col) {
    const label = h('button', { class: 'gantt-label task-link', onclick: () => openCard(card.id), title: card.title },
      h('span', { class: 'gantt-title' }, card.done_at && icon('check'), card.title),
      h('span', { class: `gantt-dates ${dueStatus(card)}` }, dateRangeText(card) || col.title));
    const track = h('div', { class: `gantt-track zoom-${zoom.id}`, style: trackStyle });
    if (card.start_date || card.due_date) track.append(ganttBar(card));
    else {
      track.classList.add('placeable');
      track.addEventListener('click', async (e) => {
        const day = addDays(first, Math.floor((e.clientX - track.getBoundingClientRect().left) / W));
        await setDates(card, day, addDays(day, zoom.span));
      });
    }
    return h('div', { class: 'gantt-row' }, label, track);
  }

  function ganttBar(card) {
    const [s, e] = range(card);
    const label = cardLabels(card)[0];
    const bar = h('div', {
      class: `gantt-bar ${dueStatus(card)}`, tabindex: 0, title: `${card.title} · ${dateRangeText(card)}`,
      ...(label ? { 'data-label': label.color } : {}),
      style: `left:${xOf(s)}px;width:${(diffDays(s, e) + 1) * W}px`,
    },
    h('span', { class: 'gantt-handle start', 'aria-hidden': 'true' }),
    card.done_at && icon('check'),
    h('span', { class: 'gantt-bar-text' }, card.title),
    h('span', { class: 'gantt-handle end', 'aria-hidden': 'true' }));
    bar.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') openCard(card.id); });

    // Drag: middle moves the whole range, edges change start or end (whole days)
    bar.addEventListener('pointerdown', (down) => {
      if (down.button !== 0) return;
      down.preventDefault();
      const mode = down.target.classList.contains('start') ? 'start' : down.target.classList.contains('end') ? 'end' : 'move';
      const x0 = down.clientX;
      let delta = 0;
      let moved = false;
      bar.setPointerCapture(down.pointerId);
      bar.classList.add('dragging');
      const preview = () => {
        let ns = s; let ne = e;
        if (mode !== 'end') ns = addDays(s, delta);
        if (mode !== 'start') ne = addDays(e, delta);
        if (ns > ne) { if (mode === 'start') ns = ne; else ne = ns; }
        bar.style.left = `${xOf(ns)}px`;
        bar.style.width = `${(diffDays(ns, ne) + 1) * W}px`;
        bar.dataset.range = ns === ne ? fmtDay(ns) : `${fmtDay(ns)} – ${fmtDay(ne)}`;
        return [ns, ne];
      };
      const onMove = (ev) => {
        if (Math.abs(ev.clientX - x0) > 3) moved = true;
        const d = Math.round((ev.clientX - x0) / W);
        if (d !== delta) { delta = d; preview(); }
      };
      const onUp = async () => {
        bar.removeEventListener('pointermove', onMove);
        bar.removeEventListener('pointerup', onUp);
        bar.removeEventListener('pointercancel', onUp);
        bar.classList.remove('dragging');
        delete bar.dataset.range;
        if (!moved) return openCard(card.id);
        if (!delta) return;
        const [ns, ne] = preview();
        await setDates(card, ns, ne);
      };
      bar.addEventListener('pointermove', onMove);
      bar.addEventListener('pointerup', onUp);
      bar.addEventListener('pointercancel', onUp);
    });
    return bar;
  }

  async function setDates(card, s, e) {
    const prev = { start_date: card.start_date, due_date: card.due_date };
    Object.assign(card, { start_date: s, due_date: e });
    drawBoard();
    try {
      await api('PATCH', `/api/cards/${card.id}`, { start_date: s, due_date: e });
    } catch (err) {
      Object.assign(card, prev);
      drawBoard();
      fail(err);
    }
  }

  const todayLine = h('div', { class: 'gantt-today', style: `left:${LEFT + xOf(today) + W / 2}px` });
  const grid = h('div', { class: 'gantt-grid', style: `width:${LEFT + days * W}px;--left:${LEFT}px` },
    head, rows, todayLine);
  const scroller = h('div', { class: 'gantt' }, grid);

  const hasCards = board.columns.some((c) => c.cards.length);
  const body = hasCards ? scroller : h('div', { class: 'empty-state' }, 'На доске пока нет карточек. Добавьте их в режиме «Доска».');

  const zoomSwitch = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'Масштаб' },
    GANTT_ZOOMS.map((z) => h('button', {
      class: 'segment', role: 'radio', 'aria-checked': String(z.id === zoom.id),
      onclick: () => {
        if (z.id === zoom.id) return;
        ganttZoom = z.id;
        try { localStorage.setItem('tt_gantt_zoom', z.id); } catch {}
        boardUi.ganttScrollToToday = true;
        drawBoard();
      },
    }, z.name)));
  const todayBtn = h('button', {
    class: 'btn btn-secondary btn-sm',
    onclick: () => scroller.scrollTo({ left: Math.max(0, xOf(today) - (scroller.clientWidth - LEFT) / 3), behavior: 'smooth' }),
  }, 'Сегодня');

  const wrap = h('div', { class: 'gantt-wrap' },
    h('div', { class: 'gantt-toolbar' }, zoomSwitch, todayBtn), body);

  // Keep the scroll position across redraws; first open (or zoom change) centres on today
  requestAnimationFrame(() => {
    if (boardUi.ganttScrollToToday || boardUi.ganttScroll === undefined) {
      scroller.scrollLeft = Math.max(0, xOf(today) - (scroller.clientWidth - LEFT) / 3);
      boardUi.ganttScrollToToday = false;
    } else {
      scroller.scrollLeft = boardUi.ganttScroll.left;
      scroller.scrollTop = boardUi.ganttScroll.top;
    }
    scroller.addEventListener('scroll', () => { boardUi.ganttScroll = { left: scroller.scrollLeft, top: scroller.scrollTop }; });
  });
  return wrap;
}

// ---------- column reordering ----------

async function moveColumn(col, index) {
  const board = boardUi.board;
  const from = board.columns.indexOf(col);
  index = Math.max(0, Math.min(board.columns.length - 1, index));
  if (from === index) return;
  board.columns.splice(from, 1);
  board.columns.splice(index, 0, col);
  drawBoard();
  try {
    await api('POST', `/api/columns/${col.id}/move`, { index });
  } catch (err) {
    fail(err);
    reloadBoard();
  }
}

// Drag a column by its header (mouse: move 5px; touch: long-press)
function enableColumnDrag(section, head, col) {
  head.addEventListener('pointerdown', (down) => {
    if (down.button !== 0 || down.target.closest('button, a, input, textarea')) return;
    const isTouch = down.pointerType !== 'mouse';
    const startX = down.clientX;
    const startY = down.clientY;
    let dragging = false;
    let ghost;
    let offsetX;
    let offsetY;
    let longPress;
    let autoScroll;
    let lastX;

    const container = section.parentElement;

    const begin = () => {
      dragging = true;
      const r = section.getBoundingClientRect();
      offsetX = startX - r.left;
      offsetY = startY - r.top;
      ghost = section.cloneNode(true);
      ghost.classList.add('column-ghost');
      Object.assign(ghost.style, { width: `${r.width}px`, height: `${r.height}px`, left: `${r.left}px`, top: `${r.top}px` });
      section.classList.add('column-placeholder');
      section.style.height = `${r.height}px`;
      document.body.append(ghost);
      document.body.classList.add('dragging');
      if (isTouch && navigator.vibrate) navigator.vibrate(10);
      autoScroll = setInterval(() => {
        if (lastX === undefined) return;
        const r2 = container.getBoundingClientRect();
        if (lastX < r2.left + 60) container.scrollLeft -= 14;
        else if (lastX > r2.right - 60) container.scrollLeft += 14;
      }, 16);
    };

    const place = (x, y) => {
      ghost.style.left = `${x - offsetX}px`;
      ghost.style.top = `${y - offsetY}px`;
      const others = [...container.querySelectorAll('.column:not(.column-placeholder)')];
      const before = others.find((c) => {
        const r = c.getBoundingClientRect();
        return x < r.left + r.width / 2;
      });
      const target = before || container.querySelector('.column-new');
      if (section.nextElementSibling !== target) container.insertBefore(section, target);
    };

    const onMove = (e) => {
      lastX = e.clientX;
      if (!dragging) {
        const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
        if (isTouch) { if (dist > 8) cleanup(); return; }
        if (dist < 5) return;
        begin();
      }
      e.preventDefault();
      place(e.clientX, e.clientY);
    };

    const swallowClick = (e) => { e.stopPropagation(); e.preventDefault(); };

    const onUp = () => {
      const was = dragging;
      cleanup();
      if (!was) return;
      // The pointer was released over the header: don't let that click start renaming
      window.addEventListener('click', swallowClick, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallowClick, { capture: true }), 0);
      section.classList.remove('column-placeholder');
      section.style.height = '';
      const index = [...container.querySelectorAll('.column')].indexOf(section);
      if (index === boardUi.board.columns.indexOf(col)) return drawBoard();
      moveColumn(col, index);
    };

    const onCancel = () => {
      const was = dragging;
      cleanup();
      if (was) drawBoard();
    };
    const preventTouchScroll = (e) => { if (dragging) e.preventDefault(); };
    const preventCtx = (e) => e.preventDefault();

    function cleanup() {
      clearTimeout(longPress);
      clearInterval(autoScroll);
      ghost?.remove();
      document.body.classList.remove('dragging');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      document.removeEventListener('touchmove', preventTouchScroll);
      head.removeEventListener('contextmenu', preventCtx);
      dragging = false;
    }

    if (isTouch) {
      longPress = setTimeout(() => { begin(); place(startX, startY); }, 300);
      head.addEventListener('contextmenu', preventCtx);
    }
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    document.addEventListener('touchmove', preventTouchScroll, { passive: false });
  });
}

// ---------- drag and drop (pointer events: works with mouse and touch) ----------

function enableDrag(el, card) {
  el.addEventListener('pointerdown', (down) => {
    if (down.button !== 0 || down.target.closest('button, a, input, textarea, .task-labels')) return;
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

// ---------- markdown ----------

if (window.DOMPurify) {
  window.DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
}

function renderMarkdown(src) {
  if (!window.marked || !window.DOMPurify) return h('div', { class: 'markdown plain' }, src);
  const html = window.marked.parse(src, { gfm: true, breaks: true, async: false });
  const el = h('div', { class: 'markdown' });
  el.innerHTML = window.DOMPurify.sanitize(html, { ADD_ATTR: ['target'] });
  return el;
}

const TASK_RE = /^(\s*(?:[-*+]|\d+[.)])\s+)\[([ xX])\]/;

// Task-list lines outside fenced code blocks, in the order marked renders them
function taskLines(src) {
  const lines = src.split('\n');
  const found = [];
  let fence = false;
  lines.forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    else if (!fence && TASK_RE.test(line)) found.push(i);
  });
  return { lines, found };
}

function taskProgress(src) {
  if (!src) return null;
  const { lines, found } = taskLines(src);
  if (!found.length) return null;
  const done = found.filter((i) => /\[[xX]\]/.test(lines[i].match(TASK_RE)[0])).length;
  return { done, total: found.length };
}

function toggleTask(src, index) {
  const { lines, found } = taskLines(src);
  const i = found[index];
  if (i === undefined) return src;
  lines[i] = lines[i].replace(TASK_RE, (m, pre, mark) => `${pre}[${mark === ' ' ? 'x' : ' '}]`);
  return lines.join('\n');
}

// Insert text into a textarea keeping the browser's undo history where possible
function insertText(ta, text, selStart, selEnd) {
  ta.focus();
  const start = ta.selectionStart;
  if (!document.execCommand('insertText', false, text)) ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
  // Set the caret explicitly: Chrome misplaces it after inserting next to a trailing newline
  if (selStart !== undefined) ta.setSelectionRange(selStart, selEnd ?? selStart);
  else ta.setSelectionRange(start + text.length, start + text.length);
  ta.dispatchEvent(new Event('input'));
}

const mdActions = {
  wrap(ta, before, after = before, placeholder = 'текст') {
    const { selectionStart: s, selectionEnd: e, value } = ta;
    const sel = value.slice(s, e) || placeholder;
    insertText(ta, before + sel + after, s + before.length, s + before.length + sel.length);
  },
  lines(ta, makePrefix, matcher) {
    const { value } = ta;
    const start = value.lastIndexOf('\n', ta.selectionStart - 1) + 1;
    let end = value.indexOf('\n', ta.selectionEnd);
    if (end === -1) end = value.length;
    ta.setSelectionRange(start, end);
    const lines = value.slice(start, end).split('\n');
    const all = lines.every((l) => matcher.test(l));
    const out = lines.map((l, i) => (all ? l.replace(matcher, '') : makePrefix(i) + l.replace(/^(\s*)([-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+|>\s?|#{1,6}\s+)/, '$1'))).join('\n');
    insertText(ta, out, start, start + out.length);
  },
  link(ta) {
    const { selectionStart: s, selectionEnd: e, value } = ta;
    const sel = value.slice(s, e) || 'ссылка';
    const text = `[${sel}](https://)`;
    const urlStart = s + sel.length + 3;
    insertText(ta, text, urlStart, urlStart + 8);
  },
  code(ta) {
    const { selectionStart: s, selectionEnd: e, value } = ta;
    const sel = value.slice(s, e);
    if (sel.includes('\n')) insertText(ta, `\n\`\`\`\n${sel}\n\`\`\`\n`, s + 5, s + 5 + sel.length);
    else mdActions.wrap(ta, '`', '`', 'код');
  },
};

const MD_TOOLS = [
  { icon: 'bold', title: 'Жирный (⌘B)', run: (ta) => mdActions.wrap(ta, '**') },
  { icon: 'italic', title: 'Курсив (⌘I)', run: (ta) => mdActions.wrap(ta, '_') },
  { icon: 'strike', title: 'Зачёркнутый', run: (ta) => mdActions.wrap(ta, '~~') },
  { icon: 'heading', title: 'Заголовок', run: (ta) => mdActions.lines(ta, () => '### ', /^#{1,6}\s+/) },
  null,
  { icon: 'list', title: 'Список', run: (ta) => mdActions.lines(ta, () => '- ', /^\s*[-*+]\s+(?!\[[ xX]\])/) },
  { icon: 'listOrdered', title: 'Нумерованный список', run: (ta) => mdActions.lines(ta, (i) => `${i + 1}. `, /^\s*\d+[.)]\s+/) },
  { icon: 'checklist', title: 'Чек-лист', run: (ta) => mdActions.lines(ta, () => '- [ ] ', /^\s*[-*+]\s+\[[ xX]\]\s+/) },
  { icon: 'quote', title: 'Цитата', run: (ta) => mdActions.lines(ta, () => '> ', /^>\s?/) },
  null,
  { icon: 'code', title: 'Код', run: (ta) => mdActions.code(ta) },
  { icon: 'link', title: 'Ссылка (⌘K)', run: (ta) => mdActions.link(ta) },
];

// Enter inside a list continues it; Enter on an empty item ends the list
function continueList(ta, e) {
  const { selectionStart: s, selectionEnd: end, value } = ta;
  if (s !== end) return;
  const lineStart = value.lastIndexOf('\n', s - 1) + 1;
  const line = value.slice(lineStart, s);
  const m = line.match(/^(\s*)([-*+]\s+\[[ xX]\]\s+|[-*+]\s+|(\d+)([.)])\s+|>\s?)/);
  if (!m) return;
  e.preventDefault();
  if (line.trim() === m[0].trim()) {
    // Leave a blank line so the next paragraph isn't glued to the last list item
    ta.setSelectionRange(lineStart, s);
    insertText(ta, '\n');
    return;
  }
  let marker = m[2];
  if (m[3]) marker = `${Number(m[3]) + 1}${m[4]} `;
  else if (/\[[ xX]\]/.test(marker)) marker = marker.replace(/\[[xX]\]/, '[ ]');
  insertText(ta, `\n${m[1]}${marker}`);
}

/**
 * Description block: rendered markdown with clickable checklists; click to edit.
 * onSave(text) persists and resolves when done.
 */
function descriptionEditor(getValue, onSave) {
  const wrap = h('div', { class: 'desc' });
  let editing = false;
  let draft = null;

  const view = () => {
    editing = false;
    const value = getValue();
    const editBtn = h('button', { class: 'btn btn-ghost btn-sm', onclick: () => edit() }, icon('pencil'), 'Изменить');
    if (!value) {
      wrap.replaceChildren(
        h('div', { class: 'desc-head' }, h('label', {}, 'Описание')),
        h('button', { class: 'desc-empty', onclick: () => edit() },
          'Добавьте описание…', h('span', {}, 'Поддерживается Markdown')));
      return;
    }
    const rendered = renderMarkdown(value);
    rendered.querySelectorAll('input[type="checkbox"]').forEach((box, i) => {
      box.disabled = false;
      box.addEventListener('click', (e) => e.stopPropagation());
      box.addEventListener('change', async () => {
        try { await onSave(toggleTask(getValue(), i)); } catch (err) { fail(err); }
        view();
      });
    });
    rendered.addEventListener('click', (e) => {
      if (e.target.closest('a, input') || window.getSelection()?.toString()) return;
      edit();
    });
    rendered.title = 'Нажмите, чтобы редактировать';
    wrap.replaceChildren(h('div', { class: 'desc-head' }, h('label', {}, 'Описание'), editBtn), rendered);
  };

  const edit = () => {
    editing = true;
    const ta = autosize(h('textarea', {
      class: 'textarea card-desc', maxlength: 10000, value: draft ?? getValue(),
      placeholder: 'Опишите задачу. **жирный**, _курсив_, - [ ] чек-лист, [ссылка](https://…)',
    }));
    ta.addEventListener('input', () => { draft = ta.value; });
    const preview = h('div', { class: 'desc-preview', hidden: true });
    const previewBtn = h('button', {
      class: 'md-tool md-preview-toggle', type: 'button', title: 'Предпросмотр', 'aria-pressed': 'false',
      onclick: () => {
        const on = preview.hidden;
        preview.hidden = !on;
        ta.hidden = on;
        previewBtn.setAttribute('aria-pressed', String(on));
        toolbar.classList.toggle('previewing', on);
        if (on) preview.replaceChildren(ta.value.trim() ? renderMarkdown(ta.value) : h('p', { class: 'muted' }, 'Нечего показать'));
        else ta.focus();
      },
    }, icon('eye'));
    const toolbar = h('div', { class: 'md-toolbar', role: 'toolbar', 'aria-label': 'Форматирование' },
      MD_TOOLS.map((t) => (t
        ? h('button', { class: 'md-tool', type: 'button', title: t.title, 'aria-label': t.title, onmousedown: (e) => e.preventDefault(), onclick: () => t.run(ta) }, icon(t.icon))
        : h('span', { class: 'md-sep' }))),
      h('span', { class: 'spacer' }),
      previewBtn);

    const saveBtn = h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => commit() }, 'Сохранить');
    const commit = async () => {
      saveBtn.disabled = true;
      try {
        await onSave(ta.value.trim());
        draft = null;
        view();
      } catch (err) { fail(err); saveBtn.disabled = false; }
    };
    const cancel = () => { draft = null; view(); };

    ta.addEventListener('keydown', (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === 'Enter') { e.preventDefault(); commit(); }
      else if (mod && e.key.toLowerCase() === 'b') { e.preventDefault(); mdActions.wrap(ta, '**'); }
      else if (mod && e.key.toLowerCase() === 'i') { e.preventDefault(); mdActions.wrap(ta, '_'); }
      else if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); mdActions.link(ta); }
      else if (e.key === 'Escape') { e.stopPropagation(); cancel(); }
      else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) continueList(ta, e);
    });

    wrap.replaceChildren(
      h('div', { class: 'desc-head' }, h('label', {}, 'Описание')),
      h('div', { class: 'md-editor' }, toolbar, ta, preview),
      h('div', { class: 'desc-actions' },
        saveBtn,
        h('button', { class: 'btn btn-secondary btn-sm', type: 'button', onclick: cancel }, 'Отмена'),
        h('span', { class: 'desc-hint' }, 'Markdown · ⌘↵ — сохранить')));
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  };

  view();
  return {
    el: wrap,
    // Unsaved text when the modal closes mid-edit (null if nothing to save)
    pending: () => (editing && draft !== null ? draft.trim() : null),
  };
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
  const saveFields = async (fields) => {
    if (Object.entries(fields).every(([k, v]) => card[k] === v)) return;
    replaceCard(await api('PATCH', `/api/cards/${card.id}`, fields));
  };
  const saveTitle = async () => {
    const title = titleInput.value.trim();
    if (!title) { titleInput.value = card.title; return; }
    try { await saveFields({ title }); } catch (err) { fail(err); }
  };
  const dates = cardDatesSection(card, async (fields) => { await saveFields(fields); dirty = true; });
  const desc = descriptionEditor(() => card.description, (description) => saveFields({ description }));
  titleInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); titleInput.blur(); } });
  titleInput.addEventListener('blur', saveTitle);

  drawCover();
  drawDropzone();

  const m = openModal([
    coverSlot,
    h('div', { class: 'modal-body' },
      h('div', { class: 'modal-head' },
        h('div', {}, titleInput, h('div', { class: 'muted', style: { marginTop: '2px' } }, `в столбце «${col.title}» · создана ${formatDate(card.created_at)}`),
          h('div', { class: 'done-row' }, doneButton(card, () => dates.refresh()))),
        h('button', { class: 'icon-btn', 'aria-label': 'Закрыть', onclick: () => m.close() }, icon('x'))),
      cardLabelsSection(card, () => { dirty = true; drawBoard(); }),
      dates.el,
      dropSlot,
      desc.el,
      h('div', { class: 'modal-actions-row' },
        h('button', {
          class: 'btn btn-secondary btn-sm', onclick: async () => {
            try {
              await api('POST', `/api/cards/${card.id}/archive`);
              col.cards = col.cards.filter((k) => k.id !== card.id);
              m.close();
              drawBoard();
              toast('Карточка перемещена в архив');
            } catch (err) { fail(err); }
          },
        }, icon('archive'), 'В архив'),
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
      await saveTitle();
      const pending = desc.pending();
      if (pending !== null) {
        try { await saveFields({ description: pending }); } catch (err) { fail(err); }
      }
      if (dirty) drawBoard();
    },
  });
}

// ---------- settings ----------

function renderSettings() {
  document.title = 'Настройки — Task Tracker';

  const themeSection = h('section', { class: 'card' });
  const saveAppearance = async (patch) => {
    const previous = { theme: state.user.theme, mode: state.user.mode };
    Object.assign(state.user, patch);
    applyTheme(state.user.theme, state.user.mode);
    document.querySelectorAll('.topbar-actions [aria-label="Режим оформления"]').forEach((b) => b.replaceWith(modeButton()));
    drawThemes();
    try {
      await api('PUT', '/api/me/theme', patch);
    } catch (err) {
      Object.assign(state.user, previous);
      applyTheme(previous.theme, previous.mode);
      drawThemes();
      fail(err);
    }
  };

  const drawThemes = () => {
    const current = state.user.theme || 'paper';
    const mode = state.user.mode || 'system';
    const modeSwitch = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'Светлая или тёмная тема' },
      MODES.map((m) => h('button', {
        class: 'segment', role: 'radio', 'aria-checked': String(m.id === mode),
        onclick: () => { if (m.id !== mode) saveAppearance({ mode: m.id }); },
      }, icon(MODE_ICONS[m.id]), m.name)));
    themeSection.replaceChildren(
      h('div', { class: 'section-head' },
        h('div', {}, h('h2', { class: 'subheading' }, 'Оформление'), h('p', {}, 'Тема и режим применяются ко всему трекеру и сохраняются в вашем профиле.'))),
      h('div', { class: 'section-body' },
        h('div', { class: 'mode-row' },
          h('span', { class: 'mode-label' }, 'Режим'),
          modeSwitch),
        h('div', { class: 'theme-options', role: 'radiogroup', 'aria-label': 'Тема оформления' },
          THEMES.map((t) => h('button', {
            class: 'theme-option', role: 'radio', 'aria-checked': String(t.id === current),
            onclick: () => { if (t.id !== current) saveAppearance({ theme: t.id }); },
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
      h('div', { class: 'settings-layout' },
        h('div', { class: 'settings' },
          themeSection,
          passkeySection,
          h('section', { class: 'card' },
            h('div', { class: 'section-head' }, h('div', {}, h('h2', { class: 'subheading' }, 'Пароль'))),
            h('div', { class: 'section-body' }, pwForm))),
        h('aside', { class: 'settings settings-side' },
          updatesSection(),
          backupsSection()))));
}

// ---------- backups ----------

const BACKUP_TYPES = {
  auto: 'Авто', manual: 'Вручную', 'pre-restore': 'До восстановления', upload: 'Загружена',
};

function formatDateTime(ts) {
  return new Date(ts * 1000).toLocaleString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} КБ`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} МБ`;
  return `${(bytes / 1024 ** 3).toFixed(2)} ГБ`;
}

const statsLine = (s) => [
  plural(s.boards, 'доска', 'доски', 'досок'),
  plural(s.cards, 'карточка', 'карточки', 'карточек'),
  plural(s.images, 'изображение', 'изображения', 'изображений'),
].join(' · ');

function backupsSection() {
  const section = h('section', { class: 'card' });
  const listSlot = h('div', { class: 'backup-list-slot' }, h('p', { class: 'muted', style: { margin: 0 } }, 'Загрузка…'));
  const autoSlot = h('div');
  let data = null;

  const createBtn = h('button', { class: 'btn btn-secondary btn-sm', onclick: create }, icon('plus'), 'Создать копию');
  const uploadBtn = h('button', { class: 'btn btn-outline btn-sm', onclick: uploadDump }, icon('upload'), 'Загрузить дамп');

  section.append(
    h('div', { class: 'section-head' },
      h('div', {},
        h('h2', { class: 'subheading' }, 'Резервные копии'),
        h('p', {}, 'Доски, карточки, изображения, пользователи и passkey в одном архиве .tar.gz.'))),
    h('div', { class: 'section-body' },
      autoSlot,
      h('div', { class: 'update-actions' }, createBtn, uploadBtn),
      listSlot));

  async function load() {
    try {
      data = await api('GET', '/api/backups');
      drawAuto();
      drawList();
    } catch (err) { fail(err); }
  }

  function drawAuto() {
    const { auto, keep } = data.settings;
    const toggle = h('input', {
      type: 'checkbox', class: 'switch', checked: auto, 'aria-label': 'Ежедневные автоматические копии',
      onchange: () => saveSettings({ auto: toggle.checked }),
    });
    const select = h('select', {
      class: 'input keep-select', 'aria-label': 'Сколько автоматических копий хранить', disabled: !auto,
      onchange: () => saveSettings({ keep: Number(select.value) }),
    }, [3, 7, 14, 30].concat([3, 7, 14, 30].includes(keep) ? [] : [keep]).sort((a, b) => a - b)
      .map((n) => h('option', { value: n, selected: n === keep }, plural(n, 'копию', 'копии', 'копий'))));
    autoSlot.replaceChildren(h('div', { class: 'backup-auto' },
      h('label', { class: 'switch-row' }, toggle, h('span', {}, 'Каждый день автоматически')),
      h('div', { class: 'keep-row' }, h('span', { class: 'muted' }, 'хранить'), select)));
  }

  async function saveSettings(patch) {
    try {
      data.settings = await api('PUT', '/api/backups/settings', patch);
      drawAuto();
      if (patch.keep) load();
    } catch (err) { fail(err); drawAuto(); }
  }

  function drawList() {
    if (!data.backups.length) {
      listSlot.replaceChildren(h('p', { class: 'muted', style: { margin: 0 } }, 'Копий пока нет.'));
      return;
    }
    listSlot.replaceChildren(h('ul', { class: 'backup-list' }, data.backups.map((b) => h('li', {},
      h('div', { class: 'backup-text' },
        h('strong', {}, formatDateTime(b.createdAt)),
        h('span', {}, h('span', { class: `badge backup-type ${b.type}` }, BACKUP_TYPES[b.type] || b.type), formatSize(b.size))),
      h('div', { class: 'backup-actions' },
        h('a', { class: 'icon-btn', href: `/api/backups/${encodeURIComponent(b.name)}/download`, download: b.name, title: 'Скачать', 'aria-label': 'Скачать' }, icon('download')),
        h('button', { class: 'icon-btn', title: 'Восстановить', 'aria-label': 'Восстановить', onclick: () => restore(b) }, icon('restore')),
        h('button', { class: 'icon-btn danger', title: 'Удалить', 'aria-label': 'Удалить', onclick: () => remove(b) }, icon('trash')))))));
  }

  async function withBusy(btn, label, fn) {
    const original = [...btn.childNodes];
    btn.disabled = true;
    btn.replaceChildren(h('span', { class: 'spinner' }), label);
    try { return await fn(); } finally {
      btn.disabled = false;
      btn.replaceChildren(...original);
    }
  }

  async function create() {
    await withBusy(createBtn, 'Создаю…', async () => {
      try {
        await api('POST', '/api/backups');
        toast('Резервная копия создана');
        await load();
      } catch (err) { fail(err); }
    });
  }

  async function remove(b) {
    const ok = await confirmDialog({ title: 'Удалить резервную копию?', message: `Копия от ${formatDateTime(b.createdAt)} будет удалена с сервера.` });
    if (!ok) return;
    try {
      await api('DELETE', `/api/backups/${encodeURIComponent(b.name)}`);
      await load();
    } catch (err) { fail(err); }
  }

  async function restore(b, details) {
    const ok = await confirmDialog({
      title: 'Восстановить из копии?',
      message: `Все текущие доски, карточки, изображения и пользователи будут заменены данными из копии от ${formatDateTime(b.backupCreatedAt ? Date.parse(b.backupCreatedAt) / 1000 : b.createdAt)}${details ? ` (${statsLine(details)})` : ''}. Перед этим автоматически сохранится копия текущего состояния. Возможно, потребуется войти заново.`,
      confirmLabel: 'Восстановить',
    });
    if (!ok) return;
    const overlay = h('div', { class: 'modal-backdrop busy-overlay' },
      h('div', { class: 'card busy-card' }, h('span', { class: 'spinner' }), 'Восстанавливаю данные…'));
    document.body.append(overlay);
    try {
      const res = await api('POST', `/api/backups/${encodeURIComponent(b.name)}/restore`);
      toast(`Восстановлено: ${plural(res.stats.boards, 'доска', 'доски', 'досок')}, ${plural(res.stats.cards, 'карточка', 'карточки', 'карточек')}`);
      setTimeout(() => location.reload(), 1200);
    } catch (err) {
      overlay.remove();
      fail(err);
    }
  }

  function uploadDump() {
    const input = h('input', { type: 'file', accept: '.tar.gz,.tgz,application/gzip,application/x-gzip' });
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      if (data && file.size > data.maxUploadMb * 1024 * 1024) return fail(new Error(`Файл больше ${data.maxUploadMb} МБ`));
      const fd = new FormData();
      fd.append('file', file);
      await withBusy(uploadBtn, 'Загружаю…', async () => {
        try {
          const item = await api('POST', '/api/backups/upload', fd);
          await load();
          toast('Дамп загружен и проверен');
          restore(item, item.stats);
        } catch (err) { fail(err); }
      });
    });
    input.click();
  }

  load();
  return section;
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

  // Starts right away, no confirmation: the progress view explains what happens
  async function startUpdate(e) {
    const btn = e?.currentTarget;
    if (btn) btn.disabled = true;
    try {
      await api('POST', '/api/system/update');
      showProgress('pending');
    } catch (err) {
      if (btn) btn.disabled = false;
      fail(err);
    }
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
