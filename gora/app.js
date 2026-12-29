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
  var bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode('gora-2027-v2'),iterations:310000,hash:'SHA-256'},base,384));
  return {k:b64(bits.slice(0,32)),id:'g27.'+Array.from(bits.slice(32)).map(function(b){return b.toString(16).padStart(2,'0')}).join('')};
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
function persist(){lsS('g27-db',DB);lsS('g27-dirty',1);schedule()}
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
    if(await upgrade())changed=true;
    var need=Object.keys(DB).some(function(k){return !rdb[k]||DB[k].u>rdb[k].u});
    if(need) await putRow(sess.id,await seal(DB));
    lsS('g27-db',DB);lsS('g27-dirty',0);
    await syncPhotos();syncApps();
    setSync('Usklajeno '+new Date().toLocaleTimeString('sl',{hour:'2-digit',minute:'2-digit'}));
    if(changed&&!$('#dlg').open&&!(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName)))render();
  }catch(e){console.warn('sync',e);setSync('Brez povezave. Shranjeno na tej napravi.');clearTimeout(timer);timer=setTimeout(sync,20000)}
  busy=false; if(again){again=false;schedule()}
}
/* novejši začetni podatki: zamenjajo samo vnose, ki jih Vid še ni spremenil, pri ostalih dopolnijo prazno */
async function upgrade(){
  var have=(DB.sv&&DB.sv.v)||1,S;if(have>=3||!window.SEED)return false;
  try{S=await unseal(window.SEED)}catch(e){return false}
  if(!S.sv||S.sv.v<=have)return false;
  Object.keys(S).forEach(function(id){
    var a=DB[id],b=S[id],must=S.sv.force[id];if(!a||a.u<b.u&&a.u<=2||id==='sv'){DB[id]=b;return}
    if(a.del)return;
    /* cilj, ki ga je Vid sam zamenjal: novo ime in številka, vpisano ostane */
    if(must){must.forEach(function(k){a[k]=b[k]});if(b.num)a.num=Object.assign({},b.num,{cur:(a.num&&a.num.cur)||0});a.u=Date.now();return}
    if(b.t!=='goal'||have>=2||a.u<=b.u)return;
    ['due','when','desc','links'].forEach(function(k){if(!a[k]&&b[k])a[k]=b[k]});
    if(!(a.steps||[]).some(function(i){return i.d||S.sv.old.indexOf(i.x)<0}))a.steps=b.steps;
    a.u=Date.now();
  });
  return true;
}
/* slike: vsaka v svoji šifrirani vrstici, lokalno v IndexedDB */
var idbP=null, urls={};
function idb(mode,fn){
  idbP=idbP||new Promise(function(res,rej){var q=indexedDB.open('g27',1);q.onupgradeneeded=function(){q.result.createObjectStore('p')};q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}});
  return idbP.then(function(db){return new Promise(function(res,rej){var t=db.transaction('p',mode),q=fn(t.objectStore('p'));t.oncomplete=function(){res(q.result)};t.onerror=function(){rej(t.error)}})});
}
async function syncPhotos(){
  var up=lsG('g27-up')||{}, got=false;
  for(var v of all('pin')){
    if(!v.photo)continue;
    var local=await idb('readonly',function(s){return s.get(v.photo)});
    if(local){if(!up[v.photo]){await putRow(sess.id+'.i.'+v.photo,await seal(local));up[v.photo]=1;lsS('g27-up',up)}}
    else{var row=await getRow(sess.id+'.i.'+v.photo);if(row){var data=await unseal(row);await idb('readwrite',function(s){return s.put(data,v.photo)});up[v.photo]=1;lsS('g27-up',up);got=true}}
  }
  if(got)render();
}
async function photo(id){if(!urls[id])urls[id]=await idb('readonly',function(s){return s.get(id)});return urls[id]}
function shrink(file,max){
  return new Promise(function(res,rej){var img=new Image(),u=URL.createObjectURL(file);img.onload=function(){var s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.8))};img.onerror=rej;img.src=u});
}

/* ---------- Forma in Doma: samo branje ---------- */
var APPS=lsG('g27-apps')||{},DOMA={url:'https://adkpuzngncaonxaprezr.supabase.co',key:'sb_publishable_HY9JmRHbC2Mfz7P899rM2Q_Ju3N0hDZ'};
var FPLAN={1:'Zgornji A',2:'Spodnji A',3:'Kardio',4:'Zgornji B',5:'Nogomet',6:'Počitek',0:'Spodnji B'};
function best(ws,name,day,idx){var b=null;ws.forEach(function(w){
  var ids=w.ex?w.ex.filter(function(e){return e.name===name}).map(function(e){return e.id}):w.day===day?[idx]:[];
  ids.forEach(function(i){((w.sets||{})[i]||[]).forEach(function(q){if(q&&q.done&&+q.reps>0&&+q.kg>0&&(!b||+q.kg>b.kg))b={kg:+q.kg,reps:+q.reps,d:w.d}})})});return b}
async function readForma(){
  var rows=await (await api('forma?select=id,data&or=(id.eq.profile,id.like.w-*)')).json(),p={},ws=[];
  rows.forEach(function(r){if(r.id==='profile')p=r.data||{};else if(r.id.indexOf('w-')===0&&r.data)ws.push(r.data)});
  var days={};ws.forEach(function(w){days[w.d]=1});(p.activities||[]).forEach(function(a){days[a.d]=1});
  var kg=(p.weights||[]).filter(function(w){return w.kg}).sort(function(a,b){return a.d<b.d?-1:1}).pop();
  APPS.forma={days:days,lift:ws.map(function(w){return w.d}),kg:kg?{kg:+kg.kg,d:kg.d}:null,bench:best(ws,'Barbell Bench Press','ZgA','1'),squat:best(ws,'Barbell Back Squat','SpA','0')};
}
async function readDoma(){
  var get=function(q){return fetch(DOMA.url+'/rest/v1/items?select=id,data&'+q,{headers:{apikey:DOMA.key},cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})};
  var a=await Promise.all([get('kind=eq.project'),get('id=like.p:*')]),done={};
  a[1].forEach(function(r){if(r.data&&!r.data.deleted)done[r.id.slice(2)]=1});
  APPS.doma=a[0].filter(function(r){return r.data&&!r.data.deleted&&!r.data.shopRun&&!done[r.id]&&(!r.data.owner||r.data.owner==='Vid')}).map(function(r){return {t:String(r.data.title||''),due:r.data.due||'',mine:r.data.owner==='Vid'}}).sort(function(x,y){return (y.mine-x.mine)||((x.due||'9')<(y.due||'9')?-1:1)});
}
/* najboljša dvignjena teža iz Forme gre v cilj, nikoli navzdol */
function lift(id,b){
  var g=DB[id];if(!b||!g||g.del||!g.num||b.kg<=(g.num.cur||0)||(g.log||[]).some(function(l){return l.f===b.d+'/'+b.kg}))return false;
  var n=g.num,en={day:b.d,v:b.kg,p:n.cur,x:fmt(b.kg)+' kg × '+b.reps+', iz Forme',f:b.d+'/'+b.kg};
  if(n.start==null){n.start=b.kg;en.s=1}n.cur=b.kg;(g.log=g.log||[]).unshift(en);put(g);return true;
}
async function syncApps(){
  if(APPS.t&&Date.now()-APPS.t<6e4)return;APPS.t=Date.now();var was=JSON.stringify([APPS.forma,APPS.doma]);
  await Promise.all([readForma().catch(function(e){console.info('Forma ni dosegljiva',e.message)}),readDoma().catch(function(e){console.info('Doma ni dosegljiva',e.message)})]);
  lsS('g27-apps',APPS);
  var ch=false;if(APPS.forma){ch=lift('g-bench',APPS.forma.bench);ch=lift('g-squat',APPS.forma.squat)||ch}
  if((ch||JSON.stringify([APPS.forma,APPS.doma])!==was)&&!dlg.open&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName))render();
}

/* ---------- napredek ---------- */
var BASE=1015,KRED=2515,TOP=2864; /* Aljažev dom v Vratih, Kredarica, Triglav */
function clamp(n){return Math.max(0,Math.min(1,n))}
function prog(x){
  if(x.done)return 1;
  var n=x.num;
  if(n){if(n.cur==null)return 0;if(n.cur>=n.target)return 1;var s=n.mode==='max'?(n.start||0):0;return clamp((n.cur-s)/(n.target-s||1))}
  var a=x.steps||[];return a.length?a.filter(function(i){return i.d}).length/a.length:0;
}
/* korak s številko (at) se odkljuka sam, ko je številka dosežena */
function isDone(g,s){return !!(s.d||(s.at&&g.num&&(g.num.cur||0)>=s.at))}
function nextStep(g){return (g.steps||[]).filter(function(i){return !isDone(g,i)}).sort(function(a,b){return (a.by||'9')<(b.by||'9')?-1:(a.by||'9')>(b.by||'9')?1:0})[0]}
/* koliko je to na teden ali mesec, če hočeš priti do roka */
function tempo(g){
  var n=g.num;if(!n||!g.due||prog(g)>=1)return '';var from=ymd()<'2027-01-01'?'2027-01-01':ymd(),w=(new Date(g.due)-new Date(from))/6048e5;if(w<=0)return '';
  if(n.cur==null)return n.mode==='max'?'Vpiši, koliko zmoreš zdaj, pa ti izračunam tempo.':'';
  var left=n.target-n.cur;
  if(n.unit==='€')return 'Do roka je to okoli '+fmt(Math.ceil(left/Math.max(1,w/4.35)/10)*10)+' € na mesec.';
  if(n.mode==='sum')return 'Do roka je to '+fmt(Math.ceil(left/w*10)/10)+' '+n.unit+' na teden.';
  if(n.unit==='kg'){var k=w/(left/2.5);return 'Manjka '+fmt(left)+' kg, to je 2,5 kg več na '+(k<1.5?'teden. To je zelo hitro, rok raje prestavi.':Math.floor(k)+' '+pl(Math.floor(k),['teden','tedna','tedne','tednov'])+'.')}
  return 'Manjka '+fmt(left)+' '+n.unit+'.';
}
function overall(){var a=all('goal');return a.length?a.reduce(function(s,x){return s+prog(x)},0)/a.length:0}
function checked(h,day){var c=DB['c-'+h+'-'+day];if(c)return !c.del;return h==='h-trening'&&!!(APPS.forma&&APPS.forma.days[day])}
function toggleHabit(h,day){var id='c-'+h+'-'+day;if(checked(h,day)){DB[id]={id:id,t:'check',del:1,u:Date.now()};persist()}else put({id:id,t:'check',h:h,day:day})}
function dayDone(day){return all('habit').filter(function(h){return checked(h.id,day)}).length}
function streak(){var d=new Date(),n=0;if(!dayDone(ymd(d)))d=addD(d,-1);while(dayDone(ymd(d))){n++;d=addD(d,-1)}return n}
function fmt(n){if(n==null)return '';var p=String(Math.round(n*10)/10).split('.');if(p[0].replace('-','').length>4)p[0]=p[0].replace(/\B(?=(\d{3})+$)/g,'.');return p.join(',')}
function val(s){s=String(s).trim().replace(/\s/g,'');if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'');var n=parseFloat(s.replace(',','.'));return isFinite(n)?n:null}
function daysTo(d){return Math.round((new Date(d+'T12:00')-new Date(ymd()+'T12:00'))/864e5)}
function pl(n,a){var m=Math.abs(n)%100;return m===1?a[0]:m===2?a[1]:m===3||m===4?a[2]:a[3]}
function dni(n){return n+' '+pl(n,['dan','dneva','dni','dni'])}
function dat(d){return (+d.slice(8))+'. '+(+d.slice(5,7))+'.'}
var COL=['#f2a51f','#e2506b','#2f7fd6','#2f9e6b','#8a5cd0','#13a0a8','#e8703a'];
function col(h,i){return h.c||COL[i%COL.length]}

/* ---------- gora: pot je narisana po fotografiji ---------- */
var ROUTE={dan:'M730 680C645 655 555 635 560 595C566 562 690 570 705 525C715 485 590 490 585 450C583 422 692 430 685 395C680 370 658 358 664 338',
           noc:'M660 680C745 672 850 665 835 630C820 595 650 615 655 570C660 530 805 550 800 505C795 468 690 490 700 445C706 418 735 405 750 385'};
var mode='dan';
/* sončni vzhod in zahod v Sloveniji po mesecih, po uri na steni */
var RISE=[7.6,7.1,6.3,6.3,5.4,5.1,5.4,6,6.7,7.3,7,7.6],SET=[16.6,17.4,18.1,19.8,20.5,20.9,20.8,20.1,19.1,18.1,16.5,16.3];
function pickMode(){var m=lsG('g27-mode'),d=new Date(),h=d.getHours()+d.getMinutes()/60,k=d.getMonth();return m||(h>=RISE[k]&&h<SET[k]?'dan':'noc')}
setInterval(function(){if(sess&&pickMode()!==mode&&!dlg.open&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){applyMode();render()}},60000);
function applyMode(){mode=pickMode();document.documentElement.dataset.mode=mode;$('meta[name=theme-color]').content=mode==='dan'?'#4d7fae':'#141b3d';
  var w=Math.min(2400,Math.max(1400,innerWidth*(devicePixelRatio||1))),im=$('#sc-'+mode);if(!im.src)im.src=ART.url(mode,Math.round(w/400)*400);
  $('#route .all').setAttribute('d',ROUTE[mode]);$('#route .did').setAttribute('d',ROUTE[mode]);place()}
function place(){
  var p=$('#route .did'),L=p.getTotalLength(),f=sess?overall():0;p.style.strokeDasharray=(L*f)+' '+L;
  var q=p.getPointAtLength(L*f),here=$('#here');
  document.querySelectorAll('#route circle').forEach(function(c){c.setAttribute('cx',q.x);c.setAttribute('cy',q.y)});
  if(!sess){here.textContent='';return}
  var m=Math.round(BASE+f*(TOP-BASE)),t=$('#route').getScreenCTM(),x=q.x*t.a+t.e,y=q.y*t.d+t.f;
  var goal=m<KRED?fmt(KRED-m)+' m do Kredarice':m<TOP?fmt(TOP-m)+' m do vrha':'na vrhu Triglava';
  here.innerHTML='<b>'+fmt(m)+' m</b><span>'+goal+'</span>';
  var w=here.offsetWidth;here.style.left=Math.max(10,Math.min(innerWidth-w-10,x-w/2))+'px';here.style.top=(y+20*Math.max(.7,t.d))+'px';
}
addEventListener('resize',function(){clearTimeout(place.t);place.t=setTimeout(function(){place();if(view==='board')fitBoard()},80)});

/* ---------- pogledi ---------- */
var view='danes',calM=new Date(),calSel=ymd();
var ICON={danes:'<path d="M2.5 19.5L9 8l4 6.5 2.5-3.5 6 8.5z"/>',cilji:'<path d="M6 21V4M6 4h11l-2.4 4L17 12H6"/>',koledar:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',board:'<rect x="3.5" y="3.5" width="8" height="10" rx="1"/><rect x="13.5" y="3.5" width="7" height="6" rx="1"/><rect x="3.5" y="15.5" width="8" height="5" rx="1"/><rect x="13.5" y="11.5" width="7" height="9" rx="1"/>',vec:'<path d="M4 7h16M4 12h16M4 17h10"/>',dan:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',noc:'<path d="M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z"/>'};
var TABS=[['danes','Danes'],['cilji','Cilji'],['koledar','Koledar'],['board','Vision board'],['vec','Več']];
function svg(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[k]+'</svg>'}
function bar(p,c){return '<span class="bar"><i style="width:'+Math.round(p*100)+'%'+(c?';background:'+c:'')+'"></i></span>'}
function taskRow(t,late){return '<div class="task"><button class="chk'+(t.done?' on':'')+'" data-a="task" data-id="'+t.id+'" aria-label="Opravljeno" aria-pressed="'+!!t.done+'"></button><div class="grow'+(t.done?' done':'')+'">'+esc(t.title)+(late&&t.day<ymd()?' <small>od '+dat(t.day)+'</small>':'')+'</div><button class="x" data-a="del" data-id="'+t.id+'" aria-label="Izbriši">×</button></div>'}
function addForm(kind,ph,extra,btn){return '<form class="add" data-f="'+kind+'" '+(extra||'')+'><input name="v" aria-label="'+ph+'" placeholder="'+ph+'" autocomplete="off" required><button class="btn">'+(btn||'Dodaj')+'</button></form>'}
function stk(k,c){return k?'<i class="stick"'+(c?' style="color:'+c+'"':'')+'>'+STK.svg(k)+'</i>':''}
function goalPic(g,w){var p=all('pin').find(function(v){return v.g===g.id&&v.photo});return p?'<img alt="" data-photo="'+p.photo+'">':ART.img(g.art,w)}

var V={};
V.danes=function(){
  var now=new Date(),today=ymd(),h=now.getHours(),to27=daysTo('2027-01-01');
  var hello=h<5?'Lahko noč':h<10?'Dobro jutro':h<18?'Živjo':'Dober večer';
  var mon=addD(now,-((now.getDay()+6)%7)),week=[0,1,2,3,4,5,6].map(function(i){return ymd(addD(mon,i))});
  var tasks=all('task').filter(function(t){return t.day===today||(t.day<today&&!t.done)}),st=streak();
  var goals=all('goal'),sav=goals.find(function(g){return g.num&&g.num.unit==='€'});
  var due=goals.filter(function(g){return prog(g)<1}).map(function(g){return {g:g,s:nextStep(g)}}).filter(function(q){return q.s&&q.s.by}).sort(function(a,b){return a.s.by<b.s.by?-1:a.s.by>b.s.by?1:0}).slice(0,3);
  var body=goals.filter(function(g){return g.num&&g!==sav});
  var s='<div class="home"><div class="hi"><h1>'+hello+', '+esc((DB.me&&DB.me.name)||'Vid')+'</h1><p>'+DNI[now.getDay()][0].toUpperCase()+DNI[now.getDay()].slice(1)+', '+now.getDate()+'. '+MES[now.getMonth()]+(to27>0?', še '+dni(to27)+' do 2027':'')+'</p></div>';
  s+='<div class="side l"><section class="glass"><div class="head"><h2>Navade</h2><button class="link" data-a="habits">Uredi</button></div><div class="hab"><span></span>'+['P','T','S','Č','P','S','N'].map(function(d,i){return '<span class="dn'+(week[i]===today?' now':'')+'">'+d+'</span>'}).join('')+
    all('habit').map(function(hb,i){return '<b>'+(hb.ic?stk(hb.ic,col(hb,i)):'<i class="stick dot" style="background:'+col(hb,i)+'"></i>')+'<span>'+esc(hb.title)+'</span></b>'+week.map(function(d,j){var on=checked(hb.id,d);return '<button data-a="habit" data-id="'+hb.id+'" data-day="'+d+'" class="sq'+(on?' on':'')+(d===today?' now':'')+'" style="--c:'+col(hb,i)+'" aria-pressed="'+on+'" aria-label="'+esc(hb.title)+', '+DNI[(j+1)%7]+'"'+(d>today?' disabled':'')+'></button>'}).join('')}).join('')+'</div>'+
    (st>1?'<p class="note">'+dni(st)+' zapored imaš vsaj eno navado.</p>':'')+'</section>';
  s+='<section class="glass"><h2>Danes naredim</h2>'+tasks.map(function(t){return taskRow(t,1)}).join('')+addForm('task','Kaj boš naredil?','data-day="'+today+'"')+'</section>';
  if(body.length)s+='<section class="glass"><h2>Telo</h2>'+body.map(function(g,i){var n=g.num;return '<button class="meas" data-a="open" data-id="'+g.id+'">'+stk(g.ic||'zastava',COL[(i+1)%COL.length])+'<span class="grow"><span class="mt"><b>'+esc(g.title)+'</b><em>'+(n.cur==null?'vpiši':fmt(n.cur)+' od '+fmt(n.target)+' '+esc(n.unit))+'</em></span>'+bar(prog(g),COL[(i+1)%COL.length])+'</span></button>'}).join('')+'</section>';
  s+=appsCard(week,now)+'</div><div class="side r">';
  if(sav){var full=clamp((sav.num.cur||0)/sav.num.target)*10;
    s+='<section class="glass save"><button class="plain" data-a="open" data-id="'+sav.id+'"><h2>'+esc(sav.title)+'</h2><p class="sum"><b>'+fmt(sav.num.cur||0)+' €</b> od '+fmt(sav.num.target)+' €</p><span class="notes" role="img" aria-label="'+Math.round(full*10)+' odstotkov">'+[0,1,2,3,4,5,6,7,8,9].map(function(i){return '<i><u style="width:'+clamp(full-i)*100+'%"></u></i>'}).join('')+'</span></button>'+addForm('num','Znesek v €','data-id="'+sav.id+'" inputmode="decimal"','Prihrani')+'</section>'}
  if(due.length)s+='<section class="glass"><h2>Najprej na vrsti</h2>'+due.map(function(q){var n=daysTo(q.s.by);return '<button class="due" data-a="open" data-id="'+q.g.id+'">'+goalPic(q.g,240)+'<span class="grow"><b>'+esc(q.s.x)+'</b><small>'+esc(q.g.title)+'</small></span><span class="cnt'+(n<0?' late':'')+'"><b>'+Math.abs(n)+'</b><small>'+pl(n,['dan','dneva','dni','dni'])+(n<0?' čez':'')+'</small></span></button>'}).join('')+'</section>';
  return s+'</div></div>';
};
function appRow(ic,name,txt,url){return '<a class="app" href="'+url+'" target="_blank" rel="noopener">'+stk(ic)+'<span class="grow"><b>'+name+'</b><small>'+esc(txt)+'</small></span><i class="go" aria-hidden="true">›</i></a>'}
function appsCard(week,now){
  var f=APPS.forma,d=APPS.doma,n=f?f.lift.filter(function(x){return week.indexOf(x)>=0}).length:0;
  return '<section class="glass"><h2>Moje aplikacije</h2>'+
   appRow('utez','Forma','Danes: '+FPLAN[now.getDay()]+(f?'. Ta teden '+n+' od 4'+(f.kg?', '+fmt(f.kg.kg)+'\u00a0kg':''):''),'../')+
   appRow('hisa','Doma',d?(d.length?d.slice(0,2).map(function(p){return p.t}).join(', ')+(d.length>2?' in še '+(d.length-2):''):'Ni odprtih projektov'):'Opravila in projekti','https://vidrupnik.github.io/doma/')+'</section>';
}
var GROUPS=[['cilj','Veliki cilji'],['telo','Telo'],['pot','Potovanja']];
function sub(g){var q=prog(g)<1&&nextStep(g);return q?q.x:''}
function state(g){var n=g.num;if(prog(g)>=1)return 'Doseženo';if(n)return n.cur==null?'Cilj '+fmt(n.target)+' '+n.unit:fmt(n.cur)+' od '+fmt(n.target)+' '+n.unit;var a=g.steps||[],d=a.filter(function(i){return i.d}).length;return a.length?d+' od '+a.length+' '+pl(a.length,['koraka','korakov','korakov','korakov']):''}
V.cilji=function(){
  return '<div class="page-h"><h1>Cilji</h1><button class="btn" data-a="new">Nov cilj</button></div>'+GROUPS.map(function(gr){
    var a=all('goal').filter(function(g){return (g.gr||'cilj')===gr[0]});if(!a.length)return '';
    return '<h2 class="gr">'+gr[1]+'</h2><div class="cards">'+a.map(function(g){return '<button class="gc" data-a="open" data-id="'+g.id+'">'+goalPic(g,700)+'<span class="cap"><b>'+esc(g.title)+'</b><span class="nx">'+esc(sub(g))+'</span><small><span>'+esc(state(g))+'</span><span>'+(g.due?'do '+dat(g.due):esc(g.when||''))+'</span></small>'+bar(prog(g),g.c)+'</span></button>'}).join('')+'</div>'}).join('');
};
function stepsOn(k){var o=[];all('goal').forEach(function(g){(g.steps||[]).forEach(function(s,i){if(s.by===k)o.push({g:g,s:s,i:i})})});return o}
function stepRow(g,i,inCal){var s=g.steps[i],d=isDone(g,s),late=!d&&s.by&&s.by<ymd();
  return '<div class="task"><button class="chk'+(d?' on':'')+'" data-a="step" data-id="'+g.id+'" data-i="'+i+'"'+(inCal?' data-cal="1"':'')+' aria-label="Opravljeno" aria-pressed="'+d+'"></button><button class="grow stp'+(d?' done':'')+'" data-a="'+(inCal?'open':'step-edit')+'" data-id="'+g.id+'" data-i="'+i+'">'+esc(s.x)+(inCal?'<small>'+esc(g.title)+'</small>':'')+'</button>'+(s.by&&!inCal?'<small class="by'+(late?' late':'')+'">'+dat(s.by)+'</small>':'')+'</div>'}
V.koledar=function(){
  var y=calM.getFullYear(),m=calM.getMonth(),lead=(new Date(y,m,1).getDay()+6)%7,start=addD(new Date(y,m,1),-lead),cells='';
  var weeks=Math.ceil((lead+new Date(y,m+1,0).getDate())/7),tasks=all('task'),goals=all('goal'),habits=all('habit');
  for(var i=0;i<weeks*7;i++){var d=addD(start,i),k=ymd(d),t=tasks.filter(function(x){return x.day===k}),g=goals.filter(function(x){return x.due===k}),st=stepsOn(k).filter(function(q){return q.g.due!==k});
    cells+='<button class="day'+(d.getMonth()!==m?' off':'')+(k===ymd()?' today':'')+(k===calSel?' sel':'')+'" data-a="day" data-id="'+k+'" aria-label="'+d.getDate()+'. '+MES[d.getMonth()]+'"><b>'+d.getDate()+'</b>'+g.map(function(x){return '<em class="rok">'+esc(x.title)+'</em>'}).join('')+st.slice(0,2).map(function(q){return '<em class="kor'+(isDone(q.g,q.s)?' done':'')+'" style="--c:'+(q.g.c||COL[0])+'">'+esc(q.s.x)+'</em>'}).join('')+t.slice(0,3).map(function(x){return '<em'+(x.done?' class="done"':'')+'>'+esc(x.title)+'</em>'}).join('')+(st.length>2?'<em class="vec">še '+(st.length-2)+'</em>':'')+'<span class="hd">'+habits.map(function(h,j){return checked(h.id,k)?'<i style="background:'+col(h,j)+'"></i>':''}).join('')+'</span></button>'}
  var sel=tasks.filter(function(x){return x.day===calSel}),sd=new Date(calSel+'T12:00'),gs=goals.filter(function(x){return x.due===calSel});
  return '<div class="page-h"><h1>'+MES[m][0].toUpperCase()+MES[m].slice(1)+' '+y+'</h1><div class="row noprint"><button class="ghost" data-a="month" data-id="-1" aria-label="Prejšnji mesec">‹</button><button class="ghost" data-a="month" data-id="0">Danes</button><button class="ghost" data-a="month" data-id="1" aria-label="Naslednji mesec">›</button><button class="ghost wide" data-a="print">Natisni</button></div></div>'+
  '<div class="calwrap"><section class="glass cal">'+['Pon','Tor','Sre','Čet','Pet','Sob','Ned'].map(function(x){return '<div class="dn">'+x+'</div>'}).join('')+cells+'</section>'+
  '<section class="glass noprint"><h2>'+DNI[sd.getDay()][0].toUpperCase()+DNI[sd.getDay()].slice(1)+', '+sd.getDate()+'. '+MES[sd.getMonth()]+'</h2>'+gs.map(function(g){return '<button class="due" data-a="open" data-id="'+g.id+'">'+goalPic(g,240)+'<span class="grow"><b>'+esc(g.title)+'</b><small>Rok</small></span></button>'}).join('')+stepsOn(calSel).map(function(q){return stepRow(q.g,q.i,1)}).join('')+sel.map(function(t){return taskRow(t)}).join('')+addForm('task','Dodaj v ta dan','data-day="'+calSel+'"')+'</section></div>';
};

/* ---------- vision board na gori ---------- */
function collage(items,X,Y,W,H,gap){
  var out=[];
  (function cut(a,x,y,w,h){
    if(a.length===1){out.push({v:a[0],x:x,y:y,w:w,h:h});return}
    var tot=a.reduce(function(s,v){return s+(v.w||2)},0),acc=0,best=1,bd=1e9,bs=0;
    for(var i=1;i<a.length;i++){acc+=a[i-1].w||2;var d=Math.abs(acc/tot-.5);if(d<bd){bd=d;best=i;bs=acc}}
    var f=bs/tot,l=a.slice(0,best),r=a.slice(best);
    if(w>h*1.05){var p=(w-gap)*f;cut(l,x,y,p,h);cut(r,x+p+gap,y,w-p-gap,h)}
    else{var q=(h-gap)*f;cut(l,x,y,w,q);cut(r,x,y+q+gap,w,h-q-gap)}
  })(items,X,Y,W,H);
  return out;
}
/* mere in barve so iste na strani, plakatu in ozadjih */
var BG={rumena:'#d9a441',koralna:'#b9532b',modra:'#1d4569',zelena:'#1f5346',bela:'#e8dfcc'};
function inkOn(bg){return bg==='rumena'||bg==='bela'||!BG[bg]?'#14212c':'#ffffff'}
function hash(s){var h=7;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%9973;return h}
function dress(q,k){
  var v=q.v,m=Math.min(q.w,q.h),t=String(v.title||''),g=v.g&&DB[v.g]&&!DB[v.g].del?DB[v.g]:null,big=v.txt&&/^\d{4}$/.test(t),R=Math.min(m*.42,96*k),r=Math.min(m*.16,20*k),o=hash(v.id)%3;
  q.big=big;q.g=g;q.pad=Math.max(11*k,Math.min(20*k,m*.085));
  /* ena vrh oglov je bolj zaokrožen, levo spodaj je vedno prostor za napis */
  q.r=[o===0?R:r,o===1?R:r,o===2?R:r,r];
  if(big)q.fs=Math.min(q.w/(t.length*.6),q.h*.95);
  else if(v.txt)q.fs=Math.min((q.w-2*q.pad)/(Math.max(4,t.length)*.6),q.h*.36,84*k);
  else q.fs=Math.max(14*k,Math.min(22*k,q.w*.078,(q.w-2*q.pad)/(Math.max(4,t.length)*.56)));
  q.ss=Math.max(12*k,Math.min(14.5*k,q.fs*.68));q.st=g&&q.h>92*k?line(g):'';
  if(q.st.length*q.ss*.54>q.w-2*q.pad)q.st='';
  q.p=g?prog(g):0;return q;
}
function line(g){var n=g.num;if(prog(g)>=1)return 'doseženo';if(n)return n.cur==null?(g.due?'do '+dat(g.due):''):fmt(n.cur)+' od '+fmt(n.target)+' '+n.unit;return g.due?'do '+dat(g.due):g.when||''}
V.board=function(){
  return '<div class="page-h"><h1>Vision board</h1><div class="row wrap noprint"><button class="btn" data-a="pin-new">Dodaj</button><button class="ghost" data-a="save">Shrani kot sliko</button></div></div><div id="board"></div>';
};
function fitBoard(){
  var el=$('#board'),a=all('pin');if(!el)return;if(!a.length){el.innerHTML='<p class="glass">Tabla je prazna. Pritisni Dodaj in izberi prvo sliko.</p>';el.style.height='auto';return}
  var W=el.clientWidth,ph=W<620,k=ph?.86:1,tot=a.reduce(function(s,v){return s+(v.w||2)},0),H=Math.round(tot*(ph?W*.118:W*.0185));el.style.height=H+'px';
  el.innerHTML=collage(a,0,0,W,H,ph?9:14).map(function(q){dress(q,k);var v=q.v,ink=v.txt&&!q.big?inkOn(v.bg):'#fff',s='left:'+q.x+'px;top:'+q.y+'px;width:'+q.w+'px;height:'+q.h+'px;border-radius:'+q.r.map(function(n){return n.toFixed(1)+'px'}).join(' ')+';--cut:'+Math.max(0,q.r[2]*.45-q.pad*.3).toFixed(0)+'px;padding:'+q.pad+'px;font-size:'+q.fs.toFixed(1)+'px;color:'+ink,at=(q.g?'data-a="open" data-id="'+v.g+'"':'data-a="pin" data-id="'+v.id+'"')+' aria-label="'+esc(v.title||'Slika')+'"';
    if(q.big)return '<button class="pin big" '+at+' style="'+s+'"><b>'+esc(v.title)+'</b></button>';
    var cap='<span class="lab"><b>'+esc(v.title)+'</b>'+(q.st?'<small style="font-size:'+q.ss.toFixed(1)+'px">'+esc(q.st)+'</small>':'')+(q.p>0?'<i class="pr"><i style="width:'+Math.max(3,q.p*100)+'%"></i></i>':'')+'</span>';
    if(v.txt)return '<button class="pin txt" '+at+' style="'+s+';background:'+(BG[v.bg]||BG.bela)+' url(&quot;'+STK.topo(ink==='#ffffff'?'rgba(255,255,255,.2)':'rgba(20,33,44,.17)')+'&quot;) 50%/cover">'+(v.ic?'<i class="ic">'+STK.svg(v.ic)+'</i>':'')+cap+'</button>';
    return '<button class="pin" '+at+' style="'+s+'">'+(v.photo?'<img alt="" data-photo="'+v.photo+'">':ART.img(v.art,Math.min(1600,Math.ceil(q.w*2/300)*300)))+(v.title?cap:'')+'</button>'}).join('');
  photos();
}
V.vec=function(){
  var j1=new Date(2027,0,1),start=addD(j1,-((j1.getDay()+6)%7)),heat='',n=all('habit').length||1;
  for(var i=0;i<371;i++){var d=addD(start,i),k=ymd(d),f=dayDone(k)/n;heat+='<i title="'+dat(k)+'"'+(d.getFullYear()!==2027?' class="no"':f?' class="f" style="opacity:'+(.35+.65*f)+'"':'')+'></i>'}
  return '<div class="page-h"><h1>Več</h1></div><div class="more"><section class="glass wide"><h2>Leto 2027</h2><div class="heat">'+heat+'</div><p class="note">Vsak kvadratek je en dan. Več navad odkljukaš, močnejša je barva.</p></section>'+
  '<section class="glass"><h2>Videz</h2><div class="row wrap">'+[['','Po soncu'],['dan','Dan'],['noc','Noč']].map(function(o){return '<button class="ghost'+((lsG('g27-mode')||'')===o[0]?' on':'')+'" data-a="mode" data-id="'+o[0]+'">'+o[1]+'</button>'}).join('')+'</div><h2 class="gap">Tvoje ime</h2><form class="add" data-f="name"><input name="v" aria-label="Tvoje ime" value="'+esc((DB.me&&DB.me.name)||'')+'" required><button class="btn">Shrani</button></form></section>'+
  '<section class="glass"><h2>Podatki</h2><p class="sync note">'+esc(syncText)+'</p><div class="row wrap"><button class="ghost" data-a="sync">Uskladi zdaj</button><button class="ghost" data-a="export">Varnostna kopija</button><label class="ghost">Uvozi<input type="file" accept=".json" id="imp" hidden></label><button class="ghost danger" data-a="logout">Odjava</button></div></section>'+
  '<section class="glass"><h2>Na telefon in računalnik</h2><p>iPhone (Safari): Deli, nato Dodaj na začetni zaslon.</p><p>Windows (Edge ali Chrome): ikona za namestitev desno v naslovni vrstici.</p><p>Na vsaki napravi vpiši isto kodo.</p><p class="note">Fotografije: Unsplash.</p></section></div>';
};
function photos(){document.querySelectorAll('img[data-photo]').forEach(function(img){photo(img.dataset.photo).then(function(u){if(u)img.src=u})})}
function render(){
  var b=document.body;b.dataset.view=view;
  $('#nav').innerHTML='<b class="logo">2027</b><nav>'+TABS.map(function(t){return '<button data-a="go" data-id="'+t[0]+'"'+(view===t[0]?' class="on" aria-current="page"':'')+'>'+svg(t[0])+'<span>'+t[1]+'</span></button>'}).join('')+'</nav><button class="sun" data-a="mode" data-id="'+(mode==='dan'?'noc':'dan')+'" aria-label="'+(mode==='dan'?'Nočni videz':'Dnevni videz')+'">'+svg(mode==='dan'?'noc':'dan')+'</button>';
  $('#main').innerHTML=V[view]();if(view==='board')fitBoard();photos();place();
}

/* ---------- okna ---------- */
var dlg=$('#dlg');
function dhead(t){return '<div class="head"><h2>'+t+'</h2><button class="x" data-a="close" aria-label="Zapri">×</button></div>'}
function show(html){var y=dlg.open?dlg.scrollTop:0;dlg.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=y;photos()}
function picks(sel){return '<div class="picks">'+ART.kinds.map(function(k){return '<label title="'+ART.name(k)+'"><input type="radio" name="art" value="'+k+'"'+(k===sel?' checked':'')+'>'+ART.img(k,200,ART.name(k)).replace('<img','<img loading="lazy"')+'</label>'}).join('')+'</div>'}
function stkPicks(sel){return '<div class="picks stk"><label title="Brez"><input type="radio" name="ic" value=""'+(sel?'':' checked')+'><span>brez</span></label>'+STK.kinds.map(function(k){return '<label title="'+STK.name(k)+'"><input type="radio" name="ic" value="'+k+'"'+(k===sel?' checked':'')+'><span>'+STK.svg(k)+'</span></label>'}).join('')+'</div>'}
function openItem(id,ed){
  var x=DB[id];if(!x||x.del)return;var n=x.num,pn=all('pin').find(function(v){return v.g===id&&!v.txt});
  show('<div class="cover">'+goalPic(x,900)+'<button class="x" data-a="close" aria-label="Zapri">×</button></div>'+
  '<input class="title" data-k="title" aria-label="Ime cilja" value="'+esc(x.title)+'">'+
  (n?'<p class="sum"><b>'+(n.cur==null?'?':fmt(n.cur))+' '+esc(n.unit)+'</b> od '+fmt(n.target)+' '+esc(n.unit)+'</p>':'')+(n||(x.steps||[]).length?bar(prog(x)):'')+(tempo(x)?'<p class="note">'+esc(tempo(x))+'</p>':'')+(n?addForm('num',n.mode==='max'?(n.cur==null?'Koliko zmoreš zdaj?':'Nov najboljši rezultat'):'Dodaj '+n.unit,'data-id="'+id+'"',n.mode==='max'?'Vpiši':'Dodaj'):'')+
  (x.desc?'<p class="why">'+esc(x.desc)+'</p>':'')+
  ((x.links||[]).length?'<div class="row wrap links">'+x.links.map(function(l){return '<a class="ghost" href="'+esc(l[1])+'" target="_blank" rel="noopener">'+esc(l[0])+'</a>'}).join('')+'</div>':'')+
  '<h3>Pot do cilja</h3>'+(x.steps||[]).map(function(s,i){return i===ed?'<form class="sed" data-f="step-save" data-id="'+id+'" data-i="'+i+'"><input name="v" aria-label="Korak" value="'+esc(s.x)+'" required><div class="row"><input type="date" name="by" aria-label="Rok koraka" value="'+esc(s.by)+'"><button class="btn">Shrani</button><button type="button" class="ghost danger" data-a="step-del" data-id="'+id+'" data-i="'+i+'">Izbriši</button></div></form>':stepRow(x,i)}).join('')+addForm('step','Nov korak','data-id="'+id+'"')+
  '<h3>Dnevnik</h3>'+addForm('log','Kaj si naredil?','data-id="'+id+'"','Zapiši')+(x.log||[]).slice(0,30).map(function(l,i){return '<div class="task"><small>'+dat(l.day)+'</small><div class="grow">'+esc(l.x)+'</div>'+(l.v!=null&&i===0?'<button class="link" data-a="undo" data-id="'+id+'">Razveljavi</button>':'')+'</div>'}).join('')+
  '<h3>Podrobnosti</h3><div class="two"><label>Rok<input type="date" data-k="due" value="'+esc(x.due)+'"></label><label>Skupina<select data-k="gr">'+GROUPS.map(function(g){return '<option value="'+g[0]+'"'+(g[0]===(x.gr||'cilj')?' selected':'')+'>'+g[1]+'</option>'}).join('')+'</select></label>'+
  '<label>Meri se v številkah<input data-n="target" inputmode="decimal" placeholder="npr. 100" value="'+(n?fmt(n.target):'')+'"></label><label>Enota<input data-n="unit" placeholder="kg, km, €" value="'+esc(n&&n.unit)+'"></label></div><label>Opomba<textarea data-k="desc">'+esc(x.desc)+'</textarea></label><h3>Ikona</h3>'+stkPicks(x.ic)+'<h3>Slika</h3>'+picks(x.art)+
  '<div class="row foot">'+(pn?'<button class="ghost" data-a="pin" data-id="'+pn.id+'">Uredi na vision boardu</button>':'')+'<button class="ghost danger" data-a="remove" data-id="'+id+'">Izbriši cilj</button></div>');
  dlg.dataset.id=id;
}
function habitsDlg(){show(dhead('Navade')+all('habit').map(function(h,i){return '<div class="task"><input type="color" data-hc="'+h.id+'" aria-label="Barva" value="'+col(h,i)+'"><div class="grow">'+esc(h.title)+'</div><button class="x" data-a="habit-del" data-id="'+h.id+'" aria-label="Izbriši">×</button></div>'}).join('')+addForm('habit','Nova navada'))}
function near(w){w=w||2.5;return w<2?1.5:w<3?2.5:w<4.5?3.5:5}
function pinDlg(id){
  var v=id?DB[id]:{w:2.5,art:''},T=!!v.txt;delete dlg.dataset.id;
  show(dhead(id?(T?'Uredi napis':'Uredi sliko'):'Nova slika')+'<form data-f="pin" data-id="'+(id||'')+'"><div class="row kind"><label class="ghost"><input type="radio" name="kind" value="slika"'+(T?'':' checked')+'>Slika</label><label class="ghost"><input type="radio" name="kind" value="napis"'+(T?' checked':'')+'>Samo napis</label></div>'+
  '<label>Napis<input name="title" value="'+esc(v.title)+'" placeholder="lahko prazen"></label><label>Velikost<select name="w">'+[[1.5,'majhna'],[2.5,'srednja'],[3.5,'velika'],[5,'največja']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===near(v.w)?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
  '<div class="only-napis"><label>Barva<select name="bg">'+Object.keys(BG).map(function(o){return '<option value="'+o+'"'+(o===v.bg?' selected':'')+'>'+o+'</option>'}).join('')+'</select></label></div><h3>Ikona</h3>'+stkPicks(v.ic)+
  '<div class="only-slika"><label>Tvoja fotografija<input type="file" name="file" accept="image/*"></label><h3>Ali izberi pripravljeno</h3>'+picks(v.photo?'':v.art)+'</div>'+
  '<div class="row foot"><button class="btn">Shrani</button>'+(id?'<button type="button" class="ghost" data-a="move" data-id="'+id+'" data-i="-1">Prej</button><button type="button" class="ghost" data-a="move" data-id="'+id+'" data-i="1">Kasneje</button><button type="button" class="ghost danger" data-a="remove" data-id="'+id+'">Izbriši</button>':'')+'</div></form>');
}

/* ---------- plakat in ozadja ---------- */
async function load(src){var im=new Image();im.crossOrigin='anonymous';im.src=src;await im.decode();return im}
function cover(g,im,x,y,w,h,pos){var s=Math.max(w/im.width,h/im.height),sw=w/s,sh=h/s,p=(pos||'50% 50%').split(' ').map(function(n){return parseFloat(n)/100});g.drawImage(im,(im.width-sw)*p[0],(im.height-sh)*p[1],sw,sh,x,y,w,h)}
async function poster(kind){
  var S={a3:[3508,4961,3.6],phone:[1206,2622,2.9],pc:[2560,1440,1.55]}[kind],W=S[0],H=S[1],k=S[2],pins=all('pin');if(!pins.length){toast('Tabla je prazna');return}
  toast('Pripravljam sliko …');await Promise.all(['500','600','700','800'].map(function(w){return document.fonts.load(w+' 60px Geo','Vrhčšž 2027')}));
  var c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');
  cover(g,await load(ART.url(mode,2400)),0,0,W,H,ART.pos(mode));
  var px=W*(kind==='pc'?.025:.045),top=kind==='phone'?H*.3:px,bot=kind==='phone'?H*.08:kind==='pc'?H*.07:px;
  for(var q of collage(pins,px,top,W-2*px,H-top-bot,(kind==='phone'?10:14)*k)){
    dress(q,k*(kind==='phone'?.8:1));var v=q.v,ink=v.txt?inkOn(v.bg):'#ffffff',x=q.x+q.pad,y=q.y+q.h-q.pad;
    g.save();g.textBaseline='alphabetic';g.textAlign='left';
    if(q.big){g.textAlign='center';g.textBaseline='middle';g.font='800 '+q.fs+'px Geo, sans-serif';g.letterSpacing=(-q.fs*.055)+'px';g.shadowColor='rgba(8,18,30,.35)';g.shadowBlur=q.fs*.12;g.fillStyle='#fff';g.fillText(v.title,q.x+q.w/2,q.y+q.h*.53);g.restore();continue}
    g.shadowColor='rgba(8,18,30,.3)';g.shadowBlur=16*k;g.shadowOffsetY=5*k;g.fillStyle=v.txt?(BG[v.bg]||BG.bela):'#55636f';g.beginPath();g.roundRect(q.x,q.y,q.w,q.h,q.r);g.fill();g.shadowColor='transparent';
    g.beginPath();g.roundRect(q.x,q.y,q.w,q.h,q.r);g.clip();
    if(v.txt){cover(g,await load(STK.topo(ink==='#ffffff'?'rgba(255,255,255,.2)':'rgba(20,33,44,.17)')),q.x,q.y,q.w,q.h);if(v.ic)g.drawImage(await load(STK.src(v.ic,ink)),x,q.y+q.pad,q.h*.17,q.h*.17)}
    else{var src=v.photo?await photo(v.photo):ART.url(v.art,1600);if(src)cover(g,await load(src),q.x,q.y,q.w,q.h,v.photo?null:ART.pos(v.art));
      g.fillStyle='rgba(16,34,54,.1)';g.fillRect(q.x,q.y,q.w,q.h);var gr=g.createLinearGradient(0,q.y+q.h*.42,0,q.y+q.h);gr.addColorStop(0,'rgba(9,18,28,0)');gr.addColorStop(1,'rgba(9,18,28,.78)');if(v.title){g.fillStyle=gr;g.fillRect(q.x,q.y,q.w,q.h)}}
    if(v.title){g.fillStyle=ink;
      if(q.p>0&&kind!=='a3'){var bh=4*k,bw=q.w-2*q.pad-Math.max(0,q.r[2]*.45-q.pad*.3);g.globalAlpha=.32;g.beginPath();g.roundRect(x,y-bh,bw,bh,bh/2);g.fill();g.globalAlpha=1;g.beginPath();g.roundRect(x,y-bh,bw*Math.max(.03,q.p),bh,bh/2);g.fill();y-=bh+8*k}
      if(q.st&&(kind!=='a3'||!(q.g.num))){g.font='500 '+q.ss+'px Geo, sans-serif';g.globalAlpha=.88;g.fillText(q.st,x,y-q.ss*.22);g.globalAlpha=1;y-=q.ss*1.35}
      g.font=(v.txt?'700 ':'600 ')+q.fs+'px Geo, sans-serif';g.letterSpacing=(-q.fs*(v.txt?.035:.015))+'px';g.fillText(v.title,x,y-q.fs*.2)}
    g.restore();
  }
  var blob=await new Promise(function(r){c.toBlob(r,'image/jpeg',.92)}),f=new File([blob],'2027-'+kind+'.jpg',{type:'image/jpeg'});
  if(/iPhone|iPad|Android/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]})){show(dhead('Slika je pripravljena')+'<button class="btn" id="share">Shrani sliko</button>');$('#share').onclick=function(){navigator.share({files:[f]}).catch(function(){})}}
  else{var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},4000);toast('Slika je prenesena')}
}

/* ---------- dogodki ---------- */
document.addEventListener('click',function(e){
  if(e.target===dlg){dlg.close();return}
  var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,id=b.dataset.id,x=DB[id];
  if(a==='go'){view=id;render();scrollTo(0,0);return}
  if(a==='open'){openItem(id);return}
  if(a==='pin'||a==='pin-new'){pinDlg(id);return}
  if(a==='close'){dlg.close();return}
  if(a==='habits'){habitsDlg();return}
  if(a==='save'){show(dhead('Shrani kot sliko')+'<div class="stack"><button class="ghost" data-a="poster" data-id="phone">Ozadje za telefon</button><button class="ghost" data-a="poster" data-id="pc">Ozadje za računalnik</button><button class="ghost" data-a="poster" data-id="a3">Plakat A3 za tisk</button></div>');return}
  if(a==='print'){print();return}
  if(a==='sync'){sync();return}
  if(a==='mode'){if(id)lsS('g27-mode',id);else localStorage.removeItem('g27-mode');applyMode()}
  else if(a==='habit')toggleHabit(id,b.dataset.day);
  else if(a==='task'){x.done=!x.done;put(x)}
  else if(a==='del')del(id);
  else if(a==='habit-del'){if(!confirm('Izbrišem to navado?'))return;del(id);habitsDlg()}
  else if(a==='new'){var n={id:newId('goal'),t:'goal',title:'Nov cilj',gr:'cilj',steps:[],log:[],art:'pot',o:Date.now()};put(n);render();openItem(n.id);$('.title',dlg).select();return}
  else if(a==='step-edit'){openItem(id,+b.dataset.i);return}
  else if(a==='step'){var i=+b.dataset.i,q=x.steps[i];if(q.at&&!q.d&&isDone(x,q)){toast('Odkljukano po številki');return}q.d=!q.d;put(x);if(!b.dataset.cal)openItem(id)}
  else if(a==='step-del'){x.steps.splice(+b.dataset.i,1);put(x);openItem(id)}
  else if(a==='undo'){var l=x.log.shift();x.num.cur=l.p==null?null:l.p;if(l.p==null&&x.num.mode==='max'&&l.s)x.num.start=null;put(x);openItem(id)}
  else if(a==='move'){var list=all('pin'),k=list.findIndex(function(v){return v.id===id}),o=list[k+ +b.dataset.i];if(!o)return;list[k]=o;list[k+ +b.dataset.i]=x;list.forEach(function(v,j){if(v.o!==j+1){v.o=j+1;put(v)}})}
  else if(a==='remove'){if(!confirm('Res izbrišem?'))return;del(id);dlg.close();return}
  else if(a==='month'){if(id==='0'){calM=new Date();calSel=ymd()}else calM=new Date(calM.getFullYear(),calM.getMonth()+ +id,1)}
  else if(a==='day')calSel=id;
  else if(a==='poster'){b.disabled=true;poster(id).catch(function(err){console.warn(err);toast('Slike ni uspelo narediti. Preveri povezavo.')}).then(function(){b.disabled=false});return}
  else if(a==='export'){var blob=new Blob([JSON.stringify(DB)],{type:'application/json'}),q=document.createElement('a');q.href=URL.createObjectURL(blob);q.download='2027-'+ymd()+'.json';q.click();return}
  else if(a==='logout'){if(!confirm('Odjava s te naprave? Za vrnitev rabiš svojo kodo.'))return;['g27-db','g27-sess','g27-dirty','g27-up','g27-apps'].forEach(function(k){localStorage.removeItem(k)});indexedDB.deleteDatabase('g27');location.reload();return}
  render();
});
document.addEventListener('submit',async function(e){
  var f=e.target,k=f.dataset.f;if(!k)return;e.preventDefault();
  if(k==='pin'){
    var old=DB[f.dataset.id],v=old?Object.assign({},old):{id:newId('pin'),t:'pin',o:Date.now()},txt=f.kind.value==='napis',file=f.file.files[0],art=(new FormData(f)).get('art');
    v.title=f.title.value.trim();if(!old||+f.w.value!==near(old.w))v.w=+f.w.value;v.ic=(new FormData(f)).get('ic')||'';
    if(txt){if(!v.title){toast('Vpiši napis');return}v.txt=1;v.bg=f.bg.value}
    else{delete v.txt;if(art){v.art=art;delete v.photo}
      if(file){try{var data=await shrink(file,1400),pid=newId('ph');await idb('readwrite',function(s){return s.put(data,pid)});v.photo=pid}catch(err){toast('Te slike ne morem odpreti. Poskusi JPG ali PNG.');return}}
      if(!v.photo&&!v.art){toast('Izberi sliko');return}}
    put(v);dlg.close();return;
  }
  var t=f.v.value.trim();if(!t)return;var x=DB[f.dataset.id];
  if(k==='task')put({id:newId('task'),t:'task',title:t,day:f.dataset.day,o:Date.now()});
  else if(k==='habit'){var n=all('habit').length;put({id:newId('habit'),t:'habit',title:t,c:COL[n%COL.length],o:Date.now()});habitsDlg()}
  else if(k==='step'){(x.steps=x.steps||[]).push({x:t});put(x);openItem(x.id)}
  else if(k==='step-save'){var sp=x.steps[+f.dataset.i];sp.x=t;if(f.by.value)sp.by=f.by.value;else delete sp.by;put(x);openItem(x.id)}
  else if(k==='log'){(x.log=x.log||[]).unshift({x:t,day:ymd()});put(x);openItem(x.id)}
  else if(k==='num'){
    var w=val(t),m=x.num;if(w==null){toast('Vpiši številko');return}
    var en={day:ymd(),v:w,p:m.cur},was=prog(x);
    if(m.mode==='max'){if(m.cur==null&&m.start==null){m.start=w;en.s=1}m.cur=w;en.x=fmt(w)+' '+m.unit}else{m.cur=Math.round(((m.cur||0)+w)*100)/100;en.x=(w<0?'':'+')+fmt(w)+' '+m.unit}
    (x.log=x.log||[]).unshift(en);put(x);toast(prog(x)>=1&&was<1?'Cilj dosežen!':'Zapisano');if(dlg.open)openItem(x.id)}
  else if(k==='name'){put({id:'me',t:'me',name:t});toast('Shranjeno')}
  render();
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.id==='imp'){var r=new FileReader();r.onload=function(){try{merge(JSON.parse(r.result));persist();render();toast('Uvoženo')}catch(err){toast('To ni varnostna kopija te aplikacije')}};r.readAsText(t.files[0]);return}
  if(t.dataset.hc){var h=DB[t.dataset.hc];h.c=t.value;put(h);render();return}
  var x=DB[dlg.dataset.id];if(!dlg.open||t.closest('form')||!x||x.del)return;
  if(t.dataset.k){x[t.dataset.k]=t.value;put(x);render()}
  else if(t.dataset.n){var n=x.num||{unit:'',cur:0,mode:'sum'};if(t.dataset.n==='target'){var v=val(t.value);if(!v){delete x.num;put(x);openItem(x.id);render();return}n.target=v}else n.unit=t.value.trim();if(n.target){x.num=n;put(x);openItem(x.id);render()}}
  else if(t.name==='art'||t.name==='ic'){x[t.name]=t.value;put(x);openItem(x.id);render()}
});
dlg.addEventListener('close',function(){delete dlg.dataset.id;render()});

/* ---------- prijava ---------- */
async function enter(code){
  sess=await derive(code);await loadKey();
  var remote=null,off=false,start;try{remote=await getRow(sess.id)}catch(err){off=true}
  if(remote)start=await unseal(remote);
  else{try{start=await unseal(window.SEED)}catch(err){sess=null;throw new Error(off?'Ni povezave. Poskusi znova.':'Ta koda ni prava. Preveri, da je zapisana natanko tako, kot si jo dobil.')}}
  DB=start;lsS('g27-db',DB);lsS('g27-sess',sess);$('#lock').hidden=true;$('#app').hidden=false;render();sync();
}
function lockScreen(){
  var el=$('#lock');el.hidden=false;$('#app').hidden=true;document.body.dataset.view='lock';
  el.innerHTML='<form class="glass"><h1>2027</h1><label for="code">Tvoja koda</label><input id="code" autocomplete="current-password" autocapitalize="none" spellcheck="false" required><p id="err" role="alert"></p><button class="btn">Odpri</button></form>';
  $('form',el).onsubmit=async function(e){
    e.preventDefault();var btn=$('button',el);btn.disabled=true;btn.textContent='Odpiram …';$('#err').textContent='';
    try{await enter($('#code').value)}catch(err){console.warn(err);$('#err').textContent=err.message;btn.disabled=false;btn.textContent='Odpri'}
  };
}
async function boot(){
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  applyMode();sess=lsG('g27-sess');
  var h=location.hash.match(/koda=([^&]+)/);if(h)history.replaceState(null,'',location.pathname);
  if(!sess&&h){try{await enter(decodeURIComponent(h[1]));return}catch(err){console.warn(err)}}
  if(!sess){lockScreen();return}
  await loadKey();DB=lsG('g27-db')||{};$('#app').hidden=false;render();sync();
}
document.addEventListener('visibilitychange',function(){if(!sess)return;if(document.visibilityState==='visible'){applyMode();if(!dlg.open&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName))render();sync()}else if(lsG('g27-dirty'))sync()});
addEventListener('online',function(){sync()});
boot();
})();
