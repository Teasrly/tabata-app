# Tabata - Full Body Mobility & Fat Burner

Telefonra telepíthető időzítős edzésvezető (PWA). A "Full Body Mobility & Fat Burner" edzéstervet vezeti végig:
bemelegítés, mobilitás, erősítés, fat burner és levezetés, 60, 75 vagy 90 perces változatban.

**Élő változat:** https://teasrly.github.io/tabata-app/

## Telepítés a telefonra

- **iPhone (Safari):** nyisd meg a linket, Megosztás gomb, majd "Főképernyőhöz adás".
- **Android (Chrome):** nyisd meg a linket, jobb felső menü, majd "Alkalmazás telepítése" vagy "Hozzáadás a kezdőképernyőhöz".

Ezután ikonról indul, teljes képernyőn, és egy betöltés után internet nélkül is működik.

## Mit tud

- **Edzésképernyő:** gyakorlatkártya fotóval (kiinduló és végső helyzet), nagy, 1-2 méterről is olvasható visszaszámláló gyűrű, kör és gyakorlat számláló, végrehajtási pontok, és a következő gyakorlat neve.
- **Állapotok:** munka (blokkszínű gyűrű), pihenő (szürke gyűrű, a következő gyakorlat), blokk-bemutató a blokkok között, megállítva.
- **Változatok:** 60/75/90 perc (az erősítés 3/4/5, a fat burner 2/4/6 kör), a blokkok egyenként ki-be kapcsolhatók.
- **Hang:** csak sípszó (3-2-1, indulás, pihenő, oldalcsere, vége), beszéd nincs. iPhone-on néma módban is szól.
- **Kényelem:** a gyűrűn látszik az oldalcsere (Egyik oldal / Másik oldal) és a légzésvezetés (Belégzés / Kilégzés). Edzés közben nem alszik el a képernyő. Az előzmények a telefonon maradnak.

## Felépítés

```
index.html                képernyők (kezdőlap, edzés, befejezés)
css/app.css               megjelenés
js/plan.js                AZ EDZÉSTERV: blokkok, gyakorlatok, szövegek, időtartamok
js/app.js                 időzítő, sípszó, megjelenítés
sw.js                     offline gyorsítótár (verziószám: CACHE)
fonts/                    Barlow és Barlow Condensed (OFL), önállóan hosztolva
img/photo/<id>.webp       gyakorlatfotók, 1280x720
tools/generate_photos.mjs fotógenerálás OpenRouteren (Gemini 3 Pro Image), karakterlap-referenciával
tools/ref/character.png   a karakterlap: ezzel kell generálni minden új képet (ugyanaz a modell)
tools/photo_brief.json    a fotók mesterpromptja és a gyakorlatonkénti pózleírások
tools/finalize_photos.py  a kiválasztott képek WebP-re alakítása (tools/photo_choice.json alapján)
tools/contact_sheet.py    kontaktlap a képek átnézéséhez
tools/ui_test.mjs         felületi teszt fej nélküli Chrome-mal (képernyőképek, gyorsított futás)
tools/upgrade_test.mjs    frissítési teszt (régi verzióról az aktuálisra, service workerrel)
tools/make_icons.py       app-ikonok
docs/v2-tervezes.md       a v2 tervezési specifikációja (képernyők, tokenek, szövegszabályok)
```

Nincs build lépés: sima HTML, CSS és JavaScript, a GitHub Pages közvetlenül a `main` ágból szolgálja ki.

## Gyakori módosítások

- **Szöveg, időtartam, körszám:** `js/plan.js`.
- **Új vagy javított fotó:**
  1. `OPENROUTER_API_KEY=... node tools/generate_photos.mjs exercise --ids <id> --ref tools/ref/character.png --run <név>`
  2. A jó képet vedd fel a `tools/photo_choice.json`-ba.
  3. `python tools/finalize_photos.py tools/photo_choice.json`

  A generált nyers képek a `tools/out/` mappába kerülnek (nincs verziókezelve).
- **Minden kiadásnál** emeld a verziót: az `sw.js` `V` értéke, és ugyanez a `?v=` az `index.html`-ben és a `js/app.js`-ben (lásd CLAUDE.md). Különben a telepített app a régi fájlokat mutatja.

## Helyi futtatás és teszt

```bash
python3 -m http.server 8766 --bind 127.0.0.1
```

Utána http://127.0.0.1:8766 (a modulok miatt fájlként megnyitva nem működik).

```bash
SAFE=47,34 node tools/ui_test.mjs shots http://127.0.0.1:8766/ /tmp/shots 390x844
node tools/ui_test.mjs flow http://127.0.0.1:8766/ /tmp/flow 100 70 60
```

## Verziók

- `v1.0.0`: első pilot (női fotók, pálcikaábrák, beépített beszédszintézis).
- `v2.0.0`: egységes férfi modelles fotósor, új edzésképernyő, csak sípszó, átírt magyar szövegek.
- `v2.0.1`: verziózott fájlcímek, hogy a v1-ről frissülő telepített app ne ragadjon be.
