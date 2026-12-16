// ===== Сервера Майнкрафт — логика (Supabase) =====
'use strict';

// ---------- Подключение к базе ----------
const SB_URL = 'https://zreodsvcahvkbfleakmk.supabase.co';
const SB_KEY = 'sb_publishable_BAJvPLTWuUEghUvKiS3enQ_82jz_voi';

// ---------- Справочники ----------
const VERSIONS = ['1.21.4','1.21.3','1.21.1','1.21','1.20.4','1.20.2','1.20.1','1.19.4','1.19.2','1.18.2','1.17.1','1.16.5','1.16.1','1.15.2','1.14.4','1.13.2','1.12.2','1.11.2','1.10.2','1.9.4','1.8.9','1.8','1.7.10'];
const PE_VERSIONS = ['ПЕ 1.20','ПЕ 1.19','ПЕ 1.18','ПЕ 1.17','ПЕ 1.16'];
const TAGS = ['Выживание','Анархия','Bed Wars','SkyBlock','Мини-игры','Паркур','Sky Wars','ПвП','TNT Run','Креатив','Без регистрации','Приват','Лицензия','Кейсы','Кланы','Оружие','Ивенты','RPG','Экономика','Дюп','Русские','С донатом','Без доната','Фарм','Большой онлайн'];

// ---------- Сессия ----------
function getSession(){ try{ return JSON.parse(localStorage.getItem('mc_session')||'null'); }catch(e){ return null; } }
function setSessionUser(u){ localStorage.setItem('mc_session', JSON.stringify(u)); }
function logout(){
  try{ fetch(SB_URL+'/auth/v1/logout',{method:'POST',headers:{'apikey':SB_KEY,'Content-Type':'application/json'}}); }catch(e){}
  localStorage.removeItem('mc_session');
  location.href = 'index.html';
}
const me = () => getSession();

// ---------- Запросы к базе ----------
async function api(path, opts = {}){
  const headers = Object.assign({'apikey': SB_KEY, 'Content-Type': 'application/json'}, opts.headers || {});
  const u = me();
  if(u && u.token) headers['Authorization'] = 'Bearer ' + u.token;
  const r = await fetch(SB_URL + path, Object.assign({}, opts, {headers}));
  const txt = await r.text();
  let data = null;
  try{ data = txt ? JSON.parse(txt) : null; }catch(e){}
  if(!r.ok){
    const err = new Error((data && data.message) || ('Ошибка ' + r.status));
    err.status = r.status;
    err.code = data && data.code;
    throw err;
  }
  return data;
}

async function dbServers(){
  const d = await api('/rest/v1/servers?select=*');
  return (d || []).map(s => ({
    ip: s.ip, name: s.name, version: s.version || '1.20.1',
    desc: s.description || '', tags: (s.tags||'').split(',').map(t=>t.trim()).filter(Boolean),
    owner: s.owner || '', lang: s.lang || 'ru',
    created: s.created_at ? Date.parse(s.created_at) : Date.now(),
    likes: s.likes || 0
  }));
}

// ---------- Лайки ----------
function myLikes(){ try{ return JSON.parse(localStorage.getItem('mc_mylikes')||'{}'); }catch(e){ return {}; } }
function saveMyLikes(l){ localStorage.setItem('mc_mylikes', JSON.stringify(l)); }

async function toggleLike(ip){
  const l = myLikes();
  const delta = l[ip] ? -1 : 1;
  try{
    const all = await dbServers();
    const s = all.find(x=>x.ip===ip);
    if(!s) return;
    await api('/rest/v1/servers?ip=eq.'+encodeURIComponent(ip),
      {method:'PATCH', body: JSON.stringify({likes: Math.max(0, s.likes + delta)})});
    l[ip] = !l[ip]; saveMyLikes(l);
  }catch(e){ alert('Не удалось поставить лайк: ' + e.message); }
}

// ---------- Мониторинг (реальный) ----------
const stCache = {};
async function fetchStatus(ip){
  if(stCache[ip] && Date.now()-stCache[ip].t < 60000) return stCache[ip].v;
  let v = {online:false, icon:null};
  try{
    const r = await fetch('https://api.mcsrvstat.us/2/'+encodeURIComponent(ip));
    const d = await r.json();
    if(d && d.online){
      v = {
        online:true,
        players:(d.players&&d.players.online)||0,
        max:(d.players&&d.players.max)||0,
        version:d.version||null,
        motd:(d.motd&&d.motd.clean&&d.motd.clean[0])||'',
        icon:d.icon||null
      };
    }
  }catch(e){}
  stCache[ip] = {t:Date.now(), v};
  return v;
}

// ---------- Утилиты ----------
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function ago(ts){
  const d = Math.floor((Date.now()-ts)/1000);
  if(d < 0 || isNaN(d)) return 'только что';
  if(d < 60) return d+' сек. назад';
  if(d < 3600) return Math.floor(d/60)+' мин. назад';
  if(d < 86400) return Math.floor(d/3600)+' ч. назад';
  return Math.floor(d/86400)+' дн. назад';
}
function statusBadge(st){
  return st && st.online
    ? '<span class="badge green">Онлайн</span>'
    : '<span class="badge red">Оффлайн</span>';
}
function avaHtml(s, st, cls){
  const icon = (st && st.icon) || '';
  if(icon) return '<div class="'+cls+'"><img src="'+esc(icon)+'" alt=""></div>';
  return '<div class="'+cls+'" style="font-size:20px;color:#bbb;font-weight:bold">'+esc((s.name||'?').charAt(0).toUpperCase())+'</div>';
}

// ---------- Фильтры ----------
let curVersion = '';
let curTags = new Set();
function renderFilters(servers){
  const el = document.getElementById('filters');
  if(!el) return;
  const present = new Set(servers.map(s=>s.version));
  const vs = VERSIONS.concat(PE_VERSIONS).filter(v=>present.has(v));
  let h = '<div class="frow"><span class="flabel">Версии</span>';
  vs.forEach(v=> h += '<a class="fbtn'+(curVersion===v?' on':'')+'" onclick="setVf(\''+esc(v)+'\')">'+esc(v)+'</a>');
  h += '</div><div class="frow"><span class="flabel">Теги</span>';
  TAGS.forEach(t=> h += '<a class="fbtn'+(curTags.has(t)?' on':'')+'" onclick="setTf(\''+esc(t)+'\')">'+esc(t)+'</a>');
  h += '</div>';
  el.innerHTML = h;
  const sb = document.getElementById('selbar');
  if(sb){
    let msg = '';
    if(curVersion) msg += 'Версия: <b>'+esc(curVersion)+'</b>. ';
    if(curTags.size) msg += 'Тегов выбрано: <b>'+curTags.size+'</b>. ';
    sb.innerHTML = msg ? msg+'<button onclick="resetFilters()">Сбросить</button>' : '';
  }
}
function setVf(v){ curVersion = (curVersion===v)?'':v; rerenderPage(); }
function setTf(t){ curTags.has(t) ? curTags.delete(t) : curTags.add(t); rerenderPage(); }
function resetFilters(){ curVersion=''; curTags.clear(); rerenderPage(); }
function filtered(list){
  return list.filter(s =>
    (!curVersion || s.version===curVersion) &&
    [...curTags].every(t => (s.tags||[]).includes(t))
  );
}
function rerenderPage(){
  const p = document.body.dataset.page;
  if(p==='index') initIndex();
  if(p==='new') initNew();
}

// ---------- Карточка сервера (для списка) ----------
function srvCard(s, st){
  const pill = !st ? '<span class="pill wait">…</span>'
    : st.online ? '<span class="pill">'+esc(st.players)+' из '+esc(st.max)+'</span>'
    : '<span class="pill off">Оффлайн</span>';
  const liked = myLikes()[s.ip];
  return '<div class="srv-card">'
    + avaHtml(s, st, 'ava')
    + '<div class="srv-mid">'
      + '<a class="srv-name" href="server.html?ip='+encodeURIComponent(s.ip)+'">'+esc(s.name)+'</a>'
      + '<div class="srv-row"><span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span>'
      + '<span class="lab">версия</span><b class="ver">'+esc(s.version)+'</b>'
      + '<span class="ago">Открылся '+ago(s.created)+'</span>'
      + (s.desc ? '<span class="lab">'+esc(s.desc.slice(0,60))+'</span>' : '')
      + '</div>'
      + '<div class="srv-row">' + (s.tags||[]).map(t=>'<a class="fbtn" onclick="setTf(\''+esc(t)+'\')">'+esc(t)+'</a>').join('') + '</div>'
    + '</div>'
    + '<div class="srv-right">'
      + pill
      + '<button class="mini like'+(liked?' on':'')+'" onclick="toggleLike(\''+esc(s.ip)+'\');rerenderPage()">👍 '+(s.likes||0)+'</button>'
    + '</div>'
    + '</div>';
}

// ---------- Главная ----------
async function initIndex(){
  let list;
  try{ list = await dbServers(); }catch(e){
    document.getElementById('list').innerHTML = '<div class="empty">Не удалось загрузить серверы: '+esc(e.message)+'</div>';
    return;
  }
  const view = filtered(list);
  renderFilters(list);
  const el = document.getElementById('list');
  el.innerHTML = view.length ? view.map(s=>srvCard(s, stCache[s.ip]?stCache[s.ip].v:null)).join('')
    : '<div class="empty">Ничего не найдено по фильтру.</div>';
  for(const s of view){
    await fetchStatus(s.ip);
    el.innerHTML = view.length ? view.map(x=>srvCard(x, stCache[x.ip]?stCache[x.ip].v:null)).join('') : '';
  }
}

// ---------- Новые сервера ----------
async function initNew(){
  let list;
  try{ list = await dbServers(); }catch(e){
    document.getElementById('list').innerHTML = '<div class="empty">Не удалось загрузить серверы: '+esc(e.message)+'</div>';
    return;
  }
  const view = filtered(list).sort((a,b)=>b.created-a.created);
  renderFilters(list);
  const el = document.getElementById('list');
  el.innerHTML = view.length ? view.map(s=>srvCard(s, stCache[s.ip]?stCache[s.ip].v:null)).join('')
    : '<div class="empty">Ничего не найдено по фильтру.</div>';
  for(const s of view){
    await fetchStatus(s.ip);
    el.innerHTML = view.map(x=>srvCard(x, stCache[x.ip]?stCache[x.ip].v:null)).join('');
  }
}

// ---------- Топ ----------
async function initTop(){
  const el = document.getElementById('toplist');
  let list;
  try{ list = await dbServers(); }catch(e){
    el.innerHTML = '<div class="empty">Не удалось загрузить серверы: '+esc(e.message)+'</div>';
    return;
  }
  list = list.sort((a,b)=>b.likes-a.likes);
  if(!list.length){ el.innerHTML = '<div class="empty">Пока пусто — добавьте первый сервер!</div>'; return; }
  el.innerHTML = list.map((s,i)=>{
    const rankCls = i<3 ? 'c'+i : 'c3';
    const liked = myLikes()[s.ip];
    return '<div class="top-row '+rankCls+'">'
      + '<div class="top-num">'+(i+1)+'</div>'
      + avaHtml(s, stCache[s.ip]?stCache[s.ip].v:null, 'ava')
      + '<div class="top-mid">'
        + '<a class="top-name" href="server.html?ip='+encodeURIComponent(s.ip)+'">'+esc(s.name)+'</a>'
        + '<div class="top-desc">'+esc(s.desc||'Без описания.')+'</div>'
      + '</div>'
      + '<div class="top-stat">'
        + '<div class="rate"><span class="small">Рейтинг</span><br><span class="em">👍 '+esc(s.likes||0)+'</span></div>'
        + '<button class="mini like'+(liked?' on':'')+'" onclick="toggleLike(\''+esc(s.ip)+'\');initTop()">Нравится</button>'
      + '</div>'
      + '</div>';
  }).join('');
}

// ---------- Страница сервера ----------
async function initServer(){
  const ip = new URLSearchParams(location.search).get('ip');
  const card = document.getElementById('srvpage');
  let s;
  try{ s = (await dbServers()).find(x=>x.ip===ip); }catch(e){
    card.innerHTML = '<div class="empty">Не удалось загрузить: '+esc(e.message)+'</div>'; return;
  }
  if(!s){ card.innerHTML = '<div class="empty">Сервер не найден.</div>'; return; }
  const st = await fetchStatus(ip);
  const liked = myLikes()[ip];
  card.innerHTML = '<div class="srv-head">'
    + avaHtml(s, st, 'ava2')
    + '<div>'
      + '<div class="srv-name" style="font-size:19px">'+esc(s.name)+' '+statusBadge(st)+'</div>'
      + '<div class="srv-row"><span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span>'
      + '<button class="mini" onclick="copyIp(\''+esc(s.ip)+'\',this)">Копировать</button>'
      + '<span class="lab">версия</span><b class="ver">'+esc(s.version)+'</b>'
      + '<span class="ago">Открылся '+ago(s.created)+'</span></div>'
      + '<div class="srv-row"><span class="lab">Игроков:</span><b>'+(st.online ? esc(st.players)+' из '+esc(st.max) : '—')+'</b>'
      + (st.version ? '<span class="lab">актуальная версия сервера:</span><b class="ver">'+esc(st.version)+'</b>' : '')+'</div>'
      + (s.desc ? '<p class="intro">'+esc(s.desc)+'</p>' : '')
      + '<div class="srv-row">' + (s.tags||[]).map(t=>'<span class="fbtn">'+esc(t)+'</span>').join('') + '</div>'
      + '<div class="accactions">'
        + '<button class="mini like'+(liked?' on':'')+'" onclick="toggleLike(\''+esc(s.ip)+'\');initServer()">👍 Нравится ('+(s.likes||0)+')</button>'
      + '</div>'
    + '</div>'
    + '</div>'
    + '<div class="comments"><div class="secthead">Комментарии</div><div id="cmtbox"></div></div>';
  renderComments(ip);
}
function commentsFor(ip){ try{ return (JSON.parse(localStorage.getItem('mc_comments')||'{}'))[ip] || []; }catch(e){ return []; } }
function renderComments(ip){
  const el = document.getElementById('cmtbox');
  if(!el) return;
  const u = me();
  const list = commentsFor(ip);
  let h = list.length ? list.slice().reverse().map(c=>
    '<div class="cmt"><span class="who">'+esc(c.name)+'</span><span class="ago">'+ago(c.ts)+'</span><div class="txt">'+esc(c.text)+'</div></div>'
  ).join('') : '<div class="empty">Пока нет комментариев — будьте первым.</div>';
  h += '<div class="form" style="margin-top:10px">'
    + '<label>Имя</label><input type="text" id="cname" value="'+esc(u ? u.email.split('@')[0] : '')+'">'
    + '<label>Комментарий</label><textarea id="ctext"></textarea>'
    + '<button class="btn" style="margin-top:10px" onclick="addComment(\''+esc(ip)+'\')">Отправить</button>'
    + '</div><div class="small" style="margin-top:6px">Комментарии хранятся на вашем устройстве.</div>';
  el.innerHTML = h;
}
function addComment(ip){
  const n = document.getElementById('cname').value.trim();
  const t = document.getElementById('ctext').value.trim();
  if(!n || !t) return;
  let all = {};
  try{ all = JSON.parse(localStorage.getItem('mc_comments')||'{}'); }catch(e){}
  if(!all[ip]) all[ip] = [];
  all[ip].push({name:n, text:t, ts:Date.now()});
  localStorage.setItem('mc_comments', JSON.stringify(all));
  renderComments(ip);
}

// ---------- Копирование IP ----------
function copyIp(ip, btn){
  const done = ()=>{
    if(btn){ btn.textContent = 'Скопировано ✓'; setTimeout(()=>{ if(btn) btn.textContent='Копировать'; }, 1200); }
  };
  if(navigator.clipboard) navigator.clipboard.writeText(ip).then(done).catch(done);
  else { const i = document.createElement('input'); i.value = ip; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); done(); }
}

// ---------- Добавление сервера ----------
async function doCheck(){
  const ip = document.getElementById('a_ip').value.trim();
  const el = document.getElementById('a_state');
  if(!ip){ el.innerHTML = '<div class="msg err">Введите адрес сервера.</div>'; return; }
  el.innerHTML = '<div class="checkstat">Проверяю сервер…</div>';
  const st = await fetchStatus(ip);
  if(!st.online){
    el.innerHTML = '<div class="msg err">Сервер не отвечает (оффлайн). Включите его и попробуйте снова — оффлайн-серверы добавить нельзя.</div>';
    return;
  }
  const sel = document.getElementById('a_ver');
  if(st.version){
    const found = VERSIONS.includes(st.version) || PE_VERSIONS.includes(st.version);
    if(found) sel.value = st.version;
  }
  el.innerHTML = '<div class="msg ok">Сервер онлайн! Игроков: '+(st.players||0)+' из '+(st.max||0)
    + (st.version ? ', версия '+esc(st.version) : '')
    + (st.icon ? '. Аватарка найдена автоматически ✓' : '') + '</div>';
}

async function doAdd(){
  const ip = document.getElementById('a_ip').value.trim();
  const el = document.getElementById('a_state');
  const u = me();
  if(!u){ el.innerHTML = '<div class="msg err">Сначала войдите в ЛК — без входа добавлять нельзя. <a href="login.html">Войти</a></div>'; return; }
  if(!ip){ el.innerHTML = '<div class="msg err">Введите адрес сервера.</div>'; return; }
  el.innerHTML = '<div class="checkstat">Сохраняю…</div>';
  const st = await fetchStatus(ip);
  if(!st.online){ el.innerHTML = '<div class="msg err">Сервер не отвечает — добавить нельзя.</div>'; return; }
  const name = document.getElementById('a_name').value.trim() || ip.split('.')[0].toUpperCase();
  const ver = document.getElementById('a_ver').value;
  const lang = document.querySelector('input[name=a_lang]:checked').value;
  const desc = document.getElementById('a_desc').value.trim() || st.motd || '';
  const tags = [...document.querySelectorAll('input[name=tag]:checked')].map(c=>c.value);
  try{
    await api('/rest/v1/servers', {
      method:'POST',
      headers:{'Prefer':'return=minimal'},
      body: JSON.stringify({ip, name, version:ver, lang, description:desc, tags:tags.join(', '), owner:u.email, likes:0})
    });
    el.innerHTML = '<div class="msg ok">Готово! Сервер добавлен и виден всем. <a href="account.html">Мои сервера</a></div>';
  }catch(e){
    if(e.code === '23505') el.innerHTML = '<div class="msg err">Такой сервер уже добавлен в мониторинг.</div>';
    else el.innerHTML = '<div class="msg err">Не удалось сохранить: '+esc(e.message)+'</div>';
  }
}

// ---------- Авторизация (Supabase Auth) ----------
async function doRegister(){
  const email = document.getElementById('r_email').value.trim().toLowerCase();
  const pass = document.getElementById('r_pass').value;
  const el = document.getElementById('r_msg');
  if(!/^\S+@\S+\.\S+$/.test(email)){ el.innerHTML = '<div class="msg err">Введите корректный e-mail.</div>'; return; }
  if(pass.length < 6){ el.innerHTML = '<div class="msg err">Пароль минимум 6 символов.</div>'; return; }
  el.innerHTML = '<div class="checkstat">Регистрирую…</div>';
  try{
    const r = await fetch(SB_URL+'/auth/v1/signup', {
      method:'POST', headers:{'apikey':SB_KEY,'Content-Type':'application/json'},
      body: JSON.stringify({email, password: pass})
    });
    const d = await r.json();
    if(!r.ok){
      const m = d.error_description || d.message || d.msg || 'Не удалось зарегистрироваться';
      if(/already/i.test(m)) el.innerHTML = '<div class="msg err">Этот e-mail уже зарегистрирован. Попробуйте войти.</div>';
      else el.innerHTML = '<div class="msg err">'+esc(m)+'</div>';
      return;
    }
    if(d.session && d.session.access_token){
      setSessionUser({email, token: d.session.access_token});
      location.href = 'account.html';
    } else {
      el.innerHTML = '<div class="msg ok">Аккаунт создан! Проверьте почту — возможно, нужно подтвердить адрес письмом. После подтверждения войдите.</div>';
    }
  }catch(e){ el.innerHTML = '<div class="msg err">Ошибка сети: '+esc(e.message)+'</div>'; }
}

async function doLogin(){
  const email = document.getElementById('l_email').value.trim().toLowerCase();
  const pass = document.getElementById('l_pass').value;
  const el = document.getElementById('l_msg');
  el.innerHTML = '<div class="checkstat">Вхожу…</div>';
  try{
    const r = await fetch(SB_URL+'/auth/v1/token?grant_type=password', {
      method:'POST', headers:{'apikey':SB_KEY,'Content-Type':'application/json'},
      body: JSON.stringify({email, password: pass})
    });
    const d = await r.json();
    if(!r.ok){
      el.innerHTML = '<div class="msg err">'+esc(d.error_description || d.msg || 'Неверный e-mail или пароль.')+'</div>';
      return;
    }
    setSessionUser({email: d.user && d.user.email || email, token: d.access_token});
    location.href = 'account.html';
  }catch(e){ el.innerHTML = '<div class="msg err">Ошибка сети: '+esc(e.message)+'</div>'; }
}

// ---------- Мои сервера ----------
async function initAccount(){
  const el = document.getElementById('mylist');
  const u = me();
  if(!u){
    document.getElementById('accname').textContent = 'гость';
    el.innerHTML = '<div class="empty">Войдите, чтобы увидеть свои сервера. <a href="login.html">Войти</a></div>';
    return;
  }
  document.getElementById('accname').textContent = u.email;
  let list;
  try{ list = await dbServers(); }catch(e){
    el.innerHTML = '<div class="empty">Не удалось загрузить: '+esc(e.message)+'</div>'; return;
  }
  const mine = list.filter(s=>s.owner===u.email);
  if(!mine.length){
    el.innerHTML = '<div class="empty">У вас пока нет серверов. <a href="add.html">Добавить сервер</a></div>';
    return;
  }
  el.innerHTML = mine.map((s,i)=>{
    const st = stCache[s.ip]?stCache[s.ip].v:null;
    return '<div id="acc-'+i+'">'+srvAccountCard(s, st, i)+'</div>';
  }).join('');
  for(const s of mine){
    await fetchStatus(s.ip);
    const i = mine.indexOf(s);
    document.getElementById('acc-'+i).innerHTML = srvAccountCard(s, stCache[s.ip].v, i);
  }
}
function srvAccountCard(s, st, i){
  return '<div class="srv-card">'
    + avaHtml(s, st, 'ava')
    + '<div class="srv-mid">'
      + '<a class="srv-name" href="server.html?ip='+encodeURIComponent(s.ip)+'">'+esc(s.name)+' '+statusBadge(st)+'</a>'
      + '<div class="srv-row"><span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span>'
      + '<span class="lab">версия</span><b class="ver">'+esc(s.version)+'</b>'
      + '<span class="ago">Открылся '+ago(s.created)+'</span></div>'
      + '<div class="srv-row">' + (s.tags||[]).map(t=>'<span class="fbtn">'+esc(t)+'</span>').join('') + '</div>'
      + '<div class="srv-row"><button class="mini blue" onclick="copyIp(\''+esc(s.ip)+'\',this)">Копировать IP</button>'
      + ' <a class="mini blue" href="server.html?ip='+encodeURIComponent(s.ip)+'">Страница сервера</a></div>'
    + '</div>'
    + '<div class="srv-right"><button class="mini" onclick="showEdit('+i+')">Редактировать</button>'
    + '<button class="mini red" onclick="delServer(\''+esc(s.ip)+'\')">Удалить</button></div>'
    + '</div>';
}
function showEdit(i){
  const wrap = document.getElementById('acc-'+i);
  if(wrap.querySelector('.editform')){ wrap.querySelector('.editform').remove(); return; }
  dbServers().then(list=>{
    const mine = list.filter(s=>s.owner===(me()||{}).email);
    const s = mine[i];
    if(!s) return;
    let h = '<div class="editform form">'
      + '<h3>Редактирование: '+esc(s.name)+'</h3>'
      + '<label>Название</label><input type="text" id="e_name" value="'+esc(s.name)+'">'
      + '<label>IP</label><input type="text" id="e_ip" value="'+esc(s.ip)+'">'
      + '<label>Версия</label><select id="e_ver">';
    VERSIONS.concat(PE_VERSIONS).forEach(v=> h += '<option'+(v===s.version?' selected':'')+'>'+esc(v)+'</option>');
    h += '</select>'
      + '<label>Описание</label><textarea id="e_desc">'+esc(s.desc||'')+'</textarea>'
      + '<div class="tagpick" style="margin-top:8px">';
    TAGS.forEach(t=> h += '<label class="tcheck"><input type="checkbox" name="etag" value="'+esc(t)+'"'+((s.tags||[]).includes(t)?' checked':'')+'>'+esc(t)+'</label>');
    h += '</div>'
      + '<div class="accactions"><button class="btn" onclick="saveEdit(\''+esc(s.ip)+'\')">Сохранить</button>'
      + '<button class="btn sec" onclick="initAccount()">Отмена</button></div>'
      + '<div id="e_msg"></div></div>';
    wrap.insertAdjacentHTML('beforeend', h);
  });
}
async function saveEdit(oldIp){
  const name = document.getElementById('e_name').value.trim() || 'Сервер';
  const nip = document.getElementById('e_ip').value.trim() || oldIp;
  const ver = document.getElementById('e_ver').value;
  const desc = document.getElementById('e_desc').value.trim();
  const tags = [...document.querySelectorAll('input[name=etag]:checked')].map(c=>c.value);
  const el = document.getElementById('e_msg');
  try{
    await api('/rest/v1/servers?ip=eq.'+encodeURIComponent(oldIp),
      {method:'PATCH', body: JSON.stringify({ip:nip, name, version:ver, description:desc, tags:tags.join(', ')})});
    initAccount();
  }catch(e){ el.innerHTML = '<div class="msg err">Не удалось сохранить: '+esc(e.message)+'</div>'; }
}
async function delServer(ip){
  if(!confirm('Удалить сервер из мониторинга?')) return;
  try{
    await api('/rest/v1/servers?ip=eq.'+encodeURIComponent(ip), {method:'DELETE'});
    initAccount();
  }catch(e){ alert('Не удалось удалить: '+e.message); }
}

// ---------- Шапка: вход/кабинет ----------
function fixNav(){
  const nav = document.querySelector('.topnav');
  if(!nav) return;
  const u = me();
  const link = nav.querySelector('a[href="login.html"]');
  if(u){
    if(link){ link.href = 'account.html'; link.textContent = 'Кабинет'; }
    const out = document.createElement('a');
    out.href = '#'; out.textContent = 'Выйти';
    out.addEventListener('click', e=>{ e.preventDefault(); logout(); });
    nav.insertBefore(out, nav.querySelector('.dl'));
  }
}

// ---------- Запуск ----------
document.addEventListener('DOMContentLoaded', ()=>{
  fixNav();
  const p = document.body.dataset.page;
  if(p==='index') initIndex();
  else if(p==='new') initNew();
  else if(p==='top') initTop();
  else if(p==='server') initServer();
  else if(p==='account') initAccount();
});
