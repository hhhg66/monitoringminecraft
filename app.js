(function(){
'use strict';

// ===== Справочники =====
var VERSIONS=['1.18','1.17.1','1.17','1.16.5','1.16.4','1.16.3','1.16.2','1.16.1','1.16','1.15.2','1.15.1','1.15','1.14.4','1.14.3','1.14.2','1.14','1.13.2','1.13.1','1.13','1.12.2','1.12.1','1.12','1.11.2','1.11.1','1.11','1.10.2','1.10','1.9.4','1.9','1.8.8','1.8.3','1.8','1.7.10','1.7.2','1.7','1.6.4','1.6','1.5.2','1.5','1.4.7','1.4','ПЕ 1.14','ПЕ 1.11','ПЕ 1.9','ПЕ 1.8','ПЕ 1.5.2','ПЕ 1.5','ПЕ 1.1.5'];

var TAGS={
'С мини игры':['Анархия','Скайварс','Skywars','Egg Wars','Скайф арена','Моб арена','Лайккрафт','Голосовые игры','Паркур','Bed Wars','Прыжки','TNT Run','Build Battle'],
'С модами':['Industrial Craft','BuildCraft','Сталкер','Rail Craft','ГТА','RedPower','Forestry','DayZ','TerraFirmaCraft','Millenaire','MineZ',"Flan's",'Divine RPG','GregTech','Pixelmon','Сумеречный лес','Thaumcraft',"Mo'Creatures",'ПолеМоД'],
'Еще':['Выживание','Креатив','Без регистрации','PVP','Whitelist','Без PVP','Без whitelist','Пиратские','Лицензия','Без лицензии','Кейсы','Кланы','Оружие','Ивенты','RPG','Экономика','Приват','Без привата','PVE','Тюрьма','Лаунчер','Без лаунчера','Доп','Без допа','1000 лвл','Питомцы','Русские','Украинские','С полетами','Без полета','Машинки','Файлы','Без мини игр','Большой онлайн']
};

var COLORS=[
'linear-gradient(90deg,#3f7ec9,#7fb2e0)',
'linear-gradient(90deg,#c9a53f,#e0c87f)',
'linear-gradient(90deg,#3fc978,#7fe0a8)',
'linear-gradient(90deg,#c93f7e,#e07fb2)',
'linear-gradient(90deg,#7a3fc9,#b27fe0)',
'linear-gradient(90deg,#3fb3c9,#7fdfe0)',
'linear-gradient(90deg,#c9523f,#e08a7f)',
'linear-gradient(90deg,#5a5fc9,#8f93e0)'
];

// ===== Утилиты =====
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function uid(){return 'sv'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
var store={
 get:function(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}},
 set:function(k,v){localStorage.setItem(k,JSON.stringify(v));},
 servers:function(){return this.get('mc_servers',[]);},
 saveServers:function(a){this.set('mc_servers',a);},
 users:function(){return this.get('mc_users',[]);},
 session:function(){return this.get('mc_session',null);},
 me:function(){var id=this.session();if(!id)return null;var u=this.users().filter(function(x){return x.id===id;})[0];return u||null;}
};
function votesOf(s){return (s.likes||[]).length+(s.votes||0);}
function ratingOf(s){return votesOf(s)*1000+(s.online||0);}

// Состояние фильтров: версия — одна, тегов — сколько угодно
var selVersion=null;
var selTags={};
function tagOn(t){return !!selTags[t];}
function tagToggle(t){if(selTags[t])delete selTags[t];else selTags[t]=1;}
function tagsCount(){return Object.keys(selTags).length;}

var refreshedOnline={};

// ===== Шапка =====
var ICON='<svg viewBox="0 0 40 40" width="26" height="26" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#fff"/><g fill="none" stroke="#3a3a3a" stroke-width="2.2" stroke-linejoin="round"><path d="M20 8.5 29 13.5v13L20 31.5 11 26.5v-13z"/><path d="M11 13.5 20 18.5 29 13.5"/><path d="M20 18.5v13"/></g></svg>';

function header(){
 var m=store.me();
 return '<header class="topbar">'+
 '<a class="brand" href="#/">'+ICON+'<span class="brand-name">Сервера Minecraft</span></a>'+
 '<nav>'+
 '<a href="#/">Новые сервера</a>'+
 '<a href="#/add">Добавить сервер</a>'+
 '<a href="#/top">Топ серверов</a>'+
 '<a href="#/'+(m?'account':'login')+'">'+(m?'Мои сервера':'Вход в ЛК')+'</a>'+
 '<a class="dl" href="#/">Скачать Майнкрафт</a>'+
 '</nav></header>';
}

// ===== Фильтры =====
function filtersHTML(){
 var h='<div class="filters">';
 h+='<div class="frow"><div class="flabel">Все версии</div><div class="fbtns">'+
  VERSIONS.map(function(v){return '<span class="fbtn'+(selVersion===v?' active':'')+'" data-ver="'+esc(v)+'">'+esc(v)+'</span>';}).join('')+'</div></div>';
 for(var g in TAGS){
  h+='<div class="frow"><div class="flabel">'+esc(g)+'</div><div class="fbtns">'+
   TAGS[g].map(function(t){return '<span class="fbtn'+(tagOn(t)?' active':'')+'" data-tag="'+esc(t)+'">'+esc(t)+'</span>';}).join('')+'</div></div>';
 }
 h+='</div>';
 var parts=[];
 if(selVersion)parts.push('версия: '+selVersion);
 if(tagsCount())parts.push('теги: '+Object.keys(selTags).join(', '));
 if(parts.length)h+='<div class="sv">Выбрано — '+esc(parts.join('; '))+' <span class="fbtn" data-clear="1">Сбросить всё</span></div>';
 return h;
}

function filtered(){
 var a=store.servers();
 if(selVersion)a=a.filter(function(s){return s.version===selVersion;});
 if(tagsCount())a=a.filter(function(s){var t=s.tags||[];return Object.keys(selTags).some(function(x){return t.indexOf(x)>=0;});});
 a=a.slice().sort(function(x,y){return ratingOf(y)-ratingOf(x);});
 return a;
}

// ===== Таблица =====
var PALETTE=['#d4f4fb','#ececec','#d7f0d7','#fbd7f0','#fdeccb','#e3dcf7'];

function rowHTML(s,i){
 var v=votesOf(s),r=ratingOf(s);
 return '<tr style="background:'+PALETTE[i%PALETTE.length]+'" class="'+(i===0?'r1':i===1?'r2':'')+'">'+
 '<td class="num">'+(i+1)+'</td>'+
 '<td class="name"><a class="sname" href="#/server/'+s.id+'">'+esc(s.name)+'</a>'+
 ((s.tags||[]).length?'<div class="stags">'+s.tags.map(function(t){return '#'+esc(t);}).join(' ')+'</div>':'')+
 (s.desc?'<div class="sdesc">'+esc(s.desc)+'</div>':'')+
 '</td>'+
 '<td class="banner"><a href="#/server/'+s.id+'"><div class="sbanner" style="background:'+(s.color||COLORS[0])+'">'+esc(s.name)+'</div></a></td>'+
 '<td class="pl">'+(s.online||0)+' из<br>'+(s.max||0)+'</td>'+
 '<td class="ver">'+esc(s.version)+'</td>'+
 '<td class="rt"><b>'+v+'+</b><div class="emr">'+r+' 💚</div></td>'+
 '</tr>';
}

function tableHTML(list){
 var h='<table class="mct"><tr><th></th><th>Сервер</th><th>Сборка</th><th>Игроков</th><th>Версия</th><th>Рейтинг</th></tr>';
 list.forEach(function(s,i){h+=rowHTML(s,i);});
 h+='</table>';
 return h;
}

var emptyHTML='<div class="empty">Серверов пока нет — здесь появятся только те, которые добавят игроки.<br>Нажмите «Добавить сервер» и станьте первым 🙂</div>';

// ===== Страницы =====
function pageMain(){
 var list=filtered();
 return '<h1 class="pg">Сервера Майнкрафт</h1>'+
 '<p class="pgdesc">Мониторинг серверов Minecraft (майнкрафт) на ПК, рейтинг и ТОП, список лучших серверов Minecraft для игры онлайн, ip адреса, найти или подобрать бесплатный сервер по модам, статистика сервера.</p>'+
 filtersHTML()+
 (list.length?tableHTML(list):emptyHTML);
}

function pageTop(){
 var a=store.servers().slice().sort(function(x,y){return votesOf(y)-votesOf(x)||ratingOf(y)-ratingOf(x);});
 return '<h1 class="pg">Топ серверов</h1>'+
 '<p class="pgdesc">В топ попадают только серверы игроков: чем больше голосов и лайков — тем выше место. Первое и второе место выделены рамкой.</p>'+
 (a.length?tableHTML(a):emptyHTML);
}

function tagChecksHTML(sel){
 return Object.keys(TAGS).map(function(g){
  return '<div class="frow"><div class="flabel">'+esc(g)+'</div><div class="fbtns">'+
   TAGS[g].map(function(t){return '<label class="tgchk"><input type="checkbox" name="tag" value="'+esc(t)+'"'+(sel&&sel.indexOf(t)>=0?' checked':'')+'> '+esc(t)+'</label>';}).join('')+'</div></div>';
 }).join('');
}

function fr(l,c){return '<div class="form-row"><label>'+l+'</label>'+c+'</div>';}

function pageAdd(){
 if(!store.me())return '<h1 class="pg">Добавить сервер</h1><p class="pgdesc">Чтобы добавить сервер, войдите в личный кабинет.</p><a class="btn" href="#/login">Войти / Регистрация</a>';
 return '<h1 class="pg">Добавить сервер</h1>'+
 '<form id="addForm">'+
 fr('Название сервера','<input type="text" name="name" required maxlength="60">')+
 fr('IP адрес','<input type="text" name="ip" required placeholder="play.example.ru">')+
 fr('Описание (необязательно)','<input type="text" name="desc" maxlength="200">')+
 fr('Версия','<select name="version">'+VERSIONS.map(function(v){return '<option>'+v+'</option>';}).join('')+'</select>')+
 fr('Максимум игроков','<input type="number" name="max" min="1" max="100000" value="100">')+
 '<div class="form-row"><label>Теги (можно выбрать несколько)</label>'+tagChecksHTML()+'</div>'+
 '<div id="checkMsg"></div>'+
 '<button class="btn" type="submit">Проверить и добавить</button>'+
 '</form>';
}

function pageEdit(id){
 var m=store.me();
 var s=store.servers().filter(function(x){return x.id===id;})[0];
 if(!m||!s||s.owner!==m.id)return '<h1 class="pg">Нет доступа</h1>';
 return '<h1 class="pg">Редактировать: '+esc(s.name)+'</h1>'+
 '<form id="editForm">'+
 '<input type="hidden" name="id" value="'+s.id+'">'+
 fr('Название сервера','<input type="text" name="name" required maxlength="60" value="'+esc(s.name)+'">')+
 fr('IP адрес','<input type="text" name="ip" required value="'+esc(s.ip)+'">')+
 fr('Описание','<input type="text" name="desc" maxlength="200" value="'+esc(s.desc||'')">')+
 fr('Версия','<select name="version">'+VERSIONS.map(function(v){return '<option'+(v===s.version?' selected':'')+'>'+v+'</option>';}).join('')+'</select>')+
 fr('Максимум игроков','<input type="number" name="max" min="1" max="100000" value="'+(s.max||100)+'">')+
 '<div class="form-row"><label>Теги</label>'+tagChecksHTML(s.tags)+'</div>'+
 '<button class="btn" type="submit">Сохранить</button> <a class="btn gray" href="#/account">Отмена</a>'+
 '</form>';
}

function pageServer(id){
 var s=store.servers().filter(function(x){return x.id===id;})[0];
 if(!s)return '<h1 class="pg">Сервер не найден</h1><p><a href="#/">На главную</a></p>';
 var m=store.me();
 var v=votesOf(s),r=ratingOf(s);
 var liked=m&&(s.likes||[]).indexOf(m.id)>=0;
 return '<h1 class="pg">'+esc(s.name)+'</h1>'+
 '<div class="sbanner big" style="background:'+(s.color||COLORS[0])+'">'+esc(s.name)+'</div>'+
 '<div class="sinfo">'+
 '<div><span class="k">IP:</span> <b>'+esc(s.ip)+'</b></div>'+
 '<div><span class="k">Онлайн:</span> '+(s.online||0)+' из '+(s.max||0)+'</div>'+
 '<div><span class="k">Версия:</span> '+esc(s.version)+'</div>'+
 '<div><span class="k">Рейтинг:</span> '+r+' 💚 (голосов: '+v+')</div>'+
 ((s.tags||[]).length?'<div><span class="k">Теги:</span> '+s.tags.map(function(t){return '<a class="tlink" href="#/" data-tag="'+esc(t)+'">'+esc(t)+'</a>';}).join(', ')+'</div>':'')+
 '</div>'+
 (s.desc?'<p class="sdesc big">'+esc(s.desc)+'</p>':'')+
 '<div class="actrow">'+(m?'<button class="btn'+(liked?' liked':'')+'" data-like="'+s.id+'">'+(liked?'💚 Лайкнут ('+v+')':'💚 Лайк ('+v+')')+'</button>':'<a class="btn" href="#/login">Войдите, чтобы лайкать</a>')+'</div>'+
 '<h2 class="h2">Комментарии ('+((s.comments||[]).length)+')</h2>'+
 '<div id="cmts">'+((s.comments||[]).map(function(c){return '<div class="comment"><div class="cmeta">'+esc(c.user)+' · '+esc(c.date)+'</div><div>'+esc(c.text)+'</div></div>';}).join('')||'<div class="muted">Пока никто не оставил комментарий.</div>')+'</div>'+
 (m?'<form id="cmtForm" class="form-row"><textarea name="text" rows="2" placeholder="Написать комментарий..." required></textarea><br><br><button class="btn">Отправить</button></form>':'<p class="muted"><a href="#/login">Войдите</a>, чтобы комментировать.</p>');
}

function pageLogin(){
 return '<h1 class="pg">Вход в личный кабинет</h1>'+
 '<form id="loginForm" class="authform">'+
 fr('Ник','<input type="text" name="name" required>')+
 fr('Пароль','<input type="password" name="pass" required>')+
 '<button class="btn" type="submit">Войти</button>'+
 '<p class="muted">Нет аккаунта? <a href="#/register">Зарегистрируйтесь</a></p>'+
 '<div id="authMsg"></div>'+
 '</form>';
}

function pageRegister(){
 return '<h1 class="pg">Регистрация</h1>'+
 '<form id="regForm" class="authform">'+
 fr('Ник','<input type="text" name="name" required>')+
 fr('Пароль','<input type="password" name="pass" required minlength="4">')+
 '<button class="btn" type="submit">Создать аккаунт</button>'+
 '<p class="muted">Уже есть аккаунт? <a href="#/login">Войти</a></p>'+
 '<div id="authMsg"></div>'+
 '</form>';
}

function pageAccount(){
 var m=store.me();
 if(!m){location.hash='#/login';return '';}
 var mine=store.servers().filter(function(s){return s.owner===m.id;});
 var h='<h1 class="pg">Мои сервера</h1>'+
 '<p class="pgdesc">Вы вошли как <b>'+esc(m.name)+'</b>. <a href="#" id="logout">Выйти</a></p>';
 h+=mine.length?'<div class="mylist">'+mine.map(function(s){
  return '<div class="item"><a class="sname" href="#/server/'+s.id+'">'+esc(s.name)+'</a> <span class="muted">('+esc(s.version)+', онлайн '+(s.online||0)+' из '+(s.max||0)+')</span> <button class="btn gray" data-edit="'+s.id+'">Редактировать</button> <button class="btn gray" data-del="'+s.id+'">Удалить</button></div>';
 }).join('')+'</div>':'<div class="empty">Вы пока не добавили ни одного сервера.</div>';
 return h;
}

// ===== Действия =====
async function checkOnline(ip){
 try{
  var r=await fetch('https://api.mcsrvstat.us/2/'+encodeURIComponent(ip));
  var d=await r.json();
  if(d&&d.online)return {online:(d.players&&d.players.online)||0,max:(d.players&&d.players.max)||null};
 }catch(e){}
 return null;
}

async function refreshOnline(id){
 var s=store.servers().filter(function(x){return x.id===id;})[0];
 if(!s)return;
 var st=await checkOnline(s.ip);
 if(st){
  var a=store.servers();
  var t=a.filter(function(x){return x.id===id;})[0];
  if(t){t.online=st.online||0;t.max=st.max||t.max;store.saveServers(a);}
 }
}

function onSubmitAdd(e){
 e.preventDefault();
 var f=e.target;
 var tags=[].slice.call(f.querySelectorAll('input[name=tag]:checked')).map(function(i){return i.value;});
 var maxI=parseInt(f.max.value,10)||100;
 var msg=document.getElementById('checkMsg');
 msg.innerHTML='<div class="msg ok">Проверяем онлайн...</div>';
 checkOnline(f.ip.value.trim()).then(function(st){
  var online=0,max=maxI;
  if(st){online=st.online||0;max=st.max||maxI;}
  var a=store.servers();
  var s={id:uid(),name:f.name.value.trim(),ip:f.ip.value.trim(),desc:f.desc.value.trim(),version:f.version.value,max:max,online:online,tags:tags,color:COLORS[a.length%COLORS.length],likes:[],comments:[],owner:store.me().id,votes:0};
  a.push(s);store.saveServers(a);
  msg.innerHTML='<div class="msg ok">'+(st?('Сервер добавлен! Онлайн: '+online+' из '+max):'Сервер добавлен! Онлайн проверить не удалось — открываем страницу сервера.')+'</div>';
  location.hash='#/server/'+s.id;
 });
}

function onSubmitEdit(e){
 e.preventDefault();
 var f=e.target;
 var a=store.servers();
 var s=a.filter(function(x){return x.id===f.id.value;})[0];
 if(!s)return;
 s.name=f.name.value.trim();s.ip=f.ip.value.trim();s.desc=f.desc.value.trim();
 s.version=f.version.value;s.max=parseInt(f.max.value,10)||100;
 s.tags=[].slice.call(f.querySelectorAll('input[name=tag]:checked')).map(function(i){return i.value;});
 store.saveServers(a);
 location.hash='#/server/'+s.id;
}

function toggleLike(id){
 var m=store.me();
 if(!m){alert('Войдите, чтобы ставить лайки');location.hash='#/login';return;}
 var a=store.servers();
 var s=a.filter(function(x){return x.id===id;})[0];
 if(!s)return;
 s.likes=s.likes||[];
 var i=s.likes.indexOf(m.id);
 if(i>=0)s.likes.splice(i,1);else s.likes.push(m.id);
 store.saveServers(a);route(true);
}

function onComment(e){
 e.preventDefault();
 var text=e.target.text.value.trim();if(!text)return;
 var id=location.hash.split('/')[2];
 var a=store.servers();
 var s=a.filter(function(x){return x.id===id;})[0];
 if(!s)return;
 s.comments=s.comments||[];
 s.comments.unshift({user:store.me().name,text:text,date:new Date().toLocaleDateString('ru-RU')});
 store.saveServers(a);route(true);
}

function onLogin(e){
 e.preventDefault();
 var name=e.target.name.value.trim(),pass=e.target.pass.value;
 var u=store.users().filter(function(x){return x.name.toLowerCase()===name.toLowerCase()&&x.pass===pass;})[0];
 var msg=document.getElementById('authMsg');
 if(!u){msg.innerHTML='<div class="msg err">Неверный ник или пароль.</div>';return;}
 store.set('mc_session',u.id);
 location.hash='#/account';
}

function onRegister(e){
 e.preventDefault();
 var name=e.target.name.value.trim(),pass=e.target.pass.value;
 var users=store.users();
 if(users.some(function(x){return x.name.toLowerCase()===name.toLowerCase();})){
  document.getElementById('authMsg').innerHTML='<div class="msg err">Такой ник уже занят.</div>';return;
 }
 var code=String(Math.floor(100000+Math.random()*900000));
 users.push({id:uid(),name:name,pass:pass,code:code});
 store.set('mc_users',users);
 document.getElementById('authMsg').innerHTML='<div class="msg ok">Аккаунт создан! Ваш код: <b>'+code+'</b> — запишите его. Теперь войдите под своим ником и паролем.</div>';
 e.target.reset();
}

// ===== Маршрутизация =====
function pageFor(p){
 if(!p[0]||p[0]==='new')return pageMain();
 if(p[0]==='top')return pageTop();
 if(p[0]==='add')return pageAdd();
 if(p[0]==='server')return pageServer(p[1]);
 if(p[0]==='edit')return pageEdit(p[1]);
 if(p[0]==='login')return pageLogin();
 if(p[0]==='register')return pageRegister();
 if(p[0]==='account')return pageAccount();
 return '<h1 class="pg">Страница не найдена</h1><p><a href="#/">На главную</a></p>';
}

function route(preserve){
 var y=preserve?window.scrollY:0;
 var h=location.hash||'#/';
 var p=h.slice(2).split('/');
 var html=header()+'<div class="wrap">'+pageFor(p)+'</div>';
 document.getElementById('app').innerHTML=html;
 window.scrollTo(0,y);
 afterRender(p);
}

function afterRender(p){
 if(p[0]==='server'&&p[1]&&!refreshedOnline[p[1]]){
  refreshedOnline[p[1]]=true;
  refreshOnline(p[1]).then(function(){route(true);});
 }
 var f;
 f=document.getElementById('addForm');if(f)f.addEventListener('submit',onSubmitAdd);
 f=document.getElementById('editForm');if(f)f.addEventListener('submit',onSubmitEdit);
 f=document.getElementById('loginForm');if(f)f.addEventListener('submit',onLogin);
 f=document.getElementById('regForm');if(f)f.addEventListener('submit',onRegister);
 f=document.getElementById('cmtForm');if(f)f.addEventListener('submit',onComment);
 [].slice.call(document.querySelectorAll('[data-del]')).forEach(function(b){
  b.addEventListener('click',function(){
   if(confirm('Удалить сервер?')){store.saveServers(store.servers().filter(function(s){return s.id!==b.dataset.del;}));route();}
  });
 });
 [].slice.call(document.querySelectorAll('[data-edit]')).forEach(function(b){
  b.addEventListener('click',function(){location.hash='#/edit/'+b.dataset.edit;});
 });
 f=document.getElementById('logout');
 if(f)f.addEventListener('click',function(e){e.preventDefault();store.set('mc_session',null);location.hash='#/';});
}

// Клики: фильтры, лайки, теги со страницы сервера
document.addEventListener('click',function(e){
 var f=e.target.closest('.fbtn');
 if(f){
  if(f.dataset.clear){selVersion=null;selTags={};route(true);return;}
  if(f.dataset.ver){selVersion=(selVersion===f.dataset.ver)?null:f.dataset.ver;route(true);return;}
  if(f.dataset.tag){tagToggle(f.dataset.tag);route(true);return;}
 }
 var lk=e.target.closest('[data-like]');
 if(lk){toggleLike(lk.dataset.like);return;}
 var tl=e.target.closest('.tlink');
 if(tl){selTags[tl.dataset.tag]=1;location.hash='#/';return;}
});

window.addEventListener('hashchange',function(){route();});
route();
})();
