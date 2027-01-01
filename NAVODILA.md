# FORMA – Vidova trening aplikacija

Spletna aplikacija (PWA): gostuje na GitHub Pages, podatki so v Supabase projektu `forma`.

## Kako shranjuje
- Vsak vnos (teža, ponovitve, kljukica, rehab, beljakovine …) se takoj zapiše v telefon in v ~0,4 s še v Supabase.
- Brez signala ostane na telefonu in se pošlje, ko je povezava spet tu.
- Nedokončan trening (vnosi pred "Zaključi trening") je shranjen v bazi, zato ga vidiš tudi po zaprtju aplikacije ali na drugi napravi.
- Slike napredka so samo na telefonu (baza je dostopna brez prijave).
- Napredek > Varnostna kopija: izvoz v .json in uvoz nazaj (uvoz samo dodaja, nič ne briše).

## Postavitev
1. Supabase > New project `forma` (Frankfurt, Free) > SQL Editor > prilepi `supabase.sql` > Run.
2. Project URL in publishable key vpiši v `config.js`.
3. GitHub Pages: Settings > Pages > Deploy from branch `main` / root.

## Na telefonu
- iPhone (Safari): Deli > Dodaj na začetni zaslon.
- Android (Chrome): ⋮ > Namesti aplikacijo.

## Vaje
Imena vaj so v angleščini, slike so iz [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (javna domena).
Vsak trening ima vsaj eno core vajo (Pallof Press, Hanging Leg Raise, RKC Plank, Ab Wheel Rollout) kot pripravo na Nordic.
Nove vaje dodaj vedno na konec seznama dneva v `app.js`, ker se shranjeni treningi sklicujejo na položaj vaje.

## Profila Vid in Brina
- Ob prvem odprtju izbereš profil, zamenjaš ga zgoraj desno ("· zamenjaj"). Podatki so ločeni (v bazi ima Brina vrstice s predpono `b.`).
- Brina ima roza videz, svojo rutino (Rit A, Zgornji, Rit B, Rit C), prehrano in nagrade ter zavihek **Vaje** namesto Rehab.
- Vaje: knjižnica ~55 vaj (filtri Rit, Stranska rit, Noge, Zgornji del, Core, Moje). Vajo dodaš v trening ali z njo zamenjaš obstoječo.
- Trening > Uredi: premikanje, zamenjava, odstranitev vaj, serije in ponovitve.
- Svoja vaja (npr. s TikToka): ime, povezava do videa, skupina, ritne mišice, opomba. Shrani se v "Moje".

## Vidov program za 75 Hard (`vid.js`)
- 1. 1. – 16. 3. 2027, 5 treningov na teden po približno 1 uro: pon Zgornji A, tor Noge A, čet Zgornji B, pet Mešani, ned Noge B. 1. 1. je uvodni trening.
- Bloki po datumu: uvajanje (do 17. 1.), gradnja (do 7. 2.), lažji teden (do 14. 2.), moč.
- Noge imajo tri različice, ki jih izbere rehab faza (1–2, 3, 4 ali končan rehab).
- Vnosi so vezani na ime vaje, zato se vrstni red tu lahko spreminja. Stari dnevi v `app.js` (`DAYS`) ostanejo zaradi že shranjenih treningov.
