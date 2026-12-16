/* MC Мониторинг — app.js
   Все данные хранятся в localStorage браузера, база не нужна. */

var KEY_SERVERS = 'mc_servers';
var KEY_USERS   = 'mc_users';
var KEY_USER    = 'mc_user';
var KEY_COMMENTS = 'mc_comments';
var KEY_COPIES  = 'mc_copies';
var KEY_LIKED   = 'mc_liked';

var PAGE = (location.pathname.split('/').pop() || 'index.html');

/* ---------- Утилиты ---------- */

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readJSON(key, def) {
  try {
    var raw = localStorage.getItem(key);
    if (!raw) return def;
    var v = JSON.parse(raw);
    return (v == null) ? def : v;
  } catch (e) { return def; }
}

function writeJSON(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

function el(id) { return document.getElementById(id); }

function getServers() { return readJSON(KEY_SERVERS, []); }
function saveServers(list) { writeJSON(KEY_SERVERS, list); }

function findServer(id) {
  var list = getServers();
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}

/* ---------- Каталог версий и тегов ---------- */

var VERSIONS = [
  '1.18','1.17.1','1.17','1.16.5','1.16.4','1.16.3','1.16.2','1.16.1','1.16',
  '1.15.2','1.15.1','1.15','1.14.4','1.14.3','1.14.2','1.14','1.13.2','1.13.1',
  '1.13','1.12.2','1.12.1','1.12','1.11.2','1.11.1','1.11','1.10.2','1.10',
  '1.9.4','1.9','1.8.8','1.8.3','1.8','1.7.10','1.7.2','1.7','1.6.4','1.6',
  '1.5.2','1.5','1.4.7','1.4',
  'ПЕ 1.14','ПЕ 1.11','ПЕ 1.9','ПЕ 1.8','ПЕ 1.5.2','ПЕ 1.5','ПЕ 1.1.5'
];

var TAG_GROUPS = [
  { title: 'С мини игры', tags: ['Анархия','Скайварс','Skywars','Egg Wars','Скайб арена','Моб арена','Лайкрафт','Голосовые игры','Паркур','Bed Wars','Прыжки','TNT Run','Build Battle'] },
  { title: 'С модами', tags: ['Industrial Craft','BuildCraft','Сталкер','Rail Craft','ГТА','RedPower','Forestry','DayZ','TerraFirmaCraft','Millenaire','MineZ',"Flan's",'Divine RPG','GregTech','Pixelmon','Сумеречный лес','Thaumcraft',"Mo'Creatures",'Полемонд'] },
  { title: 'Еще', tags: ['Выживание','Креатив','Без регистрации','PVP','Whitelist','Без PVP','Без whitelist','Пиратские','Лицензия','Без лицензии','Кейсы','Кланы','Оружие','Ивенты','RPG','Экономика','Приват','Без привата','PVE','Тюрьма','Лаунчер','Без лаунчера','Дюп','Без дюпа','1000 лвл','Русские','Украинские','С полетами','Без полета','Фэнтези','Без мини игр','Большой онлайн'] }
];

var ALL_TAGS = [];
for (var g = 0; g < TAG_GROUPS.length; g++)
  for (var t = 0; t < TAG_GROUPS[g].tags.length; t++)
    ALL_TAGS.push(TAG_GROUPS[g].tags[t]);

/* ---------- Состояние фильтров ---------- */

var selVersion = null;
var selTags = [];

function filtersActive() { return selVersion !== null || selTags.length > 0; }

function serverMatches(s) {
  if (selVersion !== null) {
    var v = String(s.version || '');
    var ok = (v === selVersion) || (v.indexOf(selVersion) !== -1);
    if (!ok) return false;
  }
  if (selTags.length) {
    var st = s.tags || [];
    var found = false;
    for (var i = 0; i < selTags.length; i++) {
      if (st.indexOf(selTags[i]) !== -1) { found = true; break; }
    }
    if (!found) return false;
  }
  return true;
}

/* ---------- Шапка ---------- */

var CUBE_SVG =
  '<svg class="cube" viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">' +
  '<circle cx="20" cy="20" r="17" fill="none" stroke="#ffffff" stroke-width="3"/>' +
  '<g stroke="#ffffff" stroke-width="2.2" fill="#ffffff" stroke-linejoin="round">' +
  '<path d="M20 10 L28 14.5 L28 25.5 L20 30 L12 25.5 L12 14.5 Z" fill="none"/>' +
  '<path d="M12 14.5 L20 19 L28 14.5" fill="none"/>' +
  '<path d="M20 19 L20 30" fill="none"/>' +
  '</g></svg>';

function renderHeader() {
  var host = el('mainMenu') || el('hdr') || el('topbar');
  if (!host) return;
  var user = localStorage.getItem(KEY_USER);
  var items = [
    ['new.html', 'Новые сервера'],
    ['add.html', 'Добавить сервер'],
    ['top.html', 'Топ серверов'],
    [user ? 'account.html' : 'login.html', 'Вход в ЛК'],
    ['https://www.minecraft.net/ru-ru/download', 'Скачать Майнкрафт', 'gold', true]
  ];
  var html = '<div class="header-in">'
    + '<a class="brand" href="index.html">' + CUBE_SVG + '<span>Сервера Minecraft</span></a>'
    + '<nav class="menu">';
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    var cls = (it[1] === 'Скачать Майнкрафт') ? ' class="gold"' : '';
    html += '<a href="' + it[0] + '"' + cls + (it[3] ? ' target="_blank" rel="noopener"' : '') + '>' + it[1] + '</a>';
  }
  html += '</nav></div>';
  host.innerHTML = html;
}

/* ---------- Цвета строк ---------- */

var ROW_COLORS = ['#d9f1f7', '#f2f2f2', '#ddf3d9', '#fbd9ee', '#fdf3c9', '#e4dcf7', '#d9f7e5', '#fde4d0'];
function rowColor(i) { return ROW_COLORS[i % ROW_COLORS.length]; }

function scoreOf(s) { return (s.votes || 0) + (s.likes || 0); }

function bannerHTML(s) {
  var bg = 'linear-gradient(135deg,#1a3f6e 0%,#2a5aa8 60%,#1a3f6e 100%)';
  return '<div class="banner" style="background:' + bg + '"><span>' + esc(s.name) + '</span>'
    + '<small>' + esc(s.ip) + '</small></div>';
}

/* ---------- Главная: фильтры ---------- */

function renderFilters() {
  var host = el('filters');
  if (!host) return;
  var html = '';
  html += '<div class="fgroup"><span class="flabel">Все версии</span><span class="fchips">';
  for (var i = 0; i < VERSIONS.length; i++) {
    var v = VERSIONS[i];
    var on = (selVersion === v);
    html += '<button type="button" class="fbtn vers' + (on ? ' on' : '') + '" data-vers="' + esc(v) + '">' + esc(v) + '</button>';
  }
  html += '</span></div>';
  for (var g = 0; g < TAG_GROUPS.length; g++) {
    var gr = TAG_GROUPS[g];
    html += '<div class="fgroup"><span class="flabel">' + esc(gr.title) + '</span><span class="fchips">';
    for (var t = 0; t < gr.tags.length; t++) {
      var tag = gr.tags[t];
      var onT = (selTags.indexOf(tag) !== -1);
      html += '<button type="button" class="fbtn' + (onT ? ' on' : '') + '" data-tag="' + esc(tag) + '">' + esc(tag) + '</button>';
    }
    html += '</span></div>';
  }
  var info = 'Ничего не выбрано — показаны все серверы.';
  if (selVersion !== null || selTags.length) {
    var parts = [];
    if (selVersion !== null) parts.push('версия: ' + esc(selVersion));
    if (selTags.length) parts.push('теги: ' + esc(selTags.join(', ')));
    info = 'Выбрано — ' + parts.join('; ') + '.';
  }
  html += '<div class="fsel"><span id="fselText">' + info + '</span>'
    + '<button type="button" class="freset" id="fReset">Сбросить всё</button></div>';
  host.innerHTML = html;

  var vbtns = host.querySelectorAll('.fbtn.vers');
  for (var a = 0; a < vbtns.length; a++) {
    vbtns[a].onclick = function () {
      var v = this.getAttribute('data-vers');
      selVersion = (selVersion === v) ? null : v;
      renderFilters();
      renderTable();
    };
  }
  var tbtns = host.querySelectorAll('.fbtn[data-tag]');
  for (var b = 0; b < tbtns.length; b++) {
    tbtns[b].onclick = function () {
      var tg = this.getAttribute('data-tag');
      var idx = selTags.indexOf(tg);
      if (idx === -1) selTags.push(tg); else selTags.splice(idx, 1);
      renderFilters();
      renderTable();
    };
  }
  var rst = el('fReset');
  if (rst) rst.onclick = function () {
    selVersion = null;
    selTags = [];
    renderFilters();
    renderTable();
  };
}

/* ---------- Главная: таблица ---------- */

function renderTable() {
  var body = el('srvRows');
  if (!body) return;
  var list = getServers();
  list = list.filter(serverMatches);
  list.sort(function (a, b) { return scoreOf(b) - scoreOf(a); });

  if (!list.length) {
    var emptyMsg = filtersActive()
      ? 'По выбранным фильтрам ничего не нашлось. Сбрось фильтры или добавь сервер с такими тегами.'
      : 'Пока нет ни одного сервера. Нажми «Добавить сервер» — и он появится здесь первым.';
    body.innerHTML = '<tr><td colspan="6" class="muted emptycell">' + emptyMsg + '</td></tr>';
    return;
  }

  var html = '';
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    var st = s.online
      ? '<span class="pon">' + (s.players || 0) + ' из ' + (s.maxPlayers || 0) + '</span>'
      : '<span class="poff">0 из 0</span>';
    html += '<tr style="background:' + rowColor(i) + '">'
      + '<td class="num">' + (i + 1) + '</td>'
      + '<td class="scell">'
      + '<a class="sname" href="server.html?id=' + encodeURIComponent(s.id) + '">' + esc(s.name) + '</a>'
      + '<div class="sip"><code>' + esc(s.ip) + '</code></div>'
      + '<div class="sdesc">' + esc(s.desc || '') + '</div>'
      + '</td>'
      + '<td class="bcell">' + bannerHTML(s) + '</td>'
      + '<td class="players">' + st + '</td>'
      + '<td class="ver">' + esc(s.version || '—') + '</td>'
      + '<td class="rating">'
      + '<div class="rscore">+' + scoreOf(s) + ' <span class="emerald">&#128142;</span></div>'
      + '<div class="rlikes">лайков: ' + (s.likes || 0) + '</div>'
      + '</td>'
      + '</tr>';
  }
  body.innerHTML = html;
}

/* ---------- Новые сервера ---------- */

function renderNewServers() {
  var host = el('newList');
  if (!host) return;
  var list = getServers().slice().sort(function (a, b) {
    return String(b.added || '').localeCompare(String(a.added || ''));
  });
  if (!list.length) {
    host.innerHTML = '<p class="muted emptycell">Пока нет ни одного сервера. Нажми «Добавить сервер» — и он появится здесь самым первым.</p>';
    return;
  }
  var html = '';
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    html += '<div class="newcard">'
      + '<div class="avatar">' + esc((s.name || '?').charAt(0).toUpperCase()) + '</div>'
      + '<div class="nc-main">'
      + '<a class="nc-name" href="server.html?id=' + encodeURIComponent(s.id) + '">' + esc(s.name) + '</a>'
      + '<div class="nc-ip"><code>' + esc(s.ip) + '</code></div>'
      + '<div class="nc-meta">Добавлен: ' + esc(s.added || '—') + ' · Версия: ' + esc(s.version || '—') + '</div>'
      + '</div>'
      + '<div class="nc-side">'
      + '<div class="pbadge' + (s.online ? '' : ' off') + '">' + (s.online ? 'Онлайн' : 'Оффлайн') + '</div>'
      + '<div class="nc-players">' + (s.players || 0) + ' из ' + (s.maxPlayers || 0) + '</div>'
      + '</div>'
      + '</div>';
  }
  host.innerHTML = html;
}

/* ---------- Топ серверов ---------- */

function renderTop() {
  var host = el('toplist');
  if (!host) return;
  var list = getServers().slice().sort(function (a, b) { return scoreOf(b) - scoreOf(a); });
  if (!list.length) {
    host.innerHTML = '<p class="muted emptycell">Топ пока пуст — серверы попадают сюда, когда игроки ставят им лайки и голоса.</p>';
    return;
  }
  var html = '';
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    var medal = (i === 0) ? ' rank-gold' : (i === 1 ? ' rank-silver' : '');
    html += '<div class="toprow' + medal + '" style="background:' + rowColor(i) + '">'
      + '<div class="trank">' + (i + 1) + '</div>'
      + '<div class="tmain">'
      + '<a class="sname" href="server.html?id=' + encodeURIComponent(s.id) + '">' + esc(s.name) + '</a>'
      + '<div class="sip"><code>' + esc(s.ip) + '</code></div>'
      + '<div class="sdesc">' + esc(s.desc || '') + '</div>'
      + '</div>'
      + bannerHTML(s)
      + '<div class="tstat">'
      + '<div class="tplayers">' + (s.players || 0) + ' из ' + (s.maxPlayers || 0) + '</div>'
      + '<div class="tver">' + esc(s.version || '—') + '</div>'
      + '<div class="rscore">+' + scoreOf(s) + ' <span class="emerald">&#128142;</span></div>'
      + '<div class="rlikes">лайков: ' + (s.likes || 0) + '</div>'
      + '</div>'
      + '</div>';
  }
  host.innerHTML = html;
}

/* ---------- Добавление и редактирование ---------- */

function tagCheckboxes(selected) {
  var sel = selected || [];
  var html = '';
  for (var g = 0; g < TAG_GROUPS.length; g++) {
    var gr = TAG_GROUPS[g];
    html += '<div class="ftags-group"><b>' + esc(gr.title) + ':</b> ';
    for (var t = 0; t < gr.tags.length; t++) {
      var tag = gr.tags[t];
      var on = (sel.indexOf(tag) !== -1);
      html += '<label class="tagcheck"><input type="checkbox" value="' + esc(tag) + '"' + (on ? ' checked' : '') + '> ' + esc(tag) + '</label>';
    }
    html += '</div>';
  }
  return html;
}

function initAddForm() {
  var form = el('addForm');
  if (!form) return;
  var msg = el('addMsg');
  var verSel = el('inpVersion');
  if (verSel) {
    var opts = '<option value="">— выбери версию —</option>';
    for (var i = 0; i < VERSIONS.length; i++) opts += '<option value="' + VERSIONS[i] + '">' + VERSIONS[i] + '</option>';
    verSel.innerHTML = opts;
  }
  var tagBox = el('inpTags');
  if (tagBox) tagBox.innerHTML = tagCheckboxes([]);

  var editId = null;
  var q = new URLSearchParams(location.search);
  editId = q.get('edit');
  if (editId) {
    var s0 = findServer(editId);
    if (s0 && localStorage.getItem(KEY_USER) && s0.author === localStorage.getItem(KEY_USER)) {
      el('inpName').value = s0.name || '';
      el('inpIp').value = s0.ip || '';
      el('inpDesc').value = s0.desc || '';
      if (verSel) verSel.value = s0.version || '';
      if (tagBox) tagBox.innerHTML = tagCheckboxes(s0.tags || []);
      var h = el('addTitle');
      if (h) h.textContent = 'Редактировать сервер';
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = el('inpName').value.trim();
    var ip = el('inpIp').value.trim();
    var desc = el('inpDesc').value.trim();
    var ver = verSel ? verSel.value : '';
    var tags = [];
    if (tagBox) {
      var boxes = tagBox.querySelectorAll('input[type=checkbox]:checked');
      for (var k = 0; k < boxes.length; k++) tags.push(boxes[k].value);
    }
    if (!name || !ip) {
      msg.textContent = 'Заполни название и адрес сервера.';
      msg.className = 'msg-err';
      return;
    }
    msg.textContent = 'Проверяю сервер…';
    msg.className = 'muted';

    var finish = function (online, players, maxPlayers) {
      var list = getServers();
      if (editId) {
        for (var i2 = 0; i2 < list.length; i2++) {
          if (list[i2].id === editId) {
            list[i2].name = name;
            list[i2].ip = ip;
            list[i2].desc = desc || 'Без описания';
            list[i2].version = ver || list[i2].version;
            list[i2].tags = tags;
            list[i2].online = online;
            list[i2].players = players;
            list[i2].maxPlayers = maxPlayers;
          }
        }
        saveServers(list);
        msg.textContent = 'Изменения сохранены! Возвращаю в кабинет…';
      } else {
        list.unshift({
          id: 'srv' + Date.now(),
          name: name, ip: ip,
          desc: desc || 'Без описания',
          version: ver || '1.16.5',
          tags: tags,
          added: new Date().toISOString().slice(0, 10),
          author: localStorage.getItem(KEY_USER) || '',
          votes: 0, likes: 0,
          online: online,
          players: players,
          maxPlayers: maxPlayers
        });
        saveServers(list);
        msg.textContent = 'Сервер добавлен! Открываю новые сервера…';
      }
      msg.className = 'msg-ok';
      setTimeout(function () { location.href = editId ? 'account.html' : 'new.html'; }, 1200);
    };

    var done = false;
    try {
      fetch('https://api.mcsrvstat.us/2/' + encodeURIComponent(ip))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          done = true;
          var on = !!(d && d.online);
          var pl = (d && d.players) ? (d.players.online || 0) : 0;
          var mx = (d && d.players) ? (d.players.max || 0) : 0;
          finish(on, pl, mx);
        })
        .catch(function () {
          if (!done) finish(false, 0, 0);
        });
      setTimeout(function () { if (!done) finish(false, 0, 0); }, 5000);
    } catch (err) {
      finish(false, 0, 0);
    }
  });
}

/* ---------- Страница сервера ---------- */

function initServerPage() {
  var box = el('svBox');
  if (!box) return;
  var q = new URLSearchParams(location.search);
  var id = q.get('id');
  var s = id ? findServer(id) : null;
  if (!s) {
    box.innerHTML = '<p class="muted">Сервер не найден. <a href="index.html">На главную</a></p>';
    return;
  }
  el('svName').textContent = s.name;
  el('svDesc').textContent = s.desc || '';
  el('svIp').textContent = s.ip;
  el('svVer').textContent = s.version || '—';

  var comments = readJSON(KEY_COMMENTS, {});
  var copies = readJSON(KEY_COPIES, {});
  var liked = readJSON(KEY_LIKED, {});

  function drawComments() {
    var list = comments[s.id] || [];
    var host = el('cmtList');
    if (!host) return;
    if (!list.length) { host.innerHTML = '<p class="muted">Комментариев пока нет — будь первым.</p>'; return; }
    var html = '';
    for (var i = list.length - 1; i >= 0; i--) {
      html += '<div class="cmt"><b>' + esc(list[i].name) + '</b> <span class="cmt-date">' + esc(list[i].date) + '</span>'
        + '<div class="cmt-text">' + esc(list[i].text) + '</div></div>';
    }
    host.innerHTML = html;
  }

  function drawLike() {
    var btn = el('btnLike');
    if (!btn) return;
    btn.textContent = (liked[s.id] ? '\u2764 ' : '\uD83D\uDC4D ') + 'Мне нравится (' + (s.likes || 0) + ')';
  }

  drawComments();
  drawLike();
  el('svCopies').textContent = copies[s.id] || 0;

  var bc = el('btnCopy');
  if (bc) bc.onclick = function () {
    try {
      var tmp = document.createElement('input');
      tmp.value = s.ip;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      document.body.removeChild(tmp);
    } catch (e) { }
    copies[s.id] = (copies[s.id] || 0) + 1;
    writeJSON(KEY_COPIES, copies);
    el('svCopies').textContent = copies[s.id];
  };

  var bl = el('btnLike');
  if (bl) bl.onclick = function () {
    var list = getServers();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === s.id) {
        if (liked[s.id]) { list[i].likes = Math.max(0, (list[i].likes || 0) - 1); delete liked[s.id]; }
        else { list[i].likes = (list[i].likes || 0) + 1; liked[s.id] = true; }
      }
    }
    saveServers(list);
    writeJSON(KEY_LIKED, liked);
    drawLike();
  };

  var bs = el('btnCmt');
  if (bs) bs.onclick = function () {
    var n = el('cmtName').value.trim();
    var t = el('cmtText').value.trim();
    if (!n || !t) return;
    var list = comments[s.id] || [];
    list.push({ name: n, text: t, date: new Date().toLocaleDateString('ru-RU') });
    comments[s.id] = list;
    writeJSON(KEY_COMMENTS, comments);
    el('cmtName').value = '';
    el('cmtText').value = '';
    drawComments();
  };

  el('svSt').textContent = 'проверяем…';
  el('svSt').className = 'st-check';
  el('svPlr').textContent = '—';
  try {
    fetch('https://api.mcsrvstat.us/2/' + encodeURIComponent(s.ip))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.online) {
          el('svSt').textContent = 'Онлайн';
          el('svSt').className = 'st-on';
          el('svPlr').textContent = (d.players ? d.players.online : 0) + ' из ' + (d.players ? d.players.max : 0);
        } else {
          el('svSt').textContent = 'Оффлайн';
          el('svSt').className = 'st-off';
          el('svPlr').textContent = '0 из 0';
        }
      })
      .catch(function () {
        el('svSt').textContent = 'Не удалось проверить';
        el('svSt').className = 'st-off';
      });
  } catch (err) {
    el('svSt').textContent = 'Не удалось проверить';
    el('svSt').className = 'st-off';
  }
}

/* ---------- Вход и регистрация ---------- */

function initLoginForm() {
  var form = el('loginForm');
  if (!form) return;
  var msg = el('authMsg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var u = el('inpUser').value.trim();
    var p = el('inpPass').value;
    var users = readJSON(KEY_USERS, {});
    if (!users[u] || users[u] !== p) {
      msg.textContent = 'Неверный логин или пароль.';
      msg.className = 'msg-err';
      return;
    }
    localStorage.setItem(KEY_USER, u);
    location.href = 'account.html';
  });
}

function initRegForm() {
  var form = el('regForm');
  if (!form) return;
  var msg = el('authMsg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var u = el('inpUser').value.trim();
    var p = el('inpPass').value;
    if (!u || p.length < 3) {
      msg.textContent = 'Логин не пустой, пароль от 3 символов.';
      msg.className = 'msg-err';
      return;
    }
    var users = readJSON(KEY_USERS, {});
    if (users[u]) {
      msg.textContent = 'Такой логин уже занят.';
      msg.className = 'msg-err';
      return;
    }
    users[u] = p;
    writeJSON(KEY_USERS, users);
    localStorage.setItem(KEY_USER, u);
    location.href = 'account.html';
  });
}

/* ---------- Кабинет ---------- */

function initAccount() {
  var host = el('accInfo');
  if (!host) return;
  var user = localStorage.getItem(KEY_USER);
  var out = el('logoutBtn');
  var box = el('myServers');
  if (!user) {
    host.innerHTML = 'Вы не вошли. <a class="blue" href="login.html">Войти</a> или <a class="blue" href="register.html">зарегистрироваться</a>.';
    if (out) out.style.display = 'none';
    if (box) box.innerHTML = '';
    return;
  }
  host.innerHTML = 'Привет, <b>' + esc(user) + '</b>! Здесь твои серверы.';
  if (out) {
    out.style.display = '';
    out.onclick = function () {
      localStorage.removeItem(KEY_USER);
      location.href = 'index.html';
    };
  }
  if (!box) return;
  var list = getServers().filter(function (s) { return s.author === user; });
  if (!list.length) {
    box.innerHTML = '<p class="muted">Ты ещё не добавил ни одного сервера. <a class="blue" href="add.html">Добавить</a></p>';
    return;
  }
  var html = '';
  for (var i = 0; i < list.length; i++) {
    html += '<div class="myserver"><b>' + esc(list[i].name) + '</b> — <code>' + esc(list[i].ip) + '</code>'
      + '<div class="nc-meta">Добавлен: ' + esc(list[i].added || '—') + ' · Версия: ' + esc(list[i].version || '—')
      + ' · Лайков: ' + (list[i].likes || 0) + '</div>'
      + '<a class="btn blue mini-link" href="add.html?edit=' + encodeURIComponent(list[i].id) + '">Редактировать</a>'
      + '</div>';
  }
  box.innerHTML = html;
}

/* ---------- Запуск: каждый блок в своей обёртке ---------- */

function safe(fn) {
  try { fn(); } catch (e) {
    try { console.error('MC monitoring:', e); } catch (e2) { }
  }
}

document.addEventListener('DOMContentLoaded', function () {
  safe(renderHeader);
  safe(renderFilters);
  safe(renderTable);
  safe(renderNewServers);
  safe(renderTop);
  safe(initAddForm);
  safe(initServerPage);
  safe(initLoginForm);
  safe(initRegForm);
  safe(initAccount);
});
