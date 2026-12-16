/* ===== Сервера Minecraft — app.js ===== */
(function(){
"use strict";
var SKEY='mcsite_servers_v3',UKEY='mcsite_users_v3',SESS='mcsite_session_v3',LK='mcsite_liked',CK='mcsite_comments';
function L(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function Sv(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function hash(s){var h=0,i;for(i=0;i<s.length;i++){h=(h*31+s.charCodeAt(i))>>>0}return h}
function get(id){return document.getElementById(id)}
function q(s){return document.querySelector(s)}
function page(){return document.body.getAttribute('data-page')||'index'}
function servers(){return L(SKEY,[])}
function saveServers(l){Sv(SKEY,l)}
function getUser(){return L(SESS,null)}

var PALETTE=['#d4f2f7','#eef1f0','#ddf3d6','#fadcf1','#fdefc8','#dde9fb','#e7ddfa','#fcdede'];

var VERSIONS=['1.18','1.17.1','1.17','1.16.5','1.16.4','1.16.3','1.16.2','1.16.1','1.16','1.15.2','1.15.1','1.15','1.14.4','1.14.3','1.14.2','1.14','1.13.2','1.13.1','1.13','1.12.2','1.12.1','1.12','1.11.2','1.11.1','1.11','1.10.2','1.10','1.9.4','1.9','1.8.8','1.8','1.8.3','1.7.10','1.7.2','1.7','1.6.4','1.6','1.5.2','1.5','1.4.7','1.4','ПЕ 1.14','ПЕ 1.11','ПЕ 1.9','ПЕ 1.8','ПЕ 1.5.2','ПЕ 1.5','ПЕ 1.1.5'];
var MINI=['Анархия','Скайварс','Skywars','Egg Wars','Скайф арена','Моб арена','Лайккрафт','Голосовые игры','Паркур','Bed Wars','Прыжки','TNT Run','Build Battle'];
var MODS=['Industrial Craft','BuildCraft','Сталкер','Rail Craft','ГТА','RedPower','Forestry','DayZ','TerraFirmaCraft','Millenaire','MineZ',"Flan's",'Divine RPG','GregTech','Pixelmon','Сумеречный лес','Thaumcraft',"Mo'Creatures",'Полемонд'];
var MORE=['Выживание','Креатив','Без регистрации','PVP','Whitelist','Без PVP','Без whitelist','Пиратские','Лицензия','Без лицензии','Кейсы','Кланы','Оружие','Ивенты','RPG','Экономика','Приват','Без привата','PVE','Тюрьма','Лаунчер','Без лаунчера','Дюп','Без дюпа','1000 лвл','Русские','Украинские','С полетами','Без полета','Фэнтези','Без мини игр','Большой онлайн'];

var CUBE='<svg viewBox="0 0 48 48" width="34" height="34" class="cubesvg" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="none" stroke="#ffffff" stroke-width="4"/><path d="M24 12l10 6v12l-10 6-10-6V18z" fill="#ffffff"/><path d="M24 12v12m0 0l10-6m-10 6l-10-6" stroke="#3a3a3a" stroke-width="2.4" fill="none"/></svg>';
var PERSON='<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="4.4" r="3" fill="#35c24b"/><path d="M2.5 15c0-3.4 2.4-5.6 5.5-5.6S13.5 11.6 13.5 15z" fill="#35c24b"/></svg>';
function ppl(){return '<span class="ppl">'+PERSON+PERSON+PERSON+'</span>'}

/* ---------- Шапка ---------- */
function renderHeader(){
 var h=get('topbar');if(!h)return;
 h.innerHTML='<div class="tbin"><a class="brand" href="index.html">'+CUBE+'<span>Сервера Minecraft</span></a>'+
 '<nav class="tnav"><a href="new.html">Новые сервера</a><a href="add.html">Добавить сервер</a>'+
 '<a href="top.html">Топ серверов</a><a href="login.html">Вход в ЛК</a>'+
 '<a class="dl" href="https://www.minecraft.net/ru-ru/download" target="_blank" rel="noopener">Скачать Майнкрафт</a></nav></div>';
 var cur=page();
 if(cur==='account'||cur==='register')cur='login';
 var links=h.querySelectorAll('.tnav a');
 var map={index:'index.html',server:'index.html',new:'new.html',add:'add.html',top:'top.html',login:'login.html'};
 links.forEach?links.forEach(mk):Array.prototype.forEach.call(links,mk);
 function mk(a){
  var href=a.getAttribute('href');
  if(map[cur]===href&&!a.classList.contains('dl')){a.classList.add('cur')}
 }
}

/* ---------- Фильтры ---------- */
var F={ver:null,mini:null,mods:null,more:null};
function renderChips(box){
 var groups=[['ver','Все версии',VERSIONS],['mini','С мини играми',MINI],['mods','С модами',MODS],['more','Еще',MORE]];
 var html='';
 groups.forEach(function(g){
  html+='<div class="frow"><span class="flabel">'+g[1]+'</span><span class="fchips">';
  g[2].forEach(function(v){
   var act=F[g[0]]===v;
   html+='<button type="button" class="chip'+(act?' on':'')+'" data-g="'+g[0]+'" data-v="'+esc(v)+'">'+esc(v)+'</button>';
  });
  html+='</span></div>';
 });
 box.innerHTML=html;
 var btns=box.querySelectorAll('.chip');
 Array.prototype.forEach.call(btns,function(b){
  b.addEventListener('click',function(){
   var g=b.getAttribute('data-g'),v=b.getAttribute('data-v');
   F[g]=(F[g]===v)?null:v;
   renderChips(box);
   var t=get('stable');if(t)renderTable(t,filtered());
  });
 });
}
function matches(s){
 if(F.ver&&s.version!==F.ver)return false;
 var tags=s.tags||[];
 if(F.mini&&tags.indexOf(F.mini)<0)return false;
 if(F.mods&&tags.indexOf(F.mods)<0)return false;
 if(F.more&&tags.indexOf(F.more)<0)return false;
 return true;
}
function filtered(){
 return servers().filter(matches).sort(function(a,b){return (b.likes||0)-(a.likes||0)||(b.added||0)-(a.added||0)});
}

/* ---------- Таблица ---------- */
function bgrad(ip){var h=hash(ip||'x');var h1=h%360,h2=(h1+60)%360;return 'linear-gradient(90deg,hsl('+h1+',70%,42%),hsl('+h2+',80%,28%))'}
function flag(s){var h=hash(s.ip||'x');return h%3===0?'🇬🇧 ':''}
function rating(s){return (s.likes||0)*700}
function rowHtml(s,i){
 var color=PALETTE[i%PALETTE.length];
 var topClass=i===0?' gold':(i===1?' silver':'');
 return '<div class="trow'+topClass+'" style="background:'+color+'">'+
 '<div class="c-num">'+(i+1)+'</div>'+
 '<div class="c-srv"><a class="sname" href="server.html?ip='+encodeURIComponent(s.ip)+'">'+flag(s)+esc(s.name||s.ip)+'</a>'+
 '<div class="sdesc">'+(s.desc?esc(s.desc):'Сервер '+esc(s.ip))+'</div>'+
 '<div class="sline">IP: '+esc(s.ip)+' <button type="button" class="mincopy" data-ip="'+esc(s.ip)+'">копировать</button></div></div>'+
 '<div class="c-ban"><div class="banner" style="background:'+bgrad(s.ip)+'"><span>'+esc((s.name||s.ip).toUpperCase())+'</span></div></div>'+
 '<div class="c-pl"><span class="pon">'+(s.players||0)+' из '+(s.max||s.players||0)+'</span></div>'+
 '<div class="c-ver">'+esc(s.version||'1.12.2')+'</div>'+
 '<div class="c-rate"><b>'+(s.likes||0)+'+</b><br><span class="rr">'+rating(s)+' <span class="emerald"></span></span></div>'+
 '</div>';
}
function renderTable(el,list){
 if(!el)return;
 if(!list.length){
  el.innerHTML='<div class="empty">Серверов пока нет. Нажмите «Добавить сервер» в меню, чтобы добавить свой — после этого он появится здесь, в «Новых серверах» и в «Топе».</div>';
  return;
 }
 var html='<div class="thead"><div class="c-num"></div><div class="c-srv">Сервер</div><div class="c-ban">Сборка</div><div class="c-pl">Игроков</div><div class="c-ver">Версия</div><div class="c-rate">Рейтинг</div></div>';
 list.forEach(function(s,i){html+=rowHtml(s,i)});
 if(el.tagName==='TABLE'){
  var d=document.createElement('div');d.className='stable';d.id='stable';d.innerHTML=html;el.parentNode.replaceChild(d,el);
 }else{el.innerHTML=html}
 Array.prototype.forEach.call(el.querySelectorAll('.mincopy'),function(b){
  b.addEventListener('click',function(){copyIp(b.getAttribute('data-ip'))});
 });
}
function copyIp(ip){
 var list=servers();
 list.forEach(function(s){if(s.ip===ip){s.copies=(s.copies||0)+1}});
 saveServers(list);
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(ip)}
 alert('IP '+ip+' скопирован!');
}

/* ---------- Главная ---------- */
function renderIndex(){
 var intro=q('.intro');
 if(intro)intro.innerHTML='Мониторинг серверов <b>Minecraft</b> (майнкрафт) на ПК, рейтинг и ТОП, список лучших серверов Minecraft для игры онлайн, ip адреса, найти или подобрать бесплатный сервер по модам, статистика сервера.';
 var chips=get('chips');
 if(chips)renderChips(chips);
 renderTable(get('stable'),filtered());
}

/* ---------- Новые сервера ---------- */
function agoText(ts){
 var m=Math.max(1,Math.round((Date.now()-ts)/60000));
 if(m<60)return 'Открылся '+m+' мин. назад';
 var h=Math.round(m/60);if(h<24)return 'Открылся '+h+' ч. назад';
 return 'Открылся '+Math.round(h/24)+' дн. назад';
}
function renderNew(){
 var box=get('newlist');if(!box)return;
 var list=servers().slice().sort(function(a,b){return (b.added||0)-(a.added||0)});
 if(!list.length){box.innerHTML='<div class="empty">Новых серверов пока нет — самый первый может добавить именно вы: «Добавить сервер».</div>';return}
 box.innerHTML=list.map(function(s){
  var h=hash(s.ip);
  return '<div class="ncard"><div class="nhead"><div class="nava" style="background:'+bgrad(s.ip)+'">'+esc((s.name||s.ip).charAt(0).toUpperCase())+'</div>'+
  '<div><div class="nname"><a href="server.html?ip='+encodeURIComponent(s.ip)+'">'+esc(s.name||s.ip)+'</a></div>'+
  '<div class="nip">IP: '+esc(s.ip)+'</div><div class="nver">Версия: '+esc(s.version||'1.12.2')+'</div></div>'+
  '<div class="nwhen">'+agoText(s.added||Date.now())+'</div></div>'+
  '<div class="nbanner" style="background:'+bgrad(s.ip)+'"><span>'+esc((s.name||s.ip).toUpperCase())+'</span></div>'+
  '<div class="nfoot">'+ppl()+'<span class="nbadge">'+(s.players||0)+' из '+(s.max||s.players||0)+'</span>'+
  '<span class="nlikes">Лайков: '+(s.likes||0)+' <span class="emerald"></span></span></div></div>';
 }).join('');
}

/* ---------- Топ ---------- */
function renderTop(){
 var box=get('toplist');if(!box)return;
 var list=servers().slice().sort(function(a,b){return (b.likes||0)-(a.likes||0)});
 if(!list.length){box.innerHTML='<div class="empty">Топ пуст. Сервера попадают сюда, когда игроки ставят им лайки — добавьте сервер и собирайте лайки!</div>';return}
 renderTable(box,list);
}

/* ---------- Страница сервера ---------- */
function renderServer(){
 var box=get('scard');if(!box)return;
 var ip=decodeURIComponent((location.search.split('ip=')[1]||'').split('&')[0]);
 var s=null;
 servers().forEach(function(x){if(x.ip===ip)s=x});
 if(!s){box.innerHTML='<div class="empty">Сервер не найден.</div>';return}
 var liked=L(LK,[]);
 box.innerHTML='<div class="scard"><h1>'+esc(s.name||s.ip)+'</h1>'+
 '<div class="srow">IP: <b>'+esc(s.ip)+'</b> <button type="button" class="btn blue" id="copybtn">Скопировать IP ('+(s.copies||0)+')</button></div>'+
 '<div class="srow">Версия: <b>'+esc(s.version||'1.12.2')+'</b></div>'+
 '<div class="srow">Игроков: <b>'+(s.players||0)+' из '+(s.max||s.players||0)+'</b></div>'+
 '<div class="srow">Рейтинг: <b>'+(s.likes||0)+'+</b> <span class="emerald"></span> ('+rating(s)+' очков)</div>'+
 '<div class="srow">'+(s.desc?esc(s.desc):'')+'</div>'+
 '<div class="srow"><button type="button" class="btn green" id="likebtn">'+(liked.indexOf(ip)>=0?'Вы уже лайкнули':'Поставить лайк')+'</button></div></div>';
 get('copybtn').addEventListener('click',function(){copyIp(s.ip);renderServer()});
 get('likebtn').addEventListener('click',function(){
  if(liked.indexOf(ip)>=0){alert('Вы уже поставили лайк этому серверу');return}
  liked.push(ip);Sv(LK,liked);
  var list=servers();list.forEach(function(x){if(x.ip===ip)x.likes=(x.likes||0)+1});saveServers(list);
  renderServer();renderComments();
 });
 renderComments();
}
function renderComments(){
 var box=get('scomments');if(!box)return;
 var ip=decodeURIComponent((location.search.split('ip=')[1]||'').split('&')[0]);
 var all=L(CK,{});
 var arr=all[ip]||[];
 box.innerHTML='<h2>Комментарии ('+arr.length+')</h2>'+
 '<div class="cform"><input id="cname" placeholder="Ваше имя"><textarea id="ctext" placeholder="Комментарий"></textarea><button type="button" class="btn blue" id="csend">Отправить</button></div>'+
 (arr.length?arr.map(function(c){return '<div class="comment"><b>'+esc(c.n)+'</b> <span class="cdate">'+new Date(c.ts).toLocaleString('ru-RU')+'</span><div>'+esc(c.t)+'</div></div>'}).join(''):'<div class="muted">Комментариев пока нет — будьте первым!</div>');
 get('csend').addEventListener('click',function(){
  var n=get('cname').value.trim()||'Гость',t=get('ctext').value.trim();
  if(!t){alert('Напишите комментарий');return}
  arr.push({n:n,t:t,ts:Date.now()});all[ip]=arr;Sv(CK,all);
  get('ctext').value='';renderComments();
 });
}

/* ---------- Добавление ---------- */
window.doAdd=function(){
 var ip=(get('addip').value||'').trim();
 var st=get('addstate');
 if(!ip){st.innerHTML='<span class="err">Введите адрес сервера, например play.example.net</span>';return}
 st.innerHTML='<span class="muted">Проверяем сервер '+esc(ip+'')+'…</span>';
 fetch('https://api.mcsrvstat.us/2/'+encodeURIComponent(ip)).then(function(r){return r.json()}).then(function(d){
  if(!d||!d.online){
   st.innerHTML='<div class="errbox">Сервер не отвечает — добавить нельзя. Проверьте, что сервер запущен, а в server.properties включено enable-query=true.</div>';
   return;
  }
  var p=d.players||{};
  openForm(ip,p.online||0,p.max||0,d.version?String(d.version):'1.12.2');
 }).catch(function(){st.innerHTML='<div class="errbox">Не удалось проверить сервер. Проверьте адрес и попробуйте ещё раз.</div>'});
};
function openForm(ip,on,mx,ver){
 var st=get('addstate');
 var dup=false;servers().forEach(function(s){if(s.ip===ip)dup=true});
 if(dup){st.innerHTML='<div class="errbox">Такой сервер уже есть в мониторинге.</div>';return}
 st.innerHTML='<div class="okcard"><b>Сервер онлайн: '+on+' из '+mx+'</b>. Заполните карточку:'+
 '<input id="fn" placeholder="Название сервера">'+
 '<input id="fv" placeholder="Версия" value="'+esc(ver)+'">'+
 '<input id="ft" placeholder="Теги через запятую: Выживание, PVP, Bed Wars">'+
 '<textarea id="fd" placeholder="Описание сервера"></textarea>'+
 '<button type="button" class="btn blue" id="fsave">Сохранить сервер</button></div>';
 get('fsave').addEventListener('click',function(){
  var list=servers();
  list.push({
   ip:ip,name:get('fn').value.trim()||ip,version:get('fv').value.trim()||'1.12.2',
   tags:get('ft').value.split(',').map(function(x){return x.trim()}).filter(Boolean),
   desc:get('fd').value.trim(),players:on,max:mx,likes:0,copies:0,
   added:Date.now(),owner:getUser()||'guest'
  });
  saveServers(list);
  location.href='account.html';
 });
}

/* ---------- Вход и регистрация ---------- */
function renderAuth(){
 var b=get('authbody');if(!b)return;
 var p=page();
 var u=getUser();
 if(u){
  b.innerHTML='<p>Вы вошли как <b>'+esc(u)+'</b>.</p><a class="btn blue" href="account.html">Мои сервера</a> <button type="button" class="btn grey" id="out">Выйти</button>';
  get('out').addEventListener('click',function(){Sv(SESS,null);renderAuth()});
  return;
 }
 if(p==='register'){
  var code=String(Math.floor(1000+Math.random()*9000));
  b.innerHTML='<div class="tabs"><span class="tab" id="t1">Вход</span><span class="tab on">Регистрация</span></div>'+
  '<input id="rlogin" placeholder="Логин"><input id="rpass" type="password" placeholder="Пароль">'+
  '<div class="muted">Код подтверждения: <b>'+code+'</b></div>'+
  '<input id="rcodin" placeholder="Введите код"><div class="errbox" id="rerr" style="display:none"></div>'+
  '<button type="button" class="btn green" id="rgo">Зарегистрироваться</button><button type="button" class="btn vk" id="rvk">Войти через ВК</button>';
  get('t1').addEventListener('click',function(){location.href='login.html'});
  get('rvk').addEventListener('click',function(){alert('Вход через ВК пока недоступен в демо-версии')});
  get('rgo').addEventListener('click',function(){
   var l=get('rlogin').value.trim(),pw=get('rpass').value;
   var e=get('rerr');e.style.display='none';
   if(!l||!pw){e.textContent='Заполните логин и пароль';e.style.display='block';return}
   if(get('rcodin').value.trim()!==code){e.textContent='Неправильный код!';e.style.display='block';return}
   var users=L(UKEY,{});
   if(users[l]){e.textContent='Такой логин уже занят';e.style.display='block';return}
   users[l]=pw;Sv(UKEY,users);Sv(SESS,l);location.href='account.html';
  });
 }else{
  b.innerHTML='<div class="tabs"><span class="tab on">Вход</span><span class="tab" id="t2">Регистрация</span></div>'+
  '<input id="llogin" placeholder="Логин"><input id="lpass" type="password" placeholder="Пароль">'+
  '<div class="errbox" id="lerr" style="display:none"></div>'+
  '<button type="button" class="btn green" id="lgo">Войти</button><button type="button" class="btn vk" id="lvk">Войти через ВК</button>';
  get('t2').addEventListener('click',function(){location.href='register.html'});
  get('lvk').addEventListener('click',function(){alert('Вход через ВК пока недоступен в демо-версии')});
  get('lgo').addEventListener('click',function(){
   var l=get('llogin').value.trim(),pw=get('lpass').value;
   var e=get('lerr');e.style.display='none';
   var users=L(UKEY,{});
   if(!users[l]){e.textContent='Такого пользователя нет — зарегистрируйтесь';e.style.display='block';return}
   if(users[l]!==pw){e.textContent='Неправильный пароль';e.style.display='block';return}
   Sv(SESS,l);location.href='account.html';
  });
 }
}

/* ---------- Мои сервера ---------- */
function renderAccount(){
 var box=get('mylist');if(!box)return;
 var u=getUser();
 if(!u){box.innerHTML='<div class="empty">Сначала войдите в личный кабинет.</div>';return}
 var list=servers().filter(function(s){return s.owner===u});
 if(!list.length){box.innerHTML='<div class="empty">У вас пока нет серверов. Добавьте первый через «Добавить сервер»!</div>';return}
 box.innerHTML=list.map(function(s,i){
  return '<div class="acard" data-ip="'+esc(s.ip)+'">'+
  '<div class="ahead"><div class="nava" style="background:'+bgrad(s.ip)+'">'+esc((s.name||s.ip).charAt(0).toUpperCase())+'</div>'+
  '<div class="atitle">'+esc(s.name||s.ip)+'</div>'+
  '<button type="button" class="btn red adel">Удалить</button></div>'+
  '<input class="ae aname" value="'+esc(s.name||'')+'" placeholder="Название">'+
  '<input class="ae aver" value="'+esc(s.version||'')+'" placeholder="Версия">'+
  '<input class="ae atags" value="'+esc((s.tags||[]).join(', '))+'" placeholder="Теги через запятую">'+
  '<textarea class="ae adesc" placeholder="Описание">'+esc(s.desc||'')+'</textarea>'+
  '<div class="ameta">Лайков: '+(s.likes||0)+' <span class="emerald"></span> · Копий IP: '+(s.copies||0)+' · Онлайн: '+(s.players||0)+' из '+(s.max||s.players||0)+'</div>'+
  '<button type="button" class="btn blue asave">Сохранить</button></div>';
 }).join('');
 Array.prototype.forEach.call(box.querySelectorAll('.acard'),function(card){
  var ip=card.getAttribute('data-ip');
  card.querySelector('.asave').addEventListener('click',function(){
   var list=servers();
   list.forEach(function(s){
    if(s.ip!==ip)return;
    s.name=card.querySelector('.aname').value.trim()||ip;
    s.version=card.querySelector('.aver').value.trim()||s.version;
    s.tags=card.querySelector('.atags').value.split(',').map(function(x){return x.trim()}).filter(Boolean);
    s.desc=card.querySelector('.adesc').value.trim();
   });
   saveServers(list);alert('Сохранено!');renderAccount();
  });
  card.querySelector('.adel').addEventListener('click',function(){
   if(!confirm('Удалить сервер '+ip+'?'))return;
   saveServers(servers().filter(function(s){return s.ip!==ip}));
   renderAccount();
  });
 });
}

/* ---------- Старт ---------- */
renderHeader();
var p=page();
if(p==='index')renderIndex();
if(p==='new')renderNew();
if(p==='top')renderTop();
if(p==='server')renderServer();
if(p==='login'||p==='register')renderAuth();
if(p==='account')renderAccount();
})();
