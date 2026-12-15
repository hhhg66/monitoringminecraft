
// ================= НАСТРОЙКИ ПОДКЛЮЧЕНИЯ (уже вшиты) =================
const SUPABASE_URL = "https://zreodsvcahvkbfleakmk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_BAJvPLTWuUEghUvKiS3enQ_82jz_voi";

let sb = null;

// Инициализация
function initSupabase() {
  try {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (e) {
    console.error("Ошибка создания клиента:", e);
    showDbWarning();
    return;
  }
  checkConnection();
}

async function checkConnection() {
  try {
    const { error } = await sb.from("servers").select("id").limit(1);
    if (error) {
      console.error("База ответила ошибкой:", error.message);
      showDbWarning();
    } else {
      hideDbWarning();
    }
  } catch (e) {
    console.error("Нет связи с базой:", e);
    showDbWarning();
  }
}

function showDbWarning() {
  const w = document.getElementById("db-warning");
  if (w) w.style.display = "block";
}
function hideDbWarning() {
  const w = document.getElementById("db-warning");
  if (w) w.style.display = "none";
}

// ================= АВТОРИЗАЦИЯ =================
async function getCurrentUser() {
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data && data.user ? data.user : null;
}

async function updateHeaderAuth() {
  const user = await getCurrentUser();
  const authArea = document.getElementById("auth-area");
  if (!authArea) return;
  if (user) {
    let nick = user.email;
    try {
      const { data: p } = await sb.from("profiles").select("nickname").eq("id", user.id).single();
      if (p && p.nickname) nick = p.nickname;
    } catch (e) {}
    authArea.innerHTML = '<a href="account.html" class="btn btn-small">Личный кабинет (' + escapeHtml(nick) + ')</a>';
  } else {
    authArea.innerHTML = '<a href="login.html" class="btn btn-small">Войти</a>';
  }
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function doRegister(event) {
  event.preventDefault();
  const msg = document.getElementById("auth-msg");
  const email = document.getElementById("reg-email").value.trim();
  const nick  = document.getElementById("reg-nick").value.trim();
  const pass  = document.getElementById("reg-pass").value;
  if (!sb) { msg.textContent = "База не подключена"; return false; }
  const { data, error } = await sb.auth.signUp({ email: email, password: pass });
  if (error) { msg.textContent = "Ошибка: " + error.message; return false; }
  if (data.user) {
    await sb.from("profiles").insert({ id: data.user.id, nickname: nick });
  }
  msg.textContent = data.session
    ? "Готово! Перенаправляю в кабинет..."
    : "Аккаунт создан. Если сайт просит подтвердить почту — отключи Confirm email в Supabase и войди.";
  if (data.session) setTimeout(() => location.href = "account.html", 1200);
  return false;
}

async function doLogin(event) {
  event.preventDefault();
  const msg = document.getElementById("auth-msg");
  const email = document.getElementById("login-email").value.trim();
  const pass  = document.getElementById("login-pass").value;
  if (!sb) { msg.textContent = "База не подключена"; return false; }
  const { error } = await sb.auth.signInWithPassword({ email: email, password: pass });
  if (error) { msg.textContent = "Ошибка: " + error.message; return false; }
  msg.textContent = "Вход выполнен! Открываю кабинет...";
  setTimeout(() => location.href = "account.html", 800);
  return false;
}

async function doLogout() {
  if (sb) await sb.auth.signOut();
  location.href = "index.html";
}

// ================= СЕРВЕРЫ =================
function timeAgo(ts) {
  const m = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (m < 1) return "только что";
  if (m < 60) return "Открылось " + m + " мин. назад";
  const h = Math.floor(m / 60);
  if (h < 24) return "Открылось " + h + " ч. назад";
  const d = Math.floor(h / 24);
  return "Открылось " + d + " дн. назад";
}

async function loadServersList() {
  const tbody = document.getElementById("servers-body");
  if (!tbody) return;
  if (!sb) return;
  const { data: servers, error } = await sb.from("servers").select("*").order("created_at", { ascending: false });
  if (error) { console.error(error); showDbWarning(); return; }
  hideDbWarning();

  // голоса
  const { data: votes } = await sb.from("votes").select("server_id,user_id");
  const countMap = {}, mineSet = {};
  const user = await getCurrentUser();
  (votes || []).forEach(v => {
    countMap[v.server_id] = (countMap[v.server_id] || 0) + 1;
    if (user && v.user_id === user.id) mineSet[v.server_id] = true;
  });

  const search = (document.getElementById("search-input") || {}).value || "";
  const verFilter = (document.getElementById("ver-filter") || {}).value || "";
  const q = search.toLowerCase();
  const rows = (servers || []).filter(s =>
    (!q || (s.name || "").toLowerCase().includes(q) || (s.tags || "").toLowerCase().includes(q)) &&
    (!verFilter || s.version === verFilter)
  );

  tbody.innerHTML = "";
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty">Серверов пока нет — добавь первый!</td></tr>';
    return;
  }
  const sorted = rows.slice().sort((a, b) => (countMap[b.id] || 0) - (countMap[a.id] || 0));
  sorted.forEach((s, i) => {
    const tr = document.createElement("tr");
    const voted = mineSet[s.id];
    tr.innerHTML =
      '<td>' + (i + 1) + '</td>' +
      '<td class="name-cell">' + escapeHtml(s.name) + '</td>' +
      '<td class="desc-cell">' + escapeHtml(s.description || "") + '</td>' +
      '<td>' + escapeHtml(s.version || "") + '</td>' +
      '<td><span class="addr" title="Нажми, чтобы скопировать" onclick="copyAddr(this)">' + escapeHtml(s.address || "") + '</span></td>' +
      '<td>' + (countMap[s.id] || 0) + '</td>' +
      '<td><button class="btn btn-small vote-btn' + (voted ? " voted" : "") + '" onclick="vote(' + s.id + ', this)">' + (voted ? "✔ Голос учтён" : "Голосовать") + '</button></td>';
    tbody.appendChild(tr);
  });
}

function copyAddr(el) {
  const text = el.textContent;
  if (navigator.clipboard) navigator.clipboard.writeText(text);
  const old = el.textContent;
  el.textContent = "Скопировано!";
  setTimeout(() => { el.textContent = old; }, 900);
}

async function vote(serverId, btn) {
  const user = await getCurrentUser();
  if (!user) { location.href = "login.html"; return; }
  const { data: existing } = await sb.from("votes").select("id").eq("server_id", serverId).eq("user_id", user.id);
  if (existing && existing.length) {
    await sb.from("votes").delete().eq("server_id", serverId).eq("user_id", user.id);
  } else {
    await sb.from("votes").insert({ server_id: serverId, user_id: user.id });
  }
  loadServersList();
}

async function loadNewServers() {
  const grid = document.getElementById("new-grid");
  if (!grid) return;
  if (!sb) return;
  const { data: servers, error } = await sb.from("servers").select("*").order("created_at", { ascending: false }).limit(12);
  if (error) { console.error(error); showDbWarning(); return; }
  hideDbWarning();
  grid.innerHTML = "";
  if (!servers || !servers.length) {
    grid.innerHTML = '<p class="empty">Пока нет ни одного сервера. Добавь первый на странице «Добавить сервер»!</p>';
    return;
  }
  servers.forEach(s => {
    const card = document.createElement("div");
    card.className = "server-card";
    card.innerHTML =
      '<div class="card-title">' + escapeHtml(s.name) + '</div>' +
      '<div class="card-badge">' + timeAgo(s.created_at) + '</div>' +
      '<div class="card-desc">' + escapeHtml(s.description || "") + '</div>' +
      '<div class="card-meta">Версия: ' + escapeHtml(s.version || "—") + '</div>' +
      '<div class="card-meta">Адрес: <span class="addr" onclick="copyAddr(this)">' + escapeHtml(s.address || "") + '</span></div>' +
      (s.tags ? '<div class="card-tags">' + escapeHtml(s.tags).split(",").map(t => '<span class="tag">' + escapeHtml(t.trim()) + '</span>').join("") + '</div>' : "");
    grid.appendChild(card);
  });
}

async function addServerPublic(event) {
  event.preventDefault();
  const msg = document.getElementById("add-msg");
  if (!sb) { msg.textContent = "База не подключена"; return false; }
  const rec = {
    name: document.getElementById("srv-name").value.trim(),
    description: document.getElementById("srv-desc").value.trim(),
    address: document.getElementById("srv-addr").value.trim(),
    version: document.getElementById("srv-ver").value,
    tags: document.getElementById("srv-tags").value.trim()
  };
  if (!rec.name || !rec.address) { msg.textContent = "Заполни название и адрес"; return false; }
  const { error } = await sb.from("servers").insert(rec);
  if (error) { msg.textContent = "Ошибка: " + error.message; return false; }
  msg.textContent = "Сервер добавлен!";
  setTimeout(() => location.href = "new.html", 900);
  return false;
}

// ================= ЛИЧНЫЙ КАБИНЕТ =================
async function loadAccount() {
  const authBox = document.getElementById("account-auth");
  const mainBox = document.getElementById("account-main");
  if (!authBox || !mainBox) return;
  const user = await getCurrentUser();
  if (!user) {
    authBox.style.display = "block";
    mainBox.style.display = "none";
    return;
  }
  authBox.style.display = "none";
  mainBox.style.display = "block";
  let nick = user.email;
  try {
    const { data: p } = await sb.from("profiles").select("nickname").eq("id", user.id).single();
    if (p && p.nickname) nick = p.nickname;
  } catch (e) {}
  document.getElementById("acc-nick").textContent = nick;

  const { data: mine, error } = await sb.from("servers").select("*").eq("owner_id", user.id).order("created_at", { ascending: false });
  const list = document.getElementById("my-servers");
  list.innerHTML = "";
  if (error) { console.error(error); }
  if (!mine || !mine.length) {
    list.innerHTML = '<p class="empty">У тебя пока нет своих серверов. Добавь через форму ниже — и станешь его админом.</p>';
    return;
  }
  mine.forEach(s => {
    const item = document.createElement("div");
    item.className = "my-server";
    item.innerHTML =
      '<div class="my-server-head"><b>' + escapeHtml(s.name) + '</b>' +
      '<span class="my-server-actions">' +
      '<button class="btn btn-small" onclick=\'editServer(' + JSON.stringify(s).replace(/'/g, "&#39;") + ')\'>Изменить</button> ' +
      '<button class="btn btn-small btn-danger" onclick="deleteServer(' + s.id + ')">Удалить</button></span></div>' +
      '<div class="card-meta">Адрес: ' + escapeHtml(s.address || "") + ' · Версия: ' + escapeHtml(s.version || "") + '</div>';
    list.appendChild(item);
  });
}

let editingId = null;

function editServer(s) {
  editingId = s.id;
  document.getElementById("srv-name").value = s.name || "";
  document.getElementById("srv-desc").value = s.description || "";
  document.getElementById("srv-addr").value = s.address || "";
  document.getElementById("srv-ver").value = s.version || "1.20+";
  document.getElementById("srv-tags").value = s.tags || "";
  document.getElementById("acc-form-title").textContent = "Изменение сервера";
  document.getElementById("acc-submit").textContent = "Сохранить";
  document.getElementById("acc-cancel").style.display = "inline-block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEdit() {
  editingId = null;
  document.getElementById("acc-form-title").textContent = "Добавить свой сервер";
  document.getElementById("acc-submit").textContent = "Добавить сервер";
  document.getElementById("acc-cancel").style.display = "none";
  ["srv-name","srv-desc","srv-addr","srv-tags"].forEach(id => document.getElementById(id).value = "");
}

async function saveOwnServer(event) {
  event.preventDefault();
  const msg = document.getElementById("acc-msg");
  const user = await getCurrentUser();
  if (!user) { location.href = "login.html"; return false; }
  const rec = {
    name: document.getElementById("srv-name").value.trim(),
    description: document.getElementById("srv-desc").value.trim(),
    address: document.getElementById("srv-addr").value.trim(),
    version: document.getElementById("srv-ver").value,
    tags: document.getElementById("srv-tags").value.trim(),
    owner_id: user.id
  };
  if (!rec.name || !rec.address) { msg.textContent = "Заполни название и адрес"; return false; }
  let error;
  if (editingId) {
    ({ error } = await sb.from("servers").update(rec).eq("id", editingId).eq("owner_id", user.id));
  } else {
    ({ error } = await sb.from("servers").insert(rec));
  }
  if (error) { msg.textContent = "Ошибка: " + error.message; return false; }
  msg.textContent = editingId ? "Изменения сохранены!" : "Сервер добавлен!";
  cancelEdit();
  loadAccount();
  return false;
}

async function deleteServer(id) {
  if (!confirm("Удалить этот сервер?")) return;
  await sb.from("servers").delete().eq("id", id);
  loadAccount();
}

// Запуск при загрузке страницы
document.addEventListener("DOMContentLoaded", () => {
  if (!window.supabase) { showDbWarning(); return; }
  initSupabase();
  updateHeaderAuth();
  if (document.getElementById("servers-body")) loadServersList();
  if (document.getElementById("new-grid")) loadNewServers();
  if (document.getElementById("account-main")) loadAccount();
});
