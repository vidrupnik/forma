/* Ikone: ena debelina črte, ena barva (viewBox 0 0 64 64) */
(function(){
var D={
 utez:['Utež','<path d="M23 32h18M4 32h4M56 32h4"/><rect x="8" y="22" width="6" height="20" rx="3"/><rect x="14" y="14" width="9" height="36" rx="4"/><rect x="41" y="14" width="9" height="36" rx="4"/><rect x="50" y="22" width="6" height="20" rx="3"/>'],
 kettlebell:['Ročka','<path d="M20 56a18 18 0 01-2-25l-3-15c-1-5 2-8 7-8h20c5 0 8 3 7 8l-3 15a18 18 0 01-2 25z"/><path d="M23 27l-2-9c0-2 1-3 3-3h16c2 0 3 1 3 3l-2 9c-6-3-12-3-18 0z"/>'],
 strela:['Strela','<path d="M37 6L14 36h15l-5 22 26-32H34z"/>'],
 superga:['Superga','<path d="M8 24c5 4 11 3 14-4l6 1c3 9 9 13 20 14 7 1 9 5 9 11v5H8z"/><path d="M8 43h49M30 29l5-4M36 33l5-4"/>'],
 gora:['Gora','<path d="M4 53L25 15l10 16 6-8 19 30z"/><path d="M17 30l5 4 4-5 4 4 5-2"/>'],
 smuci:['Smuči','<path d="M22 57V14c0-7-8-7-8 0v43zM50 57V14c0-7-8-7-8 0v43zM14 34h8M42 34h8"/>'],
 stolp:['Eifflov stolp','<path d="M32 5c1 18 5 34 17 52H39c-1-7-4-10-7-10s-6 3-7 10H15C27 39 31 23 32 5z"/><path d="M27 30h10M22 42h20"/>'],
 pomaranca:['Pomaranča','<circle cx="31" cy="37" r="20"/><path d="M31 17c2-8 11-11 18-7-2 7-10 10-18 7z"/>'],
 taca:['Taca','<path d="M32 31c8 0 15 8 15 15 0 6-5 8-9 7-4-1-8-1-12 0-4 1-9-1-9-7 0-7 7-15 15-15z"/><ellipse cx="11" cy="29" rx="5" ry="7"/><ellipse cx="24" cy="16" rx="5.5" ry="8"/><ellipse cx="40" cy="16" rx="5.5" ry="8"/><ellipse cx="53" cy="29" rx="5" ry="7"/>'],
 evro:['Evro','<circle cx="32" cy="32" r="25"/><path d="M41 23c-8-6-17-2-17 9s9 15 17 9M19 29h16M19 36h16"/>'],
 omara:['Omara','<rect x="12" y="7" width="40" height="46" rx="4"/><path d="M32 7v46M26 27v7M38 27v7M18 53v5M46 53v5"/>'],
 opeka:['Tlakovci','<rect x="6" y="12" width="24" height="16" rx="4"/><rect x="36" y="12" width="22" height="16" rx="4"/><rect x="6" y="35" width="13" height="16" rx="4"/><rect x="25" y="35" width="33" height="16" rx="4"/>'],
 trikotnik:['Ravnilo','<path d="M9 54V11l45 43zM21 43V35l9 8z"/>'],
 pogovor:['Pogovor','<path d="M8 10h48c3 0 4 2 4 4v24c0 3-2 4-4 4H31L18 55V42H8c-3 0-4-2-4-4V14c0-3 2-4 4-4zM17 22h30M17 31h18"/>'],
 diploma:['Certifikat','<path d="M33 44H11c-3 0-5-2-5-5V14c0-3 2-5 5-5h42c3 0 5 2 5 5v14M16 20h26M16 29h14"/><circle cx="46" cy="38" r="8"/><path d="M41 45v13l5-4 5 4V45"/>'],
 sonce:['Sonce','<path d="M32 4v7M32 53v7M4 32h7M53 32h7M12 12l5 5M47 47l5 5M12 52l5-5M47 17l5-5"/><circle cx="32" cy="32" r="12"/>'],
 avto:['Avto','<path d="M11 42H6V32c0-3 2-5 5-5l6-1 6-10c1-2 3-3 5-3h12c3 0 5 1 6 3l5 11c4 1 7 3 7 7v8h-5M25 42h14M18 26h33"/><circle cx="18" cy="43" r="7"/><circle cx="46" cy="43" r="7"/>'],
 jabolko:['Hrana','<path d="M32 21c-5-4-20-5-21 13-1 13 9 23 15 23 3 0 4-2 6-2s3 2 6 2c6 0 16-10 15-23-1-18-16-17-21-13zM32 21c0-7 3-12 9-14"/>'],
 hisa:['Hiša','<path d="M7 31L32 9l25 22M14 27v28h36V27M26 55V39h12v16"/>'],
 zastava:['Zastava','<path d="M14 58V7M14 9c11-5 19 6 36 0l-7 12 7 12c-17 6-25-5-36 0"/>']
};
function svg(k,c){var d=D[k];return d?'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64" fill="none" stroke="'+(c||'currentColor')+'" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d[1]+'</svg>':''}
/* plastnice z zemljevida, ozadje za ploščice s številko */
function topo(c){var s='';for(var i=1;i<12;i++){var p=[];for(var a=0;a<72;a++){var t=a*Math.PI/36,r=i*17*(1+.16*Math.sin(2*t+.6+i*.09)+.1*Math.sin(3*t-1.1+i*.16)+.04*Math.sin(5*t+i*.3));p.push((300+r*1.5*Math.cos(t)).toFixed(1)+' '+(95+r*Math.sin(t)).toFixed(1))}s+='<path d="M'+p.join('L')+'z"/>'}
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" fill="none" stroke="'+c+'" stroke-width="1.1">'+s+'</svg>')}
window.STK={svg:svg,topo:topo,kinds:Object.keys(D),name:function(k){return D[k][0]},src:function(k,c){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(k,c))}};
})();
