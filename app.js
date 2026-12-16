// ===== Сервера Майнкрафт — логика (Supabase) =====
'use strict';

// ---------- Supabase ----------
const SB_URL = 'https://zreodsvcahvkbfleakmk.supabase.co';
const SB_KEY = 'sb_publishable_BAJvPLTWuUEghUvKiS3enQ_82jz_voi';

// ---------- Справочники ----------
const VERSIONS = ['1.21.4','1.21.3','1.21.1','1.21','1.20.4','1.20.2','1.20.1','1.19.4','1.19.2','1.18.9','1.18.2','1.18','1.17.1','1.16.5','1.16.4','1.16.2','1.16.1','1.15.2','1.14.4','1.13.2','1.12.2','1.11.2','1.10.2','1.9.4','1.8.9','1.8','1.7.10'];
const PE_VERSIONS = ['ПЕ 1.21','ПЕ 1.20','ПЕ 1.19','ПЕ 1.18','ПЕ 1.17','ПЕ 1.16','ПЕ 1.1.5'];
const TAGS = ['Анархия','Выживание','Мини-игры','Паркур','Bed Wars','Sky Wars','Egg Wars','Скайблок','ПвП','TNT Run','Build Battle','Сталкер','DayZ','Pixelmon','Покемоны','Креатив','Без регистрации','Whitelist','Приват','Лицензия','Кейсы','Кланы','Оружие','Ивенты','RPG','Экономика','Дюп','Русские','С донатом','Без доната','Фарм','Большой онлайн'];

// ---------- Утилиты ----------
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function ago(ts){
  if(!ts) return '';
  const d = Math.floor((Date.now()-ts)/1000);
  if(d < 60) return d+' сек. назад';
  if(d < 3600) return Math.floor(d/60)+' мин. назад';
  if(d < 86400) return Math.floor(d/3600)+' ч. назад';
  return Math.floor(d/86400)+' дн. назад';
}
function load(k, def){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; }catch(e){ return def; } }
function save(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
function parseTags(t){
  if(Array.isArray(t)) return t.filter(Boolean);
  if(typeof t === 'string') return t.split(',').map(x=>x.trim()).filter(Boolean);
  return [];
}

// ---------- Сессия Supabase ----------
function sess(){ return load('mc_sess', null); }
function setSess(s){ save('mc_sess', s); }
function doLogout(){
  localStorage.removeItem('mc_sess');
  location.href = 'index.html';
}
async function authHeaders(){
  const h = { 'apikey': SB_KEY, 'Content-Type': 'application/json' };
  const s = sess();
  if(s && s.access_token) h['Authorization'] = 'Bearer ' + s.access_token;
  return h;
}
async function refreshSession(){
  const s = sess();
  if(!s || !s.refresh_token) return false;
  try{
    const r = await fetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', {
      method:'POST', headers:{ 'apikey':SB_KEY, 'Content-Type':'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    });
    if(!r.ok) return false;
    const d = await r.json();
    if(!d.access_token) return false;
    setSess({ access_token:d.access_token, refresh_token:d.refresh_token, email:(d.user&&d.user.email)||s.email, ts:Date.now() });
    return true;
  }catch(e){ return false; }
}
// запрос к REST с авто-обновлением сессии при 401
async function api(path, opts){
  opts = opts || {};
  const run = async () => fetch(SB_URL + path, Object.assign({}, opts, { headers: await authHeaders() }));
  let r = await run();
  if(r.status === 401){
    const ok = await refreshSession();
    if(ok) r = await run();
  }
  return r;
}
async function readErr(r){
  try{
    const d = await r.json();
    return d.message || d.msg || ('Ошибка ' + r.status);
  }catch(e){ return 'Ошибка ' + r.status; }
}

// ---------- Серверы из базы ----------
async function fetchServers(){
  const r = await api('/rest/v1/servers?select=*&order=created_at.desc');
  if(!r.ok) throw new Error(await readErr(r));
  const rows = await r.json();
  return (rows||[]).map(x => ({
    ip: x.address, name: x.name || x.address, version: x.version || '?',
    tags: parseTags(x.tags), desc: x.description || '', owner: x.owner || '',
    created: x.created_at ? Date.parse(x.created_at) : 0, likes: x.likes || 0
  }));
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
      v = { online:true, players:(d.players&&d.players.online)||0, max:(d.players&&d.players.max)||0, version:d.version||null };
    }
  }catch(e){}
  stCache[ip] = {t:Date.now(), v};
  return v;
}
async function updatePill(ip){
  const el = document.getElementById('pill-'+ip.replace(/[^a-z0-9]/gi,'_'));
  if(!el) return;
  const st = await fetchStatus(ip);
  if(st.online){
    el.className = 'pill';
    el.textContent = st.players + ' из ' + st.max;
  } else {
    el.className = 'pill off';
    el.textContent = 'Оффлайн';
  }
}

// ---------- Шапка: Вход/Мои сервера ----------
function updateNav(){
  const me = sess();
  const nav = document.querySelector('.topnav');
  if(!nav) return;
  const loginLink = nav.querySelector('a[href="login.html"]');
  if(me){
    if(loginLink){ loginLink.href = 'account.html'; loginLink.textContent = 'Мои сервера'; }
    if(!nav.querySelector('.outlink')){
      const out = document.createElement('a');
      out.className = 'outlink';
      out.href = '#';
      out.textContent = 'Выйти (' + me.email.split('@')[0] + ')';
      out.onclick = function(){ doLogout(); return false; };
      nav.insertBefore(out, nav.querySelector('.dl'));
    }
  }
}

// ---------- Фильтры ----------
let selVersion = '';
let selTags = new Set();
function renderFilters(servers){
  const el = document.getElementById('filters');
  if(!el) return;
  const present = [...new Set(servers.map(s=>s.version))];
  let h = '<div class="frow"><span class="flabel">Версии:</span>';
  present.forEach(v => h += '<span class="fbtn'+(v===selVersion?' on':'')+'" onclick="selVf(\''+esc(v)+'\')">'+esc(v)+'</span>');
  h += '</div><div class="frow"><span class="flabel">Теги:</span>';
  TAGS.forEach(t => h += '<span class="fbtn'+(selTags.has(t)?' on':'')+'" onclick="selTf(\''+esc(t)+'\')">'+esc(t)+'</span>');
  h += '</div>';
  el.innerHTML = h;
}
function selVf(v){ selVersion = (selVersion===v)?'':v; rerender(); }
function selTf(t){ if(selTags.has(t)) selTags.delete(t); else selTags.add(t); rerender(); }
function renderSelbar(servers){
  const el = document.getElementById('selbar');
  if(!el) return;
  const parts = [];
  if(selVersion) parts.push('версия: ' + esc(selVersion));
  if(selTags.size) parts.push('теги: ' + [...selTags].map(esc).join(', '));
  el.innerHTML = parts.length
    ? 'Выбрано: ' + parts.join(' · ') + ' <button onclick="resetFilters()">Сбросить</button>'
    : '';
}
function resetFilters(){ selVersion=''; selTags = new Set(); rerender(); }
function filtered(list){
  return list.filter(s =>
    (!selVersion || s.version === selVersion) &&
    (selTags.size === 0 || s.tags.some(t => selTags.has(t)))
  );
}
function rerender(){
  const p = document.body.dataset.page;
  if(p==='index') initIndex();
  if(p==='new') initNew();
}

// ---------- Карточка сервера ----------
function srvCard(s){
  const letter = esc((s.name||'?')[0].toUpperCase());
  const tags = (s.tags||[]).length ? (s.tags||[]).map(t=>'<span class="ipbox">'+esc(t)+'</span>').join(' ') : '';
  return '<div class="srv-card">'
    + '<div class="ava">'+letter+'</div>'
    + '<div class="srv-mid">'
      + '<div class="srv-name"><a href="server.html?ip='+encodeURIComponent(s.ip)+'">'+esc(s.name)+'</a></div>'
      + '<div class="srv-row">'
        + '<span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span>'
        + '<span class="lab">версия:</span><span class="ver">'+esc(s.version)+'</span>'
        + '<span class="ago">Открылся '+ago(s.created)+'</span>'
      + '</div>'
      + (tags ? '<div class="srv-row">'+tags+'</div>' : '')
    + '</div>'
    + '<div class="srv-right"><span class="pill wait" id="pill-'+s.ip.replace(/[^a-z0-9]/gi,'_')+'">...</span></div>'
    + '</div>';
}

// ---------- Главная ----------
async function initIndex(){
  const list = document.getElementById('list');
  if(!list) return;
  list.innerHTML = '<div class="empty">Загружаю сервера из базы…</div>';
  let servers;
  try{ servers = await fetchServers(); }
  catch(e){ list.innerHTML = '<div class="empty">Не удалось загрузить список: '+esc(e.message)+'</div>'; return; }
  renderFilters(servers);
  renderSelbar(servers);
  const items = filtered(servers);
  list.innerHTML = items.length ? items.map(srvCard).join('') : '<div class="empty">Ничего не найдено по фильтру.</div>';
  items.forEach(s => updatePill(s.ip));
}

// ---------- Новые сервера ----------
async function initNew(){
  return initIndex(); // оба списка сортируются по дате (created_at.desc)
}

// ---------- Топ ----------
async function initTop(){
  const el = document.getElementById('toplist');
  if(!el) return;
  el.innerHTML = '<div class="empty">Загружаю топ…</div>';
  let servers;
  try{ servers = await fetchServers(); }
  catch(e){ el.innerHTML = '<div class="empty">Не удалось загрузить топ: '+esc(e.message)+'</div>'; return; }
  servers.sort((a,b)=>b.likes-a.likes);
  if(!servers.length){ el.innerHTML = '<div class="empty">Пока пусто — станьте первым: <a href="add.html">добавьте сервер</a></div>'; return; }
  el.innerHTML = servers.map((s,i)=>{
    const cls = i===0?'c0':i===1?'c1':i===2?'c2':i===3?'c3':'';
    const liked = load('mc_mylikes', []).includes(s.ip);
    return '<div class="top-row '+(i===0?'rank1':i===1?'rank2':'')+'">'
      + '<div class="top-num '+(cls?'cell '+cls:'')+'">'+(i+1)+'</div>'
      + '<div class="ava">'+esc((s.name||'?')[0].toUpperCase())+'</div>'
      + '<div class="top-mid">'
        + '<div class="top-name"><a href="server.html?ip='+encodeURIComponent(s.ip)+'">'+esc(s.name)+'</a></div>'
        + '<div class="top-desc">'+esc(s.desc || (s.tags||[]).join(', ') || 'Описание пока не заполнено.')+'</div>'
        + '<div class="srv-row"><span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span><span class="lab">версия:</span><span class="ver">'+esc(s.version)+'</span></div>'
      + '</div>'
      + '<div class="top-stat">'
        + '<div class="rate"><b>'+s.likes+'</b><br><span class="small">лайков</span></div>'
        + '<button class="likebtn'+(liked?'':'')+'" onclick="toggleLike(\''+esc(s.ip)+'\',this)"'+(liked?' disabled':'')+'>'+(liked?'Лайк ✓':'👍 Нравится')+'</button>'
        + '<span class="pill wait" id="pill-'+s.ip.replace(/[^a-z0-9]/gi,'_')+'">...</span>'
      + '</div>'
    + '</div>';
  }).join('');
  servers.forEach(s => updatePill(s.ip));
}

// ---------- Лайки ----------
async function toggleLike(ip){
  const me = sess();
  if(!me){ alert('Чтобы ставить лайки, войдите в ЛК.'); location.href='login.html'; return; }
  const mine = load('mc_mylikes', []);
  if(mine.includes(ip)){ alert('Вы уже ставили лайк этому серверу.'); return; }
  try{
    const r = await api('/rest/v1/servers?address=eq.'+encodeURIComponent(ip), { method:'GET' });
    if(!r.ok) throw new Error(await readErr(r));
    const rows = await r.json();
    if(!rows.length) throw new Error('Сервер не найден');
    const cur = rows[0].likes || 0;
    const p = await api('/rest/v1/servers?address=eq.'+encodeURIComponent(ip), {
      method:'PATCH', body: JSON.stringify({ likes: cur + 1 })
    });
    if(!p.ok) throw new Error(await readErr(p));
    mine.push(ip); save('mc_mylikes', mine);
    // обновить цифру на странице
    const els = document.querySelectorAll('.rate b');
    els.forEach(e => { if(e && e.textContent && e.parentElement && location.search.indexOf(encodeURIComponent(ip))>-1) e.textContent = cur+1; });
    const p2 = document.getElementById('srvpage');
    if(p2) initServer();
    else { const top = document.getElementById('toplist'); if(top) initTop(); }
  }catch(e){ alert('Не удалось поставить лайк: ' + e.message); }
}

// ---------- Страница сервера ----------
async function initServer(){
  const ip = new URLSearchParams(location.search).get('ip') || '';
  const el = document.getElementById('srvpage');
  if(!el) return;
  let servers;
  try{ servers = await fetchServers(); }
  catch(e){ el.innerHTML = '<div class="empty">Не удалось загрузить сервер: '+esc(e.message)+'</div>'; return; }
  const s = servers.find(x=>x.ip===ip);
  if(!s){ el.innerHTML = '<div class="empty">Сервер не найден.</div>'; return; }
  const st = await fetchStatus(ip);
  const liked = load('mc_mylikes', []).includes(ip);
  const copies = load('mc_copies', {})[ip] || 0;
  const tags = (s.tags||[]).map(t=>'<span class="ipbox">'+esc(t)+'</span>').join(' ');
  el.innerHTML = '<div class="srv-head">'
    + '<div class="ava2">'+esc((s.name||'?')[0].toUpperCase())+'</div>'
    + '<div class="srv-mid">'
      + '<div class="srv-name" style="font-size:19px">'+esc(s.name)+'</div>'
      + '<div class="srv-row">'
        + '<span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span>'
        + '<button class="likebtn" onclick="copyIp(\''+esc(s.ip)+'\',this)">Копировать IP</button>'
      + '</div>'
      + '<div class="srv-row">'
        + '<span class="lab">версия:</span><span class="ver">'+esc(s.version)+'</span>'
        + '<span class="ago">Открылся '+ago(s.created)+'</span>'
        + '<span class="lab">Скопировали:</span><span>'+copies+' раз</span>'
      + '</div>'
      + '<div class="srv-row"><span class="pill '+(st.online?'':'off')+'" id="pill-'+ip.replace(/[^a-z0-9]/gi,'_')+'">'+(st.online ? st.players+' из '+st.max : 'Оффлайн')+'</span></div>'
      + (tags ? '<div class="srv-row"><span class="lab">Теги:</span>'+tags+'</div>' : '')
      + (s.desc ? '<p class="intro" style="margin-top:10px">'+esc(s.desc)+'</p>' : '')
      + '<div class="srv-row" style="margin-top:10px">'
        + '<button class="likebtn" onclick="toggleLike(\''+esc(ip)+'\',this)"'+(liked?' disabled':'')+'>'+(liked?'👍 Лайк ✓ ('+s.likes+')':'👍 Нравится ('+s.likes+')')+'</button>'
      + '</div>'
    + '</div>'
    + '</div>'
    + commentsBlock(ip);
}
function commentsBlock(ip){
  const all = load('mc_comments', {})[ip] || [];
  let h = '<div class="comments"><h3 class="secthead" style="margin-top:20px">Комментарии</h3>';
  h += all.length ? all.slice().reverse().map(c =>
    '<div class="cmt"><span class="who">'+esc(c.name)+'</span> <span class="ago">'+ago(c.ts)+'</span><div class="txt">'+esc(c.text)+'</div></div>'
  ).join('') : '<p class="intro">Пока нет комментариев — напишите первым.</p>';
  h += '<div class="form" style="margin-top:12px">'
    + '<label>Имя<input id="cname" type="text"></label>'
    + '<label>Комментарий<textarea id="ctext"></textarea></label>'
    + '<button class="btn" onclick="addComment(\''+esc(ip)+'\')">Отправить</button>'
    + '</div></div>';
  return h;
}
function addComment(ip){
  const n = (document.getElementById('cname')||{}).value || '';
  const t = (document.getElementById('ctext')||{}).value || '';
  if(!n.trim() || !t.trim()) return;
  const all = load('mc_comments', {});
  if(!all[ip]) all[ip] = [];
  all[ip].push({name:n.trim(), text:t.trim(), ts:Date.now()});
  save('mc_comments', all);
  initServer();
}

// ---------- Копирование IP ----------
function copyIp(ip, btn){
  const done = ()=>{
    const c = load('mc_copies', {});
    c[ip] = (c[ip]||0)+1; save('mc_copies', c);
    if(btn){ btn.textContent = 'Скопировано ✓'; setTimeout(()=>{ if(btn) btn.textContent='Копировать IP'; }, 1200); }
  };
  if(navigator.clipboard) navigator.clipboard.writeText(ip).then(done).catch(done);
  else { const i = document.createElement('input'); i.value = ip; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); done(); }
}

// ---------- Добавление сервера ----------
function fillAddForm(){
  const sel = document.getElementById('aver');
  if(sel){
    let h = '';
    VERSIONS.concat(PE_VERSIONS).forEach(v => h += '<option>'+esc(v)+'</option>');
    sel.innerHTML = h;
    sel.value = '1.20.1';
  }
  const tp = document.getElementById('atags');
  if(tp){
    tp.innerHTML = TAGS.map(t => '<label class="tcheck"><input type="checkbox" value="'+esc(t)+'"> '+esc(t)+'</label>').join('');
  }
}
async function doAdd(){
  const msg = document.getElementById('amsg');
  const stat = document.getElementById('astat');
  const me = sess();
  if(!me){
    msg.innerHTML = '<div class="msg err">Сначала войдите в ЛК — без входа добавлять сервера нельзя. <a href="login.html">Войти</a></div>';
    return;
  }
  const ip = ((document.getElementById('aip')||{}).value || '').trim();
  if(!ip){ msg.innerHTML = '<div class="msg err">Введите адрес сервера.</div>'; return; }
  msg.innerHTML = '';
  stat.textContent = 'Проверяю сервер через мониторинг…';
  const st = await fetchStatus(ip);
  if(!st.online){
    stat.textContent = '';
    msg.innerHTML = '<div class="msg err">Сервер не отвечает (оффлайн). Включите сервер и попробуйте снова.</div>';
    return;
  }
  stat.textContent = 'Онлайн: ' + st.players + ' из ' + st.max + (st.version ? ' · версия ' + st.version : '');
  // если версия сервера есть в списке — подставим
  const sel = document.getElementById('aver');
  if(sel && st.version && VERSIONS.concat(PE_VERSIONS).includes(st.version)) sel.value = st.version;
  // проверим дубликат
  const dup = await api('/rest/v1/servers?address=eq.'+encodeURIComponent(ip), { method:'GET' });
  if(dup.ok && (await dup.json()).length){
    msg.innerHTML = '<div class="msg err">Такой сервер уже добавлен в мониторинг.</div>';
    return;
  }
  const name = ((document.getElementById('aname')||{}).value || '').trim() || ip.split('.')[0];
  const version = sel ? sel.value : '1.20.1';
  const picked = [...document.querySelectorAll('#atags input:checked')].map(i=>i.value);
  const desc = ((document.getElementById('adesc')||{}).value || '').trim();
  const r = await api('/rest/v1/servers', {
    method:'POST',
    body: JSON.stringify({
      address: ip, name: name, version: version,
      tags: picked.join(', '), description: desc,
      owner: me.email, lang: 'ru'
    })
  });
  if(r.status === 409){
    msg.innerHTML = '<div class="msg err">Такой сервер уже добавлен в мониторинг.</div>';
    return;
  }
  if(!r.ok){
    msg.innerHTML = '<div class="msg err">Не удалось сохранить: '+esc(await readErr(r))+'</div>';
    return;
  }
  msg.innerHTML = '<div class="msg ok">Готово! Сервер добавлен. <a href="account.html">Мои сервера</a> · <a href="new.html">Новые сервера</a></div>';
}

// ---------- Вход и регистрация ----------
async function doLogin(){
  const email = ((document.getElementById('lemail')||{}).value || '').trim().toLowerCase();
  const pass = (document.getElementById('lpass')||{}).value || '';
  const msg = document.getElementById('lmsg');
  msg.innerHTML = '<div class="msg">Вхожу…</div>';
  try{
    const r = await fetch(SB_URL + '/auth/v1/token?grant_type=password', {
      method:'POST', headers:{ 'apikey':SB_KEY, 'Content-Type':'application/json' },
      body: JSON.stringify({ email:email, password:pass })
    });
    const d = await r.json();
    if(!r.ok || !d.access_token){
      msg.innerHTML = '<div class="msg err">'+esc(d.error_description || d.msg || 'Неверный e-mail или пароль.')+'</div>';
      return;
    }
    setSess({ access_token:d.access_token, refresh_token:d.refresh_token, email:email, ts:Date.now() });
    location.href = 'account.html';
  }catch(e){
    msg.innerHTML = '<div class="msg err">Ошибка сети: '+esc(e.message)+'</div>';
  }
}
async function doRegister(){
  const email = ((document.getElementById('remail')||{}).value || '').trim().toLowerCase();
  const pass = (document.getElementById('rpass')||{}).value || '';
  const msg = document.getElementById('rmsg');
  if(!/^\S+@\S+\.\S+$/.test(email)){ msg.innerHTML = '<div class="msg err">Введите корректный e-mail.</div>'; return; }
  if(pass.length < 6){ msg.innerHTML = '<div class="msg err">Пароль минимум 6 символов.</div>'; return; }
  msg.innerHTML = '<div class="msg">Регистрирую…</div>';
  try{
    const r = await fetch(SB_URL + '/auth/v1/signup', {
      method:'POST', headers:{ 'apikey':SB_KEY, 'Content-Type':'application/json' },
      body: JSON.stringify({ email:email, password:pass })
    });
    const d = await r.json();
    if(!r.ok){
      const t = d.msg || d.error_description || d.message || '';
      msg.innerHTML = '<div class="msg err">'+esc(t.includes('already') ? 'Такой e-mail уже зарегистрирован.' : t)+'</div>';
      return;
    }
    if(d.session && d.session.access_token){
      setSess({ access_token:d.session.access_token, refresh_token:d.session.refresh_token, email:email, ts:Date.now() });
      location.href = 'account.html';
    } else {
      msg.innerHTML = '<div class="msg ok">Аккаунт создан. Если включено подтверждение почты — проверьте письмо, затем войдите.</div>';
    }
  }catch(e){
    msg.innerHTML = '<div class="msg err">Ошибка сети: '+esc(e.message)+'</div>';
  }
}

// ---------- Мои сервера ----------
async function initAccount(){
  const el = document.getElementById('mylist');
  if(!el) return;
  const me = sess();
  if(!me){
    el.innerHTML = '<div class="empty">Войдите в ЛК, чтобы увидеть свои сервера. <a href="login.html">Войти</a></div>';
    return;
  }
  el.innerHTML = '<div class="empty">Загружаю…</div>';
  let servers;
  try{ servers = await fetchServers(); }
  catch(e){ el.innerHTML = '<div class="empty">Ошибка: '+esc(e.message)+'</div>'; return; }
  const mine = servers.filter(s => s.owner === me.email);
  if(!mine.length){ el.innerHTML = '<div class="empty">У вас пока нет серверов. <a href="add.html">Добавить сервер</a></div>'; return; }
  el.innerHTML = mine.map(s =>
    '<div class="srv-card" id="acc-'+s.ip.replace(/[^a-z0-9]/gi,'_')+'">'
    + '<div class="ava">'+esc((s.name||'?')[0].toUpperCase())+'</div>'
    + '<div class="srv-mid">'
      + '<div class="srv-name"><a href="server.html?ip='+encodeURIComponent(s.ip)+'">'+esc(s.name)+'</a></div>'
      + '<div class="srv-row">'
        + '<span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span>'
        + '<span class="lab">версия:</span><span class="ver">'+esc(s.version)+'</span>'
        + '<span class="lab">лайков:</span><span>'+s.likes+'</span>'
      + '</div>'
      + ((s.tags||[]).length ? '<div class="srv-row">'+s.tags.map(t=>'<span class="ipbox">'+esc(t)+'</span>').join(' ')+'</div>' : '')
    + '</div>'
    + '<div class="srv-right">'
      + '<button class="likebtn" onclick="editForm(\''+esc(s.ip)+'\')">Редактировать</button>'
      + '<button class="likebtn" onclick="delServer(\''+esc(s.ip)+'\')">Удалить</button>'
    + '</div>'
    + '</div>'
  ).join('');
}
function editForm(ip){
  fetchServers().then(servers => {
    const s = servers.find(x=>x.ip===ip);
    if(!s) return;
    const card = document.getElementById('acc-'+ip.replace(/[^a-z0-9]/gi,'_'));
    card.innerHTML = '<div class="form" style="flex:1">'
      + '<label>Название<input id="e_name" type="text" value="'+esc(s.name)+'"></label>'
      + '<label>Версия<select id="e_ver">'+VERSIONS.concat(PE_VERSIONS).map(v=>'<option'+(v===s.version?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'
      + '<label>Теги (через запятую)<input id="e_tags" type="text" value="'+esc((s.tags||[]).join(', '))+'"></label>'
      + '<label>Описание<textarea id="e_desc">'+esc(s.desc||'')+'</textarea></label>'
      + '<button class="btn" onclick="saveEdit(\''+esc(ip)+'\')">Сохранить</button> '
      + '<button class="btn sec" onclick="initAccount()">Отмена</button>'
      + '</div>';
  });
}
async function saveEdit(ip){
  const body = {
    name: ((document.getElementById('e_name')||{}).value || '').trim() || ip,
    version: (document.getElementById('e_ver')||{}).value || '',
    tags: ((document.getElementById('e_tags')||{}).value || ''),
    description: ((document.getElementById('e_desc')||{}).value || '').trim()
  };
  const r = await api('/rest/v1/servers?address=eq.'+encodeURIComponent(ip), { method:'PATCH', body: JSON.stringify(body) });
  if(!r.ok){ alert('Не удалось сохранить: ' + await readErr(r)); return; }
  initAccount();
}
async function delServer(ip){
  if(!confirm('Удалить сервер из мониторинга?')) return;
  const r = await api('/rest/v1/servers?address=eq.'+encodeURIComponent(ip), { method:'DELETE' });
  if(!r.ok){ alert('Не удалось удалить: ' + await readErr(r)); return; }
  initAccount();
}

// ---------- Запуск ----------
document.addEventListener('DOMContentLoaded', () => {
  updateNav();
  const p = document.body.dataset.page;
  if(p==='index') initIndex();
  else if(p==='new') initNew();
  else if(p==='top') initTop();
  else if(p==='server') initServer();
  else if(p==='add') fillAddForm();
  else if(p==='account') initAccount();
});
