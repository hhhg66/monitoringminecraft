(function(){
'use strict';

var S_KEY='mcmon_servers', U_KEY='mcmon_user', ST_KEY='mcmon_stats', USERS_KEY='mcmon_users';
var curIp=null;

var DEMO=[
 {name:'Hypixel', ip:'mc.hypixel.net', desc:'Самый большой сервер Minecraft: мини-игры, BedWars, SkyBlock и многое другое', added:'2024-03-02T10:00:00Z'},
 {name:'MineBlaze', ip:'mc.mineblaze.ru', desc:'Русский сервер с выживанием и мини-играми', added:'2024-03-10T12:30:00Z'},
 {name:'FunTime', ip:'funtime.su', desc:'Анархия, выживание, мини-игры. Заходи!', added:'2024-03-14T08:15:00Z'}
];

/* ---------- утилиты ---------- */
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function $(id){ return document.getElementById(id); }
function getParam(k){ var m=new RegExp('[?&]'+k+'=([^&]*)').exec(location.search); return m?decodeURIComponent(m[1].replace(/\+/g,' ')):null; }

/* ---------- хранилище ---------- */
function readCustom(){ var c; try{ c=JSON.parse(localStorage.getItem(S_KEY)||'[]'); }catch(e){ c=null; } return Array.isArray(c)?c:[]; }
function saveCustom(list){ localStorage.setItem(S_KEY, JSON.stringify(list)); }
function getServers(){
  var c=readCustom();
  return c.concat(DEMO.filter(function(d){
    return !c.some(function(s){ return String(s.ip).toLowerCase()===String(d.ip).toLowerCase(); });
  }));
}
function addServer(s){ var c=readCustom(); c.unshift(s); saveCustom(c); }
function readUsers(){ var u; try{ u=JSON.parse(localStorage.getItem(USERS_KEY)||'{}'); }catch(e){ u=null; } return (u&&typeof u==='object')?u:{}; }
function getUser(){ try{ return localStorage.getItem(U_KEY)||null; }catch(e){ return null; } }
function logout(){ localStorage.removeItem(U_KEY); location.href='index.html'; }

/* ---------- статистика: лайки, копии, комментарии, кэш статуса ---------- */
function loadStats(){ var s; try{ s=JSON.parse(localStorage.getItem(ST_KEY)||'{}'); }catch(e){ s=null; }
  if(!s||typeof s!=='object')s={};
  ['likes','mine','copies','comments','st'].forEach(function(k){ if(!s[k]||typeof s[k]!=='object')s[k]={}; });
  return s;
}
function saveStats(s){ localStorage.setItem(ST_KEY, JSON.stringify(s)); }
function likeCount(ip){ return loadStats().likes[ip]||0; }
function likedByMe(ip){ return !!loadStats().mine[ip]; }
function copyCount(ip){ return loadStats().copies[ip]||0; }
function toggleLike(ip){ var s=loadStats();
  if(s.mine[ip]){ delete s.mine[ip]; s.likes[ip]=Math.max(0,(s.likes[ip]||0)-1); }
  else { s.mine[ip]=1; s.likes[ip]=(s.likes[ip]||0)+1; }
  saveStats(s); return likedByMe(ip);
}
function addCopy(ip){ var s=loadStats(); s.copies[ip]=(s.copies[ip]||0)+1; saveStats(s); return s.copies[ip]; }
function addComment(ip,a,t){ var s=loadStats(); if(!Array.isArray(s.comments[ip]))s.comments[ip]=[]; s.comments[ip].unshift({a:a,t:t,ts:Date.now()}); saveStats(s); }
function getComments(ip){ var s=loadStats(); return Array.isArray(s.comments[ip])?s.comments[ip]:[]; }
function timeAgo(ts){ var d=Date.now()-ts; if(isNaN(d)||d<0)return 'только что';
  var m=Math.floor(d/60000); if(m<1)return 'только что';
  if(m<60)return m+' мин. назад'; var h=Math.floor(m/60); if(h<24)return h+' ч. назад';
  var dd=Math.floor(h/24); if(dd<30)return dd+' дн. назад';
  return new Date(ts).toLocaleDateString('ru-RU');
}

/* ---------- проверка сервера через API мониторинга ---------- */
function fetchStatus(ip, cb){
  var s=loadStats(), c=s.st[ip], now=Date.now();
  if(c && now-c.ts<300000){ cb(c.data); return; }
  fetch('https://api.mcsrvstat.us/2/'+encodeURIComponent(ip))
    .then(function(r){ return r.json(); })
    .then(function(d){
      var res={ online:!!d.online,
        players:(d&&d.players&&d.players.online)||0,
        max:(d&&d.players&&d.players.max)||0,
        version:d.version||'—' };
      s=loadStats(); s.st[ip]={ts:Date.now(), data:res}; saveStats(s); cb(res);
    })
    .catch(function(){ cb({online:false, players:0, max:0, version:'—'}); });
}

/* ---------- интерфейс ---------- */
function flash(msg){ var t=document.createElement('div'); t.className='toast'; t.textContent=msg;
  document.body.appendChild(t); setTimeout(function(){ t.remove(); },2400);
}
function copyIP(ip){
  var n=addCopy(ip);
  function fallback(){
    var ta=document.createElement('textarea'); ta.value=ip; document.body.appendChild(ta);
    ta.select(); try{ document.execCommand('copy'); }catch(e){}
    document.body.removeChild(ta); flash('IP скопирован! Всего копий: '+n);
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(ip).then(function(){ flash('IP скопирован! Всего копий: '+n); }, fallback);
  } else fallback();
  var el=$('svCopies'); if(el) el.textContent=n;
}
window.copyIP=copyIP; window.logout=logout;

function renderHeader(){
  var el=$('mainMenu'); if(!el)return;
  var u=getUser(), html='<a href="index.html" class="logo">⛏ MC Мониторинг</a><div class="menu">'+
    '<a href="index.html">Все сервера</a>'+
    '<a href="new.html">Новые</a>'+
    '<a href="add.html">Добавить сервер</a>';
  if(u) html+='<a href="account.html">Кабинет ('+esc(u)+')</a><a href="#" onclick="logout();return false">Выйти</a>';
  else html+='<a href="login.html">Войти</a><a href="register.html">Регистрация</a>';
  html+='</div>';
  el.innerHTML=html;
}

/* ---------- главная: таблица ---------- */
function renderTablePage(){
  var el=$('srvRows'); if(!el)return;
  var list=getServers(); el.innerHTML='';
  list.forEach(function(s,i){
    var tr=document.createElement('tr');
    var td1=document.createElement('td'); td1.className='num'; td1.textContent=i+1; tr.appendChild(td1);

    var td2=document.createElement('td');
    var nm=document.createElement('div'); nm.className='sname'; nm.textContent=s.name||s.ip; td2.appendChild(nm);
    var sip=document.createElement('div'); sip.className='sip';
    sip.appendChild(document.createTextNode('IP: '));
    var code=document.createElement('code'); code.textContent=s.ip; sip.appendChild(code);
    var btn=document.createElement('button'); btn.className='mini'; btn.textContent='Копировать';
    btn.onclick=(function(ip){ return function(){ copyIP(ip); }; })(s.ip);
    sip.appendChild(btn); td2.appendChild(sip);
    if(s.desc){ var sd=document.createElement('div'); sd.className='sdesc'; sd.textContent=s.desc; td2.appendChild(sd); }
    tr.appendChild(td2);

    var td3=document.createElement('td'); td3.className='vercell'; td3.textContent='—'; tr.appendChild(td3);
    var td4=document.createElement('td'); td4.className='plr'; td4.textContent='…'; tr.appendChild(td4);
    var td5=document.createElement('td');
    var st=document.createElement('span'); st.className='st-off'; st.textContent='…'; td5.appendChild(st); tr.appendChild(td5);

    var td6=document.createElement('td'); td6.className='rating';
    var lb=document.createElement('button'); lb.className='vote';
    lb.textContent='👍 '+likeCount(s.ip);
    lb.onclick=(function(ip,btn){ return function(){ toggleLike(ip); btn.textContent='👍 '+likeCount(ip); }; })(s.ip,lb);
    td6.appendChild(lb); td6.appendChild(document.createTextNode(' '));
    var a=document.createElement('a'); a.className='blue';
    a.href='server.html?ip='+encodeURIComponent(s.ip); a.textContent='Статистика';
    td6.appendChild(a); tr.appendChild(td6);

    el.appendChild(tr);
    fetchStatus(s.ip, function(r){
      st.textContent=r.online?'Онлайн':'Оффлайн'; st.className=r.online?'st-on':'st-off';
      td4.textContent=r.online?(r.players+' / '+r.max+' играют'):'—';
      td3.textContent=r.version||'—';
    });
  });
}

/* ---------- новые сервера: карточки ---------- */
function renderNewPage(){
  var el=$('newList'); if(!el)return;
  var list=getServers().slice().sort(function(a,b){ return String(b.added||'').localeCompare(String(a.added||'')); });
  el.innerHTML='';
  list.forEach(function(s,idx){
    var card=document.createElement('div'); card.className='newcard';
    var av=document.createElement('div'); av.className='avatar';
    var img=document.createElement('img'); img.alt='';
    img.src='https://api.mcsrvstat.us/icon/'+encodeURIComponent(s.ip);
    img.onerror=function(){ this.style.display='none'; };
    av.appendChild(img); card.appendChild(av);

    var mid=document.createElement('div');
    var nm=document.createElement('div'); nm.className='nc-name'; nm.textContent=s.name||s.ip; mid.appendChild(nm);
    var ipd=document.createElement('div'); ipd.className='nc-ip';
    ipd.appendChild(document.createTextNode('IP: '));
    var c=document.createElement('code'); c.textContent=s.ip; ipd.appendChild(c); mid.appendChild(ipd);
    var meta=document.createElement('div'); meta.className='nc-meta'; meta.textContent='проверяем…'; mid.appendChild(meta);
    card.appendChild(mid);

    var side=document.createElement('div'); side.className='nc-side';
    var stb=document.createElement('span'); stb.className='pbadge off'; stb.textContent='…'; side.appendChild(stb);
    var lk=document.createElement('button'); lk.className='vote';
    lk.textContent='👍 '+likeCount(s.ip);
    lk.onclick=(function(ip,btn){ return function(){ toggleLike(ip); btn.textContent='👍 '+likeCount(ip); }; })(s.ip,lk);
    side.appendChild(document.createElement('br'));
    side.appendChild(lk);
    var lnk=document.createElement('div');
    var a=document.createElement('a'); a.className='blue';
    a.href='server.html?ip='+encodeURIComponent(s.ip); a.textContent='Статистика и копии IP';
    lnk.appendChild(a); side.appendChild(lnk);
    card.appendChild(side);
    el.appendChild(card);

    fetchStatus(s.ip, function(r){
      stb.textContent=r.online?'Онлайн':'Оффлайн'; stb.className='pbadge'+(r.online?'':' off');
      meta.textContent=(r.online?(r.players+' играют сейчас'):'не в сети')+' · версия '+(r.version||'—');
    });
  });
}

/* ---------- страница сервера ---------- */
function renderServerPage(){
  var ip=getParam('ip'), box=$('svBox');
  if(!ip){ box.innerHTML='<h1>Сервер не найден</h1><p class="muted">Не указан адрес сервера. <a href="index.html">На главную</a></p>'; return; }
  curIp=ip;
  var list=getServers(), s=null;
  for(var i=0;i<list.length;i++){ if(String(list[i].ip).toLowerCase()===String(ip).toLowerCase()){ s=list[i]; break; } }

  $('svName').textContent=(s&&s.name)||ip;
  $('svIp').textContent=ip;
  if(s&&s.desc){ $('svDesc').textContent=s.desc; } else { $('svDesc').style.display='none'; }
  $('svCopies').textContent=copyCount(ip);
  $('btnCopy').onclick=function(){ copyIP(ip); };
  $('btnLike').onclick=function(){ toggleLike(ip); updateLikeBtn(); };
  fetchStatus(ip, function(r){
    var st=$('svSt'); st.textContent=r.online?'Онлайн':'Оффлайн'; st.className=r.online?'st-on':'st-off';
    $('svPlr').textContent=r.online?(r.players+' / '+r.max):'—';
    $('svVer').textContent=r.version||'—';
  });
  updateLikeBtn(); renderComments();
  $('btnCmt').onclick=function(){
    var nm=$('cmtName').value.trim()||getUser()||'Гость';
    var tx=$('cmtText').value.trim();
    if(!tx){ flash('Введите текст комментария'); return; }
    addComment(ip,nm,tx); $('cmtText').value=''; renderComments(); flash('Комментарий добавлен');
  };
}
function updateLikeBtn(){
  if(!curIp)return;
  var btn=$('btnLike'); var n=likeCount(curIp);
  if(likedByMe(curIp)){ btn.className='likebtn off'; btn.textContent='👍 Вы лайкнули ('+n+') — отменить'; }
  else { btn.className='likebtn'; btn.textContent='👍 Мне нравится ('+n+')'; }
}
function renderComments(){
  var el=$('cmtList'); if(!el||!curIp)return;
  var list=getComments(curIp); el.innerHTML='';
  if(!list.length){ var p=document.createElement('p'); p.className='muted'; p.textContent='Пока нет комментариев. Будьте первым!'; el.appendChild(p); return; }
  list.forEach(function(c){
    var d=document.createElement('div'); d.className='cmt';
    var w=document.createElement('span'); w.className='who'; w.textContent=c.a;
    var when=document.createElement('span'); when.className='when'; when.textContent=timeAgo(c.ts);
    var txt=document.createElement('div'); txt.className='txt'; txt.textContent=c.t;
    d.appendChild(w); d.appendChild(when); d.appendChild(txt);
    el.appendChild(d);
  });
}

/* ---------- добавление ---------- */
function renderAddPage(){
  var f=$('addForm'); if(!f)return;
  var warn=$('addWarn');
  if(!getUser() && warn){ warn.style.display='block'; }
  f.onsubmit=function(e){
    e.preventDefault();
    var name=$('fName').value.trim(), ip=$('fIp').value.trim(), desc=$('fDesc').value.trim();
    var err=$('addErr');
    if(!getUser()){ err.textContent='Сначала войдите на сайт.'; err.style.display='block'; return; }
    if(!name||!ip){ err.textContent='Заполните название и IP сервера.'; err.style.display='block'; return; }
    err.style.display='none';
    addServer({name:name, ip:ip, desc:desc, added:new Date().toISOString()});
    f.style.display='none'; $('addOk').style.display='block';
  };
}

/* ---------- вход / регистрация ---------- */
function renderLoginPage(){
  var f=$('loginForm'); if(!f)return;
  f.onsubmit=function(e){
    e.preventDefault();
    var u=$('lUser').value.trim(), p=$('lPass').value;
    var users=readUsers();
    if(users[u] && users[u]===p){ localStorage.setItem(U_KEY,u); location.href='account.html'; }
    else { $('loginErr').style.display='block'; }
  };
}
function renderRegisterPage(){
  var f=$('regForm'); if(!f)return;
  f.onsubmit=function(e){
    e.preventDefault();
    var u=$('rUser').value.trim(), p=$('rPass').value, p2=$('rPass2').value;
    var err=$('regErr');
    var users=readUsers();
    if(!u||!p){ err.textContent='Заполните ник и пароль.'; err.style.display='block'; return; }
    if(p!==p2){ err.textContent='Пароли не совпадают.'; err.style.display='block'; return; }
    if(users[u]){ err.textContent='Такой ник уже занят.'; err.style.display='block'; return; }
    users[u]=p; localStorage.setItem(USERS_KEY, JSON.stringify(users));
    localStorage.setItem(U_KEY,u); location.href='account.html';
  };
}

/* ---------- кабинет ---------- */
function renderAccountPage(){
  var u=getUser();
  if(!u){ location.href='login.html'; return; }
  $('accUser').textContent=u;
  var el=$('myList');
  var c=readCustom();
  if(!c.length){ el.innerHTML='<p class="muted">Вы пока не добавили ни одного сервера. <a href="add.html">Добавить</a></p>'; return; }
  el.innerHTML='';
  c.forEach(function(s,idx){
    var d=document.createElement('div'); d.className='myserver';
    var b=document.createElement('div');
    var nb=document.createElement('b'); nb.textContent=s.name||s.ip; b.appendChild(nb);
    b.appendChild(document.createTextNode(' — IP: '));
    var code=document.createElement('code'); code.textContent=s.ip; b.appendChild(code);
    d.appendChild(b);
    var meta=document.createElement('div'); meta.className='muted'; meta.textContent='проверяем…'; d.appendChild(meta);
    var del=document.createElement('button'); del.className='btn red'; del.textContent='Удалить';
    del.onclick=function(){ var cc=readCustom(); cc.splice(idx,1); saveCustom(cc); renderAccountPage(); };
    d.appendChild(del);
    el.appendChild(d);
    fetchStatus(s.ip, function(r){
      meta.textContent=(r.online?'Онлайн, '+(r.players+' / '+r.max)+' играют':'Оффлайн')+' · версия '+(r.version||'—');
    });
  });
}

/* ---------- запуск ---------- */
document.addEventListener('DOMContentLoaded', function(){
  renderHeader();
  var pg=document.body.getAttribute('data-page');
  switch(pg){
    case 'table': renderTablePage(); break;
    case 'new': renderNewPage(); break;
    case 'add': renderAddPage(); break;
    case 'login': renderLoginPage(); break;
    case 'register': renderRegisterPage(); break;
    case 'account': renderAccountPage(); break;
    case 'server': renderServerPage(); break;
  }
});
})();
