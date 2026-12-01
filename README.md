# Tabata - Full Body Mobility & Fat Burner

Telefonra telepíthető időzítős edzésvezető (PWA). A "Full Body Mobility & Fat Burner" edzéstervet vezeti végig:
bemelegítés, mobilitás, erősítés, fat burner és levezetés, 60, 75 vagy 90 perces változatban.

**Élő változat:** https://teasrly.github.io/tabata-app/

## Telepítés a telefonra

- **iPhone (Safari):** nyisd meg a linket, Megosztás gomb, majd "Főképernyőhöz adás".
- **Android (Chrome):** nyisd meg a linket, jobb felső menü, majd "Alkalmazás telepítése" vagy "Hozzáadás a kezdőképernyőhöz".

Ezután ikonról indul, teljes képernyőn, és egy betöltés után internet nélkül is működik.

## Mit tud

- Kártyás edzésképernyő: blokk, gyakorlat, kép, visszaszámláló gyűrű, munka/pihenő/kör, végrehajtási pontok, következő gyakorlat.
- 60/75/90 perces változat (az erősítés 3/4/5, a fat burner 2/4/6 kör), blokkok ki-be kapcsolhatók.
- Hangjelzés az utolsó 3 másodpercben és fázisváltáskor, magyar hangbemondás (következő gyakorlat, oldalcsere, új kör, új blokk).
- Oldalcsere félidőben (pl. World's Greatest Stretch, nyújtások), légzésvezetés a Deep Breathingnél.
- Szünet, előre-hátra léptetés; edzés közben a képernyő nem alszik el.
- Előzmények a telefonon (localStorage), heti beosztás és négyhetes terv.

## Felépítés

```
index.html             képernyők (kezdőlap, edzés, befejezés)
css/app.css            megjelenés
js/plan.js             AZ EDZÉSTERV: blokkok, gyakorlatok, szövegek, időtartamok
js/app.js              időzítő, hangok, megjelenítés
sw.js                  offline gyorsítótár (verziószám: CACHE)
img/photo/<id>.jpg     fotók (15 gyakorlathoz)
img/fig/<id>.svg       pálcikaábrák (mind a 27 gyakorlathoz)
tools/                 képkinyerés a ChatGPT-s forrásanyagokból, ikonkészítés
```

Nincs build lépés: sima HTML, CSS és JavaScript, a GitHub Pages közvetlenül a `main` ágból szolgálja ki.

## Gyakori módosítások

- **Szöveg, időtartam, körszám:** `js/plan.js`.
- **Új vagy lecserélt fotó** (pl. férfi modellel): tedd a képet `img/photo/<id>.jpg` néven a mappába (kb. 16:9, legalább 800 px széles),
  a gyakorlatnál a `plan.js`-ben legyen `photo: true`, és vedd fel az azonosítót az `sw.js` `PHOTOS` listájába.
- **Minden módosítás után** emeld a `CACHE` verziót az `sw.js`-ben (és az `APP_VERSION`-t az `app.js`-ben), különben a telepített app a régi fájlokat mutatja.

## Helyi futtatás

```bash
python3 -m http.server 8000
```

Utána: http://localhost:8000 (a modulok miatt fájlként megnyitva nem működik).
