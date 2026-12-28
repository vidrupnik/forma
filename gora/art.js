/* Fotografije: Unsplash (brezplačna licenca), naložene neposredno z images.unsplash.com */
(function(){
var P={
 hero:'1637579074655-a338c4620a3e', vrh:'1669393729431-d4e11264c41f', pot:'1578569820746-ff1b6f246b8c',
 noc:'1470119753145-0a3f0d743b06', gore:'1568206222579-3d32da70596b', amerika:'1526763025764-2a8073a0cd43',
 firma:'1576242112365-49e5d83e1b31', telo:'1605296867304-46d5465a13f1', elektronika:'1722842993665-83a0cbdf8f14',
 stopnice:'1584259432689-f6894ce102be', flaska:'1684342106552-6a9188e1755c', inzenir:'1764345607232-bcb631e7adeb',
 avto:'1610809589386-9ea41901eb54', nemscina:'1598261489117-4f8a4b9b55d1'
};
var NAMES={vrh:'Aljažev stolp',pot:'Na poti',noc:'Meglene doline',gore:'Večerne gore',amerika:'Cesta v Ameriki',firma:'Pisarne ponoči',telo:'Trening',elektronika:'Delavnica',stopnice:'Osvetljene stopnice',flaska:'Flaška na kolesu',inzenir:'Daljnovod',avto:'Avto na cesti',nemscina:'Berlin'};
function url(k,w){return 'https://images.unsplash.com/photo-'+(P[k]||P.noc)+'?auto=format&fit=crop&q=75&w='+(w||900)}
window.ART={url:url,names:NAMES,kinds:Object.keys(NAMES),img:function(k,w,alt){return '<img crossorigin="anonymous" src="'+url(k,w)+'" alt="'+(alt||'')+'" loading="lazy">'}};
})();
