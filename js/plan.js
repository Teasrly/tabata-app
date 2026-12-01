// Az edzésterv adatai: "Full Body Mobility & Fat Burner" (ChatGPT-s terv alapján).
// Új gyakorlat vagy szöveg módosítása csak ebben a fájlban kell.
//
// Gyakorlat mezői:
//   id      - fájlnév-azonosító: img/photo/<id>.jpg (ha photo: true) és img/fig/<id>.svg
//   name    - eredeti (angol) név, ahogy a kártyán szerepel
//   hu      - magyar alcím
//   cues    - végrehajtási pontok (a kártyán pipával)
//   tip     - opcionális, halványabb megjegyzés
//   photo   - van-e fotó (különben a pálcikaábra jelenik meg)
//   dur     - opcionális, eltérő munkaidő másodpercben (a blokk alapértéke helyett)
//   switch  - opcionális oldalcsere félidőben: { labels: [első fele, második fele], say: bemondás }
//   breath  - opcionális légzésvezetés: [belégzés mp, kilégzés mp]

const SIDES = { labels: ["1. oldal", "2. oldal"], say: "Oldalcsere." };

export const PLAN = {
  title: "Full Body Mobility & Fat Burner",
  subtitle: "Teljes testes mobilitás, funkcionális erősítés és állóképesség. Saját testsúllyal, otthon vagy edzőteremben.",
  versions: [60, 75, 90],
  defaultVersion: 60,
};

export const BLOCKS = [
  {
    id: "warmup",
    name: "Bemelegítés",
    color: "#f2c14e",
    work: 60,
    rest: 0,
    restLabel: "Váltás",
    rounds: { 60: 2, 75: 2, 90: 2 },
    note: "60 mp gyakorlatonként, 2 kör. Fokozatosan emeld a pulzust.",
    exercises: [
      { id: "jumping-jack", name: "Jumping Jack", hu: "Terpesz-zár szökdelés",
        cues: ["Ugorj terpeszbe, a karokat emeld a fejed fölé.", "Ugorj vissza zárt állásba.", "Könnyítve: ugrás helyett lépj ki oldalra."] },
      { id: "arm-circles", name: "Arm Circles", hu: "Karkörzés",
        cues: ["Nyújtott karral körözz előre.", "Félidőben válts, és körözz hátra.", "Fokozatosan egyre nagyobb körökkel."],
        switch: { labels: ["Előre", "Hátra"], say: "Most hátra." } },
      { id: "hip-circles", name: "Hip Circles", hu: "Csípőkörzés",
        cues: ["Kéz a csípőn.", "Medencével körözz egyik irányba.", "Félidőben válts irányt."],
        switch: { labels: ["Egyik irány", "Másik irány"], say: "Irányváltás." } },
      { id: "squat-to-reach", name: "Squat to Reach", hu: "Guggolás nyújtózással",
        cues: ["Csípő hátra-le, guggolj le.", "Állj fel, és nyújtózz magasra, karok a fej fölé.", "Egyenletes, folyamatos tempó."] },
      { id: "inchworm", name: "Inchworm Walkout", hu: "Kisétálás plankbe",
        cues: ["Hajolj előre, tedd le a kezed a talajra.", "Kézzel sétálj ki plankbe.", "Sétálj vissza, és állj fel."] },
    ],
  },
  {
    id: "mobility",
    name: "Mobilitás",
    color: "#4dd4dc",
    work: 60,
    rest: 15,
    restLabel: "Váltás",
    rounds: { 60: 2, 75: 2, 90: 2 },
    note: "60 mp munka / 15 mp váltás · 2 kör. Lassú, kontrollált mozgás.",
    exercises: [
      { id: "worlds-greatest-stretch", name: "World’s Greatest Stretch", hu: "Kitörés törzsfordítással", photo: true,
        cues: ["Nagy kitörés, a hátsó térd a talajon.", "Fordítsd a törzsedet, és nyújtsd a kart a plafon felé.", "Mindkét oldalon végezd (kb. 30-30 mp)."],
        switch: SIDES },
      { id: "hip-90-90", name: "90/90 Hip Switch", hu: "Csípőforgatás ülésben", photo: true,
        cues: ["Ülj 90/90 helyzetbe (elöl és oldalt hajlított térdek).", "Kontrolláltan fordítsd át a térdeket a másik oldalra.", "Folyamatos, nyugodt mozgás."] },
      { id: "deep-squat-pry", name: "Deep Squat Pry", hu: "Mélyguggolás térdnyitással", photo: true,
        cues: ["Menj mély guggolásba, a sarkad maradjon a talajon.", "Könyököddel finoman nyisd a térdeket.", "Helyezd át a súlyt jobbra-balra, mobilizálva a csípőt és a bokát."] },
      { id: "thoracic-rotation", name: "Thoracic Rotation", hu: "Hátgerinc-forgatás négykézláb", photo: true,
        cues: ["Helyezkedj négykézláb helyzetbe, egyik kezed a tarkódon.", "Fordítsd a könyököd a plafon felé, nyisd a mellkast.", "Félidőben válts oldalt."],
        switch: SIDES },
      { id: "cossack-squat", name: "Cossack Squat", hu: "Oldalirányú guggolás", photo: true,
        cues: ["Állj széles terpeszbe.", "Told a csípőd az egyik oldalra mély guggolásba, a másik láb nyújtva marad.", "Váltogasd az oldalakat, tartsd a törzsed egyenesen."] },
      { id: "downdog-cobra", name: "Downward Dog to Cobra", hu: "Lefelé néző kutyából kobrába", photo: true,
        cues: ["Indulj lefelé néző kutya pózból (csípő magasra).", "Kontrolláltan gördülj előre kobra pózba (mellkas nyit, vállak hátra).", "Folyamatos, áramló mozgás."],
        tip: "Ne erőltesd a derekad; lassan lélegezz." },
    ],
  },
  {
    id: "strength",
    name: "Erősítés",
    color: "#7ddc6f",
    work: 45,
    rest: 15,
    restLabel: "Pihenő",
    rounds: { 60: 3, 75: 4, 90: 5 },
    note: "45 mp munka / 15 mp pihenő. A technika legyen az első.",
    exercises: [
      { id: "squat-knee-drive", name: "Squat to Knee Drive", hu: "Guggolás térdemeléssel", photo: true,
        cues: ["Guggolj le csípőszéles terpeszben.", "Állj fel, és emeld az egyik térdedet magasra.", "Váltogasd a lábakat, tartsd a tempót."],
        tip: "Tartsd stabilan a törzsed." },
      { id: "pushup-rotation", name: "Push-up to Rotation", hu: "Fekvőtámasz törzsfordítással", photo: true,
        cues: ["Végezz egy fekvőtámaszt.", "Tolódj fel, majd fordulj oldalsó plankbe, és nyújtsd a karod a plafon felé.", "Váltogasd az oldalakat."],
        tip: "Könnyítve térdtámasszal." },
      { id: "reverse-lunge-reach", name: "Reverse Lunge to Reach", hu: "Hátralépéses kitörés karnyújtással", photo: true,
        cues: ["Lépj hátra kitörésbe, az első térd kb. 90°-ban.", "Állj fel, és nyújtsd a karod a fej fölé.", "Váltogasd a lábakat, tartsd a törzsed stabilan."],
        tip: "Az első térded kövesse a lábfejed irányát." },
      { id: "bear-crawl", name: "Bear Crawl", hu: "Medvejárás", photo: true,
        cues: ["Helyezkedj négykézláb helyzetbe, a térdek pár cm-re a talaj felett.", "Haladj előre néhány lépést, majd hátra.", "Tartsd a törzsed stabilan, a hátad egyenesen."],
        tip: "Ellentétes kézzel és lábbal lépj." },
      { id: "glute-bridge-march", name: "Glute Bridge March", hu: "Csípőemelés váltott térdemeléssel", photo: true,
        cues: ["Hanyatt fekve emeld meg a csípőd.", "Emeld fel az egyik lábad, tedd vissza, majd válts oldalt.", "A csípő végig maradjon fent."],
        tip: "A medencéd ne billenjen el." },
    ],
  },
  {
    id: "fatburner",
    name: "Fat Burner",
    color: "#ff9a4d",
    work: 40,
    rest: 20,
    restLabel: "Pihenő",
    rounds: { 60: 2, 75: 4, 90: 6 },
    note: "40 mp munka / 20 mp pihenő. Az első kör kb. 65-70%-os intenzitású legyen, utána fokozatosan gyorsíts.",
    exercises: [
      { id: "burpee", name: "Burpee", hu: "Négyütemű fekvőtámasz", photo: true,
        cues: ["Guggolj le, tedd le a kezed.", "Lépj vagy ugorj ki plankbe, majd vissza guggolásba.", "Állj fel; az ugrás opcionális."],
        tip: "Könnyített verzió: ugrás és fekvőtámasz nélkül." },
      { id: "mountain-climbers", name: "Mountain Climbers", hu: "Hegymászó gyakorlat", photo: true,
        cues: ["Magas plank, kezek a vállak alatt.", "Húzd az egyik térded a mellkasod felé.", "Dinamikusan válts lábat."],
        tip: "A vállad maradjon a csuklód fölött." },
      { id: "skater-jumps", name: "Skater Jumps", hu: "Korcsolyázó szökdelés", photo: true,
        cues: ["Szökdelj oldalra, érkezz az egyik lábadra.", "A másik lábat vidd keresztbe hátra.", "Válts oldalt, kontrollált érkezéssel."],
        tip: "Finoman érkezz; könnyítve oldalra lépj." },
      { id: "kick-through", name: "Kick Through", hu: "Oldalirányú lábkinyújtás", photo: true,
        cues: ["Lebegő négykézláb helyzet, térdek a talaj fölött.", "Fordulj oldalra, és nyújtsd át az egyik lábad a törzsed alatt.", "Térj vissza, majd válts oldalt."],
        tip: "Kontrolláltan fordulj." },
      { id: "high-knees", name: "High Knees", hu: "Térdemeléses helyben futás",
        cues: ["Helyben futás váltott, magas térdemeléssel.", "Tartsd egyenesen a törzsed."],
        tip: "Könnyítve: menetelj helyben." },
    ],
  },
  {
    id: "cooldown",
    name: "Levezetés",
    color: "#a48cf0",
    work: 60,
    rest: 0,
    restLabel: "Váltás",
    rounds: { 60: 1, 75: 1, 90: 1 },
    note: "Fokozatos pulzuscsökkentés, nyugodt légzés, fájdalommentes nyújtás.",
    exercises: [
      { id: "couch-stretch", name: "Couch Stretch", hu: "Csípőhorpasz- és combnyújtás", dur: 120,
        cues: ["Hátsó lábszár a falnál vagy a kanapén, térd a talajon.", "A medencét billentsd enyhén előre.", "60 mp oldalanként."],
        switch: SIDES },
      { id: "pigeon-stretch", name: "Pigeon Stretch", hu: "Galamb póz", dur: 120,
        cues: ["Elöl hajlított láb, hátul nyújtott.", "Farizom és csípő nyújtása.", "60 mp oldalanként."],
        tip: "Ne erőltesd a térdet.", switch: SIDES },
      { id: "hamstring-stretch", name: "Hamstring Stretch", hu: "Combhajlító-nyújtás", dur: 120,
        cues: ["Ülésben nyújtsd ki az egyik lábad.", "Csípőből dőlj a nyújtott láb felé.", "60 mp oldalanként."],
        switch: SIDES },
      { id: "childs-pose", name: "Child’s Pose", hu: "Gyermekpóz", dur: 60,
        cues: ["Csípő a sarok felé, karok előre.", "Lazítsd a hátad és a vállad.", "Nyugodt, mély légzés."] },
      { id: "supine-twist", name: "Supine Spinal Twist", hu: "Fekvő gerincrotáció", dur: 120,
        cues: ["Hanyatt fekve hajlítsd be a térdeid.", "Engedd a térdeket oldalra, a vállak a talajon maradnak.", "60 mp oldalanként."],
        switch: SIDES },
      { id: "deep-breathing", name: "Deep Breathing", hu: "Mély légzés", dur: 60,
        cues: ["Hanyatt, térd hajlítva.", "4 mp belégzés, 6 mp kilégzés.", "Kövesd a kör feliratát."],
        breath: [4, 6] },
    ],
  },
];

// Heti beosztás és négyhetes fejlődési terv (a PDF 4. oldala alapján)
export const WEEK = [
  ["Hétfő", "Full Body Mobility + Fat Burner, 75 perc"],
  ["Kedd", "30-45 perc tempós séta"],
  ["Szerda", "Full Body Mobility + Fat Burner, 60 perc"],
  ["Csütörtök", "Aktív regeneráció, könnyű mobilitás"],
  ["Péntek", "Full Body Mobility + Fat Burner, 75-90 perc"],
  ["Szombat", "Séta, biciklizés vagy úszás"],
  ["Vasárnap", "Pihenő"],
];

export const PROGRESSION = [
  ["1. hét", "5-6/10, technika", "60 perc"],
  ["2. hét", "6-7/10", "75 perc"],
  ["3. hét", "7-8/10", "75-90 perc"],
  ["4. hét", "5-6/10, regeneráció", "60 perc"],
];

export const NOTES =
  "Az első alkalommal a 60 perces verzió ajánlott. A mobilitásnál ne kapkodj, az erősítésnél a technika legyen az első, " +
  "a kondicionálásnál pedig a kontrollált dinamika. Éles ízületi fájdalom esetén állj meg.";

// A blokkok közötti átállás ideje (mp), ha a blokknak nincs saját pihenője
export const BLOCK_TRANSITION = 15;
// Visszaszámlálás az edzés elején (mp)
export const PREP = 10;
