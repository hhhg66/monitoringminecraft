
// ====== Данные фильтров ======
const VERSIONS = ["1.18","1.17.1","1.17","1.16.5","1.16.4","1.16.3","1.16.2","1.16.1","1.16","1.15.2","1.15.1","1.15","1.14.4","1.14.3","1.14.2","1.14","1.13.2","1.13.1","1.13","1.12.2","1.12.1","1.12","1.11.2","1.11.1","1.11","1.10.2","1.10","1.9.4","1.9","1.8.8","1.8.3","1.7.10","1.7.2","1.7","1.6.4","1.6","1.5.2","1.5","1.4.7","1.4","ПЕ 1.14","ПЕ 1.11","ПЕ 1.9","ПЕ 1.8","ПЕ 1.5.2","ПЕ 1.5","ПЕ 1.1.5"];

const TAG_GROUPS = {
  "С мини игры": ["Анархия","Скайварс","SkyWars","Egg Wars","Скайф арена","Моб арена","Лайккрафт","Голосовые игры","Паркур","Bed Wars","Прыжки","TNT Run","Build Battle"],
  "С модами": ["Industrial Craft","BuildCraft","Сталкер","Rail Craft","ГТА","RedPower","Forestry","DayZ","TerraFirmaCraft","Millenaire","MineZ","Flan's","Divine RPG","GregTech","Pixelmon","Сумеречный лес","Thaumcraft","Mo'Creatures","ПолемонМД"],
  "Еще": ["Выживание","Креатив","Без регистрации","PVP","Whitelist","Без PVP","Без whitelist","Пиратские","Лицензия","Без лицензии","Кейсы","Кланы","Оружие","Ивенты","RPG","Экономика","Приват","Без привата","PVE","Тюрьма","Лаунчер","Без лаунчера","Дюп","Без дюпа","1000 лвл","Питомцы","Русские","Украинские","С донатом","Без доната","Машины","Флай","Без мини игр","Большой онлайн"]
};

const ROW_COLORS = ["row-blue","row-gray","row-green","row-pink"];

// ====== Хранилище ======
function loadServers(){ try { return JSON.parse(localStorage.getItem("mc_servers") || "[]"); } catch(e){ return []; } }
function saveServers(list){ localStorage.setItem("mc_servers", JSON.stringify(list)); }
function loadUsers(){ try { return JSON.parse(localStorage.getItem("mc_users") || "{}"); } catch(e){ return {}; } }
function saveUsers(u){ localStorage.setItem("mc_users", JSON.stringify(u)); }
function currentUser(){ try { return JSON.parse(localStorage.getItem("mc_session") || "null"); } catch(e){ return null; } }
function esc(s){ return String(s||"").replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }); }
function fmt(n){ return (n||0).toLocaleString("ru-RU"); }

// ====== Проверка онлайна ======
async function checkOnline(ip){
  try {
    const r = await fetch("https://api.mcsrvstat.us/2/" + encodeURIComponent(ip));
    const d = await r.json();
    if (d && d.online) return { online: true, players: (d.players && d.players.online) || 0, max: (d.players && d.players.max) || 0 };
    return { online: false, players: 0, max: 0 };
  } catch(e){ return { online: false, players: 0, max: 0 }; }
}

// ====== Шапка ======
function initHeader(){
  const u = currentUser();
  const link = document.getElementById("authLink");
  if (link && u) { link.textContent = u.name; link.href = "account.html"; }
}

// ====== Фильтры (главная) ======
const fState = { version: null, tags: [] };

function renderFilters(){
  const box = document.getElementById("filters");
  if (!box) return;
  let html = "";
  html += '<div class="fgroup"><span class="fgroup-name">Все версии</span><span class="fbtns" id="verBtns">';
  VERSIONS.forEach(function(v){
    html += '<button class="fbtn' + (fState.version === v ? " sel" : "") + '" data-ver="' + esc(v) + '">' + esc(v) + "</button>";
  });
  html += "</span></div>";
  for (const g in TAG_GROUPS){
    html += '<div class="fgroup"><span class="fgroup-name">' + esc(g) + '</span><span class="fbtns">';
    TAG_GROUPS[g].forEach(function(t){
      html += '<button class="fbtn' + (fState.tags.indexOf(t) >= 0 ? " sel" : "") + '" data-tag="' + esc(t) + '">' + esc(t) + "</button>";
    });
    html += "</span></div>";
  }
  box.innerHTML = html;

  box.querySelectorAll("[data-ver]").forEach(function(b){
    b.onclick = function(){
      const v = b.getAttribute("data-ver");
      fState.version = (fState.version === v) ? null : v;
      renderFilters(); renderSelected(); renderTable();
    };
  });
  box.querySelectorAll("[data-tag]").forEach(function(b){
    b.onclick = function(){
      const t = b.getAttribute("data-tag");
      const i = fState.tags.indexOf(t);
      if (i >= 0) fState.tags.splice(i, 1); else fState.tags.push(t);
      renderFilters(); renderSelected(); renderTable();
    };
  });
}

function renderSelected(){
  const el = document.getElementById("selInfo");
  if (!el) return;
  const parts = [];
  parts.push("версия: " + (fState.version ? fState.version : "любая"));
  parts.push("теги: " + (fState.tags.length ? fState.tags.join(", ") : "нет"));
  el.innerHTML = "Выбрано — " + esc(parts.join("; ")) + ' <button class="reset" id="resetBtn">Сбросить всё</button>';
  const rb = document.getElementById("resetBtn");
  if (rb) rb.onclick = function(){ fState.version = null; fState.tags = []; renderFilters(); renderSelected(); renderTable(); };
}

function filtered(list){
  return list.filter(function(s){
    if (fState.version && s.version !== fState.version) return false;
    if (fState.tags.length){
      const ok = s.tags.some(function(t){ return fState.tags.indexOf(t) >= 0; });
      if (!ok) return false;
    }
    return true;
  });
}

// ====== Строка сервера ======
function serverRowHtml(s, idx){
  const color = ROW_COLORS[idx % ROW_COLORS.length];
  const banner = '<div class="banner" style="background:' + (s.bannerColor || "#4a6fa5") + '"><span>' + esc(s.name) + "</span></div>";
  const rating = (s.votes || 0) * 4000;
  return '<div class="srow ' + color + '" onclick="goServer(\'' + s.id + '\')">' +
    '<div class="num">' + (idx + 1) + "</div>" +
    '<div class="info"><div class="sname">' + esc(s.name) + "</div><div class=\"sdesc\">" + esc(s.description) + "</div>" +
    '<div class="sip">IP: ' + esc(s.ip) + "</div></div>" +
    banner +
    '<div class="col-players"><span class="pl">' + fmt(s.players) + " из " + fmt(s.max) + "</span><span class=\"mx\">" + fmt(5000 + (s.votes||0) * 50) + "</span></div>" +
    '<div class="col-ver">' + esc(s.version) + "</div>" +
    '<div class="col-rate"><span class="rt">' + (s.votes||0) + "+</span><span class=\"rtotal\">" + fmt(rating) + " 💚</span></div>" +
    "</div>";
}

function goServer(id){ location.href = "server.html?id=" + encodeURIComponent(id); }

// ====== Таблицы ======
function renderTable(){
  const wrap = document.getElementById("serverTable");
  if (!wrap) return;
  let list = loadServers();
  if (document.body.getAttribute("data-page") === "index") list = filtered(list);
  if (document.body.getAttribute("data-page") === "new") list.sort(function(a,b){ return (b.createdAt||0) - (a.createdAt||0); });
  if (document.body.getAttribute("data-page") === "top") list.sort(function(a,b){ return (b.votes||0) - (a.votes||0); });
  if (!list.length){
    wrap.innerHTML = '<div class="empty">Пока нет ни одного сервера. Добавьте свой через «Добавить сервер» — он появится здесь.</div>';
    return;
  }
  let html = '<div class="thead"><span>Сервер</span><span></span><span class="th-p">Игроков</span><span class="th-v">Версия</span><span class="th-r">Рейтинг</span></div>';
  list.forEach(function(s, i){
    let row = serverRowHtml(s, i);
    if (document.body.getAttribute("data-page") === "top"){
      if (i === 0) row = row.replace('class="srow', 'class="srow gold');
      if (i === 1) row = row.replace('class="srow', 'class="srow silver');
    }
    html += row;
  });
  wrap.innerHTML = html;
}

// ====== Добавление сервера ======
function tagBoxesHtml(containerSel){
  const box = document.querySelector(containerSel);
  if (!box) return;
  let html = "";
  for (const g in TAG_GROUPS){
    html += '<div class="tag-group"><b>' + esc(g) + "</b>";
    TAG_GROUPS[g].forEach(function(t){
      html += '<label class="tagchk"><input type="checkbox" value="' + esc(t) + '"> ' + esc(t) + "</label>";
    });
    html += "</div>";
  }
  box.innerHTML = html;
}

function versionOptions(sel){
  let html = "";
  VERSIONS.forEach(function(v){ html += '<option' + (v === sel ? " selected" : "") + ">" + esc(v) + "</option>"; });
  return html;
}

function initAdd(){
  tagBoxesHtml("#tagBoxes");
  const vs = document.getElementById("fVersion");
  if (vs) vs.innerHTML = versionOptions("");
  const btn = document.getElementById("checkBtn");
  if (btn) btn.onclick = async function(){
    const ip = document.getElementById("fIp").value.trim();
    const res = document.getElementById("checkRes");
    if (!ip){ res.textContent = "Введите IP."; return; }
    res.textContent = "Проверяю...";
    const r = await checkOnline(ip);
    res.textContent = r.online ? "Сервер онлайн! Игроков: " + r.players + " из " + r.max : "Сервер не отвечает (можно добавить всё равно, но онлайна не будет).";
  };
  const form = document.getElementById("addForm");
  if (form) form.onsubmit = async function(e){
    e.preventDefault();
    const u = currentUser();
    const name = document.getElementById("fName").value.trim();
    const ip = document.getElementById("fIp").value.trim();
    if (!name || !ip){ alert("Заполните название и IP."); return; }
    const tags = [];
    document.querySelectorAll("#tagBoxes input:checked").forEach(function(c){ tags.push(c.value); });
    let players = 0, max = 0;
    const r = await checkOnline(ip);
    if (r.online){ players = r.players; max = r.max; }
    const colors = ["#4a6fa5","#a54a6f","#6fa54a","#a5834a"];
    const s = {
      id: String(Date.now()),
      name: name, ip: ip,
      version: document.getElementById("fVersion").value,
      description: document.getElementById("fDesc").value.trim(),
      tags: tags, votes: 0, players: players, max: max,
      createdAt: Date.now(), addedBy: u ? u.name : "гость",
      bannerColor: colors[Math.floor(Math.random()*colors.length)],
      comments: []
    };
    const list = loadServers();
    list.push(s); saveServers(list);
    alert("Сервер добавлен!");
    location.href = "server.html?id=" + s.id;
  };
}

// ====== Страница сервера ======
function likedIds(){ try { return JSON.parse(localStorage.getItem("mc_liked") || "[]"); } catch(e){ return []; } }

function initServer(){
  const id = new URLSearchParams(location.search).get("id");
  const list = loadServers();
  const s = list.find(function(x){ return x.id === id; });
  const wrap = document.getElementById("serverCard");
  if (!s){ wrap.innerHTML = '<div class="empty">Сервер не найден.</div>'; return; }
  wrap.innerHTML =
    '<div class="scard"><div class="sbanner" style="background:' + (s.bannerColor || "#4a6fa5") + '"><span>' + esc(s.name) + "</span></div>" +
    '<div class="srows"><div>IP: <b>' + esc(s.ip) + "</b></div>" +
    '<div>Версия: <b class="ver">' + esc(s.version) + "</b></div>" +
    '<div>Игроков: <b class="pl">' + fmt(s.players) + " из " + fmt(s.max) + "</b></div>" +
    '<div>Рейтинг: <b class="rtotal">' + fmt((s.votes||0) * 4000) + " 💚</b></div>" +
    '<div>Теги: ' + (s.tags.length ? esc(s.tags.join(", ")) : "нет") + "</div>" +
    '<div>Описание: ' + esc(s.description || "—") + "</div></div>" +
    '<button class="likebtn" id="likeBtn">👍 Нравится (' + (s.votes||0) + ")</button></div>" +
    '<h3>Комментарии</h3><div id="comments"></div>' +
    (currentUser() ? '<textarea id="cText" rows="2" placeholder="Ваш комментарий"></textarea><button id="cSend">Отправить</button>' : '<div class="empty">Войдите, чтобы комментировать.</div>');

  const lb = document.getElementById("likeBtn");
  if (lb){
    lb.onclick = function(){
      const liked = likedIds();
      if (liked.indexOf(s.id) >= 0){ alert("Вы уже ставили лайк этому серверу."); return; }
      s.votes = (s.votes || 0) + 1;
      const all = loadServers();
      const i = all.findIndex(function(x){ return x.id === s.id; });
      all[i] = s; saveServers(all);
      liked.push(s.id); localStorage.setItem("mc_liked", JSON.stringify(liked));
      initServer();
    };
  }
  renderComments(s);
  const send = document.getElementById("cSend");
  if (send) send.onclick = function(){
    const t = document.getElementById("cText").value.trim();
    if (!t) return;
    s.comments = s.comments || [];
    s.comments.push({ user: currentUser().name, text: t, date: new Date().toLocaleString("ru-RU") });
    const all = loadServers();
    const i = all.findIndex(function(x){ return x.id === s.id; });
    all[i] = s; saveServers(all);
    initServer();
  };
}

function renderComments(s){
  const box = document.getElementById("comments");
  if (!box) return;
  if (!s.comments || !s.comments.length){ box.innerHTML = '<div class="empty">Комментариев пока нет.</div>'; return; }
  box.innerHTML = s.comments.map(function(c){
    return '<div class="comment"><b>' + esc(c.user) + '</b> <span class="cdate">' + esc(c.date) + "</span><div>" + esc(c.text) + "</div></div>";
  }).join("");
}

// ====== Вход / регистрация ======
function initLogin(){
  const f = document.getElementById("loginForm");
  if (!f) return;
  f.onsubmit = function(e){
    e.preventDefault();
    const name = document.getElementById("lName").value.trim();
    const pass = document.getElementById("lPass").value;
    const users = loadUsers();
    if (!users[name] || users[name] !== pass){ alert("Неверное имя или пароль."); return; }
    localStorage.setItem("mc_session", JSON.stringify({ name: name }));
    location.href = "account.html";
  };
}

function initRegister(){
  const f = document.getElementById("regForm");
  if (!f) return;
  f.onsubmit = function(e){
    e.preventDefault();
    const name = document.getElementById("rName").value.trim();
    const pass = document.getElementById("rPass").value;
    if (!name || pass.length < 3){ alert("Имя не пустое, пароль от 3 символов."); return; }
    const users = loadUsers();
    if (users[name]){ alert("Такое имя уже занято."); return; }
    users[name] = pass; saveUsers(users);
    localStorage.setItem("mc_session", JSON.stringify({ name: name }));
    location.href = "account.html";
  };
}

// ====== Личный кабинет ======
function initAccount(){
  const u = currentUser();
  const wrap = document.getElementById("accBox");
  if (!wrap) return;
  if (!u){ wrap.innerHTML = '<div class="empty">Войдите, чтобы управлять своими серверами. <a href="login.html">Вход</a></div>'; return; }
  wrap.innerHTML = "<h2>Мои сервера (" + esc(u.name) + ')</h2><div id="myList"></div><button id="addNew" class="primary">+ Добавить сервер</button> <button id="logout">Выйти</button>';
  document.getElementById("addNew").onclick = function(){ location.href = "add.html"; };
  document.getElementById("logout").onclick = function(){ localStorage.removeItem("mc_session"); location.href = "index.html"; };
  renderMyList(u);
}

function renderMyList(u){
  const box = document.getElementById("myList");
  const mine = loadServers().filter(function(s){ return s.addedBy === u.name; });
  if (!mine.length){ box.innerHTML = '<div class="empty">У вас пока нет серверов.</div>'; return; }
  box.innerHTML = mine.map(function(s){
    return '<div class="mysrv"><b>' + esc(s.name) + "</b> <span class='muted'>(" + esc(s.ip) + ", " + esc(s.version) + ")</span> " +
      '<button data-edit="' + s.id + '">Редактировать</button><button data-del="' + s.id + '">Удалить</button></div>';
  }).join("");
  box.querySelectorAll("[data-del]").forEach(function(b){
    b.onclick = function(){
      if (!confirm("Удалить сервер?")) return;
      saveServers(loadServers().filter(function(x){ return x.id !== b.getAttribute("data-del"); }));
      renderMyList(u);
    };
  });
  box.querySelectorAll("[data-edit]").forEach(function(b){
    b.onclick = function(){
      const id = b.getAttribute("data-edit");
      const all = loadServers();
      const s = all.find(function(x){ return x.id === id; });
      const name = prompt("Название:", s.name); if (name === null) return;
      const ip = prompt("IP:", s.ip); if (ip === null) return;
      const ver = prompt("Версия:", s.version); if (ver === null) return;
      const desc = prompt("Описание:", s.description || ""); if (desc === null) return;
      s.name = name.trim() || s.name; s.ip = ip.trim() || s.ip; s.version = ver.trim() || s.version; s.description = desc.trim();
      const i = all.findIndex(function(x){ return x.id === id; });
      all[i] = s; saveServers(all);
      renderMyList(u);
    };
  });
}

// ====== Запуск ======
document.addEventListener("DOMContentLoaded", function(){
  initHeader();
  const page = document.body.getAttribute("data-page");
  if (page === "index"){ renderFilters(); renderSelected(); renderTable(); }
  if (page === "new" || page === "top") renderTable();
  if (page === "add") initAdd();
  if (page === "server") initServer();
  if (page === "login") initLogin();
  if (page === "register") initRegister();
  if (page === "account") initAccount();
});
