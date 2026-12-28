/* Fotografije: Unsplash (brezplačna licenca), naložene neposredno z images.unsplash.com. Tretji podatek je točka, ki mora ostati v kadru. */
(function(){
var P={
 dan:['1469362102473-8622cfb973cd','Zeleni greben','44% 40%'],
 noc:['1519681393784-d120267933ba','Zvezdna noč','50% 40%','&rect=0.075,0.18,0.82,0.82'],
 zarece:['1637579074655-a338c4620a3e','Žareče gore','47% 40%'],
 meglice:['1470119753145-0a3f0d743b06','Meglice v dolini','50% 50%'],
 pot:['1578569820746-ff1b6f246b8c','Na poti','65% 70%'],
 stolp:['1669393729431-d4e11264c41f','Aljažev stolp','25% 40%'],
 vecer:['1568206222579-3d32da70596b','Večerne gore','50% 50%'],
 dolomiti:['1615729947596-a598e5de0ab3','Dolomiti','50% 40%'],
 dolomiti2:['1683899266259-ecc9728acf12','Dolomiti, greben','55% 60%'],
 smuka:['1551698618-1dfe5d97d256','Smučanje','60% 45%'],
 smuka2:['1664436341001-b02974ae7524','Smučišče','45% 50%'],
 valencia:['1574549193943-674b52e07078','Valencia','55% 55%'],
 pariz:['1609971757431-439cf7b4141b','Pariz','50% 50%'],
 pariz2:['1766773549088-62b781012d36','Pariz zvečer','40% 50%'],
 kuzka:['1614077595151-abeb2550c49c','Psa na plaži','50% 65%'],
 bench:['1690731033723-ad718c6e585a','Bench','50% 45%'],
 pocep:['1770664612843-b44e26070024','Počep','50% 40%'],
 trebusnjaki:['1601986313624-28c11ac26334','Trebušnjaki','45% 40%'],
 racunalnik:['1763568258129-3e019ef91b75','Prenosnik s kodo','25% 60%'],
 cad:['1581092580497-e0d23cbdf1dc','CAD risba','60% 50%'],
 drog:['1558611848-73f7eb4001a1','Fitnes','50% 50%'],
 tek:['1547483238-f400e65ccd56','Tek proti goram','48% 65%'],
 tek2:['1530143311094-34d807799e8f','Tek po grebenu','68% 50%'],
 superge:['1597892657493-6847b9640bac','Superge','50% 60%'],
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
