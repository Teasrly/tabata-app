# Tabata app - munkaszabályok

Telefonra telepíthető PWA, GitHub Pages-en fut a `main` ágról (https://teasrly.github.io/tabata-app/).
A felépítés és a gyakori módosítások leírása a README-ben van.

## Kód

- Nincs build lépés és nincs függőség: vanilla HTML, CSS, ES modul JavaScript. Így is maradjon, hacsak a felhasználó mást nem kér.
- Az edzésterv adatai kizárólag a `js/plan.js`-ben vannak; az `app.js` ne tartalmazzon gyakorlatszöveget.
- Minden kiadott módosításnál emeld a `CACHE` verziót az `sw.js`-ben és az `APP_VERSION`-t az `app.js`-ben.
- Új fájlt (kép, script) vegyél fel az `sw.js` `ASSETS` listájába, különben offline nem lesz meg.
- Az időzítő időbélyeg alapú (`Date.now()`), nem számlálós: ha a böngésző háttérbe teszi az oldalt, visszatéréskor utoléri magát. Ezt őrizd meg.

## Nyelv és szöveg

- A felület magyar, mindig helyes ékezetekkel. HTML-ben ne használj entity-t vagy `\uXXXX` escape-et ékezetes betűkre.
- Emoji tilos. Gondolatjel helyett mindig sima kötőjel (-).
- A gyakorlatok neve angol marad (ahogy a kártyákon), alattuk magyar alcím.

## Megjelenés

- A ChatGPT-s kártyaterv a minta: sötét felület, kártyás edzésképernyő, gyűrűs visszaszámláló.
- Blokkonként egy szín (bemelegítés sárga, mobilitás cián, erősítés zöld, fat burner narancs, levezetés lila), csak jelzésre: gyűrű, címke, pipák, lejátszás gomb.
- Csak hajszálvonalak, vastag színes bal oldali sáv és dupla vonal nincs. Szimbólum csak ott, ahol jelent valamit.
- Sötét téma visszafogottan, ne majdnem fekete.
- Változtatás után nézd meg mobil nézetben (390x844), mielőtt késznek mondod.
