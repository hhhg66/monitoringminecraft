// ===== Мониторинг Minecraft — логика сайта =====
// Подключение к базе данных Supabase (уже настроено)
const SUPABASE_URL = "https://zreodsvcahvkbfleakmk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_BAJvPLTWuUEghUvKiS3enQ_82jz_voi";

let sb = null;
try {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} catch (e) {
  console.error("Ошибка создания клиента Supabase:", e);
}

function showDbWarning() {
  const b = document.getElementById("dbWarning");
  if (b) b.style.display = "block";
}

async function getCurrentUser() {
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getUser();
    return data && data.user ? data.user : null;
  } catch (e) { return null; }
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function timeAgo(iso) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return "Открылось " + m + " мин. назад";
  const h = Math.round(m / 60);
  if (h < 24) return "Открылось " + h + " ч. назад";
  const d = Math.round(h / 24);
  return "Открылось " + d + " дн. назад";
}

// ---------- Меню ----------
async function initHeader() {
  const menu = document.getElementById("mainMenu");
  if (!menu) return;
  if (!sb) { showDbWarning(); }
  let user = await getCurrentUser();
  let html =
    '<a href="index.html">Сервера Майнкрафт</a>' +
    '<a href="new.html">Новые</a>' +
    '<a href="add.html">Добавить сервер</a>';
  if (user) {
    html += '<a href="account.html">Личный кабинет</a><a href="#" id="logoutLink">Выйти</a>';
  } else {
    html += '<a href="login.html">Вход в ЛК</a>';
  }
  menu.innerHTML = html;
  const lo = document.getElementById("logoutLink");
  if (lo) lo.onclick = async function (e) {
    e.preventDefault();
    await sb.auth.signOut();
    location.href = "index.html";
  };
  const page = location.pathname.split("/").pop() || "index.html";
  menu.querySelectorAll("a").forEach(function (a) {
    if (a.getAttribute("href") === page) a.classList.add("active");
  });
}

// ---------- Загрузка серверов ----------
async function fetchServers() {
  if (!sb) { showDbWarning(); return []; }
  const { data, error } = await sb
    .from("servers")
    .select("*, votes(count)")
    .order("created_at", { ascending: false });
  if (error) { console.error(error); showDbWarning(); return []; }
  return (data || []).map(function (s) {
    s.votesCount = s.votes && s.votes[0] ? s.votes[0].count : 0;
    return s;
  });
}

// ---------- Статус сервера (mcsrvstat.us) ----------
const statusCache = {};
async function fetchStatus(address) {
  if (statusCache[address]) return statusCache[address];
  try {
    const r = await fetch("https://api.mcsrvstat.us/2/" + encodeURIComponent(address));
    const j = await r.json();
    const st = {
      online: !!j.online,
      players: j.players ? (j.players.online + " из " + j.players.max) : "—",
      version: j.version || "—"
    };
    statusCache[address] = st;
    return st;
  } catch (e) {
    const st = { online: false, players: "—", version: "—" };
    statusCache[address] = st;
    return st;
  }
}

// ---------- Голосование ----------
async function vote(serverId, btn) {
  const user = await getCurrentUser();
  if (!user) {
    alert("Чтобы голосовать, войдите в аккаунт или зарегистрируйтесь!");
    location.href = "login.html";
    return;
  }
  btn.disabled = true;
  const { error } = await sb.from("votes").insert({ user_id: user.id, server_id: serverId });
  if (error) {
    if (error.code === "23505") alert("Вы уже голосовали за этот сервер!");
    else alert("Ошибка: " + error.message);
    btn.disabled = false;
    return;
  }
  location.reload();
}

// ---------- Панель версий и тегов ----------
function buildChips(container, values, current, onSelect) {
  if (!container) return;
  container.innerHTML = "";
  values.forEach(function (v) {
    const b = document.createElement("button");
    b.className = "chip" + (v === current ? " active" : "");
    b.textContent = v;
    b.onclick = function () { onSelect(v); };
    container.appendChild(b);
  });
}

// ---------- Таблица (главная) ----------
async function renderTable(servers, container) {
  if (!container) return;
  if (!servers.length) {
    container.innerHTML = '<div class="loading">Серверов пока нет — добавьте первый!</div>';
    return;
  }
  let html = '<table><tr><th>#</th><th>Сервер</th><th>Версия</th><th>Статус</th><th>Игроки</th><th>Голоса</th><th></th></tr>';
  for (let i = 0; i < servers.length; i++) {
    const s = servers[i];
    const st = await fetchStatus(s.address);
    const tags = (s.tags || "").split(",").map(function (t) { return t.trim(); }).filter(Boolean)
      .map(function (t) { return '<span class="tag" data-tag="' + esc(t) + '">' + esc(t) + "</span>"; }).join(" ");
    html +=
      "<tr>" +
      "<td>" + (i + 1) + "</td>" +
      '<td><div class="srv-name">' + esc(s.name) + '</div><div class="srv-ip">' + esc(s.address) + "</div>" +
      (tags ? '<div style="margin-top:6px">' + tags + "</div>" : "") +
      (s.description ? '<div style="color:#8d93a5;font-size:12px;margin-top:4px">' + esc(s.description) + "</div>" : "") +
      "</td>" +
      "<td>" + esc(s.version) + "</td>" +
      '<td><span class="badge ' + (st.online ? "on" : "off") + '">' + (st.online ? "онлайн" : "оффлайн") + "</span></td>" +
      "<td>" + esc(st.players) + "</td>" +
      "<td>" + s.votesCount + "</td>" +
      '<td><button class="gray" data-vote="' + s.id + '">👍</button></td>' +
      "</tr>";
  }
  html += "</table>";
  container.innerHTML = html;
  container.querySelectorAll("[data-vote]").forEach(function (b) {
    b.onclick = function () { vote(b.getAttribute("data-vote"), b); };
  });
  container.querySelectorAll(".tag").forEach(function (t) {
    t.onclick = function () { window.currentTag = t.getAttribute("data-tag"); window.refreshList && window.refreshList(); };
  });
}

// ---------- Карточки (новые) ----------
async function renderCards(servers, container) {
  if (!container) return;
  if (!servers.length) {
    container.innerHTML = '<div class="loading">Пока нет новых серверов — добавьте первый!</div>';
    return;
  }
  container.innerHTML = "";
  for (let i = 0; i < servers.length; i++) {
    const s = servers[i];
    const st = await fetchStatus(s.address);
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML =
      '<span class="newbadge">' + timeAgo(s.created_at) + "</span>" +
      (s.icon_url ? '<img class="icon" src="' + esc(s.icon_url) + '" alt="">' : "") +
      "<h3>" + esc(s.name) + "</h3>" +
      '<div class="ip">' + esc(s.address) + "</div>" +
      '<span class="badge ' + (st.online ? "on" : "off") + '">' + (st.online ? "онлайн · " + esc(st.players) : "оффлайн") + "</span>" +
      (s.description ? "<p>" + esc(s.description) + "</p>" : "") +
      '<div class="row"><span>Версия: ' + esc(s.version) + " · 👍 " + s.votesCount + "</span>" +
      '<button class="gray" data-vote="' + s.id + '">Голосовать</button></div>';
    container.appendChild(div);
  }
  container.querySelectorAll("[data-vote]").forEach(function (b) {
    b.onclick = function () { vote(b.getAttribute("data-vote"), b); };
  });
}

// ---------- Общий список с фильтрами ----------
async function initServerList(areaId, versionBarId, tagBarId, mode) {
  const area = document.getElementById(areaId);
  if (!area) return;
  if (!sb) { showDbWarning(); area.innerHTML = '<div class="loading">База данных не подключена.</div>'; return; }
  area.innerHTML = '<div class="loading">Загружаю сервера…</div>';
  const allServersCache = await fetchServers();

  window.refreshList = async function () {
    let list = allServersCache;
    const ver = window.currentVersion || "Все";
    const tag = window.currentTag || "Все";
    if (ver !== "Все") list = list.filter(function (s) { return s.version === ver; });
    if (tag !== "Все") list = list.filter(function (s) { return (s.tags || "").toLowerCase().indexOf(tag.toLowerCase()) !== -1; });
    buildChips(document.getElementById(versionBarId),
      ["Все"].concat(Array.from(new Set(allServersCache.map(function (s) { return s.version; })))),
      ver, function (v) { window.currentVersion = v; window.refreshList(); });
    buildChips(document.getElementById(tagBarId),
      ["Все"].concat(Array.from(new Set(allServersCache.flatMap(function (s) {
        return (s.tags || "").split(",").map(function (t) { return t.trim(); }).filter(Boolean);
      })))),
      tag, function (t) { window.currentTag = t; window.refreshList(); });
    if (mode === "cards") await renderCards(list, area);
    else await renderTable(list, area);
  };
  await window.refreshList();
}
