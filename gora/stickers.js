/* Narisane nalepke za vision board (viewBox 0 0 64 64) */
(function(){
var D={
 utez:['Utež','<path d="M16 32h32" stroke-width="6"/><rect x="6" y="22" width="7" height="20" rx="3" fill="#ff7a59"/><rect x="13" y="15" width="9" height="34" rx="4" fill="#3d8bfd"/><rect x="42" y="15" width="9" height="34" rx="4" fill="#3d8bfd"/><rect x="51" y="22" width="7" height="20" rx="3" fill="#ff7a59"/>'],
 kettlebell:['Ročka','<path d="M22 28c-6-10-2-18 10-18s16 8 10 18" fill="none" stroke-width="6"/><circle cx="32" cy="39" r="17" fill="#ff7a59"/><path d="M24 34c2-4 5-5 8-5" fill="none" stroke="#fff"/>'],
 strela:['Strela','<path d="M37 6L14 36h15l-5 22 26-32H34z" fill="#ffc83d"/>'],
 superga:['Superga','<path d="M8 24c5 4 11 3 14-4l6 1c3 9 9 13 20 14 7 1 9 5 8 11H8z" fill="#3d8bfd"/><path d="M7 45h50c0 5-3 7-7 7H12c-4 0-5-3-5-7z" fill="#fff"/><path d="M29 29l5-4M34 33l5-4" fill="none" stroke="#fff"/>'],
 gora:['Gora','<path d="M4 53L25 15l10 16 6-8 19 30z" fill="#6aa9d8"/><path d="M25 15l-9 16 6-2 4 5 4-6 5 3z" fill="#fff"/>'],
 smuci:['Smuči','<path d="M20 57L31 10c1-4 6-3 5 1L27 57z" fill="#ff7a59"/><path d="M44 57L33 10c-1-4-6-3-5 1l9 46z" fill="#ffc83d"/><path d="M12 14l8 40M52 14l-8 40" fill="none"/><path d="M7 45l12-2M57 45l-12-2" fill="none"/>'],
 stolp:['Eifflov stolp','<path d="M32 5c1 18 5 34 17 52H39c-1-7-4-10-7-10s-6 3-7 10H15C27 39 31 23 32 5z" fill="#ffc83d"/><path d="M25 31h14M20 43h24" fill="none"/>'],
 pomaranca:['Pomaranča','<circle cx="31" cy="36" r="20" fill="#ff9c33"/><path d="M31 17c2-8 11-11 18-7-2 7-10 10-18 7z" fill="#35b77a"/><path d="M21 32c1-4 4-6 7-7" fill="none" stroke="#fff"/>'],
 taca:['Taca','<path d="M32 31c8 0 15 8 15 15 0 6-5 8-9 7-4-1-8-1-12 0-4 1-9-1-9-7 0-7 7-15 15-15z" fill="#a9673f"/><ellipse cx="13" cy="29" rx="5" ry="7" fill="#a9673f"/><ellipse cx="25" cy="17" rx="5.5" ry="8" fill="#a9673f"/><ellipse cx="39" cy="17" rx="5.5" ry="8" fill="#a9673f"/><ellipse cx="51" cy="29" rx="5" ry="7" fill="#a9673f"/>'],
 evro:['Evro','<circle cx="32" cy="32" r="25" fill="#ffc83d"/><circle cx="32" cy="32" r="18" fill="#ffdf80"/><path d="M40 24c-7-6-16-2-16 8s9 14 16 8M20 29h15M20 35h15" fill="none"/>'],
 omara:['Omara','<rect x="12" y="7" width="40" height="46" rx="4" fill="#e0a467"/><path d="M32 7v46M28 27v7M36 27v7M18 53v5M46 53v5" fill="none"/>'],
 opeka:['Tlakovci','<rect x="6" y="14" width="24" height="16" rx="4" fill="#ff7a59"/><rect x="34" y="14" width="24" height="16" rx="4" fill="#e0a467"/><rect x="6" y="34" width="13" height="16" rx="4" fill="#e0a467"/><rect x="23" y="34" width="24" height="16" rx="4" fill="#ff9c7f"/><rect x="51" y="34" width="8" height="16" rx="3" fill="#ff7a59"/>'],
 trikotnik:['Ravnilo','<path d="M9 54V11l45 43z" fill="#6aa9d8"/><path d="M19 44V34l11 10z" fill="#fff"/><path d="M9 22h5M9 30h4M9 38h5" fill="none"/>'],
 pogovor:['Hallo!','<path d="M8 10h48c3 0 4 2 4 4v24c0 3-2 4-4 4H31L18 55V42H8c-3 0-4-2-4-4V14c0-3 2-4 4-4z" fill="#35b77a"/><text x="32" y="32" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="16" fill="#fff" stroke="none">Hallo!</text>'],
 diploma:['Certifikat','<rect x="6" y="9" width="52" height="35" rx="5" fill="#fff"/><path d="M15 19h24M15 27h16" fill="none"/><path d="M39 39l-3 19 9-5 9 5-3-19z" fill="#ff7a59"/><circle cx="45" cy="35" r="10" fill="#ffc83d"/>'],
 sonce:['Sonce','<path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M12 52l6-6M46 18l6-6" fill="none" stroke-width="4"/><circle cx="32" cy="32" r="14" fill="#ffc83d"/>'],
 avto:['Avto','<path d="M6 42V32c0-3 2-5 5-5l6-1 6-10c1-2 3-3 5-3h12c3 0 5 1 6 3l5 11c4 1 7 3 7 7v8z" fill="#ff7a59"/><path d="M23 26l4-7h8v7zM39 19h3l3 7h-6z" fill="#d6efff"/><circle cx="18" cy="43" r="7" fill="#fff"/><circle cx="46" cy="43" r="7" fill="#fff"/>'],
 zastava:['Zastava','<path d="M15 58V7" stroke-width="5"/><path d="M16 9c10-5 18 6 34 0l-6 12 6 12c-16 6-24-5-34 0z" fill="#ff7a59"/>']
};
function svg(k){var d=D[k];if(!d)return '';
  var body=d[1];
  return '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-6 -6 76 76" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g fill="#fff" stroke="#fff" stroke-width="13">'+body.replace(/ (fill|stroke|stroke-width)="[^"]*"/g,'').replace(/<text.*?<\/text>/g,'')+'</g><g stroke="#22303c" stroke-width="3">'+body+'</g></svg>'}
window.STK={svg:svg,kinds:Object.keys(D),name:function(k){return D[k][0]},src:function(k){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(k))}};
})();
