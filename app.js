
const VERSIONS=['1.18','1.17.1','1.17','1.16.5','1.16.4','1.16.3','1.16.2','1.16.1','1.16','1.15.2','1.15.1','1.15','1.14.4','1.14.3','1.14.2','1.14','1.13.2','1.13.1','1.13','1.12.2','1.12.1','1.12','1.11.2','1.11','1.10.2','1.10','1.9.4','1.9','1.8.9','1.8.8','1.8','1.7.10','1.7.2','1.7','1.6.4','1.6','1.5.2','1.5','1.4.7','1.4','ПЕ','ПЕ 1.20','ПЕ 1.18','ПЕ 1.16','ПЕ 1.14','ПЕ 1.8','ПЕ 1.6','ПЕ 1.5','ПЕ 1.2','ПЕ 1.1'];
const TAG_GROUPS=[
 {label:'С мини играми',tags:['Мини игры','Анархия','Магия','Оружие','Egg Wars','Скай арена','Моб арена','Паркур','Bed Wars','SkyWars','Дюп','TNT Run','Build Battle','Голодные игры']},
 {label:'С модами',tags:['Industrial Craft','BuildCraft','Сталкер','Rail Craft','GTA','RedPower','Forestry','DayZ','TerraFirmaCraft','Millenaire','MineZ','Divine RPG','GregTech','Pixelmon','Сумеречный лес','Thaumcraft','Mo Creatures','Покемоны']},
 {label:'Ещё',tags:['Выживание','Креатив','Без регистрации','PVP','Whitelist','Без PVP','Без whitelist','Пиратские','Лицензия','Без лицензии','Кейсы','Кланы','Herobrine','Ивенты','RPG','Экономика','Приват','Без привата','PVE','Тюрьма','Лаунчер','Без дюпа','1000 лвл','Питомцы','Русские','Украинские','С донатом','Без доната','Машины','Флай','Без мини игр','Боевой онлайн']}
];
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function load(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function save(k,v){localStorage.setItem(k,JSON.stringify(v))}
function getServers(){const s=load('mcm_servers',null);if(s&&s.length)return s;const demo=[{id:'demo1',ip:'mc.hypixel.net',name:'Hypixel (демо-пример)',desc:'Демонстрационный сервер для примера. Зарегистрируйтесь и добавьте свой сервер!',version:'1.8',banner:'',avatar:'',tags:'выживание, мини игры',addedAt:Date.now()-5*3600000,owner:'demo',votes:126}];save('mcm_servers',demo);return demo}
function saveServers(v){save('mcm_servers',v)}
function getUsers(){return load('mcm_users',[])}
function getSession(){return load('mcm_session',null)}
function setSession(email){save('mcm_session',email)}
function logout(){localStorage.removeItem('mcm_session');location.href='index.html'}
function vote(id){
 const s=getSession();
 if(!s){location.href='login.html';return}
 const v=load('mcm_votes',{});const arr=v[s]||[];
 if(arr.includes(id)){alert('Вы уже голосовали за этот сервер');return}
 arr.push(id);v[s]=arr;save('mcm_votes',v);
 const srv=getServers();const x=srv.find(q=>q.id===id);
 if(x){x.votes=(x.votes||0)+1;saveServers(srv)}
 location.reload();
}
function plural(n,a,b,c){n=Math.abs(n)%100;const n1=n%10;if(n>10&&n<20)return c;if(n1>1&&n1<5)return b;if(n1===1)return a;return c}
function fmtTime(ms){
 const m=Math.floor((Date.now()-ms)/60000);
 if(m<1)return'Открылось только что';
 if(m<60)return'Открылось '+m+' '+plural(m,'минуту','минуты','минут')+' назад';
 const h=Math.floor(m/60);if(h<24)return'Открылось '+h+' '+plural(h,'час','часа','часов')+' назад';
 const d=Math.floor(h/24);return'Открылось '+d+' '+plural(d,'день','дня','дней')+' назад';
}
function renderHeader(active){
 const logged=getSession();
 const items=[['index.html','index','Сервера Майнкрафт'],['new.html','new','Новые сервера'],['index.html?sort=top','top','Топ серверов'],['add.html','add','Добавить сервер'],[logged?'account.html':'login.html',logged?'account':'login',logged?'Личный кабинет':'Вход в ЛК']];
 const nav=document.getElementById('nav');if(!nav)return;
 nav.innerHTML=items.map(i=>'<a href="'+i[0]+'"'+(i[1]===active?' class="active"':'')+'>'+i[2]+'</a>').join('')
  +'<a class="gold" href="https://www.minecraft.net/ru-ru/download" target="_blank">Скачать Майнкрафт</a>'
  +(logged?'<a class="out" href="#" onclick="logout();return false">Выйти</a>':'');
}
function chipBar(page,currentV,currentTag){
 let html='<div class="chips"><a class="chip '+(currentV?'':'sel')+'" href="'+page+'">Все версии</a>';
 VERSIONS.forEach(v=>{html+='<a class="chip'+(currentV===v?' sel':'')+'" href="'+page+'?v='+encodeURIComponent(v)+'">'+esc(v)+'</a>'});
 html+='</div>';
 TAG_GROUPS.forEach(g=>{
  html+='<div class="chips"><span class="glabel">'+esc(g.label)+'</span>';
  g.tags.forEach(t=>{html+='<a class="chip'+(currentTag===t?' sel':'')+'" href="'+page+'?tag='+encodeURIComponent(t)+'">'+esc(t)+'</a>'});
  html+='</div>';
 });
 return html;
}
function fetchStatus(ip,cb){
 fetch('https://api.mcsrvstat.us/3/'+encodeURIComponent(ip))
  .then(r=>r.json()).then(d=>cb(d)).catch(()=>cb(null));
}
function updatePill(id,ip){
 fetchStatus(ip,d=>{
  const e=document.getElementById('pl-'+id);if(!e)return;
  if(d&&d.online){e.className='pill';e.textContent=((d.players&&d.players.online!=null)?d.players.online:'?')+' из '+((d.players&&d.players.max!=null)?d.players.max:'?')}
  else{e.className='pill offline';e.textContent='оффлайн'}
 });
}
function renderTablePage(){
 const params=new URLSearchParams(location.search);
 const v=params.get('v')||'';const tag=params.get('tag')||'';const sort=params.get('sort')||'';
 const page=sort==='top'?'index.html?sort=top':'index.html';
 document.getElementById('chips').innerHTML=chipBar(page,v,tag);
 let servers=getServers().slice().sort((a,b)=>(b.votes||0)-(a.votes||0));
 if(v)servers=servers.filter(s=>s.version===v);
 if(tag)servers=servers.filter(s=>((s.name||'')+' '+(s.desc||'')+' '+(s.tags||'')).toLowerCase().includes(tag.toLowerCase()));
 const el=document.getElementById('tbody');
 if(!servers.length){el.innerHTML='<tr><td colspan="5" class="small">Серверов с такими параметрами пока нет. <a href="add.html">Добавьте первый!</a></td></tr>';return}
 el.innerHTML=servers.map((s,i)=>{
  const cls=i===0?' class="r1"':(i===1?' class="r2"':'');
  return '<tr'+cls+'><td><div class="s-name"><span class="flag">🇷🇺</span>'+esc(s.name||'Без названия')+'</div>'
  +'<div class="s-ip">IP: <span class="ip-pill">'+esc(s.ip)+'</span></div>'
  +(s.desc?'<div class="s-desc">'+esc(s.desc)+'</div>':'')
  +'<a class="vote" href="#" onclick="vote(\''+s.id+'\');return false">👍 голосовать</a></td>'
  +'<td>'+(s.banner?'<img class="banner" src="'+esc(s.banner)+'" alt="">':'<span class="small">—</span>')+'</td>'
  +'<td><span class="pill" id="pl-'+s.id+'">…</span></td>'
  +'<td>'+esc(s.version||'')+'</td>'
  +'<td class="rate"><b>'+(s.votes||0)+'+</b><span class="cnt">'+(s.votes||0)+' 💎</span></td></tr>';
 }).join('');
 servers.forEach(s=>updatePill(s.id,s.ip));
}
function renderNewPage(){
 const params=new URLSearchParams(location.search);
 const v=params.get('v')||'';
 document.getElementById('chips').innerHTML=chipBar('new.html',v,'');
 let servers=getServers().filter(s=>!v||s.version===v).slice().sort((a,b)=>b.addedAt-a.addedAt);
 const el=document.getElementById('cards');
 if(!servers.length){el.innerHTML='<div class="note">Серверов с такой версией пока нет — станьте первым! <a href="add.html">Добавить сервер</a></div>';return}
 el.innerHTML=servers.map(s=>'<div class="card">'
  +(s.avatar?'<img class="avatar" src="'+esc(s.avatar)+'" alt="">':'<div class="avatar"></div>')
  +'<div class="mid"><div class="name"><span class="flag">🇷🇺</span>'+esc(s.name||'Без названия')+'</div>'
  +'<div class="meta">IP: <span class="ip-pill">'+esc(s.ip)+'</span> &nbsp;версия: <span class="v">'+esc(s.version||'?')+'</span> <span class="opened">'+fmtTime(s.addedAt)+'</span></div>'
  +(s.desc?'<div class="s-desc">'+esc(s.desc)+'</div>':'')
  +'<a class="vote" href="#" onclick="vote(\''+s.id+'\');return false">👍 голосовать</a></div>'
  +'<div class="right"><div class="people">👥</div><span class="pill" id="pl-'+s.id+'">…</span></div></div>').join('');
 servers.forEach(s=>updatePill(s.id,s.ip));
}
function initAdd(){
 renderHeader('add');
 const s=getSession();
 if(!s){document.getElementById('form-box').style.display='none';document.getElementById('need-login').style.display='block';return}
 const sel=document.getElementById('f-version');
 VERSIONS.forEach(v=>{const o=document.createElement('option');o.textContent=v;sel.appendChild(o)});
}
function submitAdd(){
 if(!getSession()){location.href='login.html';return}
 const ip=document.getElementById('f-ip').value.trim();
 const name=document.getElementById('f-name').value.trim();
 const version=document.getElementById('f-version').value;
 const desc=document.getElementById('f-desc').value.trim();
 const banner=document.getElementById('f-banner').value.trim();
 const avatar=document.getElementById('f-avatar').value.trim();
 const msg=document.getElementById('add-msg');
 if(!ip||!/^[a-z0-9._\-:]+$/i.test(ip)){msg.textContent='Введите корректный адрес, например mc.example.com:25565';msg.className='msg err';return}
 const srv=getServers();
 if(srv.some(x=>x.ip.toLowerCase()===ip.toLowerCase())){msg.textContent='Такой сервер уже есть в мониторинге';msg.className='msg err';return}
 srv.push({id:'s'+Date.now(),ip:ip,name:name||'Без названия',desc:desc,version:version,banner:banner,avatar:avatar,tags:'',addedAt:Date.now(),owner:getSession(),votes:0});
 saveServers(srv);location.href='account.html';
}
let regMode=false;
function initLogin(){
 renderHeader('login');
 const p=new URLSearchParams(location.search);
 if(p.get('mode')==='reg')switchMode(true);
}
function switchMode(force){
 regMode=(force===true)?true:!regMode;
 document.getElementById('authTitle').textContent=regMode?'Регистрация':'Войти';
 document.getElementById('reg2').style.display=regMode?'block':'none';
 document.getElementById('authBtn').textContent=regMode?'Зарегистрироваться':'Войти';
 document.getElementById('regline').innerHTML=regMode
  ?'Уже есть аккаунт? <a href="#" onclick="switchMode();return false">Войти</a>'
  :'Ещё не зарегистрированы? <a href="#" onclick="switchMode();return false">Регистрация</a>';
 document.getElementById('authMsg').textContent='';
}
function toggleRem(){document.getElementById('rem').classList.toggle('on')}
function submitAuth(){
 const email=document.getElementById('email').value.trim().toLowerCase();
 const pass=document.getElementById('pass').value;
 const msg=document.getElementById('authMsg');
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){msg.textContent='Введите корректный e-mail';msg.className='msg err';return}
 if(pass.length<4){msg.textContent='Пароль должен быть не короче 4 символов';msg.className='msg err';return}
 const users=getUsers();
 if(regMode){
  if(users.some(u=>u.email===email)){msg.textContent='Такой аккаунт уже есть — попробуйте войти';msg.className='msg err';return}
  const p2=document.getElementById('pass2').value;
  if(pass!==p2){msg.textContent='Пароли не совпадают';msg.className='msg err';return}
  users.push({email:email,pass:pass});save('mcm_users',users);setSession(email);location.href='account.html';
 }else{
  const u=users.find(x=>x.email===email&&x.pass===pass);
  if(!u){msg.textContent='Неверная почта или пароль';msg.className='msg err';return}
  setSession(email);location.href='account.html';
 }
}
function forgot(){alert('Это демо-версия: восстановление пароля подключим вместе с настоящей базой данных. Пока просто запишите пароль.')}
function initAccount(){
 renderHeader('account');
 const s=getSession();
 if(!s){location.href='login.html';return}
 document.getElementById('whoami').textContent=s;
 renderMy();
}
function renderMy(){
 const me=getSession();
 const mine=getServers().filter(x=>x.owner===me);
 const el=document.getElementById('myServers');
 if(!mine.length){el.innerHTML='<div class="note">У вас пока нет серверов. <a href="add.html">Добавьте первый сервер</a> — он появится в мониторинге и будет закреплён за вами.</div>';return}
 el.innerHTML=mine.map(x=>{
  const opts=VERSIONS.map(v=>'<option'+(v===x.version?' selected':'')+'>'+esc(v)+'</option>').join('');
  return '<div class="edit-card"><div class="row2">'
  +'<span class="s-name">🇷🇺 '+esc(x.name||'Без названия')+'</span><span class="ip-pill">'+esc(x.ip)+'</span><span class="pill" id="pl-'+x.id+'">…</span></div>'
  +'<div class="row2"><input id="n-'+x.id+'" class="e-name" placeholder="Название" value="'+esc(x.name||'')+'">'
  +'<select id="v-'+x.id+'" class="e-line">'+opts+'</select></div>'
  +'<textarea id="d-'+x.id+'" class="e-desc" placeholder="Краткое описание">'+esc(x.desc||'')+'</textarea>'
  +'<div class="row2"><input id="b-'+x.id+'" class="e-line" placeholder="Ссылка на баннер (URL)" value="'+esc(x.banner||'')+'">'
  +'<input id="a-'+x.id+'" class="e-line" placeholder="Ссылка на аватарку (URL)" value="'+esc(x.avatar||'')+'"></div>'
  +(x.banner?'<img class="banner-prev" src="'+esc(x.banner)+'" alt="">':'')
  +'<div class="row2"><button class="btn-sm" onclick="saveEdit(\''+x.id+'\')">Сохранить</button><button class="btn-red" onclick="delServer(\''+x.id+'\')">Удалить</button></div></div>';
 }).join('');
 mine.forEach(x=>updatePill(x.id,x.ip));
}
function saveEdit(id){
 const srv=getServers();const x=srv.find(q=>q.id===id);if(!x)return;
 x.name=document.getElementById('n-'+id).value.trim()||'Без названия';
 x.version=document.getElementById('v-'+id).value;
 x.desc=document.getElementById('d-'+id).value.trim();
 x.banner=document.getElementById('b-'+id).value.trim();
 x.avatar=document.getElementById('a-'+id).value.trim();
 saveServers(srv);renderMy();
}
function delServer(id){
 if(!confirm('Удалить сервер из мониторинга?'))return;
 saveServers(getServers().filter(q=>q.id!==id));renderMy();
}
