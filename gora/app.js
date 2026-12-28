(function(){
"use strict";
var $=function(s,el){return (el||document).querySelector(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
function ymd(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addD(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x}
var MES=['januar','februar','marec','april','maj','junij','julij','avgust','september','oktober','november','december'];
var DNI=['nedelja','ponedeljek','torek','sreda','četrtek','petek','sobota'];
function lsG(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function lsS(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('Telefon ne more shraniti. Sprosti prostor.')}}
function toast(t){var el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},2600)}
function newId(p){return p+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}

/* ---------- šifriranje ---------- */
var enc=new TextEncoder(), dec=new TextDecoder();
function b64(u){var s='';for(var i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
function unb64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function normCode(c){return c.trim().toLowerCase().replace(/\s+/g,'-')}
async function derive(code){
  var base=await crypto.subtle.importKey('raw',enc.encode(normCode(code)),'PBKDF2',false,['deriveBits']);
  var bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode('vrh-2027-v1'),iterations:310000,hash:'SHA-256'},base,384));
  return {k:b64(bits.slice(0,32)),id:'vrh.'+Array.from(bits.slice(32)).map(function(b){return b.toString(16).padStart(2,'0')}).join('')};
}
var KEY=null, sess=null;
async function loadKey(){KEY=await crypto.subtle.importKey('raw',unb64(sess.k),'AES-GCM',false,['encrypt','decrypt'])}
async function seal(obj){var iv=crypto.getRandomValues(new Uint8Array(12));var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},KEY,enc.encode(JSON.stringify(obj)));return {iv:b64(iv),ct:b64(new Uint8Array(ct))}}
async function unseal(d){var pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(d.iv)},KEY,unb64(d.ct));return JSON.parse(dec.decode(pt))}

/* ---------- podatki: vsak vnos ima čas spremembe u, novejši zmaga ---------- */
var DB={};
function all(t){return Object.values(DB).filter(function(x){return x.t===t&&!x.del}).sort(function(a,b){return (a.o||0)-(b.o||0)||(a.id<b.id?-1:1)})}
function put(x){x.u=Date.now();DB[x.id]=x;persist()}
function del(id){if(DB[id]){DB[id]={id:id,t:DB[id].t,del:1,u:Date.now()};persist()}}
function persist(){lsS('vrh-db',DB);lsS('vrh-dirty',1);schedule()}
function merge(other){var newer=false;Object.keys(other).forEach(function(id){var a=DB[id],b=other[id];if(!a||b.u>a.u){DB[id]=b;newer=true}});return newer}

/* ---------- sinhronizacija ---------- */
var CFG=window.FORMA_CONFIG||{}, syncText='', timer=null, busy=false, again=false;
function setSync(t){syncText=t;var el=document.querySelectorAll('.sync');el.forEach(function(e){e.textContent=t})}
function api(path,opt){
  opt=opt||{};var h={apikey:CFG.supabaseKey,'Content-Type':'application/json'};Object.assign(h,opt.headers||{});
  return fetch(CFG.supabaseUrl+'/rest/v1/'+path,{method:opt.method||'GET',headers:h,body:opt.body,cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status);return r});
}
async function getRow(id){var rows=await (await api('forma?select=data&id=eq.'+id)).json();return rows[0]?rows[0].data:null}
function putRow(id,data){return api('forma',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{id:id,data:data}])})}
function schedule(){clearTimeout(timer);setSync('Shranjujem …');timer=setTimeout(sync,700)}
async function sync(){
  if(!sess)return; if(busy){again=true;return} busy=true;
  try{
    var remote=await getRow(sess.id), rdb=remote?await unseal(remote):{}, changed=merge(rdb);
    var need=Object.keys(DB).some(function(k){return !rdb[k]||DB[k].u>rdb[k].u});
    if(need) await putRow(sess.id,await seal(DB));
    lsS('vrh-db',DB);lsS('vrh-dirty',0);
    await syncPhotos();
    setSync('Usklajeno '+new Date().toLocaleTimeString('sl',{hour:'2-digit',minute:'2-digit'}));
    if(changed&&!$('#dlg').open&&!(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName)))render();
  }catch(e){console.warn('sync',e);setSync('Brez povezave. Shranjeno na tej napravi.');clearTimeout(timer);timer=setTimeout(sync,20000)}
  busy=false; if(again){again=false;schedule()}
}
/* slike: vsaka v svoji šifrirani vrstici, lokalno v IndexedDB */
var idbP=null, urls={};
function idb(mode,fn){
  idbP=idbP||new Promise(function(res,rej){var q=indexedDB.open('vrh',1);q.onupgradeneeded=function(){q.result.createObjectStore('p')};q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}});
  return idbP.then(function(db){return new Promise(function(res,rej){var t=db.transaction('p',mode),q=fn(t.objectStore('p'));t.oncomplete=function(){res(q.result)};t.onerror=function(){rej(t.error)}})});
}
async function syncPhotos(){
  var up=lsG('vrh-up')||{}, got=false;
  for(var v of all('pin')){
    if(!v.photo)continue;
    var local=await idb('readonly',function(s){return s.get(v.photo)});
    if(local){if(!up[v.photo]){await putRow(sess.id+'.i.'+v.photo,await seal(local));up[v.photo]=1;lsS('vrh-up',up)}}
    else{var row=await getRow(sess.id+'.i.'+v.photo);if(row){var data=await unseal(row);await idb('readwrite',function(s){return s.put(data,v.photo)});up[v.photo]=1;lsS('vrh-up',up);got=true}}
  }
  if(got&&view==='board')render();
}
async function photo(id){if(!urls[id])urls[id]=await idb('readonly',function(s){return s.get(id)});return urls[id]}
function shrink(file,max){
  return new Promise(function(res,rej){var img=new Image(),u=URL.createObjectURL(file);img.onload=function(){var s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.8))};img.onerror=rej;img.src=u});
}

/* ---------- napredek ---------- */
function prog(x){var s=x.steps||[];if(x.done)return 1;return s.length?s.filter(function(a){return a.d}).length/s.length:0}
function overall(){var a=all('goal').concat(all('project').filter(function(p){return p.status!=='pavza'}));return a.length?a.reduce(function(s,x){return s+prog(x)},0)/a.length:0}
function checked(h,day){var c=DB['c-'+h+'-'+day];return !!(c&&!c.del)}
function toggleHabit(h,day){var id='c-'+h+'-'+day;if(checked(h,day))del(id);else put({id:id,t:'check',h:h,day:day})}
function dayDone(day){return all('habit').filter(function(h){return checked(h.id,day)}).length}
function streak(){var d=new Date(),n=0;if(!dayDone(ymd(d)))d=addD(d,-1);while(dayDone(ymd(d))){n++;d=addD(d,-1)}return n}
function tod(){var o=localStorage.getItem('vrh-tod');if(o&&o!=='auto')return o;var h=new Date().getHours();return h<6?'noc':h<10?'jutro':h<17?'dan':h<20?'vecer':'noc'}

/* ---------- pogledi ---------- */
var view='danes', calM=new Date(), calSel=ymd();
var ICON={danes:'<path d="M3 19l6-10 3 5 2-3 7 8z"/><circle cx="16" cy="5" r="2"/>',projekti:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>',koledar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',cilji:'<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',board:'<rect x="3" y="3" width="8" height="11" rx="2"/><rect x="13" y="3" width="8" height="7" rx="2"/><rect x="3" y="16" width="8" height="5" rx="2"/><rect x="13" y="12" width="8" height="9" rx="2"/>',vec:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'};
var TABS=[['danes','Danes'],['projekti','Projekti'],['koledar','Koledar'],['cilji','Cilji'],['board','Vision'],['vec','Več']];
function bar(p){return '<div class="bar"><i style="width:'+Math.round(p*100)+'%"></i></div>'}
function taskRow(t,showDay){return '<div class="task"><button class="chk'+(t.done?' on':'')+'" data-a="task" data-id="'+t.id+'" aria-label="Opravljeno">'+(t.done?'✓':'')+'</button><div class="grow'+(t.done?' done':'')+'">'+esc(t.title)+(showDay&&t.day!==ymd()?' <span class="mut small">· '+(+t.day.slice(8))+'. '+(+t.day.slice(5,7))+'.</span>':'')+'</div><button class="x" data-a="del" data-id="'+t.id+'" aria-label="Izbriši">×</button></div>'}
function addForm(kind,ph,extra){return '<form class="add" data-f="'+kind+'" '+(extra||'')+'><input name="v" placeholder="'+ph+'" autocomplete="off" required><button class="btn" aria-label="Dodaj">+</button></form>'}

var V={};
V.danes=function(){
  var now=new Date(),today=ymd(),h=now.getHours(),p=overall(),m=Math.round(p*2864);
  var hello=h<5?'Lahko noč':h<10?'Dobro jutro':h<18?'Živjo':'Dober večer';
  var next=m<1015?['Aljaževega doma v Vratih',1015]:m<2515?['Kredarice',2515]:m<2864?['vrha',2864]:null;
  var tasks=all('task').filter(function(t){return t.day===today||(t.day<today&&!t.done)});
  var habits=all('habit'),days7=[];for(var i=6;i>=0;i--)days7.push(ymd(addD(now,-i)));
  var doneMs=all('goal').concat(all('project')).reduce(function(s,x){return s+(x.steps||[]).filter(function(a){return a.d}).length},0);
  var focus=all('project').filter(function(x){return x.status==='aktivno'});
  return '<div class="hero"><div class="art">'+ART.hero(tod(),p)+'</div><div class="top"><div class="date">'+DNI[now.getDay()]+', '+now.getDate()+'. '+MES[now.getMonth()]+' '+now.getFullYear()+'</div><h1>'+hello+', '+esc((DB.me&&DB.me.name)||'šef')+'</h1></div>'+
  '<div class="alt glass"><b>'+m.toLocaleString('sl')+' m</b><span>'+(next?'še '+(next[1]-m).toLocaleString('sl')+' m do '+next[0]:'Na vrhu si.')+'</span></div></div>'+
  '<div class="stats"><div class="card stat"><b>'+streak()+'</b><span>dni zapored</span></div><div class="card stat"><b>'+dayDone(today)+'/'+habits.length+'</b><span>navade danes</span></div><div class="card stat"><b>'+doneMs+'</b><span>opravljenih korakov</span></div></div>'+
  '<div class="card" style="margin-bottom:14px"><div class="head"><h2>Navade</h2><button class="ghost small" data-a="habits">Uredi</button></div><div class="habits">'+
  habits.map(function(hb){var d=checked(hb.id,today);return '<button class="habit'+(d?' done':'')+'" data-a="habit" data-id="'+hb.id+'" aria-pressed="'+d+'"><b>'+esc(hb.title)+'</b><span class="row" style="justify-content:space-between"><span class="dots">'+days7.map(function(x){return '<i class="'+(checked(hb.id,x)?'f':'')+'"></i>'}).join('')+'</span><span>'+(d?'✓':'')+'</span></span></button>'}).join('')+'</div></div>'+
  '<div class="grid two"><div class="card"><div class="head"><h2>Plan za danes</h2></div>'+(tasks.length?tasks.map(function(t){return taskRow(t,1)}).join(''):'<p class="mut">Še nič. Zapiši 1–3 stvari, ki jih danes narediš.</p>')+addForm('task','Kaj boš naredil?','data-day="'+today+'"')+'</div>'+
  '<div class="card"><div class="head"><h2>V delu</h2><button class="ghost small" data-a="go" data-id="projekti">Vsi</button></div>'+(focus.length?focus.map(function(x){var n=(x.steps||[]).find(function(a){return !a.d});return '<button class="task" style="width:100%;text-align:left;display:block" data-a="open" data-id="'+x.id+'"><div class="row"><b class="grow">'+esc(x.title)+'</b><span class="mut small">'+Math.round(prog(x)*100)+'%</span></div>'+(n?'<div class="mut small" style="margin:3px 0 7px">Naslednje: '+esc(n.x)+'</div>':'')+bar(prog(x))+'</button>'}).join(''):'<p class="mut">Noben projekt ni označen kot aktiven.</p>')+'</div></div>';
};
var STATUS={aktivno:'Aktivno',ideja:'Ideja',pavza:'Na pavzi',koncano:'Končano'};
function card(x,kind){return '<div class="card pcard" role="button" tabindex="0" data-a="open" data-id="'+x.id+'"><div class="art">'+ART.tile(x.art||'noc')+'</div><div class="in"><span class="tag">'+(kind==='project'?STATUS[x.status||'aktivno']:esc(x.when||'Cilj'))+'</span><h3>'+esc(x.title)+'</h3>'+(x.desc?'<p class="mut small">'+esc(x.desc)+'</p>':'')+'<div class="row"><div class="grow">'+bar(prog(x))+'</div><span class="small mut">'+Math.round(prog(x)*100)+'%</span></div></div></div>'}
V.projekti=function(){var order={aktivno:0,ideja:1,pavza:2,koncano:3};var a=all('project').sort(function(x,y){return order[x.status||'aktivno']-order[y.status||'aktivno']});
  return '<div class="page-h"><h1>Projekti</h1><button class="btn" data-a="new" data-id="project">Nov projekt</button></div><div class="grid two three">'+a.map(function(x){return card(x,'project')}).join('')+'</div>'};
V.cilji=function(){return '<div class="page-h"><div><h1>Cilji</h1><p class="mut">Vsak odkljukan korak te dvigne proti vrhu.</p></div><button class="btn" data-a="new" data-id="goal">Nov cilj</button></div><div class="grid two three">'+all('goal').map(function(x){return card(x,'goal')}).join('')+'</div>'};
V.koledar=function(){
  var y=calM.getFullYear(),m=calM.getMonth(),first=new Date(y,m,1),start=addD(first,-((first.getDay()+6)%7)),cells='';
  var weeks=Math.ceil((((first.getDay()+6)%7)+new Date(y,m+1,0).getDate())/7),tasks=all('task');
  for(var i=0;i<weeks*7;i++){var d=addD(start,i),k=ymd(d),t=tasks.filter(function(x){return x.day===k}),hd=Math.min(dayDone(k),5);
    cells+='<button class="day'+(d.getMonth()!==m?' off':'')+(k===ymd()?' today':'')+(k===calSel?' sel':'')+'" data-a="day" data-id="'+k+'"><b class="small">'+d.getDate()+'</b>'+t.slice(0,3).map(function(x){return '<em>'+esc(x.title)+'</em>'}).join('')+'<span class="hd">'+Array(hd+1).join('<i></i>')+'</span></button>'}
  var sel=tasks.filter(function(x){return x.day===calSel}),sd=new Date(calSel+'T12:00');
  return '<div class="page-h"><h1>'+MES[m][0].toUpperCase()+MES[m].slice(1)+' '+y+'</h1><div class="row noprint"><button class="ghost" data-a="month" data-id="-1" aria-label="Prejšnji mesec">‹</button><button class="ghost" data-a="month" data-id="0">Danes</button><button class="ghost" data-a="month" data-id="1" aria-label="Naslednji mesec">›</button><button class="ghost" data-a="print">Natisni</button></div></div>'+
  '<div class="card" style="padding:10px;margin-bottom:14px"><div class="cal">'+['Pon','Tor','Sre','Čet','Pet','Sob','Ned'].map(function(x){return '<div class="dn">'+x+'</div>'}).join('')+cells+'</div></div>'+
  '<div class="card noprint"><h2>'+DNI[sd.getDay()]+', '+sd.getDate()+'. '+MES[sd.getMonth()]+'</h2>'+sel.map(function(t){return taskRow(t)}).join('')+addForm('task','Dodaj v ta dan','data-day="'+calSel+'"')+'</div>';
};
V.board=function(){
  return '<div class="page-h"><div><h1>Vision board</h1><p class="mut">Klikni sliko, da jo zamenjaš s svojo ali spremeniš napis.</p></div><div class="row wrap"><button class="btn" data-a="pin-new">Dodaj sliko</button><button class="ghost" data-a="poster" data-id="a3">Plakat A3</button><button class="ghost" data-a="poster" data-id="phone">Ozadje za iPhone</button><button class="ghost" data-a="poster" data-id="pc">Ozadje za PC</button></div></div><div class="board">'+
  all('pin').map(function(v){return '<button class="pin" data-a="pin" data-id="'+v.id+'">'+(v.photo?'<img alt="'+esc(v.title)+'" data-photo="'+v.photo+'">':ART.tile(v.art||'noc'))+(v.title?'<span>'+esc(v.title)+'</span>':'')+'</button>'}).join('')+'</div>';
};
V.vec=function(){
  var start=addD(new Date(2027,0,1),-((new Date(2027,0,1).getDay()+6)%7)),heat='',n=all('habit').length||1;
  for(var i=0;i<371;i++){var k=ymd(addD(start,i)),f=dayDone(k)/n;heat+='<i title="'+k+'" style="'+(f?'background:var(--cu);opacity:'+(.35+.65*f):(k===ymd()?'outline:1px solid var(--cu)':''))+'"></i>'}
  var t=localStorage.getItem('vrh-tod')||'auto';
  return '<div class="page-h"><h1>Več</h1></div><div class="grid"><div class="card"><h2 style="margin-bottom:12px">Leto 2027</h2><div class="heat">'+heat+'</div><p class="mut small">Vsak kvadratek je en dan. Močnejša barva pomeni več odkljukanih navad.</p></div>'+
  '<div class="grid two"><div class="card"><h3>Videz gore</h3><label class="mut small" for="tod">Nebo</label><select id="tod">'+[['auto','Po uri dneva'],['jutro','Jutro'],['dan','Dan'],['vecer','Večer'],['noc','Noč']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===t?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select><form class="add" data-f="name"><input name="v" value="'+esc((DB.me&&DB.me.name)||'')+'" placeholder="Tvoje ime" required><button class="ghost">Shrani</button></form></div>'+
  '<div class="card"><h3>Podatki</h3><p class="mut small sync" style="margin:6px 0 12px">'+esc(syncText)+'</p><div class="row wrap"><button class="ghost" data-a="sync">Uskladi zdaj</button><button class="ghost" data-a="export">Varnostna kopija</button><label class="ghost" style="cursor:pointer">Uvozi<input type="file" accept=".json" id="imp" hidden></label><button class="ghost danger" data-a="logout">Odjava</button></div></div></div>'+
  '<div class="card"><h3>Na telefon in računalnik</h3><p class="mut">iPhone (Safari): Deli, nato Dodaj na začetni zaslon.<br>Windows (Edge ali Chrome): ikona za namestitev desno v naslovni vrstici.<br>Na vsaki napravi vpiši isto kodo.</p></div></div>';
};

function render(){
  $('#nav').innerHTML='<div class="logo">Vrh<small>2027</small></div>'+TABS.map(function(t){return '<button data-a="go" data-id="'+t[0]+'" class="'+(view===t[0]?'on':'')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+ICON[t[0]]+'</svg>'+t[1]+'</button>'}).join('')+'<div class="sync">'+esc(syncText)+'</div>';
  $('#main').innerHTML=V[view]();
  document.querySelectorAll('img[data-photo]').forEach(function(img){photo(img.dataset.photo).then(function(u){if(u)img.src=u;else img.style.minHeight='180px'})});
}

/* ---------- okna ---------- */
var dlg=$('#dlg');
function openItem(id){
  var x=DB[id];if(!x||x.del)return;var isP=x.t==='project';
  dlg.innerHTML='<div class="head"><h2>'+(isP?'Projekt':'Cilj')+'</h2><button class="x" data-a="close" aria-label="Zapri">×</button></div>'+
  '<label>Ime</label><input data-k="title" value="'+esc(x.title)+'"><label>Opis</label><textarea data-k="desc">'+esc(x.desc)+'</textarea>'+
  '<div class="row">'+(isP?'<div class="grow"><label>Stanje</label><select data-k="status">'+Object.keys(STATUS).map(function(s){return '<option value="'+s+'"'+(s===(x.status||'aktivno')?' selected':'')+'>'+STATUS[s]+'</option>'}).join('')+'</select></div>':'<div class="grow"><label>Do kdaj</label><input data-k="when" value="'+esc(x.when)+'"></div>')+
  '<div class="grow"><label>Slika</label><select data-k="art">'+ART.kinds.map(function(k){return '<option'+(k===x.art?' selected':'')+'>'+k+'</option>'}).join('')+'</select></div></div>'+
  '<label>Koraki · '+Math.round(prog(x)*100)+'%</label>'+bar(prog(x))+(x.steps||[]).map(function(s,i){return '<div class="task"><button class="chk'+(s.d?' on':'')+'" data-a="step" data-id="'+id+'" data-i="'+i+'" aria-label="Opravljeno">'+(s.d?'✓':'')+'</button><div class="grow'+(s.d?' done':'')+'">'+esc(s.x)+'</div><button class="x" data-a="step-del" data-id="'+id+'" data-i="'+i+'" aria-label="Izbriši korak">×</button></div>'}).join('')+addForm('step','Nov korak','data-id="'+id+'"')+
  '<label>Dnevnik napredka</label>'+addForm('log','Kaj si naredil?','data-id="'+id+'"')+(x.log||[]).map(function(l){return '<div class="task"><span class="mut small">'+(+l.day.slice(8))+'. '+(+l.day.slice(5,7))+'.</span><div class="grow">'+esc(l.x)+'</div></div>'}).join('')+
  '<div style="margin-top:18px"><button class="ghost danger" data-a="remove" data-id="'+id+'">Izbriši</button></div>';
  if(!dlg.open)dlg.showModal();
}
function habitsDlg(){
  dlg.innerHTML='<div class="head"><h2>Navade</h2><button class="x" data-a="close" aria-label="Zapri">×</button></div>'+all('habit').map(function(h){return '<div class="task"><div class="grow">'+esc(h.title)+'</div><button class="x" data-a="habit-del" data-id="'+h.id+'" aria-label="Izbriši">×</button></div>'}).join('')+addForm('habit','Nova navada');
  if(!dlg.open)dlg.showModal();
}
function pinDlg(id){
  var v=id?DB[id]:null;
  dlg.innerHTML='<div class="head"><h2>'+(v?'Uredi sliko':'Nova slika')+'</h2><button class="x" data-a="close" aria-label="Zapri">×</button></div><form data-f="pin" data-id="'+(id||'')+'"><label>Napis (lahko prazen)</label><input name="title" value="'+esc(v&&v.title)+'"><label>Tvoja fotografija</label><input type="file" name="file" accept="image/*"><label>Ali ilustracija</label><select name="art"><option value="">'+(v&&v.photo?'obdrži fotografijo':'brez spremembe')+'</option>'+ART.kinds.map(function(k){return '<option>'+k+'</option>'}).join('')+'</select><div class="row" style="margin-top:18px"><button class="btn">Shrani</button>'+(v?'<button type="button" class="ghost danger" data-a="remove" data-id="'+id+'">Izbriši</button>':'')+'</div></form>';
  dlg.showModal();
}

/* ---------- plakat ---------- */
function load(src){return new Promise(function(res,rej){var i=new Image();i.onload=function(){res(i)};i.onerror=rej;i.src=src})}
function cover(g,img,x,y,w,h){var s=Math.max(w/img.width,h/img.height),sw=w/s,sh=h/s;g.drawImage(img,(img.width-sw)/2,(img.height-sh)*.7,sw,sh,x,y,w,h)}
async function poster(kind){
  var S={a3:[3508,4961,3,.11,.04],phone:[1206,2622,2,.25,.09],pc:[2560,1440,5,.15,.02]}[kind],W=S[0],H=S[1],cols=S[2];
  var pins=all('pin');if(!pins.length){toast('Najprej dodaj slike');return}
  toast('Pripravljam …');await document.fonts.load('500 60px Fr','Vrhčšž');
  var c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');g.fillStyle='#0b0f1a';g.fillRect(0,0,W,H);
  var pad=Math.round(W*.025),top=Math.round(H*S[3]),bot=Math.round(H*S[4]);
  /* toliko polj, kot jih rabimo za vse slike */
  var rows=Math.ceil(pins.length/cols),cw=(W-pad*(cols+1))/cols,ch=(H-top-bot-pad*rows)/rows;
  for(var i=0;i<pins.length;i++){
    var v=pins[i],src=v.photo?await photo(v.photo):'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ART.tile(v.art||'noc'));
    var rowN=Math.floor(i/cols),inRow=Math.min(cols,pins.length-rowN*cols),w=(W-pad*(inRow+1))/inRow,x=pad+(i%cols)*(w+pad),y=top+rowN*(ch+pad);
    g.save();g.beginPath();g.roundRect(x,y,w,ch,pad);g.clip();g.fillStyle='#141a29';g.fillRect(x,y,w,ch);
    if(src){cover(g,await load(src),x,y,w,ch)}
    if(v.title){var gr=g.createLinearGradient(0,y+ch*.55,0,y+ch);gr.addColorStop(0,'#0000');gr.addColorStop(1,'#000d');g.fillStyle=gr;g.fillRect(x,y,w,ch);var fs=Math.round(Math.min(cw*.085,ch*.12));g.fillStyle='#fff';g.font='500 '+fs+'px Fr, serif';g.fillText(v.title,x+fs*.7,y+ch-fs*.7,w-fs*1.4)}
    g.restore();
  }
  var fs2=Math.round(Math.min(W*.075,top*.34));g.textAlign='center';g.fillStyle='#eef0f6';g.font='500 '+fs2*1.5+'px Fr, serif';g.fillText('2027',W/2,kind==='phone'?top-fs2*.8:top*.68);
  g.fillStyle='#e08a52';g.fillRect(W/2-fs2,(kind==='phone'?top-fs2*.45:top*.82),fs2*2,Math.max(4,fs2*.05));
  c.toBlob(async function(b){
    var f=new File([b],'vrh-2027-'+kind+'.png',{type:'image/png'});
    if(/iPhone|iPad/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]})){
      dlg.innerHTML='<div class="head"><h2>Pripravljeno</h2><button class="x" data-a="close">×</button></div><button class="btn" id="share">Shrani sliko</button>';dlg.showModal();$('#share').onclick=function(){navigator.share({files:[f]}).catch(function(){})};
    }else{var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)}
  },'image/png');
}

/* ---------- dogodki ---------- */
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,id=b.dataset.id,x=DB[id];
  if(a==='go'){view=id;render();scrollTo(0,0);return}
  if(a==='habit'){toggleHabit(id,ymd())}
  else if(a==='task'){x.done=!x.done;put(x)}
  else if(a==='del'){del(id)}
  else if(a==='habits'){habitsDlg();return}
  else if(a==='habit-del'){del(id);habitsDlg()}
  else if(a==='open'){openItem(id);return}
  else if(a==='close'){dlg.close()}
  else if(a==='new'){var n={id:newId(id),t:id,title:id==='goal'?'Nov cilj':'Nov projekt',desc:'',steps:[],log:[],art:'noc',status:'aktivno',o:Date.now()};put(n);render();openItem(n.id);return}
  else if(a==='step'||a==='step-del'){var i=+b.dataset.i;if(a==='step'){x.steps[i].d=!x.steps[i].d;if(x.steps[i].d)toast('Korak višje.')}else x.steps.splice(i,1);put(x);openItem(id)}
  else if(a==='remove'){if(!confirm('Res izbrišem?'))return;del(id);dlg.close()}
  else if(a==='month'){if(id==='0'){calM=new Date();calSel=ymd()}else calM=new Date(calM.getFullYear(),calM.getMonth()+ +id,1)}
  else if(a==='day'){calSel=id}
  else if(a==='print'){print();return}
  else if(a==='pin-new'){pinDlg();return}
  else if(a==='pin'){pinDlg(id);return}
  else if(a==='poster'){poster(id).catch(function(err){console.warn(err);toast('Izvoz ni uspel')});return}
  else if(a==='sync'){sync();return}
  else if(a==='export'){var blob=new Blob([JSON.stringify(DB)],{type:'application/json'}),l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download='vrh-'+ymd()+'.json';l.click();return}
  else if(a==='logout'){if(!confirm('Odjava iz te naprave? Za vrnitev rabiš svojo kodo.'))return;['vrh-db','vrh-sess','vrh-dirty','vrh-up'].forEach(function(k){localStorage.removeItem(k)});indexedDB.deleteDatabase('vrh');location.reload();return}
  render();
});
document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.matches('.pcard')){e.preventDefault();openItem(e.target.dataset.id)}});
document.addEventListener('submit',async function(e){
  var f=e.target,k=f.dataset.f;if(!k)return;e.preventDefault();
  if(k==='pin'){
    var old=f.dataset.id?DB[f.dataset.id]:null,v=old?Object.assign({},old):{id:newId('pin'),t:'pin',art:'noc',o:Date.now()};
    v.title=f.title.value.trim();if(f.art.value){v.art=f.art.value;delete v.photo}
    var file=f.file.files[0];
    if(file){try{var data=await shrink(file,1100),pid=newId('ph');await idb('readwrite',function(s){return s.put(data,pid)});v.photo=pid}catch(err){toast('Te slike ne morem odpreti');return}}
    put(v);dlg.close();render();return;
  }
  var val=f.v.value.trim();if(!val)return;var x=DB[f.dataset.id];
  if(k==='task')put({id:newId('task'),t:'task',title:val,day:f.dataset.day,o:Date.now()});
  else if(k==='habit'){put({id:newId('habit'),t:'habit',title:val,o:Date.now()});habitsDlg()}
  else if(k==='step'){(x.steps=x.steps||[]).push({x:val});put(x);openItem(x.id)}
  else if(k==='log'){(x.log=x.log||[]).unshift({x:val,day:ymd()});put(x);openItem(x.id)}
  else if(k==='name'){put({id:'me',t:'me',name:val});toast('Shranjeno')}
  render();
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.id==='tod'){localStorage.setItem('vrh-tod',t.value);return}
  if(t.id==='imp'){var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);merge(d);persist();render();toast('Uvoženo')}catch(err){toast('Napačna datoteka')}};r.readAsText(t.files[0]);return}
  if(t.dataset.k&&dlg.open){var id=$('[data-a=remove]',dlg).dataset.id,x=DB[id];x[t.dataset.k]=t.value;put(x);render()}
});
dlg.addEventListener('close',render);

/* ---------- prijava ---------- */
function lockScreen(){
  var el=$('#lock');el.hidden=false;$('#app').hidden=true;
  el.innerHTML='<div class="bg art">'+ART.tile('vrh')+'</div><form class="glass"><h1>Vrh 2027</h1><p class="mut" style="margin:8px 0 16px">Vpiši svojo kodo. Z njo so tvoji podatki šifrirani.</p><input id="code" autocomplete="current-password" autocapitalize="none" spellcheck="false" placeholder="tvoja koda" required><button class="btn" style="width:100%;margin-top:12px">Odpri</button></form>';
  $('form',el).onsubmit=async function(e){
    e.preventDefault();var code=$('#code').value;if(normCode(code).length<12){toast('Koda mora imeti vsaj 12 znakov');return}
    var btn=$('button',el);btn.disabled=true;btn.textContent='Odpiram …';
    try{
      sess=await derive(code);await loadKey();
      var remote=null,offline=false;try{remote=await getRow(sess.id)}catch(err){offline=true}
      var start=null;
      if(remote)start=await unseal(remote);
      else{try{start=await unseal(window.SEED)}catch(err){
        if(offline){toast('Ni povezave. Poskusi znova.');throw err}
        if(!confirm('Za to kodo še ni podatkov. Začnem prazno?'))throw err;start={}}}
      DB=start;if(!DB.me)DB.me={id:'me',t:'me',name:'Vid',u:1};
      lsS('vrh-db',DB);lsS('vrh-sess',sess);el.hidden=true;$('#app').hidden=false;render();sync();
    }catch(err){console.warn(err);sess=null;btn.disabled=false;btn.textContent='Odpri'}
  };
}
async function boot(){
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  sess=lsG('vrh-sess');
  if(!sess){lockScreen();return}
  await loadKey();DB=lsG('vrh-db')||{};$('#app').hidden=false;render();sync();
}
document.addEventListener('visibilitychange',function(){if(!sess)return;if(document.visibilityState==='visible'){render();sync()}else if(lsG('vrh-dirty'))sync()});
addEventListener('online',function(){sync()});
boot();
})();
