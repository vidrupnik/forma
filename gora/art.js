/* Vse ilustracije so narisane v kodi (SVG). Brez besedila, da se dajo izvoziti v PNG. */
(function(){
function rng(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
function ridge(r,pts,rough,depth){
  for(var d=0;d<depth;d++){var n=[pts[0]];for(var i=1;i<pts.length;i++){var a=pts[i-1],b=pts[i];n.push([(a[0]+b[0])/2,(a[1]+b[1])/2+(r()-.5)*rough],b)}pts=n;rough*=.54}
  return pts;
}
function path(p,h){return 'M'+p.map(function(q){return q[0].toFixed(1)+' '+q[1].toFixed(1)}).join('L')+'L'+p[p.length-1][0]+' '+h+'L'+p[0][0]+' '+h+'Z'}
var SKY={
 jutro:{s:['#1d2b4a','#6b5f7e','#d98c6a','#f5c98f'],m:['#8d7f9a','#5d5b7d','#3a4263','#222c46','#121a2b'],sun:'#ffe2b0',snow:'#ffd9c4',stars:.25},
 dan:{s:['#2f5d8c','#6d98bd','#a9c4d6','#e2e4dc'],m:['#8ea6bd','#607d99','#3f5d76','#263f52','#142532'],sun:'#fff6df',snow:'#f4f7f8',stars:0},
 vecer:{s:['#121a33','#3a3559','#a35456','#ee9a5a'],m:['#7a5873','#523f61','#33304e','#1f2139','#101425'],sun:'#ffc27a',snow:'#f7b7a0',stars:.4},
 noc:{s:['#05070f','#0b1124','#16213c','#2a3a58'],m:['#2b3a5a','#1f2b47','#162036','#0e1628','#080d1a'],sun:'#e8eefc',snow:'#9fb2d6',stars:1}
};
var uid=0;
function open(w,h,c,id){
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s'+id+'" x1="0" y1="0" x2="0" y2="1">'+
  c.map(function(x,i){return '<stop offset="'+(i/(c.length-1))+'" stop-color="'+x+'"/>'}).join('')+'</linearGradient></defs><rect width="'+w+'" height="'+h+'" fill="url(#s'+id+')"/>';
}
function stars(r,w,h,a,n){var o='';for(var i=0;i<n;i++)o+='<circle cx="'+(r()*w).toFixed(0)+'" cy="'+(r()*h).toFixed(0)+'" r="'+(r()*1.3+.3).toFixed(1)+'" fill="#fff" opacity="'+((r()*.7+.2)*a).toFixed(2)+'"/>';return o}
function glow(x,y,rad,col){return '<circle cx="'+x+'" cy="'+y+'" r="'+rad*3+'" fill="'+col+'" opacity=".10"/><circle cx="'+x+'" cy="'+y+'" r="'+rad*1.8+'" fill="'+col+'" opacity=".16"/><circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+col+'"/>'}
function pines(r,w,base,h,col,n,amp){
  var o='';for(var i=0;i<n;i++){var x=r()*w,s=(.5+r()*.8)*h,y=base+Math.sin(x/w*7)*amp+r()*amp;
    var p='M'+x+' '+(y-s);for(var k=1;k<=4;k++){p+='L'+(x+s*.075*k)+' '+(y-s+s*.23*k)+'L'+(x+s*.03*k)+' '+(y-s+s*.21*k)}
    p+='L'+x+' '+y;for(k=4;k>=1;k--){p+='L'+(x-s*.03*k)+' '+(y-s+s*.21*k)+'L'+(x-s*.075*k)+' '+(y-s+s*.23*k)}
    o+='<path d="'+p+'Z" fill="'+col+'"/>'}
  return o;
}
/* pot vzpona v koordinatah 1200x560 */
var TRAIL=[[150,540],[262,500],[235,465],[370,430],[455,385],[430,352],[540,318],[610,292],[585,262],[668,232],[708,192],[690,166],[742,138],[760,104]];
function along(p){
  var L=[],t=0,i;for(i=1;i<TRAIL.length;i++){var d=Math.hypot(TRAIL[i][0]-TRAIL[i-1][0],TRAIL[i][1]-TRAIL[i-1][1]);L.push(d);t+=d}
  var s=Math.max(0,Math.min(1,p))*t;for(i=0;i<L.length;i++){if(s<=L[i]){var f=s/L[i],a=TRAIL[i],b=TRAIL[i+1];return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,i:i}}s-=L[i]}
  return {x:760,y:104,i:L.length-1};
}
function hero(tod,p){
  var c=SKY[tod],w=1200,h=560,r=rng(7),id=++uid,o=open(w,h,c.s,id);
  o+=stars(r,w,h*.6,c.stars,110);
  o+=tod==='noc'?glow(1010,96,26,c.sun):glow(tod==='jutro'?250:tod==='dan'?990:1000,tod==='dan'?92:200,34,c.sun);
  o+='<path d="'+path(ridge(r,[[0,300],[180,220],[330,285],[480,205],[640,270],[900,180],[1060,250],[1200,200]],60,5),h)+'" fill="'+c.m[0]+'" opacity=".75"/>';
  /* Triglav: tri glave */
  var peak=ridge(r,[[120,560],[380,385],[490,300],[560,215],[610,230],[660,170],[700,188],[760,100],[800,128],[828,150],[872,142],[920,230],[990,290],[1120,420],[1240,560]],26,4);
  o+='<path d="'+path(peak,h)+'" fill="'+c.m[1]+'"/>';
  o+='<path d="'+path(ridge(r,[[760,100],[742,170],[775,215],[748,300],[800,380],[770,560]],22,4).concat([[1240,560],[990,290],[920,230],[872,142],[828,150]]),h)+'" fill="#000" opacity=".16"/>';
  o+='<path d="M760 100L800 128L828 150L808 172L792 150L778 190L760 156L738 196L728 168L696 214L704 186L660 170L700 188Z" fill="'+c.snow+'" opacity=".9"/>';
  o+='<path d="M660 170L690 192L668 205L650 236L640 212L610 230Z M872 142L905 205L880 195L868 222L855 180L840 160Z" fill="'+c.snow+'" opacity=".75"/>';
  /* Aljažev stolp */
  o+='<g fill="'+(tod==='noc'?'#c9d4ee':'#111522')+'"><rect x="754" y="82" width="12" height="19" rx="2"/><path d="M752 83Q760 72 768 83Z"/><rect x="759.2" y="62" width="1.6" height="14"/><path d="M761 63l13 4-13 4z" fill="#d07a46"/></g>';
  o+='<path d="'+path(ridge(r,[[0,400],[150,350],[300,430],[470,480],[700,520],[900,440],[1060,390],[1200,430]],50,5),h)+'" fill="'+c.m[3]+'" opacity=".92"/>';
  if(p!=null){
    var q=along(p),done=TRAIL.slice(0,q.i+1).concat([[q.x,q.y]]);
    function pl(a){return a.map(function(t){return t[0].toFixed(1)+','+t[1].toFixed(1)}).join(' ')}
    o+='<polyline points="'+pl(TRAIL)+'" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/>';
    o+='<polyline points="'+pl(done)+'" fill="none" stroke="#f0965a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>';
    [along(.3545),along(.878)].forEach(function(k){o+='<circle cx="'+k.x+'" cy="'+k.y+'" r="5" fill="#fff" opacity=".85"/>'});
    o+='<circle cx="'+q.x+'" cy="'+q.y+'" r="20" fill="#f0965a" opacity=".28"/><circle cx="'+q.x+'" cy="'+q.y+'" r="9" fill="#f0965a" stroke="#fff" stroke-width="3"/>';
  }
  o+='<path d="'+path(ridge(r,[[0,500],[220,530],[420,556],[800,556],[1000,515],[1200,490]],30,4),h)+'" fill="'+c.m[4]+'"/>';
  o+=pines(r,330,535,62,c.m[4],34,14)+'<g transform="translate(860 0)">'+pines(r,340,525,66,c.m[4],34,14)+'</g>';
  return o+'</svg>';
}
/* ploščice za vision board, 600x760 */
function tile(k){
  var w=600,h=760,r=rng(11+k.length*97),id=++uid,o,c=SKY.vecer;
  function range(y,col,amp){return '<path d="'+path(ridge(r,[[0,y],[w*.25,y-amp],[w*.5,y+amp*.3],[w*.75,y-amp*.8],[w,y+amp*.2]],amp,5),h)+'" fill="'+col+'"/>'}
  if(k==='vrh'){
    c=SKY.jutro;o=open(w,h,c.s,id)+glow(430,250,46,c.sun)+range(440,c.m[0],70)+'<path d="'+path(ridge(r,[[0,640],[190,400],[240,420],[318,250],[368,320],[420,306],[600,560]],30,4),h)+'" fill="'+c.m[2]+'"/><path d="M318 250l30 42-22-6-12 34-14-28-22 24z" fill="'+c.snow+'"/><g fill="#101425"><circle cx="318" cy="226" r="7"/><path d="M312 234h12l3 18-6-1-1-9-3 10-6 0z"/><path d="M324 238l16-20 2 2-14 24z"/></g>'+range(640,c.m[3],40)+range(700,c.m[4],30)+pines(r,w,720,80,c.m[4],26,20);
  } else if(k==='amerika'){
    o=open(w,h,['#1b1b3d','#7b3b5e','#e0704a','#f9c46b'],id)+stars(r,w,200,.6,50)+glow(300,430,70,'#ffdc93');
    o+='<path d="M0 520V430h40l12-40h80l10 40h30l16 90zM600 520V400h-60l-14-30h-60l-14 80h-30l-20 70z" fill="#5a2a45"/>';
    o+='<rect y="515" width="600" height="245" fill="#2a1630"/><path d="M286 515h28L520 760H80z" fill="#151022"/><path d="M299 522h2l3 22h-8zM295 565h10l4 40h-18zM289 635h22l9 75h-40z" fill="#f6c56a"/>';
    o+='<g fill="#160d20"><path d="M92 700V590q0-12 11-12t11 12v45h14v-28q0-9 9-9t9 9v36q0 10-12 10h-20v57z"/><path d="M500 640v-66q0-9 8-9t8 9v24h10v-16q0-7 7-7t7 7v22q0 8-10 8h-14v28z"/></g>';
  } else if(k==='firma'){
    o=open(w,h,['#070b18','#152449','#3b4a75','#c9805a'],id)+stars(r,w,300,.9,80)+glow(470,120,26,'#e8eefc');
    for(var L=0;L<2;L++){var x=-20,col=L?'#0b1020':'#1d2847';while(x<w){var bw=48+r()*70,bh=(L?150:260)+r()*(L?170:220);o+='<rect x="'+x+'" y="'+(h-bh)+'" width="'+bw+'" height="'+bh+'" fill="'+col+'"/>';
      for(var yy=h-bh+16;yy<h-10;yy+=24)for(var xx=x+9;xx<x+bw-12;xx+=18)if(r()>(L?.68:.82))o+='<rect x="'+xx+'" y="'+yy+'" width="8" height="12" fill="#ffc77d" opacity="'+(L?.95:.5)+'"/>';x+=bw+(L?6:2)}}
  } else if(k==='stopnice'){
    o=open(w,h,['#090a10','#14131c','#1d1a24'],id);
    for(var i=0;i<8;i++){var y=690-i*78,x0=40+i*34,ww=520-i*68+i*20;o+='<rect x="'+x0+'" y="'+y+'" width="'+ww+'" height="62" fill="'+(i%2?'#1c1b26':'#232130')+'"/><rect x="'+x0+'" y="'+(y+56)+'" width="'+ww+'" height="26" fill="#ff9c4d" opacity=".10"/><rect x="'+(x0+8)+'" y="'+(y+60)+'" width="'+(ww-16)+'" height="5" rx="2" fill="#ffb066" opacity="'+(1-i*.08)+'"/>'}
  } else if(k==='flaska'){
    o=open(w,h,['#0d2233','#12324a','#184563'],id);
    for(var g=0;g<=600;g+=40)o+='<path d="M'+g+' 0V760M0 '+g+'H600" stroke="#8fc7e8" stroke-opacity=".10"/>';
    o+='<g fill="none" stroke="#cfeaff" stroke-width="3" stroke-linejoin="round"><path d="M262 150h76v44h-76zM272 194v36q-52 22-52 92v286q0 30 30 30h100q30 0 30-30V322q0-70-52-92v-36"/><path d="M220 380h160M220 520h160" stroke-width="1.5"/><circle cx="300" cy="126" r="26"/><path d="M180 150v488M168 150h24M168 638h24M220 682h160M220 670v24M380 670v24" stroke-width="1.5"/><path d="M300 110V672" stroke-dasharray="14 6 3 6" stroke-width="1"/></g>';
  } else if(k==='nemscina'){
    o=open(w,h,['#182238','#33415f','#b98a6e'],id)+glow(150,200,34,'#ffe0b0')+range(520,'#3f4a6b',60);
    o+='<g fill="#10172a"><rect y="600" width="600" height="160"/><path d="M60 600V430h70v170zM150 600V380l45-50 45 50v220zM262 600V440h90v160z"/><path d="M430 600V180h14v420zM437 180L260 215l2 8 175-14 120 14v-8zM437 180v-44l120 70-4 4z"/><path d="M330 214v110h3V214z"/><rect x="310" y="322" width="44" height="30"/></g>';
  } else if(k==='inzenir'){
    o=open(w,h,['#0b1024','#22305a','#8a5a68','#e59a62'],id)+stars(r,w,240,.7,50)+range(620,'#1a1f36',50);
    var T=function(x,y,s){return '<g transform="translate('+x+' '+y+') scale('+s+')" stroke="#0a0d18" stroke-width="5" fill="none"><path d="M-70 400L-18 0H18L70 400M-60 320L48 220L-38 130L26 60M60 320L-48 220L38 130L-26 60M-110 60H110M-90 120H90M-18 0L0 -30L18 0"/></g>'};
    o+=T(200,240,1.15)+T(470,420,.6)+'<path d="M-20 300Q90 360 74 309M326 309Q400 470 404 456M326 378Q400 500 416 492M-20 370Q60 420 97 378" stroke="#0a0d18" stroke-width="2" fill="none"/>'+range(700,'#090c17',25);
  } else if(k==='telo'){
    c=SKY.dan;o=open(w,h,c.s,id)+glow(450,160,40,c.sun)+range(420,c.m[0],80)+range(520,c.m[2],60)+'<path d="M0 640Q300 520 600 600V760H0Z" fill="'+c.m[4]+'"/>';
    o+='<g stroke="'+c.m[4]+'" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M318 468L292 530L330 562L322 606M292 530L262 565L218 566M312 482L350 506L382 484M312 482L272 478L252 512"/></g><circle cx="332" cy="438" r="21" fill="'+c.m[4]+'"/>';
  } else if(k==='avto'){
    o=open(w,h,c.s,id)+stars(r,w,220,.5,40)+glow(150,330,44,c.sun)+range(470,c.m[1],90)+range(560,c.m[3],40);
    o+='<path d="M0 640Q300 600 600 630V760H0Z" fill="#0c0f1c"/><path d="M0 690Q300 650 600 676" stroke="#e8c08a" stroke-width="4" stroke-dasharray="34 26" fill="none"/>';
    o+='<g transform="translate(190 566)"><path d="M6 62Q0 40 24 34L62 8Q74 0 100 0H158Q184 2 210 30L236 40Q252 46 248 66L240 74H14Z" fill="#05070d"/><path d="M70 14Q80 8 100 8H128V32H46ZM138 8H156Q176 10 196 32H138Z" fill="#c97b62" opacity=".8"/><circle cx="62" cy="74" r="23" fill="#05070d" stroke="#8b93ab" stroke-width="5"/><circle cx="192" cy="74" r="23" fill="#05070d" stroke="#8b93ab" stroke-width="5"/><rect x="236" y="46" width="12" height="7" fill="#ffe2a8"/></g>';
  } else {
    o=open(w,h,SKY.noc.s,id)+stars(r,w,500,1,140)+glow(420,170,30,'#e8eefc')+range(560,SKY.noc.m[1],90)+range(660,SKY.noc.m[4],40)+pines(r,w,700,90,SKY.noc.m[4],30,20);
  }
  return o+'</svg>';
}
window.ART={hero:hero,tile:tile,kinds:['vrh','amerika','firma','stopnice','flaska','nemscina','inzenir','telo','avto','noc']};
})();
