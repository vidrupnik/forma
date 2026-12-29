/* Fotografije: Unsplash (brezplačna licenca), naložene neposredno z images.unsplash.com. Tretji podatek je točka, ki mora ostati v kadru. */
(function(){
var P={
 dan:['1469362102473-8622cfb973cd','Zeleni greben','44% 40%'],
 noc:['1519681393784-d120267933ba','Zvezdna noč','50% 40%','&rect=0.075,0.18,0.82,0.82'],
 zarece:['1637579074655-a338c4620a3e','Žareče gore','47% 40%'],
 meglice:['1470119753145-0a3f0d743b06','Meglice v dolini','50% 50%'],
 pot:['1663439834327-0543fc552131','Pot v dolini','60% 55%'],
 stolp:['1669393729431-d4e11264c41f','Aljažev stolp','25% 40%'],
 vecer:['1568206222579-3d32da70596b','Večerne gore','50% 50%'],
 dolomiti:['1615729947596-a598e5de0ab3','Dolomiti','50% 40%'],
 dolomiti2:['1683899266259-ecc9728acf12','Dolomiti, greben','55% 60%'],
 smuka:['1505418665852-4984ec454393','Smučišče','50% 45%'],
 smuka2:['1610131279204-6d859b4b0563','Sledi v snegu','50% 50%'],
 valencia:['1574549193943-674b52e07078','Valencia','55% 55%'],
 pariz:['1609971757431-439cf7b4141b','Pariz','50% 50%'],
 pariz2:['1766773549088-62b781012d36','Pariz zvečer','40% 50%'],
 kuzka:['1614077595151-abeb2550c49c','Psa na plaži','50% 65%'],
 bench:['1620188526357-ff08e03da266','Bench','72% 50%'],
 pocep:['1558611848-73f7eb4001a1','Stojalo za počep','50% 50%'],
 trebusnjaki:['1620188478901-397264fc284b','Krogi','28% 60%'],
 racunalnik:['1763568258129-3e019ef91b75','Prenosnik s kodo','25% 60%'],
 cad:['1581092580497-e0d23cbdf1dc','CAD risba','78% 50%'],
 drog:['1646492169621-d8da8016354a','Drog','40% 55%'],
 tek:['1676782778930-11b311ec5134','Pot v hribe','40% 60%'],
 tek2:['1601920791548-bd0a29f848c4','Cesta','50% 55%'],
 superge:['1761423213844-1f95c693be95','Cesta zvečer','50% 60%'],
 hrana:['1666819691666-4be36926335e','Meal prep','50% 50%'],
 vrt:['1761637824276-a75efae3adcf','Tlakovci in vrt','50% 55%'],
 nadstresek:['1696846912293-9a8013e17403','Nadstrešek','50% 50%'],
 omara:['1784651858840-0f077fad4e1e','Omara','60% 50%'],
 obesalniki:['1789659384906-27129ed2988a','Obešalniki','55% 50%'],
 nacrt:['1542621334-a254cf47733d','Načrt','50% 40%'],
 risanje:['1503387837-b154d5074bd2','Risanje načrta','50% 50%'],
 denar:['1764865988097-d6af37172557','Evri','50% 50%'],
 berlin:['1554072675-66db59dba46f','Berlin','50% 45%'],
 avto:['1610809589386-9ea41901eb54','Avto','70% 45%']
};
function url(k,w){return 'https://images.unsplash.com/photo-'+(P[k]||P.pot)[0]+'?auto=format&fit=crop&q=75&w='+(w||900)+((P[k]||P.pot)[3]||'')}
window.ART={url:url,kinds:Object.keys(P),name:function(k){return (P[k]||P.pot)[1]},pos:function(k){return (P[k]||P.pot)[2]},
 img:function(k,w,alt){return '<img crossorigin="anonymous" src="'+url(k,w)+'" alt="'+(alt||'')+'" style="object-position:'+(P[k]||P.pot)[2]+'">'}};
})();
