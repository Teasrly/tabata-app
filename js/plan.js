// Az edzésterv adatai: "Full Body Mobility & Fat Burner".
// Új gyakorlat vagy szöveg módosítása csak ebben a fájlban kell.
//
// Gyakorlat mezői:
//   id      - azonosító, egyben a kép neve: img/photo/<id>.webp
//   name    - angol név, ahogy a kártyán nagyban szerepel
//   hu      - magyar alcím
//   cues    - végrehajtási pontok (legfeljebb 3)
//   tip     - opcionális, halványabb megjegyzés
//   dur     - opcionális, eltérő munkaidő másodpercben (a blokk alapértéke helyett)
//   switch  - opcionális váltás félidőben: { labels: [első fele, második fele] } (a gyűrűn jelenik meg)
//   breath  - opcionális légzésvezetés: [belégzés mp, kilégzés mp]

const SIDES = { labels: ["Egyik oldal", "Másik oldal"] };

export const PLAN = {
  title: "Full Body Mobility & Fat Burner",
  subtitle: "Teljes testet átmozgató edzés saját testsúllyal: mobilitás, erősítés, zsírégetés.",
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
    note: "Fokozatosan vidd fel a pulzusod.",
    exercises: [
      { id: "jumping-jack", name: "Jumping Jack", hu: "Terpeszugrás",
        cues: ["Ugorj terpeszbe, a karod lendítsd a fejed fölé.", "Ugorj vissza zárt állásba.", "Könnyítve: ugrás helyett lépj ki oldalra."] },
      { id: "arm-circles", name: "Arm Circles", hu: "Karkörzés",
        cues: ["Nyújtott karral körözz előre.", "Félidőben válts, és körözz hátrafelé.", "A körök legyenek egyre nagyobbak."],
        switch: { labels: ["Előre", "Hátra"] } },
      { id: "hip-circles", name: "Hip Circles", hu: "Csípőkörzés",
        cues: ["Tedd a kezed a csípődre.", "Körözz a csípőddel az egyik irányba.", "Félidőben válts irányt."],
        switch: { labels: ["Egyik irány", "Másik irány"] } },
      { id: "squat-to-reach", name: "Squat to Reach", hu: "Guggolás nyújtózással",
        cues: ["Told hátra a csípőd, és guggolj le.", "Állj fel, és nyújtózz a plafon felé.", "Egyenletes, folyamatos tempóban."] },
      { id: "inchworm", name: "Inchworm Walkout", hu: "Kisétálás fekvőtámaszba",
        cues: ["Hajolj előre, és tedd le a kezed a talajra.", "Sétálj ki a kezeddel fekvőtámaszba.", "Sétálj vissza, és állj fel."] },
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
    note: "Lassú, kontrollált mozgás, ne kapkodj.",
    exercises: [
      { id: "worlds-greatest-stretch", name: "World’s Greatest Stretch", hu: "Kitörés törzsfordítással",
        cues: ["Lépj nagy kitörésbe, a hátsó térded a talajon.", "Fordulj ki, a karod nyújtsd a plafon felé.", "Félidőben oldalt váltasz."],
        switch: SIDES },
      { id: "hip-90-90", name: "90/90 Hip Switch", hu: "Csípőforgatás ülve",
        cues: ["Ülj le: egyik térded elöl, a másik oldalt, mindkettő derékszögben.", "Lassan fordítsd át a térdeidet a másik oldalra.", "Folyamatosan, megállás nélkül."] },
      { id: "deep-squat-pry", name: "Deep Squat Pry", hu: "Mélyguggolás térdnyitással",
        cues: ["Guggolj mélyre, a sarkad maradjon a talajon.", "A könyököddel finoman told szét a térdeidet.", "Ringasd a súlyod jobbra-balra, hogy lazuljon a csípőd és a bokád."] },
      { id: "thoracic-rotation", name: "Thoracic Rotation", hu: "Törzsfordítás négykézláb",
        cues: ["Állj négykézlábra, az egyik kezed tedd a tarkódra.", "Fordulj ki, és nyújtsd a karod a plafon felé, a tekinteted kövesse.", "Félidőben oldalt váltasz."],
        switch: SIDES },
      { id: "cossack-squat", name: "Cossack Squat", hu: "Kozákguggolás",
        cues: ["Állj széles terpeszbe.", "Ereszkedj le az egyik lábadra, a másik maradjon nyújtva.", "Válts oldalt, a hátad maradjon egyenes."] },
      { id: "downdog-cobra", name: "Downward Dog to Cobra", hu: "Lefelé néző kutyából kobra",
        cues: ["Indulj lefelé néző kutyából, a csípődet told magasra.", "Lassan ereszkedj előre kobrába: mellkas ki, váll hátra.", "Folyamatosan, megállás nélkül."],
        tip: "Ne feszítsd a derekad, lélegezz lassan." },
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
    note: "A technika az első.",
    exercises: [
      { id: "squat-knee-drive", name: "Squat to Knee Drive", hu: "Guggolás térdemeléssel",
        cues: ["Guggolj le csípőszéles terpeszben.", "Állj fel, és húzd fel az egyik térded.", "Felváltva, egyenletes tempóban."],
        tip: "A hasad legyen feszes." },
      { id: "pushup-rotation", name: "Push-up to Rotation", hu: "Fekvőtámasz kifordulással",
        cues: ["Csinálj egy fekvőtámaszt.", "Nyomd ki magad, fordulj oldalra, a felső karod nyújtsd a plafon felé.", "Felváltva mindkét oldalra."],
        tip: "Könnyítve: térdelő fekvőtámasz." },
      { id: "reverse-lunge-reach", name: "Reverse Lunge to Reach", hu: "Hátralépő kitörés nyújtózással",
        cues: ["Lépj hátra kitörésbe, az elülső térded derékszögben.", "Közben nyújtsd a karod a fejed fölé.", "Állj vissza, és válts lábat."],
        tip: "Az elülső térded a lábfejed irányába nézzen." },
      { id: "bear-crawl", name: "Bear Crawl", hu: "Medvejárás",
        cues: ["Négykézláb emeld el a térded pár centire a talajtól.", "Lépj néhányat előre, aztán hátra.", "A hasad feszes, a hátad egyenes."],
        tip: "Ellentétes kézzel és lábbal lépj." },
      { id: "glute-bridge-march", name: "Glute Bridge March", hu: "Csípőemelés váltott lábbal",
        cues: ["Hanyatt fekve emeld fel a csípőd.", "Húzd fel az egyik térded, tedd vissza, majd válts.", "A csípőd végig maradjon fent."],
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
    note: "Az első kört kb. 70%-on csináld, utána fokozatosan gyorsíts.",
    exercises: [
      { id: "burpee", name: "Burpee", hu: "Négyütemű fekvőtámasz",
        cues: ["Guggolj le, és tedd le a kezed.", "Lépj vagy ugorj ki fekvőtámaszba, majd vissza guggolásba.", "Állj fel, a végén ugorhatsz is."],
        tip: "Könnyítve: ugrás és fekvőtámasz nélkül." },
      { id: "mountain-climbers", name: "Mountain Climbers", hu: "Hegymászó",
        cues: ["Fekvőtámasz-helyzet, a kezed a vállad alatt.", "Húzd az egyik térded a mellkasod felé.", "Gyorsan váltogasd a lábad."],
        tip: "A vállad maradjon a csuklód fölött." },
      { id: "skater-jumps", name: "Skater Jumps", hu: "Korcsolyázó szökdelés",
        cues: ["Szökkenj oldalra, és érkezz az egyik lábadra.", "A másik lábad lendítsd keresztbe hátra.", "Ugorj át a másik oldalra, puhán érkezz."],
        tip: "Könnyítve: ugrás helyett lépj." },
      { id: "kick-through", name: "Kick Through", hu: "Átrúgás négykézlábról",
        cues: ["Négykézláb, a térded a talaj fölött lebeg.", "Fordulj ki, és rúgd át az egyik lábad a tested alatt.", "Térj vissza, majd válts oldalt."],
        tip: "Ne kapkodj, a fordulás legyen pontos." },
      { id: "high-knees", name: "High Knees", hu: "Magas térdemelés",
        cues: ["Fuss helyben, a térded húzd csípőmagasságig.", "A karod a lábaddal ellentétesen lendül."],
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
    note: "Engedd le a pulzusod, lélegezz nyugodtan, és csak fájdalom nélkül nyújts.",
    exercises: [
      { id: "couch-stretch", name: "Couch Stretch", hu: "Csípőhajlító-nyújtás", dur: 120,
        cues: ["Térdelj a pad vagy a kanapé elé, a hátsó lábfejed támaszd fel.", "Feszítsd meg a farizmod, a medencéd billentsd be.", "Oldalanként 1 perc."],
        switch: SIDES },
      { id: "pigeon-stretch", name: "Pigeon Stretch", hu: "Galambpóz", dur: 120,
        cues: ["Az elülső lábad hajlítva, a hátsó nyújtva.", "Dőlj előre, és érezd a nyúlást a farizmodban.", "Oldalanként 1 perc."],
        tip: "Ne erőltesd a térded.", switch: SIDES },
      { id: "hamstring-stretch", name: "Hamstring Stretch", hu: "Combhajlító-nyújtás", dur: 120,
        cues: ["Ülj le, nyújtsd ki az egyik lábad.", "Egyenes háttal, csípőből dőlj a nyújtott lábad fölé.", "Oldalanként 1 perc."],
        switch: SIDES },
      { id: "childs-pose", name: "Child’s Pose", hu: "Gyermekpóz", dur: 60,
        cues: ["Ülj vissza a sarkadra, a karod nyújtsd előre.", "Lazítsd el a hátad és a vállad.", "Nyugodt, mély légzés."] },
      { id: "supine-twist", name: "Supine Spinal Twist", hu: "Fekvő gerinccsavarás", dur: 120,
        cues: ["Feküdj hanyatt, a karod széttárva, a térded behajlítva.", "Engedd a térdeidet oldalra, a vállad maradjon a talajon.", "Oldalanként 1 perc."],
        switch: SIDES },
      { id: "deep-breathing", name: "Deep Breathing", hu: "Mély légzés", dur: 60,
        cues: ["Feküdj hanyatt, behajlított térddel.", "4 mp belégzés, 6 mp kilégzés.", "Kövesd a kijelzőt."],
        breath: [4, 6] },
    ],
  },
];

// Heti beosztás és négyhetes fejlődési terv
export const WEEK = [
  ["Hétfő", "Edzés, 75 perc"],
  ["Kedd", "30-45 perc tempós séta"],
  ["Szerda", "Edzés, 60 perc"],
  ["Csütörtök", "Aktív pihenő: könnyű átmozgatás"],
  ["Péntek", "Edzés, 75-90 perc"],
  ["Szombat", "Séta, biciklizés vagy úszás"],
  ["Vasárnap", "Pihenő"],
];

export const PROGRESSION = [
  ["1. hét", "Erősség 5-6/10, a technikára figyelj", "60 perc"],
  ["2. hét", "Erősség 6-7/10", "75 perc"],
  ["3. hét", "Erősség 7-8/10", "75-90 perc"],
  ["4. hét", "Erősség 5-6/10, könnyebb hét", "60 perc"],
];

export const NOTES =
  "Elsőre a 60 perces változatot válaszd. A mobilitásnál ne kapkodj, az erősítésnél a technika az első, " +
  "a zsírégetőnél pedig a lendület se menjen a pontosság rovására. Ha éles fájdalmat érzel egy ízületben, állj meg.";

// A blokkok közötti átállás ideje (mp): ilyenkor a blokk-bemutató kártya látszik
export const BLOCK_TRANSITION = 15;
// Visszaszámlálás az edzés elején (mp)
export const PREP = 10;
