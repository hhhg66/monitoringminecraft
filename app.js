// ===== Supabase — общая база, серверы видны всем =====
const SUPA_URL='https://zreodsvcahvkbfleakmk.supabase.co';
const SUPA_KEY='sb_publishable_BAJvPLTWuUEghUvKiS3enQ_82jz_voi';

const VERSIONS=["1.4","1.7","1.16.5","1.16.4","1.16.3","1.16.2","1.16.1","1.16","1.15.2","1.15.1","1.15","1.14.4","1.14.3","1.14.2","1.14","1.13.2","1.13.1","1.13","1.12.2","1.12.1","1.12","1.11.2","1.11","1.10.2","1.10","1.8.9","1.8.8","1.8.3","1.8","1.7.10","1.7.2","1.7","1.6.4","1.6","1.5.2","1.5","1.4.7","1.19","1.19.2","1.19.4","1.20.1","1.20.4","1.21.1","1.21.4","ПЕ","ПЕ 1.6","ПЕ 1.5.2","ПЕ 1.5","ПЕ 1.2","ПЕ 1.1.5"];
const TAGS={
 "С мини игры":["Анархия","Мирки","СкайБлок","СкайВарс","BedWars","Сплиф арена","Моб арена","Пейнтбол","Голодные игры","Паркур","TNT Run","Build Battle","Прятки"],
 "С модами":["Industrial Craft","BuildCraft","Сталкер","Rail Craft","ГТА","RedPower","Forestry","DayZ","TerraFirmaCraft","Millenaire","MineZ","Divine RPG","GregTech","Pixelmon","Сумеречный лес","Thaumcraft","MoCreatures"],
 "Еще":["Выживание","Креатив","Без регистрации","PVP","Whitelist","Без PVP","Без whitelist","Личный","Без лицензии","Кейсы","Кланы","Оружие","Herobrine","Ивенты","RPG","Экономика","Приват","Без привата","PVE","Тюрьма","Лаунчер","Без лаунчера","Дюп","Без дюпа","1000 лвл","Питомцы","Русские","Украинские","С донатом","Без доната","Машины","Зомби","Без мини игр","Большой онлайн"]
};
const LS={usr:'mcs_users',ses:'mcs_session',liked:'mcs_liked',cmts:'mcs_cmts'};
const $=id=>document.getElementById(id);
const esc=s=>(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const user=()=>{const s=load(LS.ses,null);return s?{login:s}:null};

// ===== запросы к Supabase =====
function sReq(path,opt){
  opt=opt||{};
  return fetch(SUPA_URL+'/rest/v1/'+path,Object.assign({},opt,{
    headers:Object.assign({
      'apikey':SUPA_KEY,
      'Authorization':'Bearer '+SUPA_KEY,
      'Content-Type':'application/json'
    },opt.headers||{})
  }));
}
function mapRow(r){
  return {
    id:r.id,
    name:r.name||'Без названия',
    ip:r.address||'',
    version:r.version||'',
    lang:r.lang||'ru',
    tags:(r.tags||'').split(',').map(t=>t.trim()).filter(Boolean),
    desc:r.description||'',
    likes:r.likes||0,
    owner:r.owner||'',
    createdAt:r.created_at?new Date(r.created_at).getTime():0
  };
}
async function getServers(){
  try{
    const r=await sReq('servers?select=*&order=created_at.desc.nullslast');
    if(!r.ok)return null;
    return (await r.json()).map(mapRow);
  }catch(e){return null;}
}
async function addServerToDB(d){
  const body={name:d.name,address:d.ip,version:d.version,lang:d.lang,tags:d.tags.join(', '),description:d.desc,owner:d.owner,likes:0};
  const r=await sReq('servers',{method:'POST',body:JSON.stringify(body)});
  if(!r.ok){let t='';try{t=await r.text()}catch(e){}return {ok:false,err:t};}
  return {ok:true};
}
async function updateServer(id,fields){
  return await sReq('servers?id=eq.'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify(fields)});
}
async function deleteServerFromDB(id){
  return await sReq('servers?id=eq.'+encodeURIComponent(id),{method:'DELETE'});
}
let cacheServers=[];
function findCached(id){return cacheServers.find(x=>String(x.id)===String(id));}

// ===== статус онлайн =====
async function getStatus(ip){
  const key='mcs_st_'+ip,now=Date.now();
  try{const c=JSON.parse(sessionStorage.getItem(key));if(c&&now-c.t<60000)return c.v;}catch(e){}
  let v;
  try{
    const r=await fetch('https://api.mcsrvstat.us/2/'+encodeURIComponent(ip));
    const d=await r.json();
    v=(d&&d.online)?{online:true,players:(d.players&&d.players.online)||0,max:(d.players&&d.players.max)||0,icon:d.icon||null}:{online:false};
  }catch(e){v={online:false,unknown:true}}
  try{sessionStorage.setItem(key,JSON.stringify({t:now,v}))}catch(e){}
  return v;
}
function pillHTML(st){
  if(!st)return '<div class="pill wait">проверяем…</div>';
  if(!st.online)return '<div class="pill off">офлайн</div>';
  return '<div class="pill">'+st.players+' из '+st.max+'</div>';
}
function pplIcon(){return '<svg width="26" height="24" viewBox="0 0 26 24"><circle cx="6" cy="5" r="2.6" fill="#6ecb2a"/><rect x="3.4" y="8.5" width="5.2" height="7" rx="2" fill="#6ecb2a"/><circle cx="13" cy="4" r="2.9" fill="#6ecb2a"/><rect x="10" y="8" width="6" height="8.5" rx="2.4" fill="#6ecb2a"/><circle cx="20" cy="5" r="2.6" fill="#6ecb2a"/><rect x="17.4" y="8.5" width="5.2" height="7" rx="2" fill="#6ecb2a"/><rect x="4" y="16.5" width="18" height="4" rx="1.6" fill="#6ecb2a"/></svg>';}
function agoText(ts){
  if(!ts)return '';
  const m=Math.max(1,Math.floor((Date.now()-ts)/60000));
  const p=(n,a)=>{const n10=n%10,n100=n%100;return (n10===1&&n100!==11)?a[0]:((n10>=2&&n10<=4&&(n100<10||n100>=20))?a[1]:a[2]);};
  if(m<60)return 'Открылась '+m+' '+p(m,['минуту','минуты','минут'])+' назад';
  const h=Math.floor(m/60);
  if(h<24)return 'Открылась '+h+' '+p(h,['час','часа','часов'])+' назад';
  const d=Math.floor(h/24);
  return 'Открылась '+d+' '+p(d,['день','дня','дней'])+' назад';
}
function flagOf(s){return s.lang==='en'?'🇺🇸':'🇷🇺'}
function avaHTML(s,big){
  if(s.icon)return '<img src="'+s.icon+'" alt="">';
  return '<span style="color:#ccc;font-size:'+(big?'26px':'20px')+'">⛏</span>';
}

// ===== фильтры =====
let selVersion=null,selTags=new Set();
function filterBtn(cls,val,on){return '<button class="fbtn '+cls+(on?' on':'')+'" data-v="'+esc(val)+'">'+esc(val)+'</button>';}
function renderFilters(){
  const el=$('filters');if(!el)return;
  let h='<div class="frow"><span class="flabel">Все версии</span>';
  h+=filterBtn('', '__all__', !selVersion);
  VERSIONS.forEach(v=>{h+=filterBtn('', v, selVersion===v)});
  h+='</div>';
  for(const g in TAGS){
    h+='<div class="frow"><span class="flabel">'+g+'</span>';
    TAGS[g].forEach(t=>{h+=filterBtn('', t, selTags.has(t))});
    h+='</div>';
  }
  el.innerHTML=h;
  el.querySelectorAll('.fbtn').forEach(b=>b.addEventListener('click',()=>{
    const v=b.dataset.v;
    if(v==='__all__'){selVersion=null;}
    else if(VERSIONS.includes(v)){selVersion=(selVersion===v)?null:v;}
    else{selTags.has(v)?selTags.delete(v):selTags.add(v);}
    renderFilters();renderList();
  }));
  const sb=$('selbar');
  if(sb){
    const parts=[];
    if(selVersion)parts.push('версия: <b>'+esc(selVersion)+'</b>');
    if(selTags.size)parts.push('теги: <b>'+[...selTags].map(esc).join(', ')+'</b>');
    sb.innerHTML=(parts.length?'Выбрано — '+parts.join('; '):'Ничего не выбрано — показаны все добавленные серверы')+' <button id="resetF">Сбросить всё</button>';
    $('resetF').addEventListener('click',()=>{selVersion=null;selTags.clear();renderFilters();renderList();});
  }
}
function filtered(l){
  if(selVersion)l=l.filter(s=>s.version===selVersion);
  if(selTags.size)l=l.filter(s=>(s.tags||[]).some(t=>selTags.has(t)));
  return l;
}

// ===== список карточек =====
function cardHTML(s){
  return '<div class="srv-card">'
   +'<div class="ava" id="ava_'+s.id+'">'+avaHTML(s)+'</div>'
   +'<div class="srv-mid">'
     +'<a class="srv-name" href="server.html?id='+s.id+'">'+flagOf(s)+' '+esc(s.name)+'</a>'
     +'<div class="srv-row"><span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span>'
     +'<span class="lab">версия:</span><span class="ver">'+esc(s.version)+'</span>'
     +(s.createdAt?'<span class="ago">'+agoText(s.createdAt)+'</span>':'')
   +'</div></div>'
   +'<div class="srv-right"><span class="ppl">'+pplIcon()+'</span><span id="st_'+s.id+'"><div class="pill wait">проверяем…</div></span></div>'
   +'</div>';
}
async function refreshStatuses(list){
  await Promise.all(list.map(async s=>{
    const st=await getStatus(s.ip);
    const el=document.getElementById('st_'+s.id);
    if(el)el.innerHTML=pillHTML(st);
    if(st.online&&st.icon){const a=document.getElementById('ava_'+s.id);if(a)a.innerHTML=avaHTML(Object.assign({},s,{icon:st.icon}));}
  }));
}
const DB_ERR='<div class="empty">Не удалось связаться с общей базой. Открой Supabase → SQL Editor и выполни SQL из сообщения с файлом app.js, затем обнови страницу.</div>';
async function renderList(){
  const el=$('list');if(!el)return;
  el.innerHTML='<div class="empty">Загружаем серверы…</div>';
  const all=await getServers();
  if(all===null){el.innerHTML=DB_ERR;return;}
  cacheServers=all;
  const l=filtered(all);
  if(!l.length){el.innerHTML='<div class="empty">Пока нет ни одного сервера. Станьте первым — добавьте свой сервер через меню «Добавить сервер»!</div>';return;}
  el.innerHTML=l.map(cardHTML).join('');
  refreshStatuses(l);
}

// ===== топ =====
function renderTop(){
  const el=$('toplist');if(!el)return;
  (async()=>{
    el.innerHTML='<div class="empty">Загружаем серверы…</div>';
    const all=await getServers();
    if(all===null){el.innerHTML=DB_ERR;return;}
    cacheServers=all;
    const l=all.slice().sort((a,b)=>(b.likes||0)-(a.likes||0));
    if(!l.length){el.innerHTML='<div class="empty">В топе пока пусто — серверы попадают сюда, когда игроки добавляют их и ставят лайки.</div>';return;}
    const colors=['c0','c1','c2','c3'];
    el.innerHTML=l.map((s,i)=>{
      const r=(s.likes||0)*1000;
      return '<div class="top-row '+colors[i%4]+(i===0?' rank1':i===1?' rank2':'')+'">'
       +'<div class="top-num">'+(i+1)+'</div>'
       +'<div class="ava" id="ava_'+s.id+'">'+avaHTML(s)+'</div>'
       +'<div class="top-mid">'
         +'<a class="top-name" href="server.html?id='+s.id+'">'+flagOf(s)+' '+esc(s.name)+'</a>'
         +'<div class="top-desc">'+esc((s.desc||'').slice(0,140))+'</div>'
         +'<div class="srv-row"><span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span><button class="likebtn" data-like="'+s.id+'">👍 Мне нравится ('+(s.likes||0)+')</button></div>'
       +'</div>'
       +'<div class="top-stat"><span id="st_'+s.id+'"><div class="pill wait">проверяем…</div></span>'
       +'<span class="lab">версия:</span><span class="ver">'+esc(s.version)+'</span>'
       +'<div class="rate">'+r+' <span class="em">💚</span></div>'
       +'</div></div>';
    }).join('');
    bindLikes();refreshStatuses(l);
  })();
}
function reRender(){
  const p=document.body.dataset.page;
  if(p==='index'||p==='new'){renderFilters();renderList();}
  if(p==='top'){renderTop();}
  if(p==='server'){renderServerPage();}
  if(p==='account'){renderAccount();}
}
function bindLikes(){
  document.querySelectorAll('[data-like]').forEach(b=>b.addEventListener('click',async()=>{
    const u=user();if(!u){alert('Чтобы ставить лайки, войдите в личный кабинет.');return;}
    const id=b.dataset.like,liked=load(LS.liked,[]);
    if(liked.includes(id)){alert('Вы уже ставили лайк этому серверу.');return;}
    const s=findCached(id);if(!s)return;
    const r=await updateServer(id,{likes:(s.likes||0)+1});
    if(!r||!r.ok){alert('База не разрешила сохранить лайк. Выполни SQL с политиками из моего сообщения и попробуй снова.');return;}
    liked.push(id);save(LS.liked,liked);
    reRender();
  }));
}

// ===== комментарии (хранятся в браузере) =====
function getCmts(id){const c=load(LS.cmts,{});return c[id]||[]}
function addCmt(id,u,text){const c=load(LS.cmts,{});(c[id]=c[id]||[]).push({user:u,text:text});save(LS.cmts,c)}

// ===== страница сервера =====
function renderServerPage(){
  const el=$('srvpage');if(!el)return;
  const id=new URLSearchParams(location.search).get('id');
  (async()=>{
    const all=await getServers();
    if(all===null){el.innerHTML=DB_ERR;return;}
    cacheServers=all;
    const s=all.find(x=>String(x.id)===String(id));
    if(!s){el.innerHTML='<div class="empty">Сервер не найден.</div>';return;}
    const liked=load(LS.liked,[]).includes(String(id));
    el.innerHTML='<div class="srv-head"><div class="ava2" id="ava2">'+avaHTML(s,true)+'</div>'
     +'<div><div><span class="top-name">'+flagOf(s)+' '+esc(s.name)+'</span></div>'
     +'<div class="srv-row"><span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span>'
     +'<span class="lab">версия:</span><span class="ver">'+esc(s.version)+'</span>'
     +(s.createdAt?'<span class="ago">'+agoText(s.createdAt)+'</span>':'')+'</div>'
     +'<div class="srv-row" style="margin-top:10px"><span id="st_'+s.id+'"><div class="pill wait">проверяем…</div></span>'
     +'<button class="likebtn" data-like="'+s.id+'"'+(liked?' disabled':'')+'>👍 Мне нравится ('+(s.likes||0)+')</button></div>'
     +'<div class="srv-row"><span class="rate">'+((s.likes||0)*1000)+' <span class="em">💚</span></span></div>'
     +'</div></div>'
     +(s.desc?'<p class="intro" style="margin-top:16px">'+esc(s.desc)+'</p>':'')
     +'<div class="comments"><div class="secthead">Комментарии</div><div id="cmts"></div>'
     +(user()?'<div class="form"><textarea id="ctext" placeholder="Напишите комментарий…"></textarea><br><button class="btn" id="cadd" style="margin-top:8px">Отправить</button></div>':'<p class="note">Чтобы оставить комментарий, войдите в личный кабинет.</p>')
     +'</div>';
    drawComments(s);bindLikes();
    if($('cadd'))$('cadd').addEventListener('click',()=>{
      const t=$('ctext').value.trim();if(!t)return;
      addCmt(String(id),user().login,t);drawComments(s);
    });
    (async()=>{const st=await getStatus(s.ip);
      const e1=document.getElementById('st_'+s.id);if(e1)e1.innerHTML=pillHTML(st);
      if(st.online&&st.icon){const a=document.getElementById('ava2');if(a)a.innerHTML=avaHTML(Object.assign({},s,{icon:st.icon}),true);}
    })();
  })();
}
function drawComments(s){
  const el=$('cmts');if(!el)return;
  const cs=getCmts(String(s.id));
  el.innerHTML=cs.length?cs.map(c=>'<div class="cmt"><div class="who">'+esc(c.user)+'</div><div class="txt">'+esc(c.text)+'</div></div>').join(''):'<p class="note">Комментариев пока нет.</p>';
}

// ===== добавление сервера =====
function renderAddForm(){
  const el=$('addform');if(!el)return;
  const editId=new URLSearchParams(location.search).get('edit');
  let s=null;
  (async()=>{
    const all=await getServers();
    if(editId){
      if(all===null){el.innerHTML=DB_ERR;return;}
      s=all.find(x=>String(x.id)===String(editId));
      if(!s){el.innerHTML='<div class="empty">Сервер не найден.</div>';return;}
      if(s.owner!==load(LS.ses,null)){el.innerHTML='<div class="empty">Это не ваш сервер — редактировать может только владелец.</div>';return;}
    }
    let h='<div class="form">';
    h+='<label>Название сервера</label><input type="text" id="f_name" value="'+esc(s&&s.name)+'">';
    h+='<label>IP или домен (например play.server.net:25565)</label><input type="text" id="f_ip" value="'+esc(s&&s.ip)+'">';
    h+='<label>Версия</label><select id="f_ver">'+VERSIONS.map(v=>'<option'+((s&&s.version)===v?' selected':'')+'>'+v+'</option>').join('')+'</select>';
    h+='<label>Язык сервера (определяет флаг)</label><select id="f_lang"><option value="ru"'+((!s||s.lang!=='en')?' selected':'')+'>Русский 🇷🇺</option><option value="en"'+((s&&s.lang==='en')?' selected':'')+'>Английский 🇺🇸</option></select>';
    h+='<label>Теги (можно выбрать сколько угодно)</label>';
    for(const g in TAGS){h+='<div class="note">'+g+'</div><div class="tagpick">'+TAGS[g].map(t=>'<label class="tcheck"><input type="checkbox" class="ftag" value="'+esc(t)+'"'+((s&&(s.tags||[]).includes(t))?' checked':'')+'> '+esc(t)+'</label>').join('')+'</div>';}
    h+='<label>Описание</label><textarea id="f_desc">'+esc(s&&s.desc)+'</textarea>';
    h+='<div style="margin-top:14px"><button class="btn" id="f_check">Проверить сервер</button> <span id="f_stat"></span></div>';
    h+='<div style="margin-top:12px"><button class="btn" id="f_save">'+(s?'Сохранить изменения':'Добавить сервер')+'</button> <button class="btn sec" id="f_reset">Очистить</button></div>';
    h+='<div id="f_msg"></div></div>';
    el.innerHTML=h;
    $('f_check').addEventListener('click',async()=>{
      const ip=$('f_ip').value.trim();
      if(!ip){$('f_stat').innerHTML='<span class="err-line">Введите IP сервера.</span>';return;}
      $('f_stat').innerHTML='Проверяем…';
      const st=await getStatus(ip);
      $('f_stat').innerHTML=st.online?'<span class="msg ok">Сервер отвечает: онлайн '+st.players+' из '+st.max+' ✓</span>':'<span class="msg err">Сервер не отвечает (офлайн). Добавить всё равно можно, но игроки увидят «офлайн».</span>';
    });
    $('f_save').addEventListener('click',async()=>{
      const u=user();
      if(!u){$('f_msg').innerHTML='<div class="msg err">Чтобы добавить сервер, войдите в личный кабинет.</div>';return;}
      const name=$('f_name').value.trim(),ip=$('f_ip').value.trim();
      if(!name||!ip){$('f_msg').innerHTML='<div class="msg err">Заполните название и IP.</div>';return;}
      const tags=[...document.querySelectorAll('.ftag:checked')].map(c=>c.value);
      const data={name:name,ip:ip,version:$('f_ver').value,lang:$('f_lang').value,tags:tags,desc:$('f_desc').value.trim(),owner:u.login};
      if(s){
        const r=await updateServer(s.id,{name:data.name,address:data.ip,version:data.version,lang:data.lang,tags:data.tags.join(', '),description:data.desc});
        $('f_msg').innerHTML=(r&&r.ok)?'<div class="msg ok">Изменения сохранены ✓</div>':'<div class="msg err">База не разрешила сохранить изменения. Выполни SQL с политиками из моего сообщения.</div>';
      }else{
        const r=await addServerToDB(data);
        if(r.ok){
          $('f_msg').innerHTML='<div class="msg ok">Сервер добавлен в общую базу ✓ Теперь его видят все игроки на сайте.</div>';
        }else{
          $('f_msg').innerHTML='<div class="msg err">База не приняла сервер. Скорее всего, не выполнен SQL со столбцами. Выполни его в Supabase → SQL Editor и попробуй снова.'+(r.err?'<br>Детали: '+esc(r.err.slice(0,200)):'')+'</div>';
        }
      }
    });
    if($('f_reset'))$('f_reset').addEventListener('click',()=>location.href='add.html');
  })();
}

// ===== вход / регистрация =====
function renderAuth(kind){
  const el=$('authform');if(!el)return;
  el.innerHTML='<div class="form">'
   +'<label>Логин</label><input type="text" id="a_login">'
   +'<label>Пароль</label><input type="password" id="a_pass">'
   +(kind==='reg'?'<label>Повторите пароль</label><input type="password" id="a_pass2">':'')
   +'<div style="margin-top:14px"><button class="btn" id="a_go">'+(kind==='reg'?'Зарегистрироваться':'Войти')+'</button></div>'
   +'<div id="a_msg"></div>'
   +'<p class="note" style="margin-top:14px">'+(kind==='reg'?'Уже есть аккаунт? <a href="login.html">Войти</a>':'Нет аккаунта? <a href="register.html">Зарегистрироваться</a>')+'</p></div>';
  $('a_go').addEventListener('click',()=>{
    const l=$('a_login').value.trim(),p=$('a_pass').value;
    const users=load(LS.usr,[]);
    if(kind==='reg'){
      if(l.length<3){$('a_msg').innerHTML='<div class="msg err">Логин минимум 3 символа.</div>';return;}
      if(users.some(x=>x.login===l)){$('a_msg').innerHTML='<div class="msg err">Такой логин уже занят.</div>';return;}
      if(p.length<4){$('a_msg').innerHTML='<div class="msg err">Пароль минимум 4 символа.</div>';return;}
      if(p!==$('a_pass2').value){$('a_msg').innerHTML='<div class="msg err">Пароли не совпадают.</div>';return;}
      users.push({login:l,pass:p});save(LS.usr,users);save(LS.ses,l);
      location.href='account.html';
    }else{
      const u=users.find(x=>x.login===l&&x.pass===p);
      if(!u){$('a_msg').innerHTML='<div class="msg err">Неверный логин или пароль.</div>';return;}
      save(LS.ses,l);location.href='account.html';
    }
  });
}

// ===== кабинет =====
function renderAccount(){
  const el=$('account');if(!el)return;
  const u=user();
  if(!u){el.innerHTML='<div class="empty">Вы не вошли. <a href="login.html">Войти</a> или <a href="register.html">Зарегистрироваться</a>.</div>';return;}
  (async()=>{
    const all=await getServers();
    if(all===null){el.innerHTML=DB_ERR;return;}
    cacheServers=all;
    const mine=all.filter(s=>s.owner===u.login);
    el.innerHTML='<h1>Личный кабинет</h1><p class="intro">Вы вошли как <b>'+esc(u.login)+'</b>. <button class="btn sec" id="logout">Выйти</button></p>'
     +'<div class="secthead">Мои серверы ('+mine.length+')</div><div id="mine"></div>';
    $('logout').addEventListener('click',()=>{localStorage.removeItem(LS.ses);location.href='index.html';});
    const m=$('mine');
    m.innerHTML=mine.length?mine.map(s=>'<div class="srv-card"><div class="ava">'+avaHTML(s)+'</div><div class="srv-mid"><a class="srv-name" href="server.html?id='+s.id+'">'+flagOf(s)+' '+esc(s.name)+'</a><div class="srv-row"><span class="lab">IP:</span><span class="ipbox">'+esc(s.ip)+'</span><span class="lab">версия:</span><span class="ver">'+esc(s.version)+'</span></div></div><div class="srv-right"><a class="btn sec" href="add.html?edit='+s.id+'">Редактировать</a><button class="btn sec" data-del="'+s.id+'">Удалить</button></div></div>').join(''):'<div class="empty">Вы ещё не добавили ни одного сервера. <a href="add.html">Добавить сервер</a></div>';
    m.querySelectorAll('[data-del]').forEach(b=>b.addEventListener('click',async()=>{
      if(!confirm('Удалить сервер навсегда?'))return;
      if(!mine.find(x=>String(x.id)===String(b.dataset.del)&&x.owner===u.login)){alert('Удалять можно только свои серверы.');return;}
      const r=await deleteServerFromDB(b.dataset.del);
      if(!r||!r.ok){alert('База не разрешила удалить. Выполни SQL с политиками из моего сообщения.');return;}
      renderAccount();
    }));
  })();
}

// ===== запуск =====
document.addEventListener('DOMContentLoaded',()=>{
  const p=document.body.dataset.page;
  if(p==='index'||p==='new'){renderFilters();renderList();}
  if(p==='top'){renderTop();}
  if(p==='add'){renderAddForm();}
  if(p==='server'){renderServerPage();}
  if(p==='login'){renderAuth('login');}
  if(p==='register'){renderAuth('reg');}
  if(p==='account'){renderAccount();}
});
