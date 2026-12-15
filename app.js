
// ============================================================
// НАСТРОЙКА БАЗЫ. Открой Supabase -> Project Settings -> API,
// скопируй "Project URL" и "anon public key" и вставь ниже.
// Пока тут стоят заглушки — сайт покажет предупреждение вверху.
// ============================================================
const SUPABASE_URL = "https://zreodsvcahvkbfleakmk.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_BAJvPLTWuUEghUvKiS3enQ_82jz_voi";

let sb = null;
try {
  if (SUPABASE_URL.startsWith("https://") && typeof supabase !== "undefined") {
    sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
} catch (e) { console.error(e); }

function showConfigWarning() {
  if (!sb) {
    const b = document.getElementById("cfg-banner");
    if (b) b.style.display = "block";
  }
}

let user = null;

async function initAuth() {
  showConfigWarning();
  if (!sb) return;
  const out = document.getElementById("nav-logout");
  if (out) out.addEventListener("click", function (e) {
    e.preventDefault();
    sb.auth.signOut().then(function () { location.href = "login.html"; });
  });
  sb.auth.onAuthStateChange(function (_e, s) { user = s ? s.user : null; updateNav(); });
  const { data } = await sb.auth.getSession();
  user = data && data.session ? data.session.user : null;
  updateNav();
}

function updateNav() {
  const l = document.getElementById("nav-login");
  const a = document.getElementById("nav-account");
  const o = document.getElementById("nav-logout");
  if (!l) return;
  if (user) { l.hidden = true; a.hidden = false; o.hidden = false; }
  else { l.hidden = false; a.hidden = true; o.hidden = true; }
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function plural(n, a, b, c) {
  const m = n % 10, h = n % 100;
  if (m === 1 && h !== 11) return a;
  if (m >= 2 && m <= 4 && (h < 10 || h >= 20)) return b;
  return c;
}

function fmtAgo(iso) {
  const m = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return "Открылось " + m + " " + plural(m, "минуту", "минуты", "минут") + " назад";
  const h = Math.floor(m / 60);
  if (h < 24) return "Открылось " + h + " " + plural(h, "час", "часа", "часов") + " назад";
  const d = Math.floor(h / 24);
  return "Открылось " + d + " " + plural(d, "день", "дня", "дней") + " назад";
}

const statusCache = {};
async function getStatus(address) {
  const now = Date.now();
  const c = statusCache[address];
  if (c && now - c.t < 60000) return c.v;
  try {
    const r = await fetch("https://api.mcsrvstat.us/3/" + encodeURIComponent(address));
    const j = await r.json();
    const v = {
      online: !!j.online,
      players: j.players ? j.players.online : 0,
      max: j.players ? j.players.max : 0,
      version: j.version || "",
      icon: j.icon || ""
    };
    statusCache[address] = { t: now, v: v };
    return v;
  } catch (e) {
    return { online: false, players: 0, max: 0, version: "", icon: "" };
  }
}

const TAGS = ["С мини играми","Выживание","Анархия","Без привата","PvP","Whitelist","Дюп","Экономика","РПГ","Bed Wars","SkyBlock","С модами","Питомцы","Кланы","Креатив","1000 лвл"];

async function fetchServers() {
  const { data, error } = await sb.from("servers").select("*").order("created_at", { ascending: false });
  if (error) { console.error(error); return []; }
  return data || [];
}

async function fetchVotes() {
  const { data } = await sb.from("votes").select("server_id, user_id");
  return data || [];
}

function renderVersionChips(el, servers, active, onPick) {
  const vers = [...new Set(servers.map(function (s) { return (s.version || "").trim(); }).filter(Boolean))].sort();
  let html = '<button class="chip' + (active === "all" ? " on" : "") + '" data-v="all">Все версии</button>';
  for (const v of vers) html += '<button class="chip' + (active === v ? " on" : "") + '" data-v="' + esc(v) + '">' + esc(v) + "</button>";
  el.innerHTML = html;
  el.querySelectorAll(".chip").forEach(function (b) { b.addEventListener("click", function () { onPick(b.dataset.v); }); });
}

function renderTagChips(el, active, onPick) {
  let html = '<button class="chip' + (active === "all" ? " on" : "") + '" data-t="all">Все теги</button>';
  for (const t of TAGS) html += '<button class="chip' + (active === t ? " on" : "") + '" data-t="' + esc(t) + '">' + esc(t) + "</button>";
  el.innerHTML = html;
  el.querySelectorAll(".chip").forEach(function (b) { b.addEventListener("click", function () { onPick(b.dataset.t); }); });
}

function hasTag(s, t) {
  return (s.tags || "").split(",").map(function (x) { return x.trim(); }).includes(t);
}

// ---------- ГЛАВНАЯ (Топ серверов) ----------
async function pageIndex() {
  await initAuth();
  if (!sb) return;
  let servers = await fetchServers();
  let votes = await fetchVotes();
  let curV = "all", curT = "all";
  const chipsV = document.getElementById("versions");
  const chipsT = document.getElementById("tags");
  const tbody = document.getElementById("server-rows");

  function voteCount(id) { return votes.filter(function (v) { return v.server_id === id; }).length; }

  async function render() {
    let list = servers.filter(function (s) {
      return (curV === "all" || s.version === curV) && (curT === "all" || hasTag(s, curT));
    });
    list = list.slice().sort(function (a, b) {
      return voteCount(b.id) - voteCount(a.id) || new Date(b.created_at) - new Date(a.created_at);
    });
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="muted">Серверов пока нет. Добавьте первый на странице «Добавить сервер».</td></tr>';
      return;
    }
    let html = "";
    list.forEach(function (s, i) {
      const voted = user && votes.some(function (v) { return v.server_id === s.id && v.user_id === user.id; });
      html += '<tr><td class="num">' + (i + 1) + "</td>"
        + '<td><span class="sname">' + esc(s.name) + "</span>"
        + '<div class="sip">IP: <code>' + esc(s.address) + "</code></div>"
        + (s.description ? '<div class="sdesc">' + esc(s.description) + "</div>" : "") + "</td>"
        + '<td><div class="banner">' + (s.banner_url ? '<img src="' + esc(s.banner_url) + '">' : esc(s.name)) + "</div></td>"
        + '<td class="players" id="p-' + i + '">…</td>'
        + '<td id="v-' + i + '">' + esc(s.version || "") + "</td>"
        + '<td class="rating"><div class="vcount">' + voteCount(s.id) + " 👍</div>"
        + '<button class="vote" data-i="' + i + '">' + (voted ? "✓ Вы проголосовали" : "👍 Голосовать") + "</button></td></tr>";
    });
    tbody.innerHTML = html;
    tbody.querySelectorAll(".vote").forEach(function (b) {
      b.addEventListener("click", function () { toggleVote(list[+b.dataset.i], b); });
    });
    const st = await Promise.all(list.map(function (s) { return getStatus(s.address); }));
    st.forEach(function (x, i) {
      const p = document.getElementById("p-" + i);
      if (p) {
        p.textContent = x.online ? (x.players + " из " + x.max) : "оффлайн";
        p.className = "players" + (x.online ? "" : " off");
      }
      if (!list[i].version) {
        const vv = document.getElementById("v-" + i);
        if (vv) vv.textContent = x.version || "";
      }
    });
  }

  async function toggleVote(s) {
    if (!user) { location.href = "login.html"; return; }
    const mine = votes.find(function (v) { return v.server_id === s.id && v.user_id === user.id; });
    if (mine) {
      await sb.from("votes").delete().match({ server_id: s.id, user_id: user.id });
    } else {
      await sb.from("votes").insert({ server_id: s.id, user_id: user.id });
    }
    votes = await fetchVotes();
    render();
  }

  renderVersionChips(chipsV, servers, curV, function (v) { curV = v; render(); });
  renderTagChips(chipsT, curT, function (t) { curT = t; render(); });
  render();
}

// ---------- НОВЫЕ СЕРВЕРА ----------
async function pageNew() {
  await initAuth();
  if (!sb) return;
  const listEl = document.getElementById("new-list");
  const chips = document.getElementById("versions");
  let curV = "all";

  async function render() {
    const servers = await fetchServers();
    renderVersionChips(chips, servers, curV, function (v) { curV = v; render(); });
    const list = servers.filter(function (s) { return curV === "all" || s.version === curV; });
    if (!list.length) {
      listEl.innerHTML = '<p class="muted">Пока нет новых серверов. Добавьте первый!</p>';
      return;
    }
    listEl.innerHTML = list.map(function (s, i) {
      return '<div class="newcard">'
        + '<div class="avatar" id="av-' + i + '">' + (s.icon_url ? '<img src="' + esc(s.icon_url) + '">' : "") + "</div>"
        + '<div class="nc-main"><div class="nc-name">' + esc(s.name) + "</div>"
        + '<div class="nc-ip">IP: <code>' + esc(s.address) + "</code></div>"
        + '<div class="nc-meta">версия: <b class="blue">' + esc(s.version || "—") + '</b> <span class="muted">' + fmtAgo(s.created_at) + "</span></div>"
        + (s.description ? '<div class="sdesc">' + esc(s.description) + "</div>" : "") + "</div>"
        + '<div class="nc-side"><div class="picon">👥</div><div class="pbadge" id="pb-' + i + '">…</div></div></div>';
    }).join("");
    await Promise.all(list.map(async function (s, i) {
      const st = await getStatus(s.address);
      const pb = document.getElementById("pb-" + i);
      if (pb) {
        pb.textContent = st.online ? (st.players + " из " + st.max) : "оффлайн";
        pb.className = "pbadge" + (st.online ? "" : " off");
      }
      const av = document.getElementById("av-" + i);
      if (av && !s.icon_url && st.icon) av.innerHTML = '<img src="' + st.icon + '">';
    }));
  }

  render();
}

// ---------- ДОБАВИТЬ СЕРВЕР (без владения) ----------
async function pageAdd() {
  await initAuth();
  const form = document.getElementById("add-form");
  const msg = document.getElementById("add-msg");
  if (!sb) { form.hidden = true; return; }
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const address = document.getElementById("f-address").value.trim();
    if (!address) { msg.innerHTML = '<span class="msg-err">Введите адрес сервера.</span>'; return; }
    const row = {
      address: address,
      name: document.getElementById("f-name").value.trim() || "Без названия",
      version: document.getElementById("f-version").value.trim(),
      description: document.getElementById("f-desc").value.trim(),
      tags: document.getElementById("f-tags").value.trim(),
      banner_url: document.getElementById("f-banner").value.trim(),
      icon_url: document.getElementById("f-icon").value.trim()
    };
    const { error } = await sb.from("servers").insert(row);
    if (error) {
      const dup = String(error.message || "").indexOf("duplicate") >= 0 || error.code === "23505";
      msg.innerHTML = '<span class="msg-err">' + (dup ? "Такой сервер уже есть в мониторинге." : "Ошибка: " + esc(error.message)) + "</span>";
    } else {
      msg.innerHTML = '<span class="msg-ok">✓ Сервер добавлен! Сейчас перебросим в «Новые сервера»…</span>';
      setTimeout(function () { location.href = "new.html"; }, 1200);
    }
  });
}

// ---------- ВХОД ----------
async function pageLogin() {
  await initAuth();
  const form = document.getElementById("login-form");
  const msg = document.getElementById("login-msg");
  if (!sb) { form.hidden = true; return; }
  if (user) { location.href = "account.html"; return; }
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({
      email: document.getElementById("l-email").value.trim(),
      password: document.getElementById("l-pass").value
    });
    if (error) msg.innerHTML = '<span class="msg-err">' + esc(error.message) + "</span>";
    else location.href = "account.html";
  });
}

// ---------- РЕГИСТРАЦИЯ ----------
async function pageRegister() {
  await initAuth();
  const form = document.getElementById("reg-form");
  const msg = document.getElementById("reg-msg");
  if (!sb) { form.hidden = true; return; }
  if (user) { location.href = "account.html"; return; }
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const pass = document.getElementById("r-pass").value;
    if (pass.length < 6) { msg.innerHTML = '<span class="msg-err">Пароль должен быть не короче 6 символов.</span>'; return; }
    const { data, error } = await sb.auth.signUp({
      email: document.getElementById("r-email").value.trim(),
      password: pass,
      options: { data: { display_name: document.getElementById("r-name").value.trim() } }
    });
    if (error) {
      msg.innerHTML = '<span class="msg-err">' + esc(error.message) + "</span>";
    } else if (data.session) {
      location.href = "account.html";
    } else {
      msg.innerHTML = '<span class="msg-ok">Аккаунт создан! Если включено подтверждение почты — проверь письмо, потом войди.</span>';
    }
  });
}

// ---------- ЛИЧНЫЙ КАБИНЕТ ----------
async function pageAccount() {
  await initAuth();
  const authBox = document.getElementById("acc-auth");
  const body = document.getElementById("acc-body");
  if (!sb) { authBox.hidden = false; authBox.textContent = "База не подключена: вставь URL и ключ в файл app.js."; return; }
  if (!user) { authBox.hidden = false; return; }
  body.hidden = false;
  document.getElementById("acc-email").textContent = user.email;

  const ownForm = document.getElementById("own-add");
  const ownMsg = document.getElementById("own-msg");
  ownForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const { error } = await sb.from("servers").insert({
      address: document.getElementById("o-address").value.trim(),
      name: document.getElementById("o-name").value.trim() || "Без названия",
      version: document.getElementById("o-version").value.trim(),
      description: document.getElementById("o-desc").value.trim(),
      tags: document.getElementById("o-tags").value.trim(),
      banner_url: document.getElementById("o-banner").value.trim(),
      icon_url: document.getElementById("o-icon").value.trim(),
      owner_id: user.id,
      owner_name: (user.user_metadata && user.user_metadata.display_name) || user.email
    });
    if (error) {
      const dup = String(error.message || "").indexOf("duplicate") >= 0 || error.code === "23505";
      ownMsg.innerHTML = '<span class="msg-err">' + (dup ? "Такой сервер уже есть в мониторинге." : "Ошибка: " + esc(error.message)) + "</span>";
    } else {
      ownMsg.innerHTML = '<span class="msg-ok">✓ Сервер добавлен, ты его владелец!</span>';
      renderMine();
    }
  });

  async function renderMine() {
    const box = document.getElementById("my-list");
    const { data } = await sb.from("servers").select("*").eq("owner_id", user.id).order("created_at", { ascending: false });
    const mine = data || [];
    if (!mine.length) {
      box.innerHTML = '<p class="muted">У тебя пока нет своих серверов. Добавь ниже — и ты станешь его владельцем.</p>';
      return;
    }
    box.innerHTML = mine.map(function (s, i) {
      return '<div class="myserver"><b>' + esc(s.address) + "</b>"
        + '<label>Название: <input id="m-name-' + i + '" value="' + esc(s.name) + '"></label>'
        + '<label>Версия: <input id="m-version-' + i + '" value="' + esc(s.version || "") + '"></label>'
        + '<label>Краткое описание: <input id="m-desc-' + i + '" value="' + esc(s.description || "") + '"></label>'
        + '<label>Теги (через запятую): <input id="m-tags-' + i + '" value="' + esc(s.tags || "") + '"></label>'
        + '<label>Баннер: <input id="m-banner-' + i + '" value="' + esc(s.banner_url || "") + '"></label>'
        + '<label>Аватарка: <input id="m-icon-' + i + '" value="' + esc(s.icon_url || "") + '"></label>'
        + '<button class="btn blue" data-save="' + i + '">Сохранить</button>'
        + '<button class="btn red" data-del="' + i + '">Удалить</button>'
        + '<div id="m-msg-' + i + '"></div></div>';
    }).join("");
    box.querySelectorAll("[data-save]").forEach(function (b) {
      b.addEventListener("click", async function () {
        const i = b.dataset.save, s = mine[i];
        const { error } = await sb.from("servers").update({
          name: document.getElementById("m-name-" + i).value,
          version: document.getElementById("m-version-" + i).value,
          description: document.getElementById("m-desc-" + i).value,
          tags: document.getElementById("m-tags-" + i).value,
          banner_url: document.getElementById("m-banner-" + i).value,
          icon_url: document.getElementById("m-icon-" + i).value
        }).eq("id", s.id);
        const m = document.getElementById("m-msg-" + i);
        m.innerHTML = error ? '<span class="msg-err">Ошибка: ' + esc(error.message) + "</span>" : '<span class="msg-ok">✓ Сохранено</span>';
      });
    });
    box.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", async function () {
        if (!confirm("Удалить сервер из мониторинга?")) return;
        await sb.from("servers").delete().eq("id", mine[b.dataset.del].id);
        renderMine();
      });
    });
  }

  renderMine();
}

// ---------- ЗАПУСК НУЖНОЙ СТРАНИЦЫ ----------
window.addEventListener("DOMContentLoaded", function () {
  const page = document.body.getAttribute("data-page");
  if (page === "index") pageIndex();
  else if (page === "new") pageNew();
  else if (page === "add") pageAdd();
  else if (page === "login") pageLogin();
  else if (page === "register") pageRegister();
  else if (page === "account") pageAccount();
});
