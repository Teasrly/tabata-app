# Tabata app - munkaszabályok

Telefonra telepíthető PWA, GitHub Pages-en fut a `main` ágról (https://teasrly.github.io/tabata-app/).
A felépítés és a gyakori módosítások leírása a README-ben van.

## Kód

- Nincs build lépés és nincs függőség: vanilla HTML, CSS, ES modul JavaScript. Így is maradjon, hacsak a felhasználó mást nem kér.
- Az edzésterv adatai kizárólag a `js/plan.js`-ben vannak. Az `app.js` ne tartalmazzon gyakorlatszöveget.
- **Kiadáskor egyetlen verziószámot emelsz, hat helyen.** Az `sw.js` `V` értékét, és ugyanerre a `?v=` értéket az `index.html`-ben (fonts.css, app.css, app.js), valamint a `js/app.js`-ben (a plan.js import és az `APP_VERSION`).
  - Ha a `?v=` elmarad, a telepített appban a régi service worker a régi kódot adja az új oldal alá, és a képernyő üres marad. Ez a v1 -> v2 frissítésnél tényleg megtörtént.
  - A frissítést a `tools/upgrade_test.mjs` teszteli: régi verzió betöltése service workerrel, majd csere ugyanazon a címen.
- Új fájlt (kép, font, script) vegyél fel az `sw.js` `ASSETS` listájába, különben offline nem lesz meg.
- Az időzítő időbélyeg alapú (`Date.now()`), nem számlálós. Ha a böngésző háttérbe teszi az oldalt, visszatéréskor utoléri magát. Ezt őrizd meg.
- **Nincs beszéd.** A felhasználó kifejezetten nem kér bemondást, csak sípszót. Ne vezess vissza `speechSynthesis`-t vagy hangfelvételt.
- Változtatás után futtasd a `tools/ui_test.mjs`-t: képernyőképek 390x844 (SAFE=47,34) és 375x667 méretben, és gyorsított teljes futás. A képeket nézd is meg.

## Képek

- Egységes fotósor: ugyanaz a férfi modell, sötét stúdió, 16:9, balra a kiinduló, jobbra a végső helyzet. A generálás menete a README-ben van.
- Új képet mindig a `tools/ref/character.png` karakterlappal generálj referenciaként, különben más ember lesz a képen.
- A képgenerálás csak a felhasználó Macén futhat (a kulcs helyi), cloud sessionben nem.
- Az OpenRouter-kulcs a felhasználó gépén, a repón kívül van. Soha ne kerüljön a repóba, és ne írd ki.
- Új kép előtt ellenőrizd a kontaktlapon: stimmel-e a póz a `plan.js` végrehajtási pontjaival, ugyanaz-e az ember, nincs-e levágott végtag.

## Nyelv és szöveg

- A felület magyar, mindig helyes ékezetekkel. HTML-ben ne használj entity-t vagy `\uXXXX` escape-et ékezetes betűkre.
- Emoji tilos. Gondolatjel helyett mindig sima kötőjel (-).
- A gyakorlatok neve angol marad (ahogy a kártyákon), alattuk magyar alcím.
- Végrehajtási pontok: legfeljebb 3 rövid pont és egy tipp. Birtokos testrész ("a térded"), nincs pontosvessző, nincs zárójeles instrukció.

## Megjelenés

- Blokkonként egy szín (bemelegítés sárga, mobilitás cián, erősítés zöld, fat burner narancs, levezetés lila), csak jelzésre: gyűrű, blokkcímke, pontok. Pihenőben a gyűrű szürke.
- Csak hajszálvonalak. Vastag színes bal oldali sáv és dupla vonal nincs. Szimbólum csak ott, ahol jelent valamit.
- Sötét téma visszafogottan, ne majdnem fekete.
- Az időzítő legyen 1-2 méterről olvasható, ezt a méretet ne csökkentsd.
