// ===== Сервера Майнкрафт — логика =====
'use strict';

// ---------- Справочники ----------
const VERSIONS = ['1.21.4','1.21.3','1.21.1','1.21','1.20.4','1.20.2','1.20.1','1.19.4','1.19.2','1.18.9','1.18.2','1.18','1.17.1','1.16.5','1.16.4','1.16.2','1.16.1','1.15.2','1.14.4','1.13.2','1.12.2','1.11.2','1.10.2','1.9.4','1.8.9','1.8','1.7.10'];
const PE_VERSIONS = ['ПЕ 1.20','ПЕ 1.19','ПЕ 1.18','ПЕ 1.17','ПЕ 1.16'];
const TAGS = ['Анархия','Выживание','Мини-игры','Паркур','Bed Wars','Sky Wars','Egg Wars','Скайблок','ПвП','TNT Run','Build Battle','Сталкер','DayZ','Pixelmon','Покемоны','Креатив','Без регистрации','Whitelist','Приват','Лицензия','Кейсы','Кланы','Оружие','Ивенты','RPG','Экономика','Дюп','Русские','С донатом','Без доната','Фарм','Большой онлайн'];

// ---------- Хранилище ----------
function load(k, def){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; }catch(e){ return def; } }
function save(k, v){ localStorage.setItem(k, JSON.stringify(v)); }

function seedServers(){
  const t = Date.now();
  return [
    {ip:'mc.hypixel.net', name:'Hypixel', version:'1.20.4', tags:['Мини-игры','Bed Wars','Sky Wars','Большой онлайн'], desc:'Крупнейший сервер с мини-играми.', owner:'demo', created:t-86400000*30, avatar:''},
    {ip:'mc.mineblaze.ru', name:'MineBlaze', version:'1.16.5', tags:['Выживание','Анархия','Русские'], desc:'Выживание и анархия без вайпов.', owner:'demo', created:t-86400000*5, avatar:''},
    {ip:'mc.funtime.su', name:'FunTime', version:'1.12.2', tags:['Анархия','ПвП','С донатом'], desc:'Анархия, дуэли, ивенты.', owner:'demo', created:t-86400000*2, avatar:''}
  ];
}
function getServers(){ let s = load('mc_servers', null); if(!s || !s.length){ s = seedServers(); save('mc_servers', s); } return s; }
function setServers(s){ save('mc_servers', s); }

function getUsers(){ return load('mc_users', []); }
function setUsers(u){ save('mc_users', u); }
function session(){ return load('mc_session', null); }
function setSession(email){ save('mc_session', email); }
function logout(){ localStorage.removeItem('mc_session'); location.href = 'login.html'; }

function getLikes(){ return load('mc_likes', {}); }        // ip -> bool (мой лайк)
function setLikes(l){ save('mc_likes', l); }
function baseLikes(){ return load('mc_base_likes', { 'mc.hypixel.net': 128, 'mc.mineblaze.ru': 35, 'mc.funtime.su': 80 }); }
function likeCount(ip){ return (baseLikes()[ip]||0) + (getLikes()[ip] ? 1 : 0); }
function getCopies(){ return load('mc_copies', {}); }      // ip -> счётчик копий
function addCopy(ip){ const c = getCopies(); c[ip] = (c[ip]||0)+1; save('mc_copies', c); return c[ip]; }
function getComments(){ return load('mc_comments', {}); }  // ip -> [{name,text,ts}]
function setComments(c){ save('mc_comments', c); }

// ---------- Утилиты ----------
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function ago(ts){
  const d = Math.floor((Date.now()-ts)/1000);
  if(d < 60) return d+' сек. назад';
  if(d < 3600) return Math.floor(d/60)+' мин. назад';
  if(d < 86400) return Math.floor(d/3600)+' ч. назад';
  return Math.floor(d/86400)+' дн. назад';
}
function badgeColor(v){ return 'badge green'; }
function statusBadge(st){
  return st && st.online
    ? '<span class="badge green">Онлайн</span>'
    : '<span class="badge red">Оффлайн</span>';
}

// ---------- Мониторинг (реальный) ----------
const stCache = {};
async function fetchStatus(ip){
  if(stCache[ip] && Date.now()-stCache[ip].t < 60000) return stCache[ip].v;
  let v = {online:false};
  try{
    const r = await fetch('https://api.mcsrvstat.us/2/'+encodeURIComponent(ip));
    const d = await r.json();
    if(d && d.online){
      v = { online:true, players:(d.players&&d.players.online)||0, max:(d.players&&d.players.max)||0, version:d.version||null, motd:(d.motd&&d.motd.clean&&d.motd.clean[0])||'' };
    }
  }catch(e){}
  stCache[ip] = {t:Date.now(), v};
  return v;
}

// ---------- Шапка ----------
function renderHeader(){
  const page = document.body.dataset.page || '';
  const me = session();
  const items = [
    ['index','Главная'],['new','Новые сервера'],['add','Добавить сервер'],['top','Топ серверов'],
    me ? ['account','Мои сервера'] : null,
    me ? null : (page==='register' ? ['login','Вход в ЛК'] : ['login','Вход в ЛК'])
  ].filter(Boolean);
  let h = '<div class="topbar-in">'
    + '<a class="logo" href="index.html"><img src="favicon.png" alt="логотип" class="logoimg"><span>Сервера Minecraft</span></a>'
    + '<nav class="menu">';
  items.forEach(it => h += '<a href="'+it[0]+'.html" class="'+(page===it[0]?'act':'')+'">'+it[1]+'</a>');
  if(me){
    h += '<a href="#" onclick="logout();return false">Выйти ('+esc(me.split('@')[0])+')</a>';
  }
  h += '<span class="dl" title="Ссылка для вида">Скачать Майнкрафт</span></nav></div>';
  document.getElementById('topbar').innerHTML = h;
}

// ---------- Фильтры ----------
let curVersion = '';
let curTag = '';
function renderChips(el, servers){
  if(!el) return;
  const vs = VERSIONS.concat(PE_VERSIONS);
  const present = new Set(servers.map(s=>s.version));
  let h = '<div class="chiprow"><span class="chiplabel">Все версии</span>';
  vs.forEach(v=>{ if(present.has(v) || v===curVersion) h += '<a class="chip'+(v===curVersion?' on':'')+'" onclick="setVf(\''+esc(v)+'\')">'+esc(v)+'</a>'; });
  h += '</div><div class="chiprow"><span class="chiplabel">Теги</span>';
  TAGS.forEach(t=>{ h += '<a class="chip'+(t===curTag?' on':'')+'" onclick="setTf(\''+esc(t)+'\')">'+esc(t)+'</a>'; });
  h += '</div>';
  el.innerHTML = h;
}
function setVf(v){ curVersion = (curVersion===v)?'':v; rerenderPage(); }
function setTf(t){ curTag = (curTag===t)?'':t; rerenderPage(); }
function filtered(list){
  return list.filter(s => (!curVersion || s.version===curVersion) && (!curTag || (s.tags||[]).includes(curTag)));
}
function rerenderPage(){
  const p = document.body.dataset.page;
  if(p==='index') initIndex();
  if(p==='new') initNew();
}

// ---------- Главная: таблица ----------
async function initIndex(){
  const chipsEl = document.getElementById('chips');
  renderChips(chipsEl, getServers());
  const tbl = document.getElementById('stable');
  const list = filtered(getServers());
  let rows = list.map((s,i)=>({
    s, i,
    st: stCache[s.ip] ? stCache[s.ip].v : (s.demoSt || {online:true, players:0, max:0})
  }));
  function draw(){
    if(!rows.length){ tbl.innerHTML = '<tr><td colspan="6" class="empty">Ничего не найдено по фильтру.</td></tr>'; return; }
    let h = '<thead><tr><th>№</th><th>Сервер</th><th>Версия</th><th>Игроки</th><th>Статус</th><th>Действия</th></tr></thead><tbody>';
    rows.forEach(r=>{
      const like = getLikes()[r.s.ip];
      h += '<tr>'
        + '<td>'+(r.i+1)+'</td>'
        + '<td><a class="sname" href="server.html?ip='+encodeURIComponent(r.s.ip)+'">'+esc(r.s.name)+'</a><div class="sip">'+esc(r.s.ip)+'</div></td>'
        + '<td class="ver">'+esc(r.s.version)+'</td>'
        + '<td>'+(r.st.online ? esc(r.st.players)+' из '+esc(r.st.max) : '—')+'</td>'
        + '<td>'+statusBadge(r.st)+'</td>'
        + '<td class="acts">'
        + '<button class="mini" onclick="copyIp(\''+esc(r.s.ip)+'\',this)">Копировать</button> '
        + '<button class="mini like'+(like?' on':'')+'" onclick="toggleLike(\''+esc(r.s.ip)+'\')">👍 '+likeCount(r.s.ip)+'</button> '
        + '<a class="mini blue" href="server.html?ip='+encodeURIComponent(r.s.ip)+'">Статистика</a>'
        + '</td></tr>';
    });
    h += '</tbody>';
    tbl.innerHTML = h;
  }
  draw();
  for(const r of rows){
    const st = await fetchStatus(r.s.ip);
    r.st = st; draw();
  }
}

// ---------- Новые сервера ----------
async function initNew(){
  renderChips(document.getElementById('chips'), getServers());
  const el = document.getElementById('newlist');
  const list = filtered(getServers()).slice().sort((a,b)=>b.created-a.created);
  function draw(items){
    if(!items.length){ el.innerHTML = '<div class="empty boxline">Ничего не найдено по фильтру.</div>'; return; }
    el.innerHTML = items.map(s=>{
      const st = stCache[s.ip] ? stCache[s.ip].v : (s.demoSt || {online:true, players:0, max:0});
      const av = s.avatar ? '<img class="navatar" src="'+esc(s.avatar)+'" alt="">' : '<div class="navatar ph"></div>';
      return '<div class="newcard">'
        + '<div class="nc-left">'+av
        + '<div class="nc-mid"><div class="nc-name"><a href="server.html?ip='+encodeURIComponent(s.ip)+'">'+esc(s.name)+'</a></div>'
        + '<div class="nc-ip">IP: <span class="ipbox">'+esc(s.ip)+'</span></div>'
        + '<div class="nc-meta">версия: <b class="ver">'+esc(s.version)+'</b> <span class="muted">Открылся '+ago(s.created)+'</span></div></div></div>'
        + '<div class="nc-right"><span class="people">👥👥👥</span><span class="onlinebar">'+(st.online? esc(st.players)+' из '+esc(st.max) : 'Оффлайн')+'</span></div>'
        + '</div>';
    }).join('');
  }
  draw(list);
  for(const s of list){
    const st = await fetchStatus(s.ip);
    stCache[s.ip] = {t:Date.now(), v:st};
    draw(list);
  }
}

// ---------- Топ ----------
function initTop(){
  const el = document.getElementById('toplist');
  const list = getServers().slice().sort((a,b)=>likeCount(b.ip)-likeCount(a.ip));
  if(!list.length){ el.innerHTML = '<div class="empty boxline">Пока пусто.</div>'; return; }
  el.innerHTML = list.map((s,i)=>{
    const medal = i===0 ? ' 🥇' : i===1 ? ' 🥈' : i===2 ? ' 🥉' : '';
    return '<div class="newcard top'+(i===0?' first':'')+'">'
      + '<div class="nc-left"><div class="rank">'+(i+1)+medal+'</div>'
      + '<div class="nc-mid"><div class="nc-name"><a href="server.html?ip='+encodeURIComponent(s.ip)+'">'+esc(s.name)+'</a></div>'
      + '<div class="nc-meta">Лайков: <b>'+likeCount(s.ip)+'</b> · версия: <b class="ver">'+esc(s.version)+'</b></div></div></div>'
      + '<div class="nc-right"><span class="onlinebar">'+likeCount(s.ip)+' 👍</span></div>'
      + '</div>';
  }).join('');
}

// ---------- Страница сервера ----------
async function initServer(){
  const ip = new URLSearchParams(location.search).get('ip');
  const card = document.getElementById('scard');
  const cbox = document.getElementById('scomments');
  const s = getServers().find(x=>x.ip===ip);
  if(!s){ card.innerHTML = '<div class="empty boxline">Сервер не найден.</div>'; return; }
  const st = await fetchStatus(ip);
  const like = getLikes()[ip];
  const copies = getCopies()[ip]||0;
  card.innerHTML = '<div class="login-card">'
    + '<div class="nc-left">'+(s.avatar?'<img class="navatar big" src="'+esc(s.avatar)+'">':'<div class="navatar big ph"></div>')
    + '<div class="nc-mid"><div class="nc-name big">'+esc(s.name)+' '+statusBadge(st)+'</div>'
    + '<div class="nc-ip">IP: <span class="ipbox">'+esc(s.ip)+'</span> <button class="mini" onclick="copyIp(\''+esc(s.ip)+'\',this)">Копировать</button></div>'
    + '<div class="nc-meta">версия: <b class="ver">'+esc(s.version)+'</b> · Открылся '+ago(s.created)+'</div>'
    + '<div class="nc-meta">Игроков: <b>'+(st.online? esc(st.players)+' из '+esc(st.max) : '—')+'</b></div>'
    + (s.desc?'<p class="intro">'+esc(s.desc)+'</p>':'')
    + '<div class="nc-meta">Теги: '+((s.tags||[]).map(t=>'<span class="chip sm">'+esc(t)+'</span>').join(' ')||'—')+'</div>'
    + '<div class="nc-meta">👍 Лайков: <b>'+likeCount(ip)+'</b> · Скопировали IP: <b>'+copies+'</b> раз</div>'
    + '<button class="btn blue" onclick="toggleLike(\''+esc(ip)+'\');initServer()">👍 Нравится'+(like?' (убрать)':'')+'</button>'
    + '</div></div></div>';
  renderComments(ip, cbox);
}

function renderComments(ip, el){
  const list = getComments()[ip]||[];
  let h = '<div class="login-card"><h2>Комментарии</h2>';
  h += list.length ? list.slice().reverse().map(c=>
    '<div class="comment"><b>'+esc(c.name)+'</b> <span class="muted">'+ago(c.ts)+'</span><div>'+esc(c.text)+'</div></div>'
  ).join('') : '<p class="muted">Пока нет комментариев — будь первым.</p>';
  h += '<div class="cform"><input id="cname" placeholder="Имя"><textarea id="ctext" placeholder="Твой комментарий"></textarea>'
    + '<button class="btn green" onclick="addComment(\''+esc(ip)+'\')">Отправить</button></div></div>';
  el.innerHTML = h;
}
function addComment(ip){
  const n = document.getElementById('cname').value.trim();
  const t = document.getElementById('ctext').value.trim();
  if(!n || !t) return;
  const all = getComments();
  if(!all[ip]) all[ip] = [];
  all[ip].push({name:n, text:t, ts:Date.now()});
  setComments(all);
  renderComments(ip, document.getElementById('scomments'));
}

// ---------- Действия ----------
function copyIp(ip, btn){
  const done = ()=>{
    const n = addCopy(ip);
    if(btn) btn.textContent = 'Скопировано ✓';
    setTimeout(()=>{ if(btn) btn.textContent='Копировать'; }, 1200);
  };
  if(navigator.clipboard) navigator.clipboard.writeText(ip).then(done).catch(done);
  else { const i = document.createElement('input'); i.value = ip; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); done(); }
}
function toggleLike(ip){
  const l = getLikes(); l[ip] = !l[ip]; setLikes(l);
}

// ---------- Добавление ----------
async function doAdd(){
  const stEl = document.getElementById('addstate');
  const ip = document.getElementById('addip').value.trim();
  if(!ip){ stEl.innerHTML = '<div class="msg red">Введите адрес сервера.</div>'; return; }
  const me = session();
  if(!me){ stEl.innerHTML = '<div class="msg red">Сначала войдите в ЛК: без входа добавлять сервера нельзя.</div>'; return; }
  stEl.innerHTML = '<div class="msg">Проверяю сервер через мониторинг…</div>';
  const st = await fetchStatus(ip);
  if(!st.online){ stEl.innerHTML = '<div class="msg red">Оффлайн — добавить нельзя. Сервер не отвечает, включите его и попробуйте снова.</div>'; return; }
  const servers = getServers();
  if(servers.some(s=>s.ip===ip)){ stEl.innerHTML = '<div class="msg red">Такой сервер уже есть в мониторинге.</div>'; return; }
  const ver = st.version && VERSIONS.includes(st.version) ? st.version : (st.version || '1.20.1');
  servers.push({ip, name: ip.split('.')[0].toUpperCase(), version:ver, tags:[], desc: st.motd||'', owner:me, created:Date.now(), avatar:''});
  setServers(servers);
  stEl.innerHTML = '<div class="msg green">Готово! Сервер добавлен в «Мои сервера». Откройте кабинет, чтобы задать версию, теги и аватарку.</div>';
}

// ---------- Авторизация ----------
function genCode(){ return String(Math.floor(10000+Math.random()*90000)); }

function renderAuth(tab){
  const el = document.getElementById('authbody');
  if(!el) return;
  const me = session();
  if(me){ el.innerHTML = '<p>Вы вошли как <b>'+esc(me)+'</b>.</p><a class="btn green" href="account.html">Мои сервера</a> <button class="btn" onclick="logout()">Выйти</button>'; return; }
  if(tab==='login'){
    el.innerHTML = '<div class="tabs"><a class="on" onclick="renderAuth(\'login\')">Вход</a><a onclick="renderAuth(\'register\')">Регистрация</a></div>'
      + '<input id="lemail" placeholder="E-mail">'
      + '<input id="lpass" type="password" placeholder="Пароль">'
      + '<button class="btn green" onclick="doLogin()">Войти</button>'
      + '<div id="lmsg"></div>'
      + '<button class="btn vk" onclick="vkInfo()">Войти через ВК</button>'
      + '<p class="muted small">Вход через ВК заработает после создания приложения VK ID (это делается вручную на vk.com под вашим аккаунтом).</p>';
  } else if(tab==='register'){
    el.innerHTML = '<div class="tabs"><a onclick="renderAuth(\'login\')">Вход</a><a class="on" onclick="renderAuth(\'register\')">Регистрация</a></div>'
      + '<input id="remail" placeholder="E-mail">'
      + '<input id="rpass" type="password" placeholder="Пароль">'
      + '<button class="btn green" onclick="startReg()">Зарегистрироваться</button>'
      + '<div id="rmsg"></div>'
      + '<button class="btn vk" onclick="vkInfo()">Войти через ВК</button>';
  } else if(tab==='code'){
    const pend = load('mc_pend', null);
    el.innerHTML = '<p>Код отправлен на <b>'+esc(pend.email)+'</b>.</p>'
      + '<div class="codeplate">Демо-режим: ваш код — <b>'+esc(pend.code)+'</b></div>'
      + '<input id="rcode" placeholder="Введите код из письма">'
      + '<button class="btn green" onclick="checkCode()">Подтвердить</button>'
      + '<div id="cmsg"></div>';
  }
}
function startReg(){
  const email = document.getElementById('remail').value.trim().toLowerCase();
  const pass = document.getElementById('rpass').value;
  const msg = document.getElementById('rmsg');
  if(!/^\S+@\S+\.\S+$/.test(email)){ msg.innerHTML = '<div class="msg red">Введите корректный e-mail.</div>'; return; }
  if(pass.length < 4){ msg.innerHTML = '<div class="msg red">Пароль минимум 4 символа.</div>'; return; }
  if(getUsers().some(u=>u.email===email)){ msg.innerHTML = '<div class="msg red">Такой e-mail уже зарегистрирован.</div>'; return; }
  save('mc_pend', {email, pass, code: genCode()});
  renderAuth('code');
}
function checkCode(){
  const pend = load('mc_pend', null);
  const code = document.getElementById('rcode').value.trim();
  const msg = document.getElementById('cmsg');
  if(!pend) return;
  if(code !== pend.code){ msg.innerHTML = '<div class="msg red">Неправильный код!</div>'; return; }
  const users = getUsers();
  users.push({email: pend.email, pass: pend.pass, created: Date.now()});
  setUsers(users);
  setSession(pend.email);
  localStorage.removeItem('mc_pend');
  location.href = 'account.html';
}
function doLogin(){
  const email = document.getElementById('lemail').value.trim().toLowerCase();
  const pass = document.getElementById('lpass').value;
  const msg = document.getElementById('lmsg');
  const u = getUsers().find(u=>u.email===email && u.pass===pass);
  if(!u){ msg.innerHTML = '<div class="msg red">Неверный e-mail или пароль.</div>'; return; }
  setSession(email); location.href = 'account.html';
}
function vkInfo(){ alert('Чтобы заработал вход через ВК, создайте приложение VK ID на vk.com (раздел «Создать приложение») и сообщите его ID — я подключу его в коде.'); }

// ---------- Мои сервера ----------
function initAccount(){
  const el = document.getElementById('mylist');
  const me = session();
  if(!me){ el.innerHTML = '<div class="empty boxline">Войдите в ЛК, чтобы увидеть свои сервера. <a href="login.html">Войти</a></div>'; return; }
  const mine = getServers().filter(s=>s.owner===me);
  if(!mine.length){ el.innerHTML = '<div class="empty boxline">У вас пока нет серверов. <a href="add.html">Добавить сервер</a></div>'; return; }
  el.innerHTML = mine.map(s=>{
    const st = stCache[s.ip] ? stCache[s.ip].v : {online:true};
    return '<div class="newcard" id="acc-'+md5ish(s.ip)+'">'
      + '<div class="nc-left">'+(s.avatar?'<img class="navatar" src="'+esc(s.avatar)+'">':'<div class="navatar ph"></div>')
      + '<div class="nc-mid"><div class="nc-name">'+esc(s.name)+' '+statusBadge(st)+'</div>'
      + '<div class="nc-ip">IP: <span class="ipbox">'+esc(s.ip)+'</span> <button class="mini" onclick="copyIp(\''+esc(s.ip)+'\',this)">Копировать</button> <span class="muted">Скопировали: '+(getCopies()[s.ip]||0)+' раз</span></div>'
      + '<div class="nc-meta">версия: <b class="ver">'+esc(s.version)+'</b> · Открылся '+ago(s.created)+'</div>'
      + '<div class="nc-meta">Теги: '+((s.tags||[]).map(t=>'<span class="chip sm">'+esc(t)+'</span>').join(' ')||'—')+'</div>'
      + '<div class="nc-meta"><a class="mini blue" href="server.html?ip='+encodeURIComponent(s.ip)+'">Страница сервера</a></div></div></div>'
      + '<div class="accbtns"><button class="mini" onclick="editForm(\''+esc(s.ip)+'\')">Редактировать</button> <button class="mini red" onclick="delServer(\''+esc(s.ip)+'\')">Удалить</button></div>';
  }).join('');
}
function md5ish(s){ return s.replace(/[^a-z0-9]/gi,'_'); }
function editForm(ip){
  const s = getServers().find(x=>x.ip===ip);
  const el = document.getElementById('acc-'+md5ish(ip));
  const vs = VERSIONS.concat(PE_VERSIONS);
  let h = '<div class="login-card editcard"><h3>Редактирование: '+esc(s.name)+'</h3>'
    + '<label>Название<input id="e_name" value="'+esc(s.name)+'"></label>'
    + '<label>IP<input id="e_ip" value="'+esc(s.ip)+'"></label>'
    + '<label>Версия<select id="e_ver">';
  vs.forEach(v=> h += '<option'+(v===s.version?' selected':'')+'>'+esc(v)+'</option>');
  h += '</select></label><label>Теги (через запятую)<input id="e_tags" value="'+esc((s.tags||[]).join(', '))+'"></label>'
    + '<label>Аватарка (ссылка на картинку)<input id="e_av" value="'+esc(s.avatar||'')+'"></label>'
    + '<label>Описание<textarea id="e_desc">'+esc(s.desc||'')+'</textarea></label>'
    + '<button class="btn green" onclick="saveEdit(\''+esc(ip)+'\')">Сохранить</button> '
    + '<button class="mini" onclick="initAccount()">Отмена</button></div>';
  const wrap = el.parentElement;
  wrap.insertAdjacentHTML('beforeend', h);
}
function saveEdit(oldIp){
  const servers = getServers();
  const s = servers.find(x=>x.ip===oldIp);
  s.name = document.getElementById('e_name').value.trim() || s.name;
  const nip = document.getElementById('e_ip').value.trim() || s.ip;
  if(nip !== s.ip){
    servers.forEach(x=>{ if(x.ip===oldIp) x.ip = nip; });
  }
  s.version = document.getElementById('e_ver').value;
  s.tags = document.getElementById('e_tags').value.split(',').map(t=>t.trim()).filter(Boolean);
  s.avatar = document.getElementById('e_av').value.trim();
  s.desc = document.getElementById('e_desc').value.trim();
  setServers(servers);
  initAccount();
}
function delServer(ip){
  if(!confirm('Удалить сервер из мониторинга?')) return;
  setServers(getServers().filter(s=>s.ip!==ip));
  initAccount();
}

// ---------- Запуск ----------
document.addEventListener('DOMContentLoaded', ()=>{
  renderHeader();
  const p = document.body.dataset.page;
  if(p==='index') initIndex();
  else if(p==='new') initNew();
  else if(p==='top') initTop();
  else if(p==='server') initServer();
  else if(p==='add'){ /* форма уже в HTML */ }
  else if(p==='login') renderAuth('login');
  else if(p==='register') renderAuth('register');
  else if(p==='account') initAccount();
});
