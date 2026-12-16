/* =========================================================
   Сервера Майнкрафт — app.js
   База: Supabase (общая для всех посетителей)
   Аккаунты: Supabase Authentication (email + пароль)
   Онлайн: api.mcsrvstat.us (реальная проверка серверов)
   ========================================================= */

const SUPABASE_URL = 'https://zreodsvcahvkbfleakmk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_BAJvPLTWuUEghUvKiS3enQ_82jz_voi';
const AUTH_KEY = 'mc_auth_session';
const LIKED_KEY = 'mc_liked_ids';

/* ---------- общие запросы к базе ---------- */
async function api(path, method, body, useAuth) {
  method = method || 'GET';
  const headers = { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' };
  if (useAuth !== false) {
    const s = getAuth();
    if (s && s.access_token) headers['Authorization'] = 'Bearer ' + s.access_token;
  }
  const res = await fetch(SUPABASE_URL + path, {
    method: method,
    headers: headers,
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error('Ошибка базы (' + res.status + '): ' + (await res.text()));
  if (res.status === 204) return null;
  return res.json();
}

/* ---------- аккаунты ---------- */
function getAuth() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch (e) { return null; }
}
function saveAuth(s) { localStorage.setItem(AUTH_KEY, JSON.stringify(s)); }

function currentUser() {
  const a = getAuth();
  if (!a || !a.user) return null;
  if (a.expires_at && Date.now() / 1000 > a.expires_at - 60) refreshSession();
  return a.user;
}
function currentEmail() {
  const u = currentUser();
  return u ? (u.email || (u.user_metadata && u.user_metadata.email) || '') : '';
}

async function signUp(email, password) {
  const r = await api('/auth/v1/signup', 'POST', { email: email, password: password }, false);
  if (r && r.session) {
    saveAuth({
      access_token: r.session.access_token,
      refresh_token: r.session.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (r.session.expires_in || 3600),
      user: r.user
    });
  }
  return r;
}

async function signIn(email, password) {
  const r = await api('/auth/v1/token?grant_type=password', 'POST', { email: email, password: password }, false);
  saveAuth({
    access_token: r.access_token,
    refresh_token: r.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (r.expires_in || 3600),
    user: r.user
  });
  return r;
}

async function signOut() {
  localStorage.removeItem(AUTH_KEY);
  location.href = 'index.html';
}

async function refreshSession() {
  const a = getAuth();
  if (!a || !a.refresh_token) return;
  try {
    const r = await api('/auth/v1/token?grant_type=refresh_token', 'POST', { refresh_token: a.refresh_token }, false);
    saveAuth({
      access_token: r.access_token,
      refresh_token: r.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (r.expires_in || 3600),
      user: r.user
    });
  } catch (e) { /* сессия истекла — перезайдите */ }
}

/* ---------- серверы ---------- */
async function listServers() {
  return await api('/rest/v1/servers?select=*&order=created_at.desc');
}
async function insertServer(data) {
  const s = getAuth();
  const payload = Object.assign({}, data);
  if (s && s.user && s.user.email) payload.owner = s.user.email;
  return await api('/rest/v1/servers', 'POST', payload);
}
async function patchServer(id, fields) {
  return await api('/rest/v1/servers?id=eq.' + encodeURIComponent(id), 'PATCH', fields);
}
async function deleteServer(id) {
  return await api('/rest/v1/servers?id=eq.' + encodeURIComponent(id), 'DELETE');
}

/* ---------- проверка онлайна ---------- */
async function fetchStatus(address) {
  try {
    const res = await fetch('https://api.mcsrvstat.us/2/' + encodeURIComponent(address));
    const j = await res.json();
    if (j && j.online) {
      const motd = (j.motd && j.motd.clean && j.motd.clean.join(' ')) || '';
      return {
        online: true,
        players: (j.players && j.players.online) || 0,
        max: (j.players && j.players.max) || 0,
        icon: j.icon || null,
        motd: motd
      };
    }
    return { online: false };
  } catch (e) { return { online: false, error: true }; }
}

/* ---------- утилиты ---------- */
function escapeHtml(t) {
  return String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function detectLang(text) { return /[а-яё]/i.test(text || '') ? 'ru' : 'en'; }
function flagFor(lang) { return lang === 'en' ? '\u{1F1FA}\u{1F1F8}' : '\u{1F1F7}\u{1F1FA}'; }
function flagLabel(lang) { return lang === 'en' ? 'Зарубежный' : 'Россия'; }

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}
function timeAgo(iso) {
  if (!iso) return 'только что';
  const diff = Date.now() - new Date(iso).getTime();
  if (isNaN(diff) || diff < 0) return 'только что';
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Открылся только что';
  if (m < 60) return 'Открылся ' + m + ' ' + plural(m, 'минуту', 'минуты', 'минут') + ' назад';
  const h = Math.floor(m / 60);
  if (h < 24) return 'Открылся ' + h + ' ' + plural(h, 'час', 'часа', 'часов') + ' назад';
  const d = Math.floor(h / 24);
  return 'Открылся ' + d + ' ' + plural(d, 'день', 'дня', 'дней') + ' назад';
}

/* ---------- лайки ---------- */
function likedIds() { try { return JSON.parse(localStorage.getItem(LIKED_KEY) || '[]'); } catch (e) { return []; } }
function markLiked(id) {
  const a = likedIds();
  if (a.indexOf(id) < 0) { a.push(id); localStorage.setItem(LIKED_KEY, JSON.stringify(a)); }
}
async function likeServer(server) {
  const id = server.id;
  if (likedIds().indexOf(id) >= 0) return;
  const newLikes = (server.likes || 0) + 1;
  await patchServer(id, { likes: newLikes });
  markLiked(id);
}

/* ---------- карточка сервера ---------- */
function serverCard(server, status) {
  const lang = server.lang || detectLang(server.name + ' ' + (server.description || ''));
  const name = server.name || 'Без названия';
  const avatar = (status && status.icon)
    ? '<img class="srv-avatar" src="' + status.icon + '" alt="">'
    : '<div class="srv-avatar srv-avatar-empty"></div>';
  const link = 'server.html?id=' + encodeURIComponent(server.id);
  let badge;
  if (!status) badge = '<div class="srv-status srv-status-checking">проверяем…</div>';
  else if (!status.online) badge = '<div class="srv-status srv-status-offline">офлайн</div>';
  else badge = '<div class="srv-status srv-status-online">' + status.players + ' из ' + status.max + '</div>';
  return '<div class="srv-card">' +
    avatar +
    '<div class="srv-main">' +
      '<div class="srv-title-row"><span class="srv-flag">' + flagFor(lang) + '</span>' +
      '<a class="srv-name" href="' + link + '">' + escapeHtml(name) + '</a></div>' +
      '<div class="srv-meta">' +
        '<div class="srv-ip"><span class="srv-ip-label">IP:</span> <span class="srv-ip-value">' + escapeHtml(server.address) + '</span></div>' +
        '<div class="srv-version">версия: <span class="srv-version-value">' + escapeHtml(server.version || '—') + '</span></div>' +
        '<span class="srv-opened">' + escapeHtml(timeAgo(server.created_at)) + '</span>' +
      '</div>' +
    '</div>' +
    '<div class="srv-right">' +
      '<div class="srv-people">👥</div>' +
      badge +
      '<button class="like-btn" data-like="' + server.id + '">👍 <span>' + (server.likes || 0) + '</span></button>' +
    '</div>' +
  '</div>';
}

function bindLikes(scope, servers) {
  scope.querySelectorAll('.like-btn').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      const id = btn.getAttribute('data-like');
      const s = servers.find(function (x) { return x.id === id; });
      if (!s) return;
      if (likedIds().indexOf(id) >= 0) return;
      btn.disabled = true;
      try {
        await likeServer(s);
        const span = btn.querySelector('span');
        if (span) span.textContent = (s.likes || 0) + 1;
      } catch (e) { alert('Не удалось поставить лайк: ' + e.message); }
      btn.disabled = false;
    });
  });
}

/* ---------- страницы со списками (index / new / top) ---------- */
function findList() {
  return document.getElementById('servers-list')
    || document.getElementById('serversList')
    || document.getElementById('new-servers-list')
    || document.getElementById('top-list')
    || null;
}
function ensureList() {
  const found = findList();
  if (found) return found;
  const div = document.createElement('div');
  div.id = 'servers-list';
  document.body.appendChild(div);
  return div;
}

async function initServersPage(kind) {
  const listEl = ensureList();
  if (!listEl || listEl.dataset.inited === '1') return;
  listEl.dataset.inited = '1';
  listEl.innerHTML = '<div class="srv-loading">Загружаем сервера…</div>';
  let servers = [];
  try { servers = await listServers(); }
  catch (e) {
    listEl.innerHTML = '<div class="srv-error">Не удалось загрузить сервера: ' + escapeHtml(e.message) + '</div>';
    return;
  }
  if (kind === 'top') servers = servers.slice().sort(function (a, b) { return (b.likes || 0) - (a.likes || 0); });

  function currentFilters() {
    const params = new URLSearchParams(location.search);
    return {
      v: params.get('version') || 'all',
      tags: (params.get('tags') || '').split(',').filter(Boolean)
    };
  }
  function applyFilters() {
    const f = currentFilters();
    const shown = servers.filter(function (s) {
      if (f.v !== 'all' && (s.version || '—') !== f.v) return false;
      if (f.tags.length) {
        const st = String(s.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
        if (!f.tags.every(function (t) { return st.indexOf(t) >= 0; })) return false;
      }
      return true;
    });
    if (!shown.length) {
      listEl.innerHTML = '<div class="srv-empty">Пока нет ни одного сервера' +
        (f.v !== 'all' ? ' с версией ' + escapeHtml(f.v) : '') +
        '. Стань первым — <a href="add.html">добавь свой сервер</a>!</div>';
      return;
    }
    listEl.innerHTML = shown.map(function (s) {
      return '<div class="srv-item" data-id="' + s.id + '">' + serverCard(s, null) + '</div>';
    }).join('');
    shown.forEach(async function (s) {
      const st = await fetchStatus(s.address);
      const item = listEl.querySelector('.srv-item[data-id="' + s.id + '"]');
      if (!item) return;
      const wrap = document.createElement('div');
      wrap.innerHTML = serverCard(s, st);
      item.innerHTML = wrap.innerHTML;
    });
    bindLikes(listEl, servers);
  }
  applyFilters();

  document.querySelectorAll('.version-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const v = btn.getAttribute('data-version') || 'all';
      const params = new URLSearchParams(location.search);
      params.set('version', v);
      location.search = params.toString();
    });
  });
  document.querySelectorAll('input[name="tag"]').forEach(function (cb) {
    cb.addEventListener('change', function () {
      const checked = Array.from(document.querySelectorAll('input[name="tag"]:checked')).map(function (i) { return i.value; });
      const params = new URLSearchParams(location.search);
      params.set('tags', checked.join(','));
      history.replaceState(null, '', location.pathname + '?' + params.toString());
      applyFilters();
    });
  });
  const active = document.querySelector('.version-btn[data-version="' + currentFilters().v + '"]');
  if (active) active.classList.add('active');
}

/* ---------- страница добавления ---------- */
async function initAddPage() {
  const form = document.getElementById('add-server-form');
  if (!form) return;
  const checkBtn = document.getElementById('check-btn');
  const statusBox = document.getElementById('check-status');
  const addrInput = document.getElementById('server-address');
  if (checkBtn && addrInput && statusBox) {
    checkBtn.addEventListener('click', async function () {
      const addr = addrInput.value.trim();
      if (!addr) { statusBox.textContent = 'Введите IP сервера'; statusBox.className = 'check-status warn'; return; }
      statusBox.textContent = 'Проверяем…';
      const st = await fetchStatus(addr);
      if (st.online) {
        statusBox.textContent = '✅ Сервер онлайн: ' + st.players + ' из ' + st.max + ' игроков';
        statusBox.className = 'check-status ok';
      } else {
        statusBox.textContent = '❌ Сервер не отвечает. Проверьте, что он запущен и IP верный.';
        statusBox.className = 'check-status bad';
      }
    });
  }
  form.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    const address = addrInput.value.trim();
    if (!address) { alert('Введите IP сервера'); return; }
    const nameEl = document.getElementById('server-name');
    const verEl = document.getElementById('server-version');
    const descEl = document.getElementById('server-description');
    const langEl = document.querySelector('input[name="lang"]:checked');
    const tags = Array.from(document.querySelectorAll('input[name="tag"]:checked')).map(function (i) { return i.value; }).join(',');
    const lang = langEl ? langEl.value : detectLang((nameEl ? nameEl.value : '') + (descEl ? descEl.value : ''));
    try {
      await insertServer({
        address: address,
        name: (nameEl && nameEl.value) || 'Без названия',
        version: (verEl && verEl.value) || '',
        description: (descEl && descEl.value) || '',
        tags: tags,
        lang: lang
      });
      location.href = 'index.html';
    } catch (e) { alert('Не удалось сохранить сервер: ' + e.message); }
  });
}

/* ---------- страница сервера ---------- */
async function initServerPage() {
  const box = document.getElementById('server-page');
  if (!box) return;
  const id = new URLSearchParams(location.search).get('id');
  if (!id) { box.innerHTML = '<div class="srv-empty">Сервер не найден.</div>'; return; }
  let server = null;
  try {
    const rows = await api('/rest/v1/servers?select=*&id=eq.' + encodeURIComponent(id));
    server = rows && rows[0];
  } catch (e) { box.innerHTML = '<div class="srv-error">Ошибка загрузки: ' + escapeHtml(e.message) + '</div>'; return; }
  if (!server) { box.innerHTML = '<div class="srv-empty">Сервер не найден или удалён.</div>'; return; }
  const st = await fetchStatus(server.address);
  const lang = server.lang || detectLang(server.name + ' ' + (server.description || ''));
  box.innerHTML =
    '<div class="srv-detail">' +
      '<div class="srv-title-row"><span class="srv-flag">' + flagFor(lang) + '</span>' +
      '<h2 class="srv-name-big">' + escapeHtml(server.name || 'Без названия') + '</h2></div>' +
      '<div class="srv-meta">' + flagLabel(lang) + ' · версия: <span class="srv-version-value">' +
        escapeHtml(server.version || '—') + '</span> · ' + escapeHtml(timeAgo(server.created_at)) + '</div>' +
      '<div class="srv-ip">IP: <span class="srv-ip-value">' + escapeHtml(server.address) + '</span></div>' +
      (server.description ? '<p class="srv-desc">' + escapeHtml(server.description) + '</p>' : '') +
      (st.online
        ? '<div class="srv-status srv-status-online">Сейчас играет: ' + st.players + ' из ' + st.max + '</div>'
        : '<div class="srv-status srv-status-offline">Сервер сейчас офлайн</div>') +
      '<div class="srv-actions"><button class="like-btn" data-like="' + server.id + '">👍 <span>' + (server.likes || 0) + '</span></button>' +
      '<button id="copy-ip">Скопировать IP</button></div>' +
    '</div>';
  bindLikes(box, [server]);
  const copyBtn = document.getElementById('copy-ip');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    try { navigator.clipboard.writeText(server.address); copyBtn.textContent = 'Скопировано!'; }
    catch (e) { copyBtn.textContent = server.address; }
  });
}

/* ---------- кабинет ---------- */
async function initAccountPage() {
  const email = currentEmail();
  if (!email) { location.href = 'login.html'; return; }
  const emailEl = document.getElementById('account-email');
  if (emailEl) emailEl.textContent = email;
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', signOut);
  const listEl = document.getElementById('my-servers');
  if (!listEl) return;
  listEl.innerHTML = '<div class="srv-loading">Загружаем ваши сервера…</div>';
  let servers = [];
  try { servers = await listServers(); }
  catch (e) { listEl.innerHTML = '<div class="srv-error">Ошибка: ' + escapeHtml(e.message) + '</div>'; return; }
  const mine = servers.filter(function (s) { return s.owner === email; });
  if (!mine.length) {
    listEl.innerHTML = '<div class="srv-empty">У вас пока нет добавленных серверов. <a href="add.html">Добавить сервер</a></div>';
    return;
  }
  listEl.innerHTML = mine.map(function (s) {
    return '<div class="srv-item" data-id="' + s.id + '">' + serverCard(s, null) +
      '<button class="del-btn" data-del="' + s.id + '">Удалить</button></div>';
  }).join('');
  mine.forEach(async function (s) {
    const st = await fetchStatus(s.address);
    const item = listEl.querySelector('.srv-item[data-id="' + s.id + '"]');
    if (!item) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = serverCard(s, st);
    const old = item.querySelector('.srv-card');
    if (old) old.replaceWith(wrap.querySelector('.srv-card'));
  });
  listEl.querySelectorAll('.del-btn').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      if (!confirm('Удалить этот сервер?')) return;
      try {
        await deleteServer(btn.getAttribute('data-del'));
        const item = btn.closest('.srv-item');
        if (item) item.remove();
      } catch (e) { alert('Не удалось удалить: ' + e.message); }
    });
  });
  bindLikes(listEl, mine);
}

/* ---------- формы входа и регистрации ---------- */
function initAuthPages() {
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      const email = loginForm.querySelector('input[type="email"]').value.trim();
      const password = loginForm.querySelector('input[type="password"]').value;
      const msg = document.getElementById('auth-msg');
      msg.textContent = 'Входим…';
      try {
        await signIn(email, password);
        location.href = 'account.html';
      } catch (e) {
        msg.textContent = 'Ошибка: неверный логин или пароль';
        msg.className = 'auth-msg bad';
      }
    });
  }
  const regForm = document.getElementById('register-form');
  if (regForm) {
    regForm.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      const email = regForm.querySelector('input[type="email"]').value.trim();
      const password = regForm.querySelector('input[type="password"]').value;
      const msg = document.getElementById('auth-msg');
      msg.textContent = 'Регистрируем…';
      try {
        const r = await signUp(email, password);
        if (r && r.user && !r.session) {
          msg.textContent = 'Готово! Проверьте почту: пришло письмо для подтверждения.';
          msg.className = 'auth-msg ok';
        } else {
          location.href = 'account.html';
        }
      } catch (e) {
        msg.textContent = 'Ошибка: ' + e.message;
        msg.className = 'auth-msg bad';
      }
    });
  }
}

/* ---------- шапка: показываем, кто вошёл ---------- */
function updateAuthUI() {
  const email = currentEmail();
  document.querySelectorAll('[data-auth-email]').forEach(function (el) { el.textContent = email || ''; });
  document.querySelectorAll('[data-auth-login]').forEach(function (el) { el.style.display = email ? 'none' : ''; });
  document.querySelectorAll('[data-auth-account]').forEach(function (el) { el.style.display = email ? '' : 'none'; });
  document.querySelectorAll('[data-auth-logout]').forEach(function (el) {
    el.onclick = signOut;
    el.style.display = email ? '' : 'none';
  });
}

/* ---------- запуск ---------- */
document.addEventListener('DOMContentLoaded', function () {
  updateAuthUI();
  const p = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (p === 'new.html') initServersPage('new');
  else if (p === 'top.html') initServersPage('top');
  else if (p === 'index.html' || p === '') initServersPage('all');
  else if (p === 'add.html') initAddPage();
  else if (p === 'server.html') initServerPage();
  else if (p === 'account.html') initAccountPage();
  initAuthPages();
});
