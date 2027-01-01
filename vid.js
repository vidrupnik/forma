/* Vidov program za 75 Hard (1. 1. – 16. 3. 2027): 5 treningov na teden, vsak približno 1 uro.
   Vaja: n ime, s serije, r ponovitve, r3 ponovitve v bloku "moč", bw dodatna teža, u:"s" sekunde, rest počitek v s,
   w opozorilo, p:"A" par (vaji s isto črko se delata izmenično; počitek šele po drugi), alt zamenjava, če je naprava zasedena ali je v fitnesu ni.
   Vneseni podatki se vežejo na ime vaje (id), zato se vrstni red lahko spreminja.
   Noge imajo tri različice (v1, v2, v3) glede na rehab fazo: 1–2, 3, 4 ali končan rehab. */
window.VID75 = (function () {
  var WARM = "Ogrevanje 6 min: eliptik ali hitra hoja, kroženje z rokami, nato 2 lahki seriji prve vaje.";
  var WARM_L = "Ogrevanje 6 min: lahka hoja ali eliptik, 2 × 10 počepov z lastno težo, nato 2 lahki seriji prve vaje. Zadnje stegenske ne raztezaj.";
  var HIIT = "na eliptiku 30 s hitro in 30 s počasi. Če zadaj boli, raje hitra hoja po ravnem.";
  var WALK = "umirjena hoja ali eliptik, da lahko ves čas govoriš. Brez klanca in teka, dokler noga boli.";
  var CALF = { n: "Standing Calf Raise", s: 3, r: "12–15", rest: 60, alt: "dvigi na stopnici z ročko" };
  var DAYS = {
    V_UV: { name: "Uvodni zgornji", sub: "nazaj v ritem", short: "Uvod", big: "1", warm: WARM, fin: "Za konec 8 min: " + HIIT, fixed: true, ex: [
      { n: "Barbell Bench Press", s: 3, r: "8–10", rest: 90, alt: "Dumbbell Bench Press ali naprava za prsi" },
      { n: "Pull-up", s: 3, r: "5–8", bw: true, rest: 90, alt: "Lat Pulldown 3 × 10" },
      { n: "Chest-Supported Row", s: 3, r: "10–12", p: "A", alt: "naprava za veslanje z naslonom za prsi" },
      { n: "Push-up", s: 3, r: "10–15", bw: true, p: "A" },
      { n: "Dumbbell Lateral Raise", s: 3, r: "12–15", p: "B" },
      { n: "Face Pull", s: 3, r: "15", p: "B", alt: "Reverse Fly z ročkami na klopi" },
      { n: "Hammer Curl", s: 2, r: "12", p: "C" },
      { n: "Triceps Rope Pushdown", s: 2, r: "12", p: "C" },
      { n: "Pallof Press", s: 3, r: "10 / stran", rest: 45, alt: "z elastiko" }] },
    V_ZA: { name: "Zgornji A", sub: "moč", short: "Zg A", big: "ZA", warm: WARM, fin: "Za konec 6 min: " + HIIT, ex: [
      { n: "Weighted Pull-up", s: 4, r: "6–8", r3: "4–6", bw: true, rest: 120, alt: "Lat Pulldown, težko" },
      { n: "Barbell Bench Press", s: 4, r: "6–8", r3: "4–6", rest: 120, alt: "Dumbbell Bench Press" },
      { n: "Chest-Supported Row", s: 3, r: "8–10", p: "A", alt: "naprava za veslanje z naslonom za prsi" },
      { n: "Weighted Dip", s: 3, r: "6–10", bw: true, p: "A", alt: "Push-up z utežjo na hrbtu" },
      { n: "Dumbbell Lateral Raise", s: 3, r: "12–15", p: "B" },
      { n: "Barbell Curl", s: 3, r: "8–12", p: "B", alt: "EZ drog ali ročke" },
      { n: "Pallof Press", s: 3, r: "10 / stran", rest: 45, alt: "z elastiko" }] },
    V_NA: { name: "Noge A", sub: "sprednja stegna", short: "Noge A", big: "NA", lower: true, warm: WARM_L, fin: "Za konec 12 min: " + WALK,
      v1: [
        { n: "Leg Extension", s: 4, r: "12–15", rest: 75 },
        { n: "Goblet Box Squat", s: 3, r: "10", rest: 90, alt: "počep na klop z lastno težo", w: "Samo do globine, kjer zadaj ne boli." },
        { n: "Glute Bridge Hold", s: 4, r: "30 s", bw: true, u: "s", rest: 60 },
        { n: "Hip Abduction Machine", s: 3, r: "15–20", p: "A", alt: "hoja vstran z elastiko" },
        (Object.assign({}, CALF, { p: "A" })),
        { n: "Dead Bug", s: 3, r: "8 / stran", bw: true, rest: 45 }],
      v2: [
        { n: "Barbell Back Squat", s: 3, r: "8–10", rest: 120, alt: "Goblet Squat" },
        { n: "Dumbbell RDL", s: 3, r: "10", rest: 90 },
        { n: "Leg Extension", s: 3, r: "12–15", rest: 75 },
        { n: "Single-Leg Glute Bridge", s: 3, r: "10 / nogo", bw: true, p: "A" },
        (Object.assign({}, CALF, { p: "A" })),
        { n: "Hanging Leg Raise", s: 3, r: "8–12", bw: true, rest: 60, alt: "dvig pokrčenih kolen" }],
      v3: [
        { n: "Barbell Back Squat", s: 4, r: "6–8", r3: "5–6", rest: 150, alt: "Hack Squat" },
        { n: "Romanian Deadlift (RDL)", s: 3, r: "8", rest: 120, alt: "z ročkami" },
        { n: "Nordic Hamstring Curl", s: 3, r: "4–6", bw: true, rest: 90, alt: "Lying Leg Curl, počasi navzdol" },
        { n: "Leg Extension", s: 3, r: "12–15", p: "A" },
        (Object.assign({}, CALF, { p: "A" })),
        { n: "Hanging Leg Raise", s: 3, r: "10–12", bw: true, rest: 60 }] },
    V_ZB: { name: "Zgornji B", sub: "mišična masa", short: "Zg B", big: "ZB", warm: WARM, fin: "Za konec 6 min: " + HIIT, ex: [
      { n: "Overhead Press", s: 4, r: "6–8", r3: "5–6", rest: 120, alt: "Dumbbell Shoulder Press" },
      { n: "Lat Pulldown", s: 4, r: "8–12", rest: 90, alt: "Pull-up" },
      { n: "Incline Dumbbell Press", s: 3, r: "8–12", p: "A", alt: "Smith Machine na poševni klopi" },
      { n: "One-Arm Dumbbell Row", s: 3, r: "10–12", p: "A", alt: "Chest-Supported Row, če noga pri nagibu vleče" },
      { n: "Face Pull", s: 3, r: "15", p: "B" },
      { n: "Triceps Rope Pushdown", s: 3, r: "10–15", p: "B" },
      { n: "RKC Plank", s: 3, r: "20–40 s", bw: true, u: "s", rest: 45 }] },
    V_MX: { name: "Mešani", sub: "moč + kondicija", short: "Mešani", big: "MIX", warm: WARM, fin: "Za konec 10 min: " + HIIT, ex: [
      { n: "Pull-up", s: 4, r: "5–10", bw: true, p: "A", alt: "Lat Pulldown" },
      { n: "Push-up", s: 4, r: "10–20", bw: true, p: "A" },
      { n: "Dumbbell Shoulder Press", s: 3, r: "8–12", p: "B" },
      { n: "Goblet Box Squat", s: 3, r: "10–12", p: "B", alt: "Leg Extension" },
      { n: "Hammer Curl", s: 3, r: "10–12", p: "C" },
      { n: "Overhead Cable Triceps Extension", s: 3, r: "10–15", p: "C", alt: "z ročko sede" },
      { n: "Ab Wheel Rollout", s: 3, r: "6–12", bw: true, rest: 60, alt: "Dead Bug" }] },
    V_NB: { name: "Noge B", sub: "zadnjica in stabilnost", short: "Noge B", big: "NB", lower: true, warm: WARM_L, fin: "Za konec 12 min: " + WALK,
      v1: [
        { n: "Leg Press", s: 4, r: "12", rest: 90, w: "Kratek gib: kolen ne vleci globoko k prsim, ker to raztegne mesto pod zadnjico." },
        { n: "Hamstring Heel Dig Hold", s: 4, r: "30–45 s", bw: true, u: "s", rest: 60 },
        { n: "Barbell Glute Bridge", s: 3, r: "10–12", rest: 90, alt: "z ročko na bokih" },
        { n: "Leg Extension", s: 3, r: "15", p: "A" },
        (Object.assign({}, CALF, { p: "A" })),
        { n: "Side Plank", s: 3, r: "20–40 s / stran", bw: true, u: "s", rest: 45 }],
      v2: [
        { n: "Leg Press", s: 4, r: "10–12", rest: 90 },
        { n: "Barbell Hip Thrust", s: 3, r: "10", rest: 90, alt: "Smith Machine Hip Thrust" },
        { n: "Lying Leg Curl", s: 3, r: "10–12", rest: 75 },
        { n: "Nordic Hamstring Curl", s: 3, r: "4–6", bw: true, rest: 90, alt: "z elastiko ali samo prvi del giba" },
        (Object.assign({}, CALF, { rest: 60 })),
        { n: "Side Plank", s: 3, r: "20–40 s / stran", bw: true, u: "s", rest: 45 }],
      v3: [
        { n: "Trap Bar Deadlift", s: 3, r: "5", rest: 150, alt: "Romanian Deadlift (RDL)" },
        { n: "Barbell Hip Thrust", s: 4, r: "8–10", r3: "6–8", rest: 120, alt: "Smith Machine Hip Thrust" },
        { n: "Leg Press", s: 3, r: "10–12", rest: 90 },
        { n: "Lying Leg Curl", s: 3, r: "10–12", p: "A" },
        (Object.assign({}, CALF, { p: "A" })),
        { n: "Copenhagen Plank", s: 3, r: "20 s / stran", bw: true, u: "s", rest: 45 }] }
  };
  /* Bloki po datumu. Vse v uvajanju in lažjem tednu je namenoma lažje. */
  var BLOCKS = [
    { to: "2027-01-17", t: "Uvajanje", cap: 3, txt: "Vzemi težo, pri kateri ti ostanejo 3 ponovitve v rezervi." },
    { to: "2027-02-07", t: "Gradnja", txt: "Ostaneta naj ti 2 ponovitvi v rezervi. Ko narediš zgornjo mejo ponovitev v vseh serijah, dodaj 2,5 kg." },
    { to: "2027-02-14", t: "Lažji teden", cap: 2, fin: "Za konec 20 min: lahka hoja ali eliptik, da lahko ves čas govoriš.", txt: "2 seriji na vajo in 20 % manj teže. Telo se spočije, da greš nato močneje naprej." },
    { to: "9999", t: "Moč", heavy: true, txt: "Težje in manj ponovitev pri glavnih vajah, 1–2 v rezervi." }
  ];
  return { DAYS: DAYS, BLOCKS: BLOCKS, FROM: "2027-01-01", DAYS_N: 75, UV_UNTIL: "2027-01-07",
    ORDER: ["V_UV", "V_ZA", "V_NA", "V_ZB", "V_MX", "V_NB"],
    PLAN: { 1: "V_ZA", 2: "V_NA", 3: "rest", 4: "V_ZB", 5: "V_MX", 6: "rest", 0: "V_NB" },
    CORE: { "Dead Bug": 1, "Side Plank": 1 },
    IMG: { "Pull-up": "Weighted_Pull_Ups", "Goblet Box Squat": "Goblet_Squat", "Glute Bridge Hold": "Barbell_Glute_Bridge", "Barbell Glute Bridge": "Barbell_Glute_Bridge",
      "Hip Abduction Machine": "Thigh_Abductor", "Dead Bug": "Dead_Bug", "Dumbbell RDL": "Stiff-Legged_Dumbbell_Deadlift", "Single-Leg Glute Bridge": "Single_Leg_Glute_Bridge",
      "Dumbbell Shoulder Press": "Dumbbell_Shoulder_Press", "Overhead Cable Triceps Extension": "Cable_Rope_Overhead_Triceps_Extension", "Side Plank": "Side_Bridge" },
    HOW: {
      "Pull-up": [["Začni iz polnega visa, lopatice navzdol", "Vleci prsi proti drogu", "Končaj serijo 1–2 ponovitvi pred odpovedjo"], "pull up proper form"],
      "Goblet Box Squat": [["Ročka ob prsih, za tabo klop ali visok zaboj", "Počasi se usedi, trup pokonci, in vstani", "Samo tako globoko, da zadaj pod zadnjico ne boli"], "goblet box squat form"],
      "Glute Bridge Hold": [["Hrbet na tleh, kolena pokrčena, brez droga", "Dvigni boke, stisni zadnjico in zadrži", "Če zadaj boli več kot 3/10, pete približaj zadnjici"], "glute bridge hold"],
      "Hamstring Heel Dig Hold": [["Leži na hrbtu, koleno pokrčeno približno 90 stopinj", "Peto pritisni v tla in jo vleci proti sebi, brez premika", "Moč 50–70 %, dihaj. Bolečina največ 3/10"], "isometric hamstring heel dig"],
      "Barbell Glute Bridge": [["Hrbet na tleh, drog z blazino na bokih", "Potiskaj skozi pete in na vrhu stisni zadnjico 1 s", "Začni z lahkim drogom, brez bolečine zadaj"], "barbell glute bridge form"],
      "Hip Abduction Machine": [["Sedi pokonci, trupa ne nagibaj naprej", "Kolena razpri in zadrži 1 s", "Nazaj počasi"], "hip abduction machine form"],
      "Dead Bug": [["Križ pritisni v tla", "Spusti nasprotno roko in nogo", "Izdihni med spuščanjem, križ ostane na tleh"], "dead bug exercise form"],
      "Side Plank": [["Komolec pod ramo", "Telo ravno, boki visoko", "Stisni zadnjico, ne padi naprej"], "side plank proper form"],
      "Dumbbell RDL": [["Lahki ročki, kolena rahlo pokrčena", "Boke potiskaj nazaj, 3 s navzdol", "Ustavi se pred raztegom, bolečina največ 3/10"], "dumbbell romanian deadlift form"],
      "Single-Leg Glute Bridge": [["Ena noga v zraku, potiskaj skozi peto", "Boki ostanejo poravnani", "Na vrhu zadrži 1 s"], "single leg glute bridge form"],
      "Dumbbell Shoulder Press": [["Sedi z naslonom, trebuh napet", "Ročki potisni nad glavo", "Navzdol počasi do višine ušes"], "dumbbell shoulder press form"],
      "Overhead Cable Triceps Extension": [["Hrbet proti škripcu, vrv za glavo", "Komolci mirni, iztegni do konca", "Nazaj počasi"], "overhead cable triceps extension form"]
    } };
})();
