import { escapeHtml as esc, renderMarkdown, renderPlainText, codeBlockHtml } from './markdown.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const attr = (v) => esc(v ?? '');
const enc = (v) => encodeURIComponent(v ?? '');

const svg = (body, size = 16, stroke = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const ICONS = {
  logo: svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8"/><path d="M8 13h5"/>', 19, 2.1),
  folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', 15),
  search: svg('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 15),
  x: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 14),
  chevronRight: svg('<polyline points="9 6 15 12 9 18"/>', 14, 2.2),
  arrowLeft: svg('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 6 5 12 11 18"/>', 14),
  arrowUp: svg('<line x1="12" y1="19" x2="12" y2="5"/><polyline points="6 11 12 5 18 11"/>', 17),
  check: svg('<polyline points="5 12.5 10 17.5 19 7"/>', 14, 2.4),
  alert: svg('<path d="M12 3 2.5 20h19z"/><line x1="12" y1="9" x2="12" y2="14"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>', 14),
  external: svg('<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', 13),
  terminal: svg('<polyline points="5 7 10 12 5 17"/><line x1="12" y1="17" x2="19" y2="17"/>', 15),
  eye: svg('<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>', 15),
  filePlus: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/><line x1="12" y1="12" x2="12" y2="17"/><line x1="9.5" y1="14.5" x2="14.5" y2="14.5"/>', 15),
  filePen: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/><path d="m9.5 15.5 4.8-4.8 1.7 1.7-4.8 4.8-2 .3z"/>', 15),
  fileText: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/>', 15),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>', 15),
  sparkles: svg('<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>', 15),
  message: svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', 15),
  layers: svg('<polygon points="12 3 3 8 12 13 21 8 12 3"/><polyline points="3 12.5 12 17.5 21 12.5"/><polyline points="3 16.5 12 21.5 21 16.5"/>', 15),
  clock: svg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>', 14),
  dollar: svg('<line x1="12" y1="3" x2="12" y2="21"/><path d="M17 6.5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>', 14),
  gitBranch: svg('<circle cx="6" cy="5" r="2.2"/><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="8" r="2.2"/><path d="M6 7.2v9.6"/><path d="M18 10.2c0 4-6 3.8-11.9 6.6"/>', 14),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 15),
  moon: svg('<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/>', 15),
  refresh: svg('<polyline points="21 4 21 9 16 9"/><path d="M20.5 14a8.5 8.5 0 1 1-2-8.8L21 9"/>', 14),
  wrench: svg('<path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3z"/>', 14),
  chevronsDown: svg('<polyline points="7 8 12 13 17 8"/><polyline points="7 14 12 19 17 14"/>', 14),
  chevronsUp: svg('<polyline points="7 10 12 5 17 10"/><polyline points="7 16 12 11 17 16"/>', 14),
  brain: svg('<path d="M9.5 4a3 3 0 0 0-3 3 3 3 0 0 0-1.5 5.5A3 3 0 0 0 8 18a3 3 0 0 0 4 2V4.5A2 2 0 0 0 9.5 4z"/><path d="M14.5 4a3 3 0 0 1 3 3 3 3 0 0 1 1.5 5.5A3 3 0 0 1 16 18a3 3 0 0 1-4 2"/>', 15),
  fileCode: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/><polyline points="10 12 8 14.5 10 17"/><polyline points="14 12 16 14.5 14 17"/>', 14),
  listTree: svg('<rect x="9" y="3" width="12" height="5" rx="1"/><rect x="3" y="15" width="8" height="5" rx="1"/><path d="M15 8v4a2 2 0 0 1-2 2H7v1"/>', 15),
  question: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 4 2c-.8.6-1.5 1-1.5 2"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>', 15),
  artifact: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="9" x2="9" y2="20"/>', 15),
  image: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L6 20"/>', 14),
  upload: svg('<path d="M12 16V4"/><polyline points="7 9 12 4 17 9"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>', 15),
  download: svg('<path d="M12 4v12"/><polyline points="7 11 12 16 17 11"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>', 15),
  checkSquare: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><polyline points="8 12.5 11 15.5 16.5 8.5"/>', 14),
};

const TOOL_ICONS = {
  Bash: 'terminal',
  Read: 'eye',
  Write: 'filePlus',
  Edit: 'filePen',
  AskUserQuestion: 'question',
  ExitPlanMode: 'listTree',
  WebFetch: 'globe',
  WebSearch: 'search',
  Skill: 'sparkles',
  ToolSearch: 'wrench',
  DesignSync: 'layers',
  Artifact: 'artifact',
};

const SESSION_CACHE_MAX = 4;

const state = {
  roots: [],
  defaultRoot: null,
  currentRoot: null,
  rootData: new Map(),
  sessionCache: new Map(),
  session: null,
  toolItems: new Map(),
  route: { name: 'boot' },
  routeName: null,
  routeSeq: 0,
  filter: '',
  theme: 'dark',
  exportDialog: null,
  selection: { rootId: null, ids: new Set() },
};

const els = {};

/* ---------- formatting ---------- */

const nf = new Intl.NumberFormat('ru-RU');
const dtfTime = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

function toDate(value) {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function fmtNum(n) {
  return nf.format(Number(n) || 0);
}

function fmtCost(n) {
  if (n == null || Number.isNaN(Number(n))) return '';
  const v = Number(n);
  if (v === 0) return '$0';
  const abs = Math.abs(v);
  if (abs >= 100) return '$' + v.toFixed(0);
  if (abs >= 1) return '$' + v.toFixed(2);
  return '$' + v.toFixed(3);
}

function fmtBytes(n) {
  const v = Number(n) || 0;
  if (v < 1024) return `${v} Б`;
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1).replace('.', ',')} КБ`;
  return `${(v / (1024 * 1024)).toFixed(1).replace('.', ',')} МБ`;
}

function plural(n, one, few, many) {
  const a = Math.abs(Number(n) || 0) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

function fmtTime(value) {
  const d = toDate(value);
  return d ? dtfTime.format(d) : '';
}

function fmtDayShort(value) {
  const d = toDate(value);
  if (!d) return '';
  const now = new Date();
  const opts = d.getFullYear() === now.getFullYear()
    ? { day: 'numeric', month: 'short' }
    : { day: 'numeric', month: 'short', year: 'numeric' };
  return new Intl.DateTimeFormat('ru-RU', opts).format(d);
}

function fmtDayLong(value) {
  const d = toDate(value);
  if (!d) return '';
  const now = new Date();
  const opts = d.getFullYear() === now.getFullYear()
    ? { day: 'numeric', month: 'long' }
    : { day: 'numeric', month: 'long', year: 'numeric' };
  return new Intl.DateTimeFormat('ru-RU', opts).format(d).replace(/\s*г\.$/, '');
}

function fmtDateTime(value) {
  const d = toDate(value);
  if (!d) return '';
  return `${fmtDayShort(d)}, ${dtfTime.format(d)}`;
}

function fmtRange(start, end) {
  const a = toDate(start);
  const b = toDate(end);
  if (!a) return '';
  if (!b) return fmtDateTime(a);
  if (a.toDateString() === b.toDateString()) {
    return `${fmtDayLong(a)}, ${dtfTime.format(a)} – ${dtfTime.format(b)}`;
  }
  return `${fmtDateTime(a)} — ${fmtDateTime(b)}`;
}

function fmtDayRange(start, end) {
  const a = toDate(start);
  const b = toDate(end);
  if (!a) return '';
  if (!b || a.toDateString() === b.toDateString()) return fmtDayLong(a);
  return `${fmtDayShort(a)} — ${fmtDayShort(b)}`;
}

function dayKey(value) {
  const d = toDate(value);
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function firstMatch(text, re) {
  const m = String(text || '').match(re);
  return m ? m[1] : '';
}

function shortPath(p, keep = 3) {
  const s = String(p || '');
  if (!s) return '';
  const parts = s.split('/').filter(Boolean);
  if (parts.length <= keep) return s;
  return '…/' + parts.slice(-keep).join('/');
}

function truncateText(text, max = 120) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
}

function previewText(content) {
  return truncateText(
    String(content || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#*`>_~\-\[\]()|]/g, ' ')
      .replace(/\s+/g, ' '),
    220,
  );
}

/* ---------- api ---------- */

async function api(path, opts) {
  const res = await fetch(path, opts);
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data && data.error) message = data.error;
    } catch {}
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

/* ---------- toast / lightbox / theme / sidebar ---------- */

let toastTimer = null;
function toast(message) {
  if (!els.toast) return;
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2300);
}

function openLightbox(src, caption) {
  els.lightboxImg.src = src;
  els.lightboxImg.alt = caption || '';
  els.lightboxCaption.textContent = caption || '';
  els.lightbox.hidden = false;
}

function closeLightbox() {
  if (els.lightbox && !els.lightbox.hidden) {
    els.lightbox.hidden = true;
    els.lightboxImg.removeAttribute('src');
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem('sv-theme');
  } catch {}
  if (saved === 'light' || saved === 'dark') state.theme = saved;
  else state.theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  applyTheme();
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  const dark = state.theme === 'dark';
  $$('[data-theme-icon]').forEach((el) => {
    el.innerHTML = dark ? ICONS.sun : ICONS.moon;
  });
  $$('[data-theme-label]').forEach((el) => {
    el.textContent = dark ? 'Светлая тема' : 'Тёмная тема';
  });
  $$('[data-action="toggle-theme"]').forEach((el) => {
    el.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
    el.title = dark ? 'Светлая тема' : 'Тёмная тема';
  });
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('sv-theme', state.theme);
  } catch {}
  applyTheme();
}

function openMobileSidebar() {
  els.sidebar.classList.add('open');
  els.backdrop.classList.add('show');
}

function closeMobileSidebar() {
  els.sidebar.classList.remove('open');
  els.backdrop.classList.remove('show');
}

function buildSidebar() {
  els.sidebar.innerHTML = `
    <div class="brand">
      <div class="brand-logo">${ICONS.logo}</div>
      <div>
        <div class="brand-title">Просмотр сессий</div>
        <div class="brand-sub">Claude Code · локальный архив</div>
      </div>
    </div>
    <div class="sidebar-scroll" id="sidebar-scroll">
      <div class="side-label">Хранилища</div>
      <div class="root-list" id="root-list"></div>
      <div class="search-wrap">
        <span class="search-icon">${ICONS.search}</span>
        <input id="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Фильтр · Enter — поиск по тексту" aria-label="Поиск по сессиям">
        <button id="search-clear" class="search-clear" type="button" title="Очистить" aria-label="Очистить" hidden>${ICONS.x}</button>
      </div>
      <div id="memory-section" hidden>
        <div class="side-label">Память</div>
        <div class="memory-list" id="memory-list"></div>
      </div>
      <div class="side-label">
        <span>Сессии</span>
        <span style="margin-left:auto;display:inline-flex;align-items:center;gap:2px">
          <span class="count" id="session-count"></span>
          <button class="icon-btn" id="select-all-btn" type="button" data-action="selection-select-all" title="Выбрать все сессии / снять выбор" aria-label="Выбрать все сессии" style="width:22px;height:22px">${ICONS.checkSquare}</button>
          <button class="icon-btn" id="refresh-btn" type="button" data-action="refresh-root" title="Пересканировать файлы" aria-label="Обновить" style="width:22px;height:22px">${ICONS.refresh}</button>
        </span>
      </div>
      <div class="session-list" id="session-list"></div>
    </div>
    <div class="sidebar-footer">
      <button class="theme-btn" type="button" data-action="toggle-theme">
        <span class="theme-ico" data-theme-icon></span>
        <span data-theme-label>Светлая тема</span>
      </button>
      <span class="local-note" title="Сервер слушает только этот компьютер — данные никуда не отправляются">local</span>
    </div>`;

  const input = $('#search-input');
  input.value = state.filter;
  input.addEventListener('input', () => {
    state.filter = input.value;
    updateSearchClear();
    renderSessionList();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      startSearchFromInput();
    } else if (e.key === 'Escape') {
      input.value = '';
      state.filter = '';
      updateSearchClear();
      renderSessionList();
      input.blur();
    }
  });
  $('#search-clear').addEventListener('click', () => {
    setFilter('');
    if (state.route.name === 'search' && state.currentRoot) {
      location.hash = `#/root/${enc(state.currentRoot)}`;
    }
    input.focus();
  });
  updateSearchClear();
  applyTheme();
}

function updateSearchClear() {
  const btn = $('#search-clear');
  if (btn) btn.hidden = !state.filter;
}

function setFilter(value) {
  state.filter = String(value || '');
  const input = $('#search-input');
  if (input && input.value !== state.filter) input.value = state.filter;
  updateSearchClear();
  renderSessionList();
}

function clearFilter() {
  if (state.filter) setFilter('');
  else updateSearchClear();
}

function renderRootList() {
  const el = $('#root-list');
  if (!el) return;
  el.innerHTML = state.roots
    .map((r) => {
      const active = r.id === state.currentRoot;
      return `<a class="root-item ${active ? 'active' : ''}" href="#/root/${enc(r.id)}" data-root-id="${attr(r.id)}">
        ${ICONS.folder}<span class="root-name" title="${attr(r.path)}">${esc(r.name)}</span><span class="root-count">${r.sessionCount}</span>
      </a>`;
    })
    .join('');
}

function renderSessionList() {
  const listEl = $('#session-list');
  const countEl = $('#session-count');
  if (!listEl) return;
  const data = state.currentRoot ? state.rootData.get(state.currentRoot) : null;
  if (!data) {
    if (countEl) countEl.textContent = '';
    listEl.innerHTML = '<div class="skeleton-line"></div>'.repeat(8);
    return;
  }
  const filter = state.route.name === 'search' ? '' : state.filter.trim().toLowerCase();
  const all = data.sessions || [];
  const sessions = filter
    ? all.filter((s) => {
        const hay = `${s.title} ${s.firstPrompt || ''} ${s.lastPrompt || ''} ${s.id} ${s.gitBranch || ''} ${Object.keys(s.toolCounts || {}).join(' ')}`.toLowerCase();
        return hay.includes(filter);
      })
    : all;
  if (countEl) countEl.textContent = filter && sessions.length !== all.length ? `${sessions.length} из ${all.length}` : String(all.length);
  if (!sessions.length) {
    listEl.innerHTML = `<div class="side-empty">${filter ? 'Ничего не найдено' : 'Сессий нет'}</div>`;
    return;
  }
  const activeSid = state.route.name === 'session' ? state.route.sessionId : null;
  listEl.innerHTML = sessions
    .map((s) => {
      const date = fmtDayShort(s.endedAt || s.startedAt || s.mtimeMs);
      const metaBits = [`<span>${esc(date)}</span>`, `<span class="dot">·</span>`, `<span>${s.userTurns} ${plural(s.userTurns, 'сообщение', 'сообщения', 'сообщений')}</span>`];
      if (typeof s.costUSD === 'number' && s.costUSD > 0) metaBits.push(`<span class="dot">·</span><span>${fmtCost(s.costUSD)}</span>`);
      return `<div class="session-link-wrap${isSessionSelected(s.id) ? ' selected' : ''}">
        <a class="session-link ${s.id === activeSid ? 'active' : ''}" href="#/root/${enc(state.currentRoot)}/session/${enc(s.id)}" title="${attr(s.title)}">
          <div class="sl-title">${esc(s.title)}</div>
          <div class="sl-meta">${metaBits.join('')}</div>
        </a>
        <label class="session-select" title="Выбрать сессию для экспорта">
          <input type="checkbox" data-select-session="${attr(s.id)}" ${isSessionSelected(s.id) ? 'checked' : ''} aria-label="Выбрать сессию ${attr(s.title)}">
        </label>
      </div>`;
    })
    .join('');
}

function renderMemoryList() {
  const section = $('#memory-section');
  const list = $('#memory-list');
  if (!section || !list) return;
  const data = state.currentRoot ? state.rootData.get(state.currentRoot) : null;
  const memory = data?.memory || [];
  section.hidden = memory.length === 0;
  if (!memory.length) {
    list.innerHTML = '';
    return;
  }
  const activeFile = state.route.name === 'memory' ? state.route.file : null;
  list.innerHTML = memory
    .map((m) => `<a class="memory-link ${m.name === activeFile ? 'active' : ''}" href="#/root/${enc(state.currentRoot)}/memory/${enc(m.name)}">${ICONS.fileText}<span>${esc(m.name)}</span></a>`)
    .join('');
}

function ensureActiveSidebarItemVisible() {
  const scroll = $('#sidebar-scroll');
  const active = $('#session-list .session-link.active');
  if (!scroll || !active) return;
  const sr = scroll.getBoundingClientRect();
  const ar = active.getBoundingClientRect();
  if (ar.top < sr.top + 8) scroll.scrollTop -= sr.top + 8 - ar.top;
  else if (ar.bottom > sr.bottom - 8) scroll.scrollTop += ar.bottom - sr.bottom + 8;
}

/* ---------- routing ---------- */

function parseRoute() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const qIdx = raw.indexOf('?');
  const pathPart = qIdx === -1 ? raw : raw.slice(0, qIdx);
  const params = new URLSearchParams(qIdx === -1 ? '' : raw.slice(qIdx + 1));
  const segs = pathPart
    .split('/')
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });
  if (segs[0] === 'search') return { name: 'search', q: params.get('q') || '', scope: params.get('scope') || 'all' };
  if (segs[0] === 'root' && segs[1]) {
    const rootId = segs[1];
    if (segs[2] === 'session' && segs[3]) {
      return { name: 'session', rootId, sessionId: segs[3], at: params.get('at') || null, tool: params.get('tool') || null };
    }
    if (segs[2] === 'memory' && segs[3]) return { name: 'memory', rootId, file: segs[3] };
    return { name: 'home', rootId };
  }
  return { name: 'home', rootId: null };
}

async function loadRoot(rootId, { force = false } = {}) {
  if (!force && state.rootData.has(rootId)) return state.rootData.get(rootId);
  const data = await api(`/api/roots/${enc(rootId)}/sessions${force ? '?refresh=1' : ''}`);
  state.rootData.set(rootId, data);
  const meta = state.roots.find((r) => r.id === rootId);
  if (meta) {
    meta.sessionCount = data.sessions.length;
    meta.memoryCount = data.memory.length;
    meta.name = data.root.name;
    meta.path = data.root.path;
  }
  if (force) {
    for (const key of Array.from(state.sessionCache.keys())) {
      if (key.startsWith(`${rootId}/`)) state.sessionCache.delete(key);
    }
  }
  return data;
}

async function handleRoute() {
  const seq = ++state.routeSeq;
  const route = parseRoute();
  const prevName = state.routeName;
  state.route = route;
  state.routeName = route.name;
  if (state.exportDialog && !state.exportDialog.busy) closeExportDialog(true);
  closeMobileSidebar();
  closeLightbox();

  if (route.name !== 'search' && prevName === 'search') clearFilter();
  if (route.name === 'search' && route.q !== state.filter) setFilter(route.q);

  let rootId = route.rootId || null;
  if (!rootId && route.name === 'search') {
    rootId = route.scope && route.scope !== 'all' ? route.scope : state.currentRoot || state.defaultRoot;
  }
  if (!rootId) rootId = state.defaultRoot || state.roots[0]?.id || null;
  if (!rootId) {
    renderError('Нет доступных хранилищ', 'Сервер не нашёл каталогов с архивами сессий.');
    return;
  }
  if (!state.roots.some((r) => r.id === rootId)) {
    renderError('Хранилище не найдено', `Хранилище «${rootId}» не подключено к серверу.`);
    return;
  }

  state.currentRoot = rootId;
  if (!state.selection || state.selection.rootId !== rootId) {
    state.selection = { rootId, ids: new Set() };
  }
  renderRootList();

  if (!state.rootData.has(rootId)) {
    renderSessionList();
    if (route.name !== 'search') renderLoading('Загрузка сессий…');
  } else {
    renderSessionList();
    renderMemoryList();
  }

  try {
    await loadRoot(rootId);
  } catch (err) {
    if (seq !== state.routeSeq) return;
    renderError('Не удалось загрузить хранилище', err.message);
    return;
  }
  if (seq !== state.routeSeq) return;

  renderRootList();
  renderSessionList();
  renderMemoryList();

  if (route.name === 'session') await showSession(route, seq);
  else if (route.name === 'memory') renderMemory(route);
  else if (route.name === 'search') await showSearch(route, seq);
  else renderHome();
  if (seq === state.routeSeq) syncSelectionUi();
}

/* ---------- home ---------- */

function renderHome() {
  const data = state.currentRoot ? state.rootData.get(state.currentRoot) : null;
  if (!data) return;
  const sessions = data.sessions || [];
  const memory = data.memory || [];
  const totalUser = sessions.reduce((a, s) => a + (s.userTurns || 0), 0);
  const totalAsst = sessions.reduce((a, s) => a + (s.assistantMessages || 0), 0);
  const totalTools = sessions.reduce((a, s) => a + (s.toolCalls || 0), 0);
  const costs = sessions.map((s) => s.costUSD).filter((v) => typeof v === 'number');
  const totalCost = costs.reduce((a, b) => a + b, 0);
  const totalBytes = sessions.reduce((a, s) => a + (s.size || 0), 0);
  let minStart = null;
  let maxEnd = null;
  for (const s of sessions) {
    const a = s.startedAt || s.endedAt;
    const b = s.endedAt || s.startedAt;
    if (a && (!minStart || a < minStart)) minStart = a;
    if (b && (!maxEnd || b > maxEnd)) maxEnd = b;
  }

  const stats = [
    ['Сессий', fmtNum(sessions.length)],
    ['Запросов', fmtNum(totalUser)],
    ['Ответов', fmtNum(totalAsst)],
    ['Инструментов', fmtNum(totalTools)],
  ];
  if (costs.length) stats.push(['Стоимость', fmtCost(totalCost)]);
  stats.push(['Размер архивов', fmtBytes(totalBytes)]);

  const statsHtml = stats
    .map(([label, value]) => `<div class="stat"><div class="stat-val">${esc(value)}</div><div class="stat-label">${esc(label)}</div></div>`)
    .join('');
  const periodHtml = minStart
    ? `<div class="home-period"><span class="mchip">${ICONS.clock}<span>${esc(fmtDayRange(minStart, maxEnd))}</span></span></div>`
    : '';

  const sessionsHtml = sessions.length
    ? `<div class="cards">${sessions.map(renderSessionCard).join('')}</div>`
    : renderEmptyBlock(ICONS.message, 'В этом хранилище пока нет сессий', 'Положите .jsonl-файлы сессий Claude Code в каталог хранилища и нажмите кнопку обновления в списке сессий.');

  const memoryHtml = memory.length
    ? `<section>
        <div class="section-head"><h2>Память проекта</h2><span class="dim">${memory.length}</span></div>
        <div class="cards">${memory.map(renderMemoryCard).join('')}</div>
      </section>`
    : '';

  els.main.innerHTML = `
    <div class="page home-page">
      <header class="home-head">
        <div class="eyebrow">Хранилище</div>
        <h1>${esc(data.root.name)}</h1>
        <div class="path">${esc(data.root.path)}</div>
        ${periodHtml}
        ${sessions.length ? `<div class="meta-chips" style="margin-top:12px"><button class="btn" type="button" data-action="open-export-all" title="Добавить сессии этого хранилища в существующий проект OpenCode">${ICONS.upload}<span>Экспортировать все в OpenCode</span></button></div>` : ''}
      </header>
      <div class="stats-grid">${statsHtml}</div>
      <section>
        <div class="section-head">
          <h2>Сессии</h2><span class="dim">${sessions.length}</span><span class="spacer"></span>
          ${sessions.length ? `<button class="btn btn-sm" type="button" data-action="selection-select-all">${ICONS.checkSquare}<span data-select-all-text>Выбрать все</span></button>` : ''}
        </div>
        ${sessionsHtml}
      </section>
      ${memoryHtml}
    </div>
    <button class="to-top" type="button" data-action="scroll-top" hidden title="Наверх" aria-label="Наверх">${ICONS.arrowUp}</button>`;
  document.title = `${data.root.name} — Просмотр сессий`;
  els.main.scrollTop = 0;
  syncSelectionUi();
}

function renderSessionCard(s) {
  const href = `#/root/${enc(state.currentRoot)}/session/${enc(s.id)}`;
  const prompt = s.firstPrompt && s.firstPrompt !== s.title ? s.firstPrompt : s.lastPrompt && s.lastPrompt !== s.title ? s.lastPrompt : '';
  const meta = [
    `<span class="cmeta">${ICONS.clock}<span>${esc(fmtDayShort(s.endedAt || s.startedAt || s.mtimeMs))}</span></span>`,
    `<span class="cmeta">${ICONS.message}<span>${s.userTurns} ${plural(s.userTurns, 'запрос', 'запроса', 'запросов')}</span></span>`,
    `<span class="cmeta">${ICONS.wrench}<span>${s.toolCalls}</span></span>`,
  ];
  if (typeof s.costUSD === 'number' && s.costUSD > 0) meta.push(`<span class="cmeta">${fmtCost(s.costUSD)}</span>`);
  if (s.gitBranch) meta.push(`<span class="cmeta cmeta-branch" title="${attr(s.gitBranch)}">${ICONS.gitBranch}<span>${esc(s.gitBranch)}</span></span>`);
  const selected = isSessionSelected(s.id);
  return `<div class="session-card-wrap${selected ? ' selected' : ''}">
    <a class="card session-card" href="${href}">
      <div class="card-title">${esc(s.title)}</div>
      ${prompt ? `<div class="card-prompt">${esc(prompt)}</div>` : ''}
      <div class="card-meta">${meta.join('')}</div>
    </a>
    <label class="card-select" title="Выбрать сессию для экспорта">
      <input type="checkbox" data-select-session="${attr(s.id)}" ${selected ? 'checked' : ''} aria-label="Выбрать сессию ${attr(s.title)}">
    </label>
  </div>`;
}

function renderMemoryCard(m) {
  const href = `#/root/${enc(state.currentRoot)}/memory/${enc(m.name)}`;
  return `<a class="card memory-card" href="${href}">
    <div class="card-title">${esc(m.name)}</div>
    <div class="card-prompt">${esc(previewText(m.content))}</div>
    <div class="card-meta"><span class="cmeta">${ICONS.fileText}<span>${fmtBytes(m.size)}</span></span></div>
  </a>`;
}

/* ---------- session view ---------- */

async function showSession(route, seq) {
  const rootId = state.currentRoot;
  const sessionId = route.sessionId;
  const key = `${rootId}/${sessionId}`;
  let data = state.sessionCache.get(key);
  if (data) {
    state.sessionCache.delete(key);
    state.sessionCache.set(key, data);
  } else {
    renderLoading('Загрузка сессии…');
    try {
      data = await api(`/api/roots/${enc(rootId)}/sessions/${enc(sessionId)}`);
    } catch (err) {
      if (seq !== state.routeSeq) return;
      renderError(err.status === 404 ? 'Сессия не найдена' : 'Не удалось загрузить сессию', err.message);
      return;
    }
    if (seq !== state.routeSeq) return;
    state.sessionCache.set(key, data);
    while (state.sessionCache.size > SESSION_CACHE_MAX) {
      state.sessionCache.delete(state.sessionCache.keys().next().value);
    }
  }
  state.session = data;
  state.toolItems = new Map();
  for (const item of data.items) {
    if (item.kind === 'tool') state.toolItems.set(item.id, item);
  }
  renderSession(data);
  renderSessionList();
  ensureActiveSidebarItemVisible();
  els.main.scrollTop = 0;
  if (route.at || route.tool) {
    requestAnimationFrame(() => focusSearchTarget(route.at, route.tool));
  }
}

function renderMetaChips(meta) {
  const chips = [];
  const range = fmtRange(meta.startedAt, meta.endedAt);
  if (range) chips.push(`<span class="mchip">${ICONS.clock}<span>${esc(range)}</span></span>`);
  chips.push(`<span class="mchip">${ICONS.message}<span>${meta.userTurns} ${plural(meta.userTurns, 'запрос', 'запроса', 'запросов')}</span></span>`);
  chips.push(`<span class="mchip">${ICONS.sparkles}<span>${meta.assistantMessages} ${plural(meta.assistantMessages, 'ответ', 'ответа', 'ответов')}</span></span>`);
  if (meta.toolCalls) chips.push(`<span class="mchip">${ICONS.wrench}<span>${meta.toolCalls} ${plural(meta.toolCalls, 'инструмент', 'инструмента', 'инструментов')}</span></span>`);
  if (meta.costUSD != null) chips.push(`<span class="mchip mchip-cost">${ICONS.dollar}<span>${fmtCost(meta.costUSD)}</span></span>`);
  if (meta.models && meta.models.length) chips.push(`<span class="mchip mchip-mono" title="Модель">${esc(meta.models.join(', '))}</span>`);
  if (meta.gitBranch) chips.push(`<span class="mchip">${ICONS.gitBranch}<span>${esc(meta.gitBranch)}</span></span>`);
  if (meta.cwd) chips.push(`<span class="mchip mchip-path" title="${attr(meta.cwd)}">${ICONS.folder}<span>${esc(meta.cwd)}</span></span>`);
  return chips.join('');
}

function renderSession(data) {
  const { meta, items } = data;
  const rootId = state.currentRoot;
  const dataRoot = state.rootData.get(rootId);
  const rootName = dataRoot?.root?.name || rootId;
  const rawUrl = `/api/roots/${enc(rootId)}/sessions/${enc(meta.id)}/raw`;
  const altTitle = meta.aiTitle && meta.customTitle && meta.aiTitle !== meta.customTitle ? meta.aiTitle : '';
  els.main.innerHTML = `
    <div class="page session-page">
      <div class="session-top">
        <a class="crumb" href="#/root/${enc(rootId)}">${ICONS.arrowLeft}<span>${esc(rootName)}</span></a>
        <span class="crumb-sep">/</span>
        <span>Сессия</span>
      </div>
      <header class="session-head">
        <h1>${esc(meta.title)}</h1>
        ${altTitle ? `<div class="alt-title">${esc(altTitle)}</div>` : ''}
        <div class="meta-chips">${renderMetaChips(meta)}</div>
      </header>
      <div class="toolbar" id="session-toolbar">
        <button class="btn" type="button" data-action="toggle-all-tools" id="btn-all-tools"></button>
        <button class="btn active" type="button" data-action="toggle-thinking-vis" id="btn-thinking" aria-pressed="true">${ICONS.brain}<span>Размышления</span></button>
        <span class="spacer"></span>
        <button class="btn" type="button" data-action="open-export" title="Импортировать сессию в проект OpenCode">${ICONS.upload}<span>В OpenCode</span></button>
        <a class="btn" href="${rawUrl}" target="_blank" rel="noopener" title="Открыть исходный файл .jsonl">${ICONS.fileCode}<span>.jsonl</span></a>
      </div>
      <div class="timeline" id="timeline">${renderTimeline(items, rootId, meta.id)}</div>
      <div class="timeline-end">Конец сессии</div>
    </div>
    <button class="to-top" type="button" data-action="scroll-top" hidden title="Наверх" aria-label="Наверх">${ICONS.arrowUp}</button>`;
  document.title = `${meta.title} — Просмотр сессий`;
  for (const card of $$('.tool-card.open', els.main)) ensureToolBody(card);
  updateAllToolsButton();
  syncSelectionUi();
}

function renderTimeline(items, rootId, sid) {
  let html = '';
  let lastDay = null;
  for (const item of items) {
    const key = item.ts ? dayKey(item.ts) : '';
    if (key && key !== lastDay) {
      html += `<div class="day-sep"><span>${esc(fmtDayLong(item.ts))}</span></div>`;
      lastDay = key;
    }
    html += renderItem(item, rootId, sid);
  }
  return html;
}

function renderItem(item, rootId, sid) {
  switch (item.kind) {
    case 'user': {
      if (item.subtype === 'command' || item.subtype === 'stdout' || item.subtype === 'interrupt') {
        return renderUserSpecial(item, rootId, sid);
      }
      return `<div class="item user" data-uuid="${attr(item.uuid)}">
        <div class="avatar avatar-user" aria-hidden="true">Вы</div>
        <div class="user-card">
          <div class="msg-head"><span class="who">Вы</span><time>${esc(fmtTime(item.ts))}</time></div>
          ${item.text ? `<div class="user-text">${renderPlainText(cleanUserText(item.text))}</div>` : ''}
          ${renderMedia(item.media, rootId, sid)}
        </div>
      </div>`;
    }
    case 'assistant':
      return `<div class="item assistant" data-uuid="${attr(item.uuid)}">
        <div class="avatar avatar-ai" aria-hidden="true">${ICONS.sparkles}</div>
        <div class="assistant-body">
          <div class="msg-head"><span class="who">Claude</span><time>${esc(fmtTime(item.ts))}</time></div>
          <div class="md">${renderMarkdown(item.text)}</div>
        </div>
      </div>`;
    case 'thinking':
      return `<div class="item thinking" data-uuid="${attr(item.uuid)}">
        <button class="thinking-head" type="button" data-action="toggle-thinking" aria-expanded="false">
          <span class="chev">${ICONS.chevronRight}</span>
          <span>Размышления</span>
          <span class="th-dim">${fmtNum((item.text || '').length)} симв.</span>
        </button>
        <div class="thinking-body">${esc(item.text || '')}</div>
      </div>`;
    case 'tool':
      return renderToolCard(item);
    case 'compact':
      return renderCompactItem(item);
    case 'system':
      return renderSystemItem(item);
    case 'orphan_result':
      return renderOrphanResult(item);
    default:
      return '';
  }
}

function cleanUserText(text) {
  return String(text || '')
    .replace(/<pasted_content[^>]*>\n?/g, '')
    .replace(/\n?<\/pasted_content>/g, '')
    .replace(/^\s+|\s+$/g, '');
}

function stripLocalTags(text) {
  return String(text || '')
    .replace(/<\/?(?:local-command-stdout|local-command-caveat)>/g, '')
    .trim();
}

function renderUserSpecial(item, rootId, sid) {
  if (item.subtype === 'interrupt') {
    return `<div class="item interrupt-line" data-uuid="${attr(item.uuid)}"><span class="interrupt">Запрос прерван пользователем</span></div>`;
  }
  if (item.subtype === 'command') {
    const text = item.text || '';
    const rawName = firstMatch(text, /<command-name>([\s\S]*?)<\/command-name>/) || firstMatch(text, /<command-message>([\s\S]*?)<\/command-message>/) || '/команда';
    const name = rawName.trim().startsWith('/') ? rawName.trim() : `/${rawName.trim()}`;
    const args = firstMatch(text, /<command-args>([\s\S]*?)<\/command-args>/).trim();
    const rest = text.replace(/<(command-name|command-message|command-args)>[\s\S]*?<\/\1>/g, '').trim();
    return `<div class="item sysline" data-uuid="${attr(item.uuid)}">
      <div class="sys-note">
        <div class="sys-note-title">${ICONS.terminal}<span>Команда</span><code>${esc(name)}</code>${args ? `<span class="cmd-args">${esc(args)}</span>` : ''}</div>
        ${rest ? `<div class="sys-note-body">${renderPlainText(rest)}</div>` : ''}
        ${renderMedia(item.media, rootId, sid)}
      </div>
    </div>`;
  }
  const body = stripLocalTags(item.text || '');
  return `<div class="item sysline" data-uuid="${attr(item.uuid)}">
    <div class="sys-note">
      <div class="sys-note-title">${ICONS.terminal}<span>Локальная команда</span></div>
      <div class="sys-note-body">${renderPlainText(body)}</div>
      ${renderMedia(item.media, rootId, sid)}
    </div>
  </div>`;
}

function renderCompactItem(item) {
  const bits = ['Контекст сжат'];
  if (item.preTokens != null || item.postTokens != null) {
    const pre = item.preTokens != null ? fmtNum(item.preTokens) : '?';
    const post = item.postTokens != null ? fmtNum(item.postTokens) : '?';
    bits.push(`${pre} → ${post} токенов`);
  }
  if (item.trigger === 'auto') bits.push('автоматически');
  else if (item.trigger === 'manual') bits.push('вручную');
  return `<div class="item divider" data-uuid="${attr(item.uuid)}"><div class="divider-pill">${ICONS.layers}<span>${esc(bits.join(' · '))}</span></div></div>`;
}

function renderSystemItem(item) {
  const text = stripLocalTags(item.text || '');
  if (item.subtype === 'local_command') {
    const head = item.command ? `Команда /${esc(item.command)}${item.args ? ' ' + esc(item.args) : ''}` : 'Локальная команда';
    return `<div class="item sysline" data-uuid="${attr(item.uuid)}">
      <div class="sys-note">
        <div class="sys-note-title">${ICONS.terminal}<span>${head}</span></div>
        ${text ? `<div class="sys-note-body">${renderPlainText(text)}</div>` : ''}
      </div>
    </div>`;
  }
  return `<div class="item sysline" data-uuid="${attr(item.uuid)}"><div class="sys-note sys-note-plain">${renderPlainText(text)}</div></div>`;
}

function renderOrphanResult(item) {
  const text = item.result?.text || '';
  return `<div class="item sysline"><div class="sys-note"><div class="sys-note-title">${ICONS.terminal}<span>Результат инструмента</span></div><div class="sys-note-body">${renderPlainText(text.slice(0, 4000))}</div></div></div>`;
}

function mediaUrl(rootId, sid, mediaId) {
  return `/api/roots/${enc(rootId)}/sessions/${enc(sid)}/media/${enc(mediaId)}`;
}

function renderMedia(media, rootId, sid) {
  if (!media || !media.length) return '';
  const items = media.map((m) => {
    if (m.type === 'link') {
      const url = String(m.url || '');
      if (!/^https?:\/\//i.test(url)) return '';
      return `<a class="media-doc" href="${attr(url)}" target="_blank" rel="noopener noreferrer">${ICONS.globe}<span>${esc(m.name || url)}</span></a>`;
    }
    const url = mediaUrl(rootId, sid, m.id);
    if (m.type === 'image') {
      return `<img class="media-thumb" src="${url}" alt="${attr(m.name || 'Изображение')}" loading="lazy" data-action="zoom" data-full-url="${url}" data-caption="${attr(m.name || 'Изображение')}" title="Нажмите, чтобы увеличить">`;
    }
    return `<a class="media-doc" href="${url}" target="_blank" rel="noopener">${ICONS.fileText}<span>${esc(m.name || 'Документ')}</span>${m.size ? `<span class="dim">${fmtBytes(m.size)}</span>` : ''}</a>`;
  });
  if (!items.some(Boolean)) return '';
  return `<div class="media-grid">${items.join('')}</div>`;
}

/* ---------- tools ---------- */

function toolIcon(name) {
  const key = TOOL_ICONS[name] || 'wrench';
  return ICONS[key] || ICONS.wrench;
}

function toolSummary(item) {
  const inp = item.input || {};
  switch (item.name) {
    case 'Bash': {
      const desc = inp.description ? String(inp.description) : '';
      const cmd = String(inp.command || '').split('\n')[0].trim();
      return desc || cmd || 'команда';
    }
    case 'Read': {
      let s = shortPath(inp.file_path);
      if (inp.offset || inp.limit) {
        const start = Number(inp.offset) || 1;
        s += ` · строки ${start}${inp.limit ? '–' + (start + Number(inp.limit) - 1) : '+'}`;
      }
      return s || 'файл';
    }
    case 'Write':
      return shortPath(inp.file_path) || 'файл';
    case 'Edit':
      return shortPath(inp.file_path) + (inp.replace_all ? ' · все вхождения' : '');
    case 'AskUserQuestion': {
      const qs = Array.isArray(inp.questions) ? inp.questions : [];
      if (!qs.length) return 'вопрос';
      return qs[0].question ? String(qs[0].question) : `${qs.length} ${plural(qs.length, 'вопрос', 'вопроса', 'вопросов')}`;
    }
    case 'ExitPlanMode':
      return 'план реализации';
    case 'WebFetch':
      return String(inp.url || 'URL');
    case 'WebSearch':
      return String(inp.query || 'запрос');
    case 'ToolSearch':
      return String(inp.query || 'поиск инструментов');
    case 'Skill':
      return [inp.skill, inp.args].filter(Boolean).join(' ') || 'навык';
    case 'DesignSync':
      return [inp.method, inp.path].filter(Boolean).join(' · ') || 'design';
    case 'Artifact':
      return [inp.action, inp.description || shortPath(inp.file_path)].filter(Boolean).join(' · ') || 'артефакт';
    default:
      return '';
  }
}

function toolStatus(item) {
  if (!item.result) return `<span class="tool-status pending" title="Нет результата">…</span>`;
  if (item.result.isError) return `<span class="tool-status err" title="Ошибка">${ICONS.alert}</span>`;
  return `<span class="tool-status ok" title="Успешно">${ICONS.check}</span>`;
}

function renderToolCard(item) {
  const preOpen = item.name === 'AskUserQuestion' || item.name === 'ExitPlanMode';
  const mediaCount = item.result && Array.isArray(item.result.media) ? item.result.media.length : 0;
  const mediaBadge = mediaCount
    ? `<span class="tool-media" title="В результате ${mediaCount} ${plural(mediaCount, 'вложение', 'вложения', 'вложений')}">${ICONS.image}<span>${mediaCount}</span></span>`
    : '';
  return `<div class="item tool" data-uuid="${attr(item.uuid)}" data-tool-id="${attr(item.id)}"${item.result?.uuid ? ` data-result-uuid="${attr(item.result.uuid)}"` : ''}>
    <div class="tool-card${preOpen ? ' open' : ''}">
      <button class="tool-head" type="button" data-action="toggle-tool" aria-expanded="${preOpen ? 'true' : 'false'}">
        <span class="chev">${ICONS.chevronRight}</span>
        <span class="tool-icon">${toolIcon(item.name)}</span>
        <span class="tool-name">${esc(item.name)}</span>
        <span class="tool-summary">${esc(toolSummary(item))}</span>
        ${mediaBadge}
        ${toolStatus(item)}
      </button>
      <div class="tool-body"></div>
    </div>
  </div>`;
}

function ensureToolBody(card) {
  const body = card.querySelector('.tool-body');
  if (!body || body.dataset.rendered === '1') return;
  const itemEl = card.closest('.item');
  const item = itemEl ? state.toolItems.get(itemEl.dataset.toolId) : null;
  if (!item) return;
  body.innerHTML = renderToolBody(item);
  body.dataset.rendered = '1';
}

function diffBlock(label, text, sign, cls) {
  const lines = String(text ?? '').split('\n');
  const body = lines
    .map((line) => `<span class="diff-line ${cls}"><span class="diff-sign">${sign}</span>${esc(line) || ' '}</span>`)
    .join('');
  return codeBlockHtml(label, '', { html: body, wrap: true });
}

function resultSection(item, label = 'Результат') {
  const res = item.result;
  const rootId = state.currentRoot || '';
  const sid = state.session?.meta?.id || '';
  const badges = [];
  if (res?.isError) badges.push('<span class="badge badge-err">Ошибка</span>');
  if (res?.persisted) {
    if (res.persisted.available) {
      badges.push(
        `<a class="badge badge-link" href="/api/roots/${enc(rootId)}/sessions/${enc(sid)}/toolfile/${enc(res.persisted.file)}" target="_blank" rel="noopener">${ICONS.external}<span>Полный вывод (${esc(res.persisted.sizeLabel)})</span></a>`,
      );
    } else {
      badges.push(`<span class="badge">${ICONS.fileText}<span>Сохранённый вывод (${esc(res.persisted.sizeLabel)})</span></span>`);
    }
  }
  const media = res && res.media && res.media.length ? `<div class="tblock">${renderMedia(res.media, rootId, sid)}</div>` : '';
  if (!res) return `<div class="tblock"><div class="muted-line">Результат не записан</div></div>`;
  let out = media;
  if (res.text) {
    out += codeBlockHtml(label, res.text, { wrap: true, error: res.isError, badges: badges.join('') });
  } else if (!media) {
    out += `<div class="tblock"><div class="muted-line">${badges.length ? badges.join(' ') : 'Пустой вывод'}</div></div>`;
  } else if (badges.length) {
    out += `<div class="tblock"><div class="tblock-head"><span class="tblock-label">${esc(label)}</span><span class="code-actions">${badges.join('')}</span></div></div>`;
  }
  return out;
}

function renderQuestions(questions) {
  if (!Array.isArray(questions) || !questions.length) return '';
  return `<div class="questions">${questions
    .map((q) => {
      const options = Array.isArray(q.options) && q.options.length
        ? `<ul class="q-options">${q.options
            .map((o) => `<li><span class="q-opt-label">${esc(o.label || '')}</span>${o.description ? `<span class="q-opt-desc">${esc(o.description)}</span>` : ''}</li>`)
            .join('')}</ul>`
        : '';
      return `<div class="question">
        <div class="q-head">${q.header ? `<span class="badge">${esc(q.header)}</span>` : ''}${q.multiSelect ? '<span class="badge">несколько вариантов</span>' : ''}</div>
        <div class="q-text">${esc(q.question || '')}</div>
        ${options}
      </div>`;
    })
    .join('')}</div>`;
}

function renderToolBody(item) {
  const inp = item.input || {};
  const name = item.name;
  if (name === 'Bash') {
    const flags = [];
    if (inp.run_in_background) flags.push('<span class="badge">в фоне</span>');
    if (inp.timeout) flags.push(`<span class="badge">таймаут ${Math.round(Number(inp.timeout) / 1000)} с</span>`);
    let html = inp.description ? `<div class="tool-desc">${esc(inp.description)}</div>` : '';
    html += codeBlockHtml('Команда', inp.command ?? '', { badges: flags.join('') });
    html += resultSection(item, 'Вывод');
    return html;
  }
  if (name === 'Edit') {
    const flags = inp.replace_all ? '<span class="badge">все вхождения</span>' : '';
    let html = `<div class="path-row">${ICONS.filePen}<span class="file-path">${esc(inp.file_path || '')}</span>${flags}</div>`;
    html += diffBlock('Было', inp.old_string ?? '', '−', 'del');
    html += diffBlock('Стало', inp.new_string ?? '', '+', 'add');
    html += resultSection(item, 'Результат');
    return html;
  }
  if (name === 'Write') {
    const content = String(inp.content ?? '');
    const lines = content ? content.split('\n').length : 0;
    let html = `<div class="path-row">${ICONS.filePlus}<span class="file-path">${esc(inp.file_path || '')}</span><span class="badge">${lines} ${plural(lines, 'строка', 'строки', 'строк')} · ${fmtBytes(content.length)}</span></div>`;
    html += codeBlockHtml('Содержимое файла', content);
    html += resultSection(item, 'Результат');
    return html;
  }
  if (name === 'Read') {
    let html = `<div class="path-row">${ICONS.eye}<span class="file-path">${esc(inp.file_path || '')}</span>${inp.offset ? `<span class="badge">с строки ${esc(inp.offset)}</span>` : ''}${inp.limit ? `<span class="badge">лимит ${esc(inp.limit)}</span>` : ''}</div>`;
    html += resultSection(item, 'Содержимое');
    return html;
  }
  if (name === 'AskUserQuestion') {
    return renderQuestions(inp.questions) + resultSection(item, 'Ответ');
  }
  if (name === 'ExitPlanMode') {
    let html = '';
    if (typeof inp.plan === 'string' && inp.plan.trim()) {
      html += `<div class="md plan-md">${renderMarkdown(inp.plan)}</div>`;
      const rest = { ...inp };
      delete rest.plan;
      if (Object.keys(rest).length) html += codeBlockHtml('Параметры', JSON.stringify(rest, null, 2));
    } else {
      html += codeBlockHtml('Входные данные', JSON.stringify(inp, null, 2));
    }
    html += resultSection(item, 'Результат');
    return html;
  }
  let html = '';
  if (name === 'WebFetch' && inp.url) {
    html += `<div class="path-row">${ICONS.globe}<a class="ext-link" href="${attr(inp.url)}" target="_blank" rel="noopener noreferrer">${esc(inp.url)}</a></div>`;
    if (inp.prompt) html += `<div class="tool-desc">${esc(inp.prompt)}</div>`;
  } else if (name === 'WebSearch' && inp.query) {
    html += `<div class="path-row">${ICONS.search}<span>${esc(inp.query)}</span></div>`;
  } else if (name === 'ToolSearch' && inp.query) {
    html += `<div class="path-row">${ICONS.wrench}<span>${esc(inp.query)}</span></div>`;
  } else if (Object.keys(inp).length) {
    html += codeBlockHtml('Входные данные', JSON.stringify(inp, null, 2));
  }
  html += resultSection(item, 'Результат');
  return html;
}

function updateAllToolsButton() {
  const btn = $('#btn-all-tools');
  if (!btn) return;
  const cards = $$('.tool-card', els.main);
  if (!cards.length) {
    btn.hidden = true;
    return;
  }
  btn.hidden = false;
  const anyClosed = cards.some((c) => !c.classList.contains('open'));
  btn.innerHTML = `${anyClosed ? ICONS.chevronsDown : ICONS.chevronsUp}<span>${anyClosed ? 'Развернуть инструменты' : 'Свернуть инструменты'}</span>`;
}

function toggleTool(btn) {
  const card = btn.closest('.tool-card');
  if (!card) return;
  const open = !card.classList.contains('open');
  if (open) ensureToolBody(card);
  card.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', String(open));
  updateAllToolsButton();
}

function toggleAllTools() {
  const cards = $$('.tool-card', els.main);
  const anyClosed = cards.some((c) => !c.classList.contains('open'));
  for (const card of cards) {
    const head = card.querySelector('.tool-head');
    if (anyClosed) {
      ensureToolBody(card);
      card.classList.add('open');
      if (head) head.setAttribute('aria-expanded', 'true');
    } else {
      card.classList.remove('open');
      if (head) head.setAttribute('aria-expanded', 'false');
    }
  }
  updateAllToolsButton();
}

function toggleThinking(btn) {
  const item = btn.closest('.item.thinking');
  if (!item) return;
  const open = !item.classList.contains('open');
  item.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', String(open));
}

function toggleThinkingVisibility(btn) {
  const timeline = $('#timeline');
  if (!timeline) return;
  const hidden = timeline.classList.toggle('hide-thinking');
  btn.classList.toggle('active', !hidden);
  btn.setAttribute('aria-pressed', String(!hidden));
}

/* ---------- memory ---------- */

function renderMemory(route) {
  const rootId = state.currentRoot;
  const data = state.rootData.get(rootId);
  if (!data) return;
  const file = (data.memory || []).find((f) => f.name === route.file);
  if (!file) {
    renderError('Файл памяти не найден', `В хранилище «${data.root.name}» нет файла memory/${route.file}.`);
    return;
  }
  els.main.innerHTML = `<div class="page memory-page">
    <div class="session-top">
      <a class="crumb" href="#/root/${enc(rootId)}">${ICONS.arrowLeft}<span>${esc(data.root.name)}</span></a>
      <span class="crumb-sep">/</span><span>Память</span>
    </div>
    <header class="session-head">
      <h1>${esc(file.name)}</h1>
      <div class="path">${esc(data.root.path)}/memory/${esc(file.name)} · ${fmtBytes(file.size)}</div>
    </header>
    <article class="md memory-md" style="margin-top: 22px">${renderMarkdown(file.content)}</article>
  </div>
  <button class="to-top" type="button" data-action="scroll-top" hidden title="Наверх" aria-label="Наверх">${ICONS.arrowUp}</button>`;
  document.title = `${file.name} — Память`;
  renderMemoryList();
  els.main.scrollTop = 0;
  syncSelectionUi();
}

function openMemoryLink(raw) {
  let target = String(raw || '').split('#')[0];
  try {
    target = decodeURIComponent(target);
  } catch {}
  target = target.replace(/^\.\//, '');
  const data = state.rootData.get(state.currentRoot);
  const memory = data?.memory || [];
  const base = target.split('/').pop();
  const file = memory.find((f) => f.name === target) || memory.find((f) => f.name === base);
  if (file) location.hash = `#/root/${enc(state.currentRoot)}/memory/${enc(file.name)}`;
  else toast(`Файл «${target}» не найден в памяти`);
}

/* ---------- search ---------- */

function startSearchFromInput() {
  const q = state.filter.trim();
  if (q.length < 2) {
    toast('Введите минимум 2 символа для поиска');
    return;
  }
  const scope = state.currentRoot || 'all';
  const hash = `#/search?q=${enc(q)}&scope=${enc(scope)}`;
  closeMobileSidebar();
  if (location.hash === hash) handleRoute();
  else location.hash = hash;
}

function renderEmptyBlock(icon, title, text, extra = '') {
  return `<div class="empty">
    <div class="empty-icon">${icon}</div>
    <div class="empty-title">${esc(title)}</div>
    <div class="empty-text">${esc(text)}</div>
    ${extra}
  </div>`;
}

function renderSearchShell(q, scope, bodyHtml) {
  const rootId = state.currentRoot;
  const rootLabel = state.roots.find((r) => r.id === rootId)?.name || rootId || '';
  const hrefFor = (s) => `#/search?q=${enc(q)}&scope=${enc(s)}`;
  els.main.innerHTML = `<div class="page search-page">
    <div class="eyebrow">Поиск по тексту</div>
    <h1>${q ? `«${esc(q)}»` : 'Поиск'}</h1>
    <div class="search-toolbar">
      <a class="btn ${scope === rootId ? 'active' : ''}" href="${hrefFor(rootId)}">${ICONS.folder}<span>${esc(rootLabel)}</span></a>
      <a class="btn ${scope === 'all' ? 'active' : ''}" href="${hrefFor('all')}">${ICONS.layers}<span>Все хранилища</span></a>
      <span class="spacer"></span>
      <a class="btn" href="#/root/${enc(rootId)}">${ICONS.arrowLeft}<span>К хранилищу</span></a>
    </div>
    <div id="search-body">${bodyHtml}</div>
  </div>
  <button class="to-top" type="button" data-action="scroll-top" hidden title="Наверх" aria-label="Наверх">${ICONS.arrowUp}</button>`;
  els.main.scrollTop = 0;
}

async function showSearch(route, seq) {
  const q = (route.q || '').trim();
  const scope = route.scope || 'all';
  document.title = `Поиск: ${q} — Просмотр сессий`;
  renderSearchShell(q, scope, `<div class="loading"><span class="spinner"></span><span>Ищем по тексту…</span></div>`);
  if (q.length < 2) {
    replaceSearchBody(renderEmptyBlock(ICONS.search, 'Слишком короткий запрос', 'Введите минимум 2 символа — поиск идёт по сообщениям, размышлениям, вызовам инструментов и их выводам.'));
    return;
  }
  let data;
  try {
    data = await api(`/api/search?q=${enc(q)}&scope=${enc(scope)}&limit=300`);
  } catch (err) {
    if (seq !== state.routeSeq) return;
    renderError('Ошибка поиска', err.message);
    return;
  }
  if (seq !== state.routeSeq) return;
  renderSearchResults(q, scope, data);
}

function replaceSearchBody(html) {
  const body = $('#search-body');
  if (body) body.innerHTML = html;
}

function hitKindLabel(hit) {
  switch (hit.kind) {
    case 'user':
      return 'Вы';
    case 'assistant':
      return 'Claude';
    case 'thinking':
      return 'Размышления';
    case 'tool':
      return hit.toolName || 'Инструмент';
    case 'result':
      return hit.toolName ? `Результат · ${hit.toolName}` : 'Результат';
    case 'system':
      return 'Система';
    default:
      return hit.kind || '—';
  }
}

function renderSearchResults(q, scope, data) {
  if (!data.hits || !data.hits.length) {
    replaceSearchBody(
      renderEmptyBlock(ICONS.search, 'Ничего не найдено', 'Попробуйте изменить запрос или искать по всем хранилищам.'),
    );
    return;
  }
  const groups = new Map();
  for (const hit of data.hits) {
    const key = `${hit.root}/${hit.sessionId}`;
    if (!groups.has(key)) {
      groups.set(key, {
        root: hit.root,
        sessionId: hit.sessionId,
        sessionTitle: hit.sessionTitle,
        sessionEndedAt: hit.sessionEndedAt,
        hits: [],
      });
    }
    groups.get(key).hits.push(hit);
  }
  const ordered = Array.from(groups.values()).sort((a, b) => (Date.parse(b.sessionEndedAt) || 0) - (Date.parse(a.sessionEndedAt) || 0));
  const rootName = (id) => state.roots.find((r) => r.id === id)?.name || id;
  const counts = new Map();
  for (const hit of data.hits) counts.set(`${hit.root}/${hit.sessionId}`, (counts.get(`${hit.root}/${hit.sessionId}`) || 0) + 1);
  const elapsed = `${(data.elapsedMs / 1000).toFixed(2).replace('.', ',')} с`;
  const metaLine = data.truncated
    ? `Показаны первые ${fmtNum(data.hits.length)} совпадений. Всего найдено: ${fmtNum(data.totalMatches)}. Затронуто ${fmtNum(data.sessionsMatched)} ${plural(data.sessionsMatched, 'сессия', 'сессии', 'сессий')}. Время: ${elapsed}.`
    : `Найдено ${fmtNum(data.totalMatches)} ${plural(data.totalMatches, 'совпадение', 'совпадения', 'совпадений')} · ${fmtNum(data.sessionsMatched)} ${plural(data.sessionsMatched, 'сессия', 'сессии', 'сессий')} · ${elapsed}`;
  const groupsHtml = ordered
    .map((g) => {
      const sessionHref = `#/root/${enc(g.root)}/session/${enc(g.sessionId)}`;
      const hitsHtml = g.hits
        .map((hit) => {
          const params = [];
          if (hit.uuid) params.push(`at=${enc(hit.uuid)}`);
          if (hit.toolUseId) params.push(`tool=${enc(hit.toolUseId)}`);
          const href = `${sessionHref}${params.length ? '?' + params.join('&') : ''}`;
          return `<a class="hit" href="${href}">
            <span class="hit-kind k-${attr(hit.kind)}">${esc(hitKindLabel(hit))}</span>
            <span class="hit-text">${esc(hit.before)}<mark>${esc(hit.match)}</mark>${esc(hit.after)}</span>
          </a>`;
        })
        .join('');
      return `<div class="search-group">
        <a class="sg-head" href="${sessionHref}">
          <div class="sg-title-wrap">
            <div class="sg-title">${esc(g.sessionTitle)}</div>
            <div class="sg-sub"><span>${esc(rootName(g.root))}</span><span>·</span><span>${esc(fmtDayShort(g.sessionEndedAt))}</span></div>
          </div>
          <span class="sg-count">${counts.get(`${g.root}/${g.sessionId}`)} ${plural(counts.get(`${g.root}/${g.sessionId}`), 'совпадение', 'совпадения', 'совпадений')}</span>
        </a>
        ${hitsHtml}
      </div>`;
    })
    .join('');
  replaceSearchBody(`<div class="search-meta">${esc(metaLine)}</div>${groupsHtml}`);
}

function cssEscape(value) {
  const s = String(value ?? '');
  if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(s);
  return s.replace(/["\\]/g, '\\$&');
}

function focusSearchTarget(atUuid, toolId) {
  const locate = () => {
    if (!els.main) return null;
    if (toolId) {
      const byTool = els.main.querySelector(`.item[data-tool-id="${cssEscape(toolId)}"]`);
      if (byTool) return byTool;
    }
    if (atUuid) {
      const byUuid = els.main.querySelector(`.item[data-uuid="${cssEscape(atUuid)}"]`);
      if (byUuid) return byUuid;
      const byResult = els.main.querySelector(`.item[data-result-uuid="${cssEscape(atUuid)}"]`);
      if (byResult) return byResult;
    }
    return null;
  };
  let target = locate();
  if (!target) return;
  const card = target.querySelector('.tool-card');
  if (card && !card.classList.contains('open')) {
    ensureToolBody(card);
    card.classList.add('open');
    const head = card.querySelector('.tool-head');
    if (head) head.setAttribute('aria-expanded', 'true');
    updateAllToolsButton();
  }
  target.scrollIntoView({ block: 'center', behavior: 'auto' });
  target.classList.remove('flash');
  void target.offsetWidth;
  target.classList.add('flash');
  setTimeout(() => target.classList.remove('flash'), 2400);
}

/* ---------- errors / loading ---------- */

function renderLoading(text) {
  els.main.innerHTML = `<div class="page"><div class="loading"><span class="spinner"></span><span>${esc(text)}</span></div></div>`;
}

function renderError(title, message) {
  const back = state.currentRoot
    ? `<a class="btn" href="#/root/${enc(state.currentRoot)}">${ICONS.arrowLeft}<span>К хранилищу</span></a>`
    : '';
  els.main.innerHTML = `<div class="page">
    ${renderEmptyBlock(ICONS.alert, title, message || '', back)}
  </div>`;
  document.title = 'Ошибка — Просмотр сессий';
}

/* ---------- actions ---------- */

async function copyFromButton(btn) {
  const block = btn.closest('.codeblock');
  if (!block) return;
  const pre = block.querySelector('pre');
  const text = pre ? pre.innerText : '';
  let ok = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {}
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      ta.remove();
    } catch {}
  }
  if (!ok) {
    toast('Не удалось скопировать');
    return;
  }
  const label = btn.querySelector('span') || btn;
  const original = label.textContent;
  btn.classList.add('copied');
  label.textContent = 'Скопировано';
  clearTimeout(btn._copyTimer);
  btn._copyTimer = setTimeout(() => {
    btn.classList.remove('copied');
    label.textContent = original;
  }, 1400);
}

async function refreshCurrentRoot(btn) {
  const rootId = state.currentRoot;
  if (!rootId) return;
  if (btn) btn.style.opacity = '0.4';
  try {
    const data = await loadRoot(rootId, { force: true });
    renderRootList();
    renderSessionList();
    renderMemoryList();
    const route = state.route;
    if (route.name === 'session') {
      await handleRoute();
    } else if (route.name === 'search') {
      await handleRoute();
    } else if (route.name === 'memory') {
      renderMemory(route);
    } else {
      renderHome();
    }
    toast(`Обновлено: ${data.sessions.length} ${plural(data.sessions.length, 'сессия', 'сессии', 'сессий')}`);
  } catch (err) {
    toast('Не удалось обновить: ' + err.message);
  } finally {
    if (btn) btn.style.opacity = '';
  }
}

/* ---------- session selection ---------- */

function currentRootData() {
  return state.currentRoot ? state.rootData.get(state.currentRoot) : null;
}

function currentRootName() {
  return currentRootData()?.root?.name || state.currentRoot || '';
}

function currentRootSessions() {
  return currentRootData()?.sessions || [];
}

function ensureSelectionRoot(rootId) {
  if (!state.selection || state.selection.rootId !== rootId) {
    state.selection = { rootId: rootId || null, ids: new Set() };
  }
  return state.selection;
}

function isSessionSelected(id) {
  return Boolean(state.selection && state.selection.rootId === state.currentRoot && state.selection.ids.has(id));
}

function allRootSessionIds() {
  return currentRootSessions().map((s) => s.id);
}

function syncSelectionUi() {
  const bar = $('#selection-bar');
  if (!bar) return;
  ensureSelectionRoot(state.currentRoot);
  const ids = state.selection.ids;
  const allIds = allRootSessionIds();
  const allSet = new Set(allIds);
  for (const id of [...ids]) if (!allSet.has(id)) ids.delete(id);
  const count = ids.size;
  const allSelected = allIds.length > 0 && count === allIds.length;
  $$('[data-select-session]').forEach((cb) => {
    const on = ids.has(cb.dataset.selectSession);
    cb.checked = on;
    const wrap = cb.closest('.session-card-wrap, .session-link-wrap');
    if (wrap) wrap.classList.toggle('selected', on);
  });
  $$('[data-select-all-text]').forEach((el) => {
    el.textContent = allSelected ? 'Снять выбор' : 'Выбрать все';
  });
  const selectAllBtn = $('#select-all-btn');
  if (selectAllBtn) selectAllBtn.classList.toggle('active', allSelected);
  bar.hidden = count === 0;
  if (count > 0) {
    const countEl = $('#selection-count');
    if (countEl) countEl.textContent = `Выбрано: ${count} из ${allIds.length}`;
    const hintEl = $('#selection-hint');
    if (hintEl) hintEl.textContent = `Хранилище: ${currentRootName()}`;
    const exportBtn = $('#selection-export-btn');
    if (exportBtn) exportBtn.textContent = `Экспортировать выбранные (${count})`;
  }
}

function toggleSessionSelection(id, checked) {
  ensureSelectionRoot(state.currentRoot);
  if (!id) return;
  if (checked) state.selection.ids.add(id);
  else state.selection.ids.delete(id);
  syncSelectionUi();
}

function selectionSelectAll() {
  ensureSelectionRoot(state.currentRoot);
  const ids = state.selection.ids;
  const allIds = allRootSessionIds();
  if (!allIds.length) return;
  const allSelected = allIds.every((id) => ids.has(id));
  if (allSelected) ids.clear();
  else for (const id of allIds) ids.add(id);
  syncSelectionUi();
}

function clearSelection() {
  ensureSelectionRoot(state.currentRoot);
  state.selection.ids.clear();
  syncSelectionUi();
}

/* ---------- export to OpenCode ---------- */

function exportHeaderHtml(dlg, busy = false) {
  return `<div class="modal-head">
    <div>
      <div class="modal-title" id="export-title">Экспорт в OpenCode</div>
      <div class="modal-sub">${esc(dlg.title)}${dlg.kind !== 'session' ? ` · ${dlg.count} ${plural(dlg.count, 'сессия', 'сессии', 'сессий')}` : ''}</div>
    </div>
    <button class="modal-close" type="button" data-action="close-export" aria-label="Закрыть"${busy ? ' disabled' : ''}>${ICONS.x}</button>
  </div>`;
}

function updateExportStartButton() {
  const btn = $('#export-start');
  if (btn && state.exportDialog) btn.disabled = !String(state.exportDialog.directory || '').trim();
}

function renderExportDialog() {
  const dlg = state.exportDialog;
  if (!dlg || !els.exportCard) return;
  if (dlg.loading) {
    els.exportCard.innerHTML = `${exportHeaderHtml(dlg)}<div class="export-loading"><span class="spinner"></span><span>Проверяем OpenCode и выбираем проект…</span></div>`;
    return;
  }
  if (dlg.busy) {
    const p = dlg.progress || { done: 0, total: dlg.count || 1 };
    const pct = p.total ? Math.min(100, Math.round((p.done / p.total) * 100)) : 0;
    els.exportCard.innerHTML = `${exportHeaderHtml(dlg, true)}
      <div class="export-note">Импортируем в OpenCode: <code>${esc(dlg.directory)}</code></div>
      <div class="export-progress-wrap">
        <div class="export-progress-row"><span class="spinner"></span><span id="export-progress-text">Обработано ${p.done} из ${p.total}</span></div>
        <div class="progress-track"><div class="progress-fill" id="export-progress-fill" style="width:${pct}%"></div></div>
        <div class="export-progress-current" id="export-progress-current">${p.current ? `Текущая: ${esc(p.current)}` : ''}</div>
      </div>`;
    return;
  }
  if (!dlg.status) {
    els.exportCard.innerHTML = `${exportHeaderHtml(dlg)}
      <div class="export-warning">${esc(dlg.error || 'Не удалось получить статус OpenCode')}</div>
      <div class="modal-actions"><span class="spacer"></span><button class="btn" type="button" data-action="close-export">Закрыть</button></div>`;
    return;
  }
  if (!dlg.status.available) {
    els.exportCard.innerHTML = `${exportHeaderHtml(dlg)}
      <div class="export-warning">OpenCode CLI не найден. Нужна команда <code>opencode</code> в PATH или файл <code>~/.opencode/bin/opencode</code> (можно задать путь в переменной <code>OPENCODE_BIN</code> и перезапустить сервер просмотра).</div>
      <div class="modal-actions">
        ${dlg.kind === 'session' ? `<button class="btn" type="button" data-action="download-opencode">${ICONS.download}<span>Скачать .json</span></button>` : ''}
        <span class="spacer"></span>
        <button class="btn" type="button" data-action="close-export">Закрыть</button>
      </div>`;
    return;
  }
  if (dlg.result) {
    els.exportCard.innerHTML = renderExportResultHtml(dlg);
    return;
  }

  const status = dlg.status;
  const projects = status.projects || [];
  const projectList = projects.length
    ? `<div class="export-hint">Существующие проекты OpenCode:</div>
       <div class="export-projects">${projects
         .map(
           (p) =>
             `<button class="chip-btn ${p.directory === dlg.directory ? 'active' : ''}" type="button" data-action="export-pick-directory" data-directory="${attr(p.directory)}" title="${attr(p.directory)}">${esc(shortPath(p.directory, 2))}</button>`,
         )
         .join('')}</div>`
    : `<div class="export-hint">Если проекта для этого каталога ещё нет, OpenCode создаст его при импорте. Каталог должен существовать.</div>`;
  const note =
    dlg.kind === 'session'
      ? 'Сессия добавится в выбранный проект OpenCode.'
      : dlg.kind === 'all'
        ? `Все ${dlg.count} ${plural(dlg.count, 'сессия', 'сессии', 'сессий')} добавятся в выбранный проект OpenCode.`
        : `Выбранные сессии (${dlg.count}) добавятся в выбранный проект OpenCode.`;
  els.exportCard.innerHTML = `${exportHeaderHtml(dlg)}
    <div class="export-note">${esc(note)} Существующие сессии OpenCode не изменяются; уже импортированные ранее пропускаются.</div>
    <label class="field-label" for="export-directory">Каталог проекта OpenCode</label>
    <input id="export-directory" class="text-input" type="text" list="export-directory-list" spellcheck="false" autocomplete="off" value="${attr(dlg.directory)}" placeholder="/путь/к/проекту">
    <datalist id="export-directory-list">${projects.map((p) => `<option value="${attr(p.directory)}"></option>`).join('')}</datalist>
    ${projectList}
    <details class="export-advanced"${dlg.model && dlg.model !== status.defaultModel ? ' open' : ''}>
      <summary>Модель для продолжения</summary>
      <input id="export-model" class="text-input" type="text" spellcheck="false" autocomplete="off" value="${attr(dlg.model || status.defaultModel || '')}" placeholder="provider/model#variant">
      <div class="export-hint">Формат <code>provider/model#variant</code>. Нужна для продолжения диалога в OpenCode; на просмотр истории не влияет.</div>
    </details>
    ${dlg.error ? `<div class="export-warning">${esc(dlg.error)}</div>` : ''}
    <div class="modal-actions">
      <button class="btn btn-accent" type="button" data-action="start-export" id="export-start">${ICONS.upload}<span>${dlg.kind === 'session' ? 'Импортировать сессию' : `Импортировать ${dlg.count} ${plural(dlg.count, 'сессию', 'сессии', 'сессий')}`}</span></button>
      ${dlg.kind === 'session' ? `<button class="btn" type="button" data-action="download-opencode" title="Скачать JSON-файл для opencode session import">${ICONS.download}<span>Скачать .json</span></button>` : ''}
      <span class="spacer"></span>
      <button class="btn" type="button" data-action="close-export">Отмена</button>
    </div>`;
  updateExportStartButton();
}

function renderExportResultHtml(dlg) {
  const summary = dlg.result || {};
  const items = Array.isArray(summary.results) && summary.results.length ? summary.results : dlg.items || [];
  const errors = items.filter((i) => i.status === 'error');
  const single = dlg.kind === 'session' ? items[0] : null;
  let heading = 'Импорт завершён';
  if (errors.length || summary.failed) heading = 'Импорт завершён с ошибками';
  else if (!summary.imported) {
    heading =
      dlg.kind === 'session'
        ? 'Сессия уже была импортирована ранее'
        : dlg.kind === 'all'
          ? 'Все сессии уже были импортированы ранее'
          : 'Выбранные сессии уже были импортированы ранее';
  }
  const elapsed = summary.elapsedMs ? `${(summary.elapsedMs / 1000).toFixed(1).replace('.', ',')} с` : '';
  return `${exportHeaderHtml(dlg)}
    <div class="export-result">
      <div class="export-result-title">${heading}</div>
      <div class="export-stats">
        <span class="export-stat ok"><b>${fmtNum(summary.imported || 0)}</b> добавлено</span>
        <span class="export-stat"><b>${fmtNum(summary.exists || 0)}</b> уже были</span>
        ${summary.failed ? `<span class="export-stat err"><b>${fmtNum(summary.failed)}</b> ошибок</span>` : ''}
        <span class="export-stat"><b>${fmtNum(summary.total ?? items.length)}</b> всего</span>
      </div>
      <div class="export-hint" style="margin-top:10px">Проект OpenCode: <code>${esc(summary.directory || dlg.directory || '')}</code>${summary.project ? '' : ' · новый или неизвестный существующему списку'}</div>
      ${dlg.kind === 'session' && single && single.status === 'imported' ? `<div class="export-hint">Сессия в OpenCode: <code>${esc(single.openCodeSessionId || '')}</code></div>` : ''}
      ${dlg.kind === 'session' && single && single.status === 'exists' ? '<div class="export-hint">Эта сессия уже была импортирована ранее — повторный импорт ничего не меняет.</div>' : ''}
      ${dlg.kind !== 'session' && summary.imported ? '<div class="export-hint">Откройте OpenCode — новые сессии появятся в этом проекте вместе с остальными.</div>' : ''}
      ${errors.length ? `<ul class="export-errors">${errors.slice(0, 25).map((e) => `<li><b>${esc(e.title || e.sessionId || '')}</b> — ${esc(e.error || 'неизвестная ошибка')}</li>`).join('')}${errors.length > 25 ? `<li>…и ещё ${errors.length - 25}</li>` : ''}</ul>` : ''}
      ${elapsed ? `<div class="export-hint">Время импорта: ${esc(elapsed)}</div>` : ''}
    </div>
    <div class="modal-actions">
      <button class="btn btn-accent" type="button" data-action="close-export">Готово</button>
    </div>`;
}

async function openExportDialog(kind) {
  const rootId = state.currentRoot;
  const rootData = rootId ? state.rootData.get(rootId) : null;
  if (!rootId || !rootData) return;
  let sessionId = null;
  let selectedIds = null;
  if (kind === 'session') {
    if (state.route.name !== 'session' || !state.session) return;
    sessionId = state.route.sessionId;
  }
  const sessionsCount = (rootData.sessions || []).length;
  let total;
  let dlgTitle;
  if (kind === 'session') {
    total = 1;
    dlgTitle = state.session?.meta?.title || sessionId;
  } else if (kind === 'selected') {
    ensureSelectionRoot(rootId);
    selectedIds = (rootData.sessions || [])
      .filter((s) => state.selection.ids.has(s.id))
      .sort((a, b) => (Date.parse(a.endedAt) || a.mtimeMs || 0) - (Date.parse(b.endedAt) || b.mtimeMs || 0))
      .map((s) => s.id);
    if (!selectedIds.length) {
      toast('Сначала выберите сессии');
      return;
    }
    total = selectedIds.length;
    dlgTitle = `${rootData.root.name} — выбранные сессии`;
  } else {
    if (!sessionsCount) {
      toast('В этом хранилище нет сессий');
      return;
    }
    total = sessionsCount;
    dlgTitle = `${rootData.root.name} — все сессии`;
  }
  const meta = kind === 'session' ? state.session?.meta : null;
  const dlg = {
    kind,
    rootId,
    sessionId,
    sessionIds: selectedIds,
    title: dlgTitle,
    count: total,
    loading: true,
    error: '',
    status: null,
    directory: '',
    model: '',
    busy: false,
    progress: null,
    items: [],
    result: null,
  };
  state.exportDialog = dlg;
  els.exportModal.hidden = false;
  closeMobileSidebar();
  renderExportDialog();
  try {
    const params = new URLSearchParams({ root: rootId });
    if (sessionId) params.set('session', sessionId);
    else if (selectedIds) params.set('sessions', selectedIds.join(','));
    const status = await api(`/api/opencode/status?${params.toString()}`);
    if (state.exportDialog !== dlg) return;
    dlg.status = status;
    dlg.loading = false;
    const suggested = status.suggested?.directory || '';
    dlg.directory = suggested || meta?.cwd || '';
    dlg.model = status.defaultModel || '';
    renderExportDialog();
  } catch (err) {
    if (state.exportDialog !== dlg) return;
    dlg.loading = false;
    dlg.error = err?.message || String(err);
    renderExportDialog();
  }
}

function closeExportDialog(force = false) {
  const dlg = state.exportDialog;
  if (!dlg) {
    if (els.exportModal) els.exportModal.hidden = true;
    return;
  }
  if (dlg.busy && !force) return;
  state.exportDialog = null;
  if (els.exportModal) els.exportModal.hidden = true;
  if (els.exportCard) els.exportCard.innerHTML = '';
}

function updateExportProgressDom() {
  const dlg = state.exportDialog;
  if (!dlg) return;
  const p = dlg.progress || { done: 0, total: 0 };
  const text = $('#export-progress-text');
  if (text) text.textContent = `Обработано ${p.done} из ${p.total}`;
  const fill = $('#export-progress-fill');
  if (fill) fill.style.width = `${p.total ? Math.round((p.done / p.total) * 100) : 0}%`;
  const cur = $('#export-progress-current');
  if (cur) cur.textContent = p.current ? `Текущая: ${p.current}` : '';
}

async function importOpenCodeStream(body, onEvent) {
  const res = await fetch('/api/opencode/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data && data.error) message = data.error;
    } catch {}
    throw new Error(message);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const handleLine = (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let event;
    try {
      event = JSON.parse(trimmed);
    } catch {
      return;
    }
    onEvent(event);
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf('\n')) !== -1) {
      handleLine(buffer.slice(0, idx));
      buffer = buffer.slice(idx + 1);
    }
  }
  if (buffer.trim()) handleLine(buffer);
}

async function startExport() {
  const dlg = state.exportDialog;
  if (!dlg || dlg.busy) return;
  const dirInput = $('#export-directory');
  const modelInput = $('#export-model');
  if (dirInput) dlg.directory = dirInput.value.trim();
  if (modelInput) dlg.model = modelInput.value.trim();
  const directory = String(dlg.directory || '').trim();
  if (!directory) {
    toast('Укажите каталог проекта OpenCode');
    return;
  }
  dlg.busy = true;
  dlg.error = '';
  dlg.result = null;
  dlg.items = [];
  dlg.progress = { done: 0, total: dlg.kind === 'session' ? 1 : dlg.count || 0, current: '' };
  renderExportDialog();
  const body = { root: dlg.rootId, directory, model: String(dlg.model || '').trim() || undefined };
  if (dlg.kind === 'session') body.sessionIds = [dlg.sessionId];
  else if (dlg.kind === 'selected') body.sessionIds = dlg.sessionIds || [];
  try {
    await importOpenCodeStream(body, (event) => {
      if (state.exportDialog !== dlg) return;
      if (event.type === 'start') {
        dlg.progress.total = event.total || dlg.progress.total;
        if (event.directory) dlg.directory = event.directory;
        updateExportProgressDom();
      } else if (event.type === 'item') {
        dlg.items.push(event);
        dlg.progress.done = event.index || dlg.items.length;
        dlg.progress.total = event.total || dlg.progress.total;
        dlg.progress.current = event.title || event.sessionId || '';
        updateExportProgressDom();
      } else if (event.type === 'done') {
        dlg.result = event;
        dlg.progress.done = event.total ?? dlg.progress.done;
      }
    });
    if (state.exportDialog !== dlg) return;
    dlg.busy = false;
    if (!dlg.result) {
      dlg.result = {
        total: dlg.items.length,
        imported: dlg.items.filter((i) => i.status === 'imported').length,
        exists: dlg.items.filter((i) => i.status === 'exists').length,
        failed: dlg.items.filter((i) => i.status === 'error').length,
        results: dlg.items,
        directory: dlg.directory,
      };
    }
    if (dlg.kind === 'selected' && !(dlg.result.failed > 0) && state.selection.rootId === dlg.rootId) {
      for (const id of dlg.sessionIds || []) state.selection.ids.delete(id);
      syncSelectionUi();
    }
    renderExportDialog();
  } catch (err) {
    if (state.exportDialog !== dlg) return;
    dlg.busy = false;
    dlg.error = err?.message || String(err);
    renderExportDialog();
  }
}

function downloadOpenCodeJson() {
  const dlg = state.exportDialog;
  if (!dlg || dlg.kind !== 'session') return;
  const dirInput = $('#export-directory');
  const modelInput = $('#export-model');
  const directory = (dirInput ? dirInput.value : dlg.directory || '').trim();
  const model = (modelInput ? modelInput.value : dlg.model || '').trim();
  const params = new URLSearchParams();
  if (directory) params.set('directory', directory);
  if (model) params.set('model', model);
  const qs = params.toString();
  window.location.href = `/api/roots/${enc(dlg.rootId)}/sessions/${enc(dlg.sessionId)}/opencode${qs ? '?' + qs : ''}`;
}

function onClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const memLink = target.closest('[data-memory-link]');
  if (memLink) {
    event.preventDefault();
    openMemoryLink(memLink.dataset.memoryLink);
    return;
  }
  const zoom = target.closest('[data-action="zoom"]');
  if (zoom) {
    openLightbox(zoom.dataset.fullUrl, zoom.dataset.caption || zoom.getAttribute('alt') || '');
    return;
  }
  const el = target.closest('[data-action]');
  if (!el) {
    if (target === els.backdrop) closeMobileSidebar();
    return;
  }
  switch (el.dataset.action) {
    case 'copy':
      copyFromButton(el);
      break;
    case 'toggle-theme':
      toggleTheme();
      break;
    case 'toggle-tool':
      toggleTool(el);
      break;
    case 'toggle-thinking':
      toggleThinking(el);
      break;
    case 'toggle-all-tools':
      toggleAllTools();
      break;
    case 'toggle-thinking-vis':
      toggleThinkingVisibility(el);
      break;
    case 'refresh-root':
      refreshCurrentRoot(el);
      break;
    case 'scroll-top':
      els.main.scrollTo({ top: 0, behavior: 'smooth' });
      break;
    case 'open-sidebar':
      openMobileSidebar();
      break;
    case 'close-lightbox':
      closeLightbox();
      break;
    case 'open-export':
      openExportDialog('session');
      break;
    case 'open-export-all':
      openExportDialog('all');
      break;
    case 'export-selected':
      openExportDialog('selected');
      break;
    case 'selection-select-all':
      selectionSelectAll();
      break;
    case 'selection-clear':
      clearSelection();
      break;
    case 'close-export':
      closeExportDialog();
      break;
    case 'start-export':
      startExport();
      break;
    case 'download-opencode':
      downloadOpenCodeJson();
      break;
    case 'export-pick-directory': {
      const dlg = state.exportDialog;
      if (dlg && !dlg.busy) {
        dlg.directory = el.dataset.directory || '';
        renderExportDialog();
      }
      break;
    }
    default:
      break;
  }
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    if (state.exportDialog) closeExportDialog();
    else if (els.lightbox && !els.lightbox.hidden) closeLightbox();
    else closeMobileSidebar();
    return;
  }
  if (state.exportDialog) return;
  if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
    const active = document.activeElement;
    const tag = active ? active.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (active && active.isContentEditable)) return;
    if (window.innerWidth <= 900) openMobileSidebar();
    event.preventDefault();
    const input = $('#search-input');
    if (input) {
      input.focus();
      input.select();
    }
  }
}

/* ---------- boot ---------- */

async function init() {
  els.sidebar = $('#sidebar');
  els.main = $('#main');
  els.backdrop = $('#backdrop');
  els.lightbox = $('#lightbox');
  els.lightboxImg = $('#lightbox-img');
  els.lightboxCaption = $('#lightbox-caption');
  els.toast = $('#toast');
  els.mobileTitle = $('#mobile-title');
  els.exportModal = $('#export-modal');
  els.exportCard = $('#export-card');

  initTheme();
  buildSidebar();

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('change', (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.matches('[data-select-session]')) {
      toggleSessionSelection(target.dataset.selectSession, target.checked);
    }
  });
  document.addEventListener('input', (event) => {
    const dlg = state.exportDialog;
    if (!dlg) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.id === 'export-directory') {
      dlg.directory = target.value;
      updateExportStartButton();
    } else if (target.id === 'export-model') {
      dlg.model = target.value;
    }
  });
  els.main.addEventListener(
    'scroll',
    () => {
      const btn = $('.to-top', els.main);
      if (btn) btn.hidden = els.main.scrollTop < 520;
    },
    { passive: true },
  );

  try {
    const st = await api('/api/state');
    state.roots = st.roots || [];
    state.defaultRoot = st.defaultRoot || state.roots[0]?.id || null;
  } catch (err) {
    renderError('Сервер недоступен', err.message);
    return;
  }
  renderRootList();
  window.addEventListener('hashchange', () => {
    handleRoute();
  });
  await handleRoute();
}

init();
