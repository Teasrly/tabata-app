# Tabata v2 - felület és szöveg: tervezési specifikáció

A v2 (2026.12.01.) tervezési alapja. Egy Fable modellen futó tervező ügynök átnézte a v1 képernyőképeit és kódját, a javaslatai Gergő döntéseihez igazítva kerültek ide:
- **Nincs beszéd.** Csak sípszó szól, néma módban is.
- **Az angol gyakorlatnév marad elsődleges.** Alatta magyar alcím.
- **A blokkcímkék változatlanok:** BEMELEGÍTÉS, MOBILITÁS, ERŐSÍTÉS, FAT BURNER, LEVEZETÉS.

A dizájn mintája a ChatGPT-s összesítő kártyaterv (10 telefonos kártya rácsban).

**Eltérések a megvalósításban:**
- **Méretezés:** a kép és a gyűrű mérete a ténylegesen használható magasságból számolódik, a biztonsági sávok nélkül (`--avail` az `app.css`-ben).
- **"Utána" sor:** a görgethető részen kívül, a vezérlők fölé rögzítve kapott helyet.
- **Kezdés gomb:** teli, világos gomb lett a hajszálvonalas helyett, mert az erősebb főgomb.

## 1. A v1 fő hibái, hatás szerint

1. **Az időzítő nem főszereplő.** 116 px-es gyűrű 44 px-es számmal, 2 m-ről olvashatatlan. A legnagyobb színes elem a lejátszás gomb.
2. **Munka, pihenő és felkészülés ugyanaz a képernyő.** Csak a gyűrű színe és egy 13 px-es felirat más.
3. **A szünet hibás.** A szám `visibility: hidden`-nel villog, így üres gyűrűt mutat. A "SZÜNET" szó a pihenővel keverhető.
4. **Háromféle képstílus.** A 64x44-es bélyegkép olvashatatlan.
5. **Halott vagy rossz információ:**
   - "Váltás -".
   - "Munka 60 mp" a gyűrű mellett (duplikált).
   - Felül az angol terv neve és egy felirat nélküli "1:00:15".
   - "53 munkaszakasz".
   - Blokkváltáskor "KÖVETKEZŐ BLOKK" egy gyakorlatnév fölött.
6. **Lapos tipográfia.** Minden 13 és 26 px között van. A 3 px-es haladásjelző nem látszik.
7. **Nincs mozgás.** A lépések keményen váltanak, a gyűrű 100 ms-os ugrásokkal fogy.
8. **A kezdőlap űrlapnak néz ki.**
   - A cím két sorba törik.
   - Generikus fehér gomb.
   - Szöveges pipa- és nyíl-karakterek.
   - Az "Összesen 60 perc" cián, ami a mobilitás színe, tehát félrevezető.

## 2. Specifikáció (390 px széles)

**Betűtípus.**
- Barlow 400/600 a szöveghez, Barlow Condensed 600 az időzítő számjegyeihez.
- OFL licenc, latin-ext woff2, önállóan hosztolva a `fonts/` mappában, a Google Fonts-ról.
- Ellenőrizd az ő, ű és Ő, Ű betűket és a táblázatos számjegyeket. Ha nincs `tnum`, minden számjegy kapjon fix 0.56em szélességű helyet.
- A fontok kerüljenek be az `sw.js` ASSETS listájába.

**Színtokenek.**

| Token | Érték |
|---|---|
| `--bg` | #1b2027 |
| `--panel` | #232a33 |
| `--panel-2` | #2c343e |
| `--line` | #36404b (csak 1 px) |
| `--text` | #eef1f4 |
| `--text-2` | #b9c2cc |
| `--muted` | #8f9aa6 |
| `--rest` | #aeb7c2 |

A blokkszínek maradnak (`plan.js`). Az `--accent` megszűnik, az összesítő és befejező számok fehérek.

**Betűméret-skála.**

| Elem | Méret és vastagság |
|---|---|
| Időzítő számjegyei | 120 / 600 condensed |
| Blokk-bemutató cím | 40 / 600 |
| Gyakorlatnév | 28 / 600 |
| Végrehajtási pontok pihenőben | 17 / 400 |
| Folyószöveg | 15 / 400 |
| Címkék | 12 / 600, nagybetű, +0.06em |

**Edzésképernyő-váz** (minden állapotban közös), fentről lefelé:

| Sáv | Magasság | Tartalom |
|---|---|---|
| Felső sáv | 44 | Vissza gomb; blokknév blokkszínnel, 12 px nagybetű; jobbra "még 50:15" |
| Haladásjelző | 4 | 5 blokkszínű szakasz |
| Név | kb. 64 | Angol név 28 px, alatta magyar alcím 15 px, `--text-2` színnel |
| Kép | 358x201 | 16:9, sarokív 12. A háttere `--panel`, így a jövőbeli sötét stúdiófotóknak nem lesz kerete. A mostani képek egyelőre maradnak |
| Időzítő sor | 208 | Gyűrű 208 px, vonalvastagság 10, számjegyek 120 px. Jobbra 134 px széles oszlop három sorral, hajszálvonallal elválasztva: Kör 1/4, Gyakorlat 3/5, Pihenő 15 mp (ha nincs pihenő, ez a sor elmarad) |
| Rugalmas zóna | kb. 100 | Állapottól függ |
| Vezérlők | 64 | Előző, megállítás, következő. A megállítás 52 px-es, hajszálvonalas körvonal, nem színes kitöltés |

740 px alatti magasságnál a kép 160 px, a gyűrű 176 px, a számjegy 100 px. 375x667-en is működnie kell.

**Állapotok.**
- **Munka.**
  - Blokkszínű gyűrű, fehér számjegyek.
  - A gyűrű felirata csak akkor látszik, ha információt hordoz: "EGYIK OLDAL" / "MÁSIK OLDAL", "ELŐRE" / "HÁTRA", "EGYIK IRÁNY" / "MÁSIK IRÁNY", "BELÉGZÉS" / "KILÉGZÉS".
  - A rugalmas zónában a végrehajtási pontok (16 px) és egy szöveges "Utána: <név>" sáv, bélyegkép nélkül.
- **Pihenő.**
  - Gyűrű és számjegy `--rest` színű, a felirat "PIHENŐ" vagy "VÁLTÁS".
  - A név fölött "KÖVETKEZIK", a képen a következő gyakorlat.
  - A végrehajtási pontok 17 px-esek, mert ilyenkor olvassa őket. Nincs "Utána" sáv.
- **Felkészülés.** Mint a pihenő, "KÉSZÜLJ" felirattal, a név fölött "ELSŐ GYAKORLAT".
- **Blokk-bemutató.** A meglévő 15 mp-es blokkváltó pihenő erre változik.
  - A név helyén a blokknév 40 px-en, blokkszínnel.
  - Egy sor a blokkról, például "5 gyakorlat · 3 kör · 45 mp munka, 15 mp pihenő".
  - A képen az első gyakorlat, alatta a neve.
- **Megállítva.** A számjegy 45%-os átlátszósággal, villogás nélkül, a felirat "MEGÁLLÍTVA".
- **Kilépés.** Appon belüli alsó lap a `confirm()` helyett.
  - Szöveg: "Befejezed az edzést? Az eddigi időt elmentem."
  - Gombok: "Folytatom" és "Befejezem".

**Kezdőlap**, fentről lefelé:
1. Szemöldökfelirat, a cím 26 px-en egy sorban.
2. 60/75/90 választó, 56 px magas.
3. Öt blokksor, egyenként 56 px: 8 px-es pötty, név, percek jobbra igazítva, 13 px-es alsor, SVG pipa.
4. Rögzített alsó sáv: "Összesen 60 perc" fehérrel, és egy 56 px-es "Kezdés" gomb hajszálvonalas körvonallal, fehér szöveggel.
5. Alatta hajszálvonalas sorok SVG nyíllal: Sípszó kapcsoló, "Mire figyelj?", heti terv, "Korábbi edzések".

**Befejezés.** Felülre igazítva:
- "Szép munka!" 34 px-en.
- Az összidő 72 px-en, condensed számjegyekkel.
- Blokkonként egy hajszálvonalas sor: pötty, név, percek.
- "Kész" gomb.

**Mozgás.**
- A gyűrű `requestAnimationFrame`-mel fogy.
- Lépésváltáskor 180 ms-os áttűnés.
- Az utolsó 3 másodpercben másodpercenként 1.00-ról 1.06-ra nagyuló számjegy.
- Munka és pihenő között 250 ms-os színátmenet a gyűrűn.
- A `prefers-reduced-motion` beállítást tartsd tiszteletben.

**Hang.**
- Teljesen kikerül a `speechSynthesis` és a "Hangbemondás" kapcsoló.
- WebAudio sípszó:
  - 3-2-1 rövid jelzés.
  - Munka kezdetekor hosszú, magas hang.
  - Pihenő kezdetekor rövidebb, mély hang.
  - Oldal- vagy irányváltáskor dupla jelzés.
  - A végén hármas.
- A hang feloldásakor: `if (navigator.audioSession) navigator.audioSession.type = "playback"`, hogy iPhone-on néma módban is szóljon. Gergő nem hallgat közben zenét.

## 3. Szövegek

### Magyar alcímek (az angol név marad elsődleges)

| id | Új magyar alcím |
|---|---|
| jumping-jack | Terpeszugrás |
| arm-circles | Karkörzés |
| hip-circles | Csípőkörzés |
| squat-to-reach | Guggolás nyújtózással |
| inchworm | Kisétálás fekvőtámaszba |
| worlds-greatest-stretch | Kitörés törzsfordítással |
| hip-90-90 | Csípőforgatás ülve |
| deep-squat-pry | Mélyguggolás térdnyitással |
| thoracic-rotation | Törzsfordítás négykézláb |
| cossack-squat | Kozákguggolás |
| downdog-cobra | Lefelé néző kutyából kobra |
| squat-knee-drive | Guggolás térdemeléssel |
| pushup-rotation | Fekvőtámasz kifordulással |
| reverse-lunge-reach | Hátralépő kitörés nyújtózással |
| bear-crawl | Medvejárás |
| glute-bridge-march | Csípőemelés váltott lábbal |
| burpee | Négyütemű fekvőtámasz |
| mountain-climbers | Hegymászó |
| skater-jumps | Korcsolyázó szökdelés |
| kick-through | Átrúgás négykézlábról |
| high-knees | Magas térdemelés |
| couch-stretch | Csípőhajlító-nyújtás |
| pigeon-stretch | Galambpóz |
| hamstring-stretch | Combhajlító-nyújtás |
| childs-pose | Gyermekpóz |
| supine-twist | Fekvő gerinccsavarás |
| deep-breathing | Mély légzés |

### Végrehajtási pontok és tervszöveg (`js/plan.js`)

**Szabályok:**
- Birtokos testrész: "a térded", nem "a térdek".
- Nincs pontosvessző és nincs zárójeles instrukció.
- Legfeljebb 3 rövid pont és egy tipp gyakorlatonként.

**Átírások:**

| v1 | Új |
|---|---|
| Teljes testes mobilitás, funkcionális erősítés és állóképesség. Saját testsúllyal, otthon vagy edzőteremben. | Teljes testet átmozgató edzés saját testsúllyal: mobilitás, erősítés, zsírégetés. |
| 1. oldal / 2. oldal | Egyik oldal / Másik oldal |
| Fokozatosan emeld a pulzust. | Fokozatosan vidd fel a pulzusod. |
| A technika legyen az első. | A technika az első. |
| Az első kör kb. 65-70%-os intenzitású legyen, utána fokozatosan gyorsíts. | Az első kört kb. 70%-on csináld, utána fokozatosan gyorsíts. |
| Fokozatos pulzuscsökkentés, nyugodt légzés, fájdalommentes nyújtás. | Engedd le a pulzusod, lélegezz nyugodtan, és csak fájdalom nélkül nyújts. |
| Ugorj terpeszbe, a karokat emeld a fejed fölé. | Ugorj terpeszbe, a karod lendítsd a fejed fölé. |
| Medencével körözz egyik irányba. | Körözz a csípőddel az egyik irányba. |
| Csípő hátra-le, guggolj le. | Told hátra a csípőd, és guggolj le. |
| Állj fel, és nyújtózz magasra, karok a fej fölé. | Állj fel, és nyújtózz a plafon felé. |
| Kézzel sétálj ki plankbe. | Sétálj ki a kezeddel fekvőtámaszba. |
| Fordítsd a törzsedet, és nyújtsd a kart a plafon felé. | Fordulj ki, a karod nyújtsd a plafon felé. |
| Mindkét oldalon végezd (kb. 30-30 mp). | Félidőben oldalt váltasz. |
| Ülj 90/90 helyzetbe (elöl és oldalt hajlított térdek). | Ülj le: egyik térded elöl, a másik oldalt, mindkettő derékszögben. |
| Kontrolláltan fordítsd át a térdeket a másik oldalra. | Lassan fordítsd át a térdeidet a másik oldalra. |
| Könyököddel finoman nyisd a térdeket. | A könyököddel finoman told szét a térdeidet. |
| Helyezd át a súlyt jobbra-balra, mobilizálva a csípőt és a bokát. | Ringasd a súlyod jobbra-balra, hogy lazuljon a csípőd és a bokád. |
| Helyezkedj négykézláb helyzetbe, egyik kezed a tarkódon. | Állj négykézlábra, az egyik kezed tedd a tarkódra. |
| ...nyisd a mellkast. | ...nyisd ki a mellkasod. |
| Told a csípőd az egyik oldalra mély guggolásba, a másik láb nyújtva marad. | Ereszkedj le az egyik lábadra, a másik maradjon nyújtva. |
| Váltogasd az oldalakat, tartsd a törzsed egyenesen. | Válts oldalt, a hátad maradjon egyenes. |
| Indulj lefelé néző kutya pózból (csípő magasra). | Indulj lefelé néző kutyából, a csípőd told magasra. |
| Kontrolláltan gördülj előre kobra pózba (mellkas nyit, vállak hátra). | Lassan ereszkedj előre kobrába: mellkas ki, váll hátra. |
| Folyamatos, áramló mozgás. | Folyamatosan, megállás nélkül. |
| Ne erőltesd a derekad; lassan lélegezz. | Ne feszítsd a derekad, lélegezz lassan. |
| Állj fel, és emeld az egyik térdedet magasra. | Állj fel, és húzd fel az egyik térded. |
| Váltogasd a lábakat, tartsd a tempót. | Felváltva, egyenletes tempóban. |
| Végezz egy fekvőtámaszt. | Csinálj egy fekvőtámaszt. |
| Tolódj fel, majd fordulj oldalsó plankbe, és nyújtsd a karod a plafon felé. | Nyomd ki magad, fordulj oldalra, a felső karod nyújtsd a plafon felé. |
| Könnyítve térdtámasszal. | Könnyítve: térdelő fekvőtámasz. |
| ...az első térd kb. 90°-ban. | ...az elülső térded derékszögben. |
| Az első térded kövesse a lábfejed irányát. | Az elülső térded a lábfejed irányába nézzen. |
| Helyezkedj négykézláb helyzetbe, a térdek pár cm-re a talaj felett. | Négykézláb emeld el a térded pár centire a talajtól. |
| Haladj előre néhány lépést, majd hátra. | Lépj néhányat előre, aztán hátra. |
| Tartsd a törzsed stabilan, a hátad egyenesen. | A hasad feszes, a hátad egyenes. |
| A csípő végig maradjon fent. | A csípőd végig maradjon fent. |
| Állj fel; az ugrás opcionális. | Állj fel, a végén ugorhatsz is. |
| Könnyített verzió: ugrás és fekvőtámasz nélkül. | Könnyítve: ugrás és fekvőtámasz nélkül. |
| Magas plank, kezek a vállak alatt. | Fekvőtámasz-helyzet, a kezed a vállad alatt. |
| Dinamikusan válts lábat. | Gyorsan váltogasd a lábad. |
| A másik lábat vidd keresztbe hátra. | A másik lábad lendítsd keresztbe hátra. |
| Válts oldalt, kontrollált érkezéssel. / Finoman érkezz; könnyítve oldalra lépj. | Ugorj át a másik oldalra, puhán érkezz. / Könnyítve: ugrás helyett lépj. |
| Lebegő négykézláb helyzet, térdek a talaj fölött. | Négykézláb, a térded a talaj fölött lebeg. |
| Fordulj oldalra, és nyújtsd át az egyik lábad a törzsed alatt. | Fordulj ki, és rúgd át az egyik lábad a tested alatt. |
| Kontrolláltan fordulj. | Ne kapkodj, a fordulás legyen pontos. |
| Helyben futás váltott, magas térdemeléssel. | Fuss helyben, a térded húzd csípőmagasságig. |
| Hátsó lábszár a falnál vagy a kanapén, térd a talajon. | Térdelj a fal vagy a kanapé elé, a hátsó lábszárad támaszd neki. |
| A medencét billentsd enyhén előre. | Feszítsd meg a farizmod, a medencéd billentsd be. (Tartalmilag is ez a helyes: farizom-feszítéssel, medence hátrabillentve.) |
| 60 mp oldalanként. | Oldalanként 1 perc. |
| Elöl hajlított láb, hátul nyújtott. / Farizom és csípő nyújtása. | Az elülső lábad hajlítva, a hátsó nyújtva. / A farizmodban és a csípődben érezd a nyúlást. |
| Ülésben nyújtsd ki az egyik lábad. / Csípőből dőlj a nyújtott láb felé. | Ülj le, nyújtsd ki az egyik lábad. / Egyenes háttal, csípőből dőlj a nyújtott lábad fölé. |
| Csípő a sarok felé, karok előre. | Ülj vissza a sarkadra, a karod nyújtsd előre. |
| Engedd a térdeket oldalra, a vállak a talajon maradnak. | Engedd a térdeidet oldalra, a vállad maradjon a talajon. |
| Hanyatt, térd hajlítva. / Kövesd a kör feliratát. | Feküdj hanyatt, behajlított térddel. / Kövesd a kijelzőt: belégzés, kilégzés. |
| WEEK: "Full Body Mobility + Fat Burner, 75 perc" | Edzés, 75 perc |
| Aktív regeneráció, könnyű mobilitás | Aktív pihenő: könnyű átmozgatás |
| 5-6/10, technika | Erősség 5-6/10, a technikára figyelj |
| Az első alkalommal a 60 perces verzió ajánlott. | Elsőre a 60 perces változatot válaszd. |
| ...a kondicionálásnál pedig a kontrollált dinamika... | ...a zsírégetőnél pedig a lendület se menjen a pontosság rovására... |
| Éles ízületi fájdalom esetén állj meg. | Ha éles fájdalmat érzel egy ízületben, állj meg. |

A többi, itt nem szereplő v1-es pontot ugyanezekkel a szabályokkal egyenként nézd át.

### Felületi szövegek (`js/app.js`, `index.html`)

| v1 | Új |
|---|---|
| gyűrűfelirat "szünet" | MEGÁLLÍTVA |
| gyűrűfelirat "munka" | Nincs felirat (csak oldal-, irány- vagy légzésjelzés) |
| Következő gyakorlat: | Utána |
| Utolsó gyakorlat / Utána: edzés vége | Ez az utolsó / Utána vége |
| 6 nyújtás, 1-2 perc gyakorlatonként | 6 nyújtás, egyenként 1-2 perc |
| 60 perces (megszakítva) | 60 perces, félbehagyva |
| `<title>` | Tabata - Full Body Mobility & Fat Burner |
| Edzés indítása | Kezdés |
| Hangjelzés | Sípszó |
| Hangbemondás | Kikerül |
| Előzmények | Korábbi edzések |
| munkaszakasz | gyakorlat |
| Vissza a kezdőlapra | Kész |
| Kilépsz az edzésből? ... | Befejezed az edzést? Az eddigi időt elmentem. |
