/* A KORONA ÁRA — narráció és súgó.
   Minden narrátorszöveg ÁLLANDÓ (nincs benne név vagy szám a játékból), ezért előre fel van véve:
   a tablet a hang/<id>.mp3 fájlt játssza le; ha nincs, NEM olvassa fel gépi hangon (a szöveg a képernyőn van).
   A változó adatok (ki mennyit, ki kivel párbajozik…) a tablet képernyőjén látszanak.
   Szóhasználat: „játékvezető” (aki a tabletet kezeli), „arany”, „várpont” (szív), „győzelmi pont” (csillag),
   „támadó”. Egy szöveg lehetőleg legfeljebb ~30 mp felolvasva.
   todo: mit csináljon most a játékos (a tableten nagyban, a telefonon a fázis tetején).
   why:  mire jó ez (egy mondat). */
(function (root) {
  'use strict';

  // ---------- bevezető (a játékvezető lapozza) ----------
  const INTRO = [
    { id: 'intro_1', title: 'Üdvözlünk a Korona Árában!', icon: '👑',
      bullets: ['Mindenkinek van egy vára.', '4 kör (a végén kérhettek ráadást).', 'Aki a végén a legtöbb ⭐ győzelmi pontot gyűjti, azé a korona.', 'A tabletet a játékvezető kezeli: ő lép tovább.'],
      say: 'Várurak és úrhölgyek, üdvözöllek benneteket a Korona Ára játékban! Mindenkinek van egy vára. Négy téli körön át védjük őket, és aki a végén a legtöbb győzelmi pontot gyűjti, azé az ünnepi korona. A győzelmi pontot kis csillag jelöli. A tabletet a játékvezető kezeli: mindig ő lép tovább. Most röviden elmondom a szabályokat. Ne aggódjatok, nem kell mindent megjegyezni: minden résznél segítek majd!' },
    { id: 'intro_2', title: 'Egy kör menete', icon: '🔄',
      bullets: ['🤫 Titkos küldetés', '🎮 Minijáték → arany', '🤺 Párbaj: kettesével egymás ellen → még több arany', '💰 Minden második körben: királyi kincstár', '🛡️ Haditervezés: katona, fal, támadás', '⚔️ Ostrom, lépésről lépésre', '📜 Eredmények'],
      say: 'Egy kör így zajlik. Először titokban választotok egy küldetést. Utána jön a minijáték, egy rövid ügyességi játék a telefonon, amivel aranyat kerestek. Aztán párbaj: kettesével játszotok egymás ellen, és a győztes sok aranyat visz. Minden második körben kinyílik a királyi kincstár is, ahonnan a bátrak nagy zsákmányt hozhatnak. Ezután katonát vesztek, falat építetek, és ha mertek, támadhattok is. A kör végén jön az ostrom, és kiderül, ki védte meg a várát.' },
    { id: 'intro_3', title: 'A várad', icon: '🏰',
      bullets: ['Négy oldala van: Észak, Kelet, Dél, Nyugat. Mindegyiket külön kell védeni.', '❤️ 10 várpont: a vár épsége. Minden betörő támadó 1 várpontot visz el, egy ostromban legfeljebb 4-et.', 'Fal minden oldalra építhető. Az ellenség íjászai nyilakat lőnek a védőidre: a 🪵 fakerítés (40 arany) minden 3. nyilat elnyeli, a 🧱 kőfal (90 arany) minden 2.-at.', 'A fal megmarad a következő körökre is.'],
      say: 'Nézzük a várat! Négy oldala van: észak, kelet, dél és nyugat. Minden oldalt külön kell védeni, mert minden körben érkeznek a játék saját támadói, és nem tudni, honnan jönnek. A vár épsége a várpont, ez a kis szív. Tízzel kezdtek. Minden betörő támadó egy várpontot visz el, de egy ostromban legfeljebb négyet. Az oldalakra falat is építhettek. A fakerítés olcsó, és minden harmadik nyilat felfogja. A kőfal drágább, és minden második nyilat megállítja. A fal megmarad a következő körökre is. A telefonon a Szabályok gombnál példát is láttok.' },
    { id: 'intro_4', title: 'A katonáid', icon: '⚔️',
      bullets: ['Kezdésként 2 🏹 íjászod és 2 🛡️ kardosod van. Minden körben mind a 🏕️ barakkban kezd: onnan teszed fel őket a falra, vagy küldöd támadni.', '🏹 Íjász (40 arany): messziről lő, mielőtt a támadó odaér. Egy nyíl kell a leterítéséhez.', '🛡️ Kardos (50 arany): közelharcban erős, pajzsos. Két nyíl kell hozzá; egy nyíltól megsebesül, és onnan csak annyit ér, mint egy íjász. Két íjásszal bír el.', 'Ostrom: előbb nyílzápor, aztán közelharc. Akit senki nem állít meg, betör.'],
      say: 'Most jönnek a katonák! Mindenki két íjásszal és két kardossal kezd, és vehettek még. Kör elején minden katona a barakkban, vagyis a táborban várakozik: innen osztjátok ki őket a falakra, vagy küldhetitek támadni. Az íjász negyven arany. Messziről lő, de gyenge: egyetlen nyíl leteríti. A pajzsos kardos ötven arany, és két nyilat bír ki. Ha egy nyíl eltalálja, megsebesül, és onnantól csak annyit ér, mint egy íjász. Egy ép kardos közelharcban két íjásszal is elbír. Az ostrom nyílzáporral kezdődik, ilyenkor a fal felfogja a támadók nyilainak egy részét. Utána jön a közelharc. Amelyik támadó talpon marad, betör a várba. Tipp: minden oldalra tegyetek védőt!' },
    { id: 'intro_5', title: 'Arany és győzelmi pont ⭐', icon: '💰',
      bullets: ['Aranyat a minijáték, a kincstár és a rablás hoz.', 'A kör végén kamatot kapsz: a megmaradt aranyad duplájára nő, de körönként legfeljebb +300 arany.', 'Megvédted a várad: +10 ⭐ · katonád betört valakihez: +10 ⭐, és minden betörő katonádért +2 ⭐; ráadásul mindegyik elvisz tőle 100 aranyat és 1 ⭐-ot · küldetés: +15 ⭐ · megnyert párbaj, helyes tipp: +5 ⭐', 'A végén: minden megmaradt várpont +5 ⭐, minden katona +2 ⭐, és minden 25 arany +10 ⭐'],
      say: 'Aranyat a minijátékkal, a párbajjal, a kincstárral és rablással szereztek. A kör végén kamat jár: amennyi aranyatok marad, ugyanannyit kaptok még hozzá, de legfeljebb háromszázat. Vigyázat, a sok arany vonzza a rablókat! A játékosok betörő katonái fejenként száz aranyat és egy győzelmi pontot visznek el, a játék saját támadói húsz aranyat. Győzelmi pontot ér a megvédett vár, a sikeres küldetés, a párbaj, a jó tipp és a sikeres támadás is. A végén a megmaradt várpontok, a katonák és az arany is pontot ad: minden huszonöt arany tíz pontot. Nem kell gyors kéz a győzelemhez: a jó védekezés legalább annyit ér!' },
    { id: 'intro_6', title: 'Hogyan játszunk?', icon: '📱',
      bullets: ['Mindig figyeljetek a narrátorra: elmondja, mi jön.', 'A telefonon csak a saját dolgaidat látod. Fent: 💰 arany, ❤️ várpont, ⭐ pont.', 'Ha végeztél, nyomd meg a „Kész” gombot.', '📖 A telefonon a „Szabályok” gomb bármikor megmutatja a szabályokat.', 'Óra csak a titkos döntésnél, a minijátéknál és a kincstárnál van.', 'Az 1. kör tanulókör: még nem támadhatjátok egymást.'],
      say: 'Így játszunk. Mindig megállunk, és elmondom, mi következik. A telefonotokon csak a saját dolgaitokat látjátok, a képernyő tetején az aranyatokat, a várpontotokat és a győzelmi pontotokat. Ha valamivel végeztetek, nyomjátok meg a Kész gombot. A telefon tetején a Szabályok gomb bármikor megmutatja a szabályokat. Óra csak néhány helyen ketyeg, máskor nyugodtan beszélgethettek. Az első kör tanulókör, még nem támadhatjátok egymást. Ha valami nem világos, kérdezzetek bátran! Kezdjük!' },
  ];

  // ---------- fázisok ----------
  // first: első alkalommal elmondott szöveg; short: a későbbi körökben (null = nem mond semmit)
  const PHASE = {
    secret: { title: 'Titkos küldetés', icon: '🤫',
      todo: ['Nézd meg a 2 küldetéskártyádat.', 'Nyomd meg az „Ezt választom” gombot annál, amit teljesíteni tudsz (vagy egyiknél se).', 'Takard el a telefonod! Ha végeztél: Kész (ha mindenki kész, megyünk tovább).'],
      why: 'Ha a kör végére teljesül: jutalom (többnyire arany) és +15 ⭐.',
      first: { id: 'secret_1', say: 'Titkos küldetés! Mindenki két kártyát kap a telefonjára, rajtuk egy-egy kis feladattal erre a körre. Válasszatok egyet, amit szerintetek teljesíteni tudtok! Ha a kör végére sikerül, aranyat és győzelmi pontot kaptok. Takarjátok el a telefont! A játékvezető indítja az órát, egy percetek lesz.' },
      short: { id: 'secret_2', say: 'Titkos küldetés! Két új kártya érkezett, válasszatok egyet. A játékvezető indítja az órát.' } },
    secret_letter: { title: 'Titkos küldetés és az Árnyéktanács', icon: '🕯️',
      todo: ['Válassz egy küldetést a 2 kártyádból.', 'Ha az Árnyéktanácstól ajánlatot kaptál (csak te látod): ha elfogadod, titokban aranyat és ⭐-ot kapsz érte — vagy nyomd: Nem kérem.', 'Takard el a telefonod! Ha végeztél: Kész (ha mindenki kész, megyünk tovább).'],
      why: 'Az Árnyéktanács ajánlata titokban árthat vagy segíthet — senki nem tudja meg, ki volt.',
      first: { id: 'letter_1', say: 'Titkos küldetés, és mostantól az Árnyéktanács is megszólal! Válasszatok küldetést, mint eddig. Néhányan közületek ezen felül egy titkos ajánlatot is kapnak a telefonjukra, amit csak ők látnak. Ez egy különleges esemény: árthat mindenkinek vagy egy kiválasztott játékosnak, de akár segíthet is. Ha elfogadod, életbe lép. Ha ára is van, azt ki kell fizetned. Ha nem kéred, vagy nem döntesz, nem történik semmi. Hogy ki volt, az örök titok marad. Takarjátok el a telefont, a játékvezető indítja az órát.' },
      short: { id: 'letter_2', say: 'Titkos küldetés és Árnyéktanács! Új küldetéskártyák érkeztek, és néhányan ismét titkos ajánlatot kapnak. A játékvezető indítja az órát.' } },
    mg_intro: { title: 'Minijáték', icon: '🎮',
      todo: ['Figyeld a szabályt!', 'A játékvezető indítja: 60 másodperc.'],
      why: 'Mindenki kap aranyat; a jobb eredmény többet ér.',
      first: { id: 'mg_1', say: 'Jön a minijáték! Egyperces ügyességi játék a telefonon. Mindenki kap aranyat, de a jobb eredmény többet ér. Elmondom a szabályát, és ha mindenki készen áll, a játékvezető indítja.' },
      short: { id: 'mg_2', say: 'Jön a minijáték!' } },
    mg_szinkaosz: { id: 'mg_szinkaosz', say: 'A neve: Színkáosz. A telefonon egy szín neve jelenik meg, alatta színes gombok. Fent mindig kiírja, mit keresel: a szó jelentését, vagy a betűk színét. Érintsd meg a jó színt! A végén a gombok ugrálni is fognak. A hibás érintés pontot von le.' },
    mg_szallitmany: { id: 'mg_szallitmany', say: 'A neve: Hibás szállítmány. A telefonon sok egyforma jel jelenik meg, de egyetlen egy kicsit más. Keresd meg, és érintsd meg gyorsan! Egyre több jel lesz.' },
    mg_futar: { id: 'mg_futar', say: 'A neve: Királyi futár. Néhány mező egymás után felvillan. Jegyezd meg, és érintsd meg őket ugyanabban a sorrendben! Ha hibázol, megmutatom a jót, és még egyszer láthatod. Az útvonal egyre hosszabb lesz.' },
    mg_kovacs: { id: 'mg_kovacs', say: 'A neve: Kovácsmester. Egy fehér mutató szalad ide-oda. Nyomd meg az Ütés gombot, amikor a mutató a zöld sávban van! Ha mellé ütsz, egy másodpercig nem üthetsz újra, ezért a nyomkodás nem segít. Minden jó ütés után a zöld sáv máshová kerül, és a mutató kicsit gyorsul.' },
    minigame: { title: 'Minijáték', icon: '🎮', todo: ['Játssz a telefonon!'], why: 'Mindenki kap 200 aranyat, a jó pontszám legfeljebb +200-at hoz még.',
      first: { id: 'mg_rajt', say: 'Rajt! Mindenki a telefonját figyelje!' }, short: { id: 'mg_rajt', say: 'Rajt! Mindenki a telefonját figyelje!' } },
    mg_result: { title: 'Minijáték vége', icon: '🏅', todo: ['Nézd meg, mennyi aranyat kaptál (fent: 💰).', 'Nyomd meg a „Kész vagyok” gombot.'], why: 'Az arany a haditervezésnél kell: katonára és falra.',
      first: { id: 'mgres_1', say: 'Vége a minijátéknak! A tableten látjátok, ki hány pontot ért el, és mennyi aranyat kapott. A saját aranyatok a telefon tetején látszik.' },
      short: { id: 'mgres_2', say: 'Vége! A tableten látjátok, ki mennyi aranyat kapott.' } },
    tips_treasury: { title: 'Tippelés a kincstár előtt', icon: '🎯', todo: ['Válassz egy játékost mindkét kérdésnél.', 'Nyomd meg a „Kész vagyok” gombot.'], why: 'Minden helyes tipp: +25 arany és +5 ⭐.',
      first: { id: 'tips_tr_1', say: 'Mindjárt kinyílik a királyi kincstár. Ott gyűlik az arany, de a kapu bármikor bezárulhat, és aki bent marad, semmit nem kap. Előbb tippeljetek! Ki száll ki elsőként, és ki viszi haza a legtöbb aranyat? Minden helyes tipp aranyat és győzelmi pontot ér.' },
      short: { id: 'tips_2', say: 'Tippeljetek! Két kérdés vár a telefonon. Minden helyes tipp aranyat és győzelmi pontot ér.' } },
    treasury: { title: 'Királyi kincstár', icon: '💰',
      todo: ['A ládába folyamatosan kerül az arany.', 'Nyomd meg a nagy KISZÁLLOK gombot: viszed, ami addig összegyűlt.', 'Ha bezárul a kapu, aki bent maradt, nem kap semmit!'],
      why: 'Minél tovább maradsz, annál több — de annál nagyobb a veszély (a tableten látszik).',
      first: { id: 'treasury_1', say: 'Kinyílik a királyi kincstár! A ládába folyamatosan kerül az arany. A telefonotokon van egy nagy Kiszállok gomb: ha megnyomod, hazaviszed, ami addig összegyűlt. De a kapu bármikor bezárulhat, és minél tovább vártok, annál nagyobb rá az esély. A tableten látjátok a ládát és a veszélyt. Aki bent marad, amikor a kapu bezárul, üres kézzel megy haza!' },
      short: { id: 'treasury_2', say: 'Ismét kinyílik a királyi kincstár! Aki bent ragad, üres kézzel megy haza.' } },
    tips_result: { title: 'A tippek eredménye', icon: '🎯', todo: ['Nézd meg a helyes válaszokat a tableten.', 'Nyomd meg a „Kész vagyok” gombot.'], why: 'Minden helyes tipp: +25 arany és +5 ⭐.', first: null, short: null },
    treasury_result: { title: 'A kincstár bezárult', icon: '💰', todo: ['Nyomd meg a „Kész vagyok” gombot.'], why: '', first: null, short: null },
    council: { title: 'Az Árnyéktanács', icon: '🕯️', todo: ['Figyeljétek, mi történt!'], why: 'Hogy ki fogadta el az ajánlatot, az titok marad.',
      first: { id: 'council_1', say: 'Az Árnyéktanács döntött! Hogy közületek ki volt, az örök titok marad.' }, short: null },
    council_quiet: { title: 'Az Árnyéktanács', icon: '🕯️', todo: [], why: '',
      first: { id: 'council_quiet', say: 'Karácsonyi béke: az Árnyéktanács ebben a körben hallgatott.' }, short: null },
    planning1: { title: 'Haditervezés', icon: '🛡️',
      todo: ['1. Vásárlás: a megvett katona a 🏕️ barakkba kerül.', '2. Vár és fal: tedd fel a katonákat a barakkból a 4 oldalra (vagy: „Barakk ki a falra”).', 'Ha kész vagy, nyomd meg a „Kész” gombot.'],
      why: 'Nem tudni, honnan jönnek a támadók: ne hagyj üres oldalt!',
      first: { id: 'plan_1', say: 'Haditervezés! Most nincs óra, nyugodtan gondolkodhattok. A telefon tetején látjátok a barakkot: itt gyűlik minden katonátok, az életben maradtak és az újak is. Első lépés a vásárlás: a megvett katona a barakkba kerül. Második lépés: a barakkból osszátok szét a katonákat a vár négy oldalára, és építsetek falat, ha akartok. Ne hagyjatok üres oldalt, mert nem tudni, honnan jönnek a támadók! Ha marad katona a barakkban, a végén a játék egyenletesen kiteszi őket. Ha végeztetek, nyomjátok meg a Kész gombot.' },
      short: null },
    planning2: { title: 'Haditervezés — támadhattok is!', icon: '⚔️',
      todo: ['1. Vásárlás → a barakkba.', '2. Vár és fal: a barakkból a 4 oldalra.', '3. Támadás: a barakkból bármennyi katona egy ellenfél várára. Támogatás: katonák egy másik várba, védeni.', 'Ha kész vagy, nyomd meg a „Kész” gombot.'],
      why: 'Bejutott katonánként 100 arany és ⭐. Támogatóként minden legyőzött játékos-katona +5 ⭐. De aki elmegy, az otthon nem véd.',
      first: { id: 'plan_2', say: 'Haditervezés, és mostantól egymást is megtámadhatjátok! A telefonon a Támadás résznél választhattok egy ellenfelet, és legfeljebb hat katonát küldhettek rá a barakkból. Ha bejutnak, fejenként száz aranyat és egy pontot rabolnak, és a sikeres támadásért külön győzelmi pont is jár. Ugyanitt segítséget is küldhettek egy másik várba: ha a katonáitok ott más játékosok támadóit verik vissza, mindegyikért öt győzelmi pontot kaptok. Vigyázzatok: aki elmegy, otthon nem véd! Az ostromig titok, ki kit támad. Szövetkezni szabad, de garancia nincs!' },
      short: { id: 'plan_3', say: 'Haditervezés! Vásároljatok, védjétek a négy oldalt, és ha mertek, támadjatok. Ha végeztetek, nyomjátok meg a Kész gombot.' } },
    siege: { title: 'Ostrom!', icon: '⚔️', todo: ['Nézd a telefonodon a saját várad: honnan, hányan, kik jönnek.', '🟡 íjász · 🔷 páncélos · színes karika: egy játékos serege.', 'A játékvezető lépésenként halad: felvonulás, nyílzápor, közelharc, betörés.'], why: '', first: null, short: null },
    results: { title: 'A kör eredménye', icon: '📜', todo: ['Hallgassátok meg az eredményeket!', 'Nyomd meg a „Kész vagyok” gombot.'], why: 'A kamat (a megmaradt arany duplája, legfeljebb +300) már hozzájött. Ha elfogyott a várpontod, nem estél ki: a falaid romlottak, de tovább játszol.',
      first: { id: 'results_1', say: 'Jöjjenek a kör eredményei! A kamat már hozzájött az aranyatokhoz.' }, short: null },
    duel: { title: 'Párbaj!', icon: '🤺',
      todo: ['Nézd meg a telefonodon, ki az ellenfeled.', 'Mindenki a saját telefonján játszik: fent a pálya (te és az ellenfeled), lent a gomb. Fordítsd el a telefont, ha nagyobb pályát szeretnél!', 'Ha vége, várjátok meg a többi párt.'],
      why: 'Győzelem: +150 arany és +5 ⭐. Vereség: +50 arany. Az arany katonára és támadásra kell!',
      first: { id: 'duel_1', say: 'Párbaj! Most kettesével játszotok egymás ellen: az első helyezett a másodikkal, a harmadik a negyedikkel, és így tovább. Mindenki a saját telefonján játszik, és ott látja az ellenfelét is. Ha valakinek nem jut pár, a Királyi lovag, a gép játszik ellene. Csak egyetlen gomb van, a telefon alján. A győztes százötven aranyat és öt győzelmi pontot kap, a vesztes ötvenet.' },
      short: { id: 'duel_2', say: 'Párbaj! Nézzétek meg, ki az ellenfeletek.' } },
    duel_hoki: { id: 'duel_hoki', tip: 'Az ütőd magától jár jobbra-balra; egy nyomás = irányt vált. 5 gól nyer.', say: 'A játék: léghoki, mint az asztali jégkorong. Az ütőd magától csúszik jobbra-balra a kapud előtt. Ha megnyomod a gombot, irányt vált. Állj a korong útjába, és üsd vissza! A korong sosem lassul le. Öt gól kell a győzelemhez. Ha lejár a másfél perc, az nyer, akinek több gólja van.' },
    duel_foci: { id: 'duel_foci', tip: 'Amíg nyomod, futsz arra, amerre nézel; ha elengeded, megállsz és forogsz. 5 gól nyer.', say: 'A játék: foci. A játékosod magától forog körbe. Amíg nyomva tartod a gombot, arra fut, amerre éppen néz. Ha elengeded, megáll, és újra forog. Fuss neki a labdának, és rúgd az ellenfél kapujába! Öt gól kell a győzelemhez. Ha lejár a másfél perc, az nyer, akinek több gólja van.' },
    duel_kupa: { id: 'duel_kupa', tip: 'Tartsd nyomva: felcsap a flipper. A labda a te színed lesz. Akié mind az 5 kupa, nyer.', say: 'A játék: flipperes kupadobás. A sarkodból labdák gurulnak egy kis csapókarra. Ha nyomva tartod a gombot, a kar felcsap, és elüti a labdát. Minél inkább a kar végéről ütöd el, annál messzebbre repül. Fent középen egy forgó kő is segít: róla lepattanva a közelebbi kupákba is betalálhatsz. A labdád a te színedet viseli: amelyik kupába beesik, az a tiéd, és az ellenfélét is elveheted! Akié mind az öt kupa, nyer. Ha lejár a másfél perc, a több kupa dönt.' },
    duel_golf: { id: 'duel_golf', tip: 'Nyomd meg: megáll a célzás. Tartsd: jár az erőmérő. Engedd el: ütés! 5 lyuk nyer.', say: 'A játék: golf. A kis sziget lyukába kell betalálni. A célzónyíl magától fel-le mozog. Először koppints a gombra, amikor jó az irány. Ezután tartsd nyomva a gombot: az erőmérő oda-vissza jár. Amikor elengeded, elütöd a labdát. Ha betalálsz, a lyuk máshová kerül. Aki előbb talál be ötször, nyer.' },
    duel_result: { title: 'A párbajok eredménye', icon: '🤺', todo: ['Nézd meg, mennyi aranyat kaptál.', 'Nyomd meg a „Kész vagyok” gombot.'], why: 'Az arany a haditervezésnél kell.',
      first: { id: 'duelres_1', say: 'Vége a párbajoknak! A tableten látjátok, ki nyert. A győztesek százötven aranyat és öt győzelmi pontot kaptak, a vesztesek ötven aranyat. Döntetlennél mindketten száz aranyat kaptak.' }, short: { id: 'duelres_2', say: 'Vége a párbajoknak! Az aranyat mindenki megkapta.' } },
    vegvar: { title: 'Végvári csata!', icon: '🏯',
      todo: ['Tedd az ujjad a saját tornyodra (a te színed), és húzd egy szomszédjára: a nyíl mutatja, merre mennek, fölötte látod, hányan. Lent állíthatod: ¼ kevesebb, ½ fele, ¾ több, Mind.', 'Ott engedd el: egy szomszédos falun, erődön vagy a saját tornyodon (erősítés). A térképet a tornyok mellett húzva mozgatod. Ha több katonával érsz oda, mint amennyi ott van, a hely a tiéd. A híd-erőd és a Fellegvár fala a támadók ötödét elnyeli.',
        'A falvak, hidak és a középső Fellegvár 5 másodpercenként hadipontot 🚩 hoznak. A Fellegvár a legtöbbet!', 'Ha eltévedsz a térképen: alul a 🏠 Váram gomb. Két ujjal nagyíthatsz is. Fent a ? gomb mindent elmagyaráz.'],
      why: 'A legjobbak győzelmi pontot ⭐ és extra katonát kapnak az utolsó ostromra. Aki a minijátékokban gyengébb volt, most több katonával kezd.',
      first: { id: 'vegvar_1', say: 'Végvári csata! Most mindannyian egyszerre játszotok, egyetlen közös térképen. Mindenkinek a térkép szélén áll a fővára, középen pedig a Királyi Fellegvár várja az új urát. Aki eddig gyengébb volt a minijátékokban, most több katonával indul. A telefonon koppints a saját tornyodra: fölötte látod, hányan indulnának, és lent állíthatsz rajta. Aztán koppints egy úttal összekötött szomszédra, és a katonáid elindulnak. Ha többen érnek oda, mint amennyien ott várnak, a hely a tiéd. A híd-erődök és a Fellegvár fala azonban a támadók ötödét elnyeli, oda több katona kell. Egy torony csak egy határig termel, de katonát bármennyit küldhetsz bele. A birtokolt falvak, hidak és a Fellegvár öt másodpercenként hadipontot hoznak. A saját főváradat senki nem veheti el végleg. Öt percetek lesz. A legjobbak győzelmi pontot és extra katonát kapnak az utolsó ostromhoz!' },
      short: { id: 'vegvar_2', say: 'Végvári csata! Koppints a saját tornyodra, aztán a célra.' } },
    vegvar_result: { title: 'A Végvári csata eredménye', icon: '🏯', todo: ['Nézd meg, mit nyertél: ⭐ és extra katona a barakkba.', 'Nyomd meg a „Kész vagyok” gombot.'], why: 'Az extra katonák már a barakkban várnak az utolsó ostromra.',
      first: { id: 'vegvarres_1', say: 'Vége a Végvári csatának! A tableten látjátok a végeredményt. A győzelmi pontokat és az extra katonákat már megkaptátok, a katonák a barakkban várnak az utolsó ostromra.' }, short: null },
    vote: { title: 'Ráadáskör?', icon: '🎲', todo: ['Szavazz a telefonon: Igen vagy Nem.'], why: 'Kell a többség igen szavazata.',
      first: { id: 'vote_1', say: 'Vége a negyedik körnek! Játsszunk még egy ráadáskört? Szavazzatok a telefonon! Ha a többség igent mond, jön még egy kör.' }, short: null },
    vote_result: { title: 'A szavazás eredménye', icon: '🎲', todo: [], why: '', first: null, short: null },
    draw: { title: 'Sorsolás', icon: '🎲', todo: ['Figyeljétek a tabletet!'], why: '',
      first: { id: 'draw_1', say: 'Sorsolás! A tableten látjátok, milyen minijáték és milyen esemény jön a ráadáskörben.' }, short: null },
    final: { title: 'Végeredmény', icon: '🏆', todo: ['Gratulálunk!'], why: '',
      first: { id: 'final_1', say: 'Vége a játéknak! Most számoljuk össze a végső pontokat. Lássuk, kié az ünnepi korona!' }, short: null },
  };

  // kimenetel-bemondások (állandó szöveg, a részletek a tableten)
  const OUTCOME = {
    tr_closed: { id: 'tr_closed', say: 'Csattant a vasrács! Aki bent maradt, üres kézzel nézheti a karácsonyfát.' },
    tr_allout: { id: 'tr_allout', say: 'Mindenki kiszállt, mielőtt a kapu bezárult. Ügyes!' },
    tips_res: { id: 'tips_res', say: 'Lássuk a tippeket! A tableten a helyes válaszok.' },
    vote_yes: { id: 'vote_yes', say: 'A többség igent mondott: jön a ráadáskör!' },
    vote_no: { id: 'vote_no', say: 'Nincs ráadáskör. Jöjjön az eredményhirdetés!' },
    vegvar_rush: { id: 'vegvar_rush', say: 'Harminc másodperc maradt! Végső roham! A Fellegvár most még több pontot ér, és a tornyok gyorsabban termelnek!' },
  };
  // a briefing után, amikor a játékvezető indítja az órát
  const BRIEF_START = { secret: { id: 'start_secret', say: 'Titkos döntések, indul az óra!' }, treasury: { id: 'start_treasury', say: 'Nyílik a kincstár! Ki bírja tovább idegekkel?' },
    duel: { id: 'start_duel', say: 'Felkészülni! Rajt! Mindenki a telefonját figyelje!' },
    vegvar: { id: 'start_vegvar', say: 'Zászlókat fel, indul a Végvári csata! Kié lesz a Fellegvár?' } };
  // ostrom: a játékvezető lépteti
  const SIEGE_STEP = [
    { id: 'siege_s0', say: 'Ostrom! Felvonulnak a seregek. Nézd a saját várad a telefonon: honnan, hányan jönnek, és kik küldték őket. A sárga kör az íjász, a kék négyzet a kardos. Ha színes karika és betű van a jel körül, az egy másik játékos katonája.' },
    { id: 'siege_s1', say: 'Első lépés: nyílzápor! Az íjászok lőnek, a védők és a támadók is. Akit eltalálnak, elhalványul. A fal felfogja a támadók nyilainak egy részét.' },
    { id: 'siege_s2', say: 'Második lépés: közelharc! A támadók a falhoz érnek, és összecsapnak a védőkkel. Egy ép kardos két íjásszal is elbír.' },
    { id: 'siege_s3', say: 'Harmadik lépés: betörés! Amelyik támadó még talpon maradt, bejut a várba. Minden betörő egy várpontot visz, és aranyat rabol. Akinél senki nem jutott be, az tíz győzelmi pontot kap!' },
  ];

  // ---------- változó narráció ELŐRE FELVETT darabokból (2026-12-16) ----------
  // Minden egy hangon szól: a böngésző gépi hangja SOHA nem olvas fel. A nevek külön hangfájlok (hang/nev_<név>.mp3,
  // az eszkozok/nevek.txt listából + a gépi játékosok nevei); ha egy név nincs felvéve, a hozzá tartozó mondat kimarad.
  // Számot nem mondunk ki: a pontos számok a tablet képernyőjén látszanak. A poénok (game.js QUIPS) is külön fájlok: q_<fajta><sorszám>.
  const SPOKEN = {
    es: { id: 'w_es', say: 'és' },
    held1: { id: 'r_held1', say: 'megvédte a várát.' },
    heldN: { id: 'r_heldN', say: 'megvédték a várukat.' },
    breached: { id: 'r_breached', say: 'várába betörtek az ellenségek.' },
    loot: { id: 'r_loot', say: 'zsákmánnyal tért haza.' },
    support: { id: 'r_support', say: 'katonái egy szomszéd várát védték.' },
    supKill: { id: 'r_supkill', say: 'katonái a falon segítő katonákat is legyőztek.' },
    mission: { id: 'r_mission', say: 'Küldetést teljesített:' },
    lead: { id: 'r_lead', say: 'Az élen áll:' },
    trManual: { id: 'tr_manual', say: 'A játékvezető bezárta a kincstárat. Aki bent maradt, most nem kap semmit.' },
    finalRule: { id: 'f_rule', say: 'Minden megmaradt várpont öt, minden katona kettő, és minden huszonöt arany tíz győzelmi pontot ért.' },
    win1: { id: 'f_win1', say: 'A korona győztese:' },
    winN: { id: 'f_winN', say: 'A korona győztesei:' },
    congrats: { id: 'f_congrats', say: 'Szívből gratulálunk!' },
    vvWin: { id: 'vv_win', say: 'A Végvári csata győztese:' },
    // Árnyéktanács-lapok (a célzottaknál előbb elhangzik a név, mint megszólítás)
    ce_wealthTax: { id: 'ce_wealthTax', say: 'Rendkívüli vagyonadó! Mindenki aranyat veszít, az élen állók többet.' },
    ce_plague: { id: 'ce_plague', say: 'Fekete járvány! Mindenki elveszíti a katonái felét, az élen álló pedig a kétharmadát.' },
    ce_fire: { id: 'ce_fire', say: 'Tűzvész! Minden fal meggyengült: a kőfalból fakerítés lett, a fakerítés pedig leégett.' },
    ce_strike: { id: 'ce_strike', say: 'Kovácssztrájk! Ebben a körben minden katona húsz arannyal drágább.' },
    ce_famine: { id: 'ce_famine', say: 'Éhínség! Mindenki katonánként tíz aranyat veszít.' },
    ce_invasion: { id: 'ce_invasion', say: 'Invázió! Minden várra a szokásosnál több támadó érkezik.' },
    ce_bandits: { id: 'ce_bandits', say: 'Rablóbandák indultak a várad felé: most másfélszer annyi támadó jön rád!' },
    ce_sabotage: { id: 'ce_sabotage', say: 'Szabotőrök rongálták meg a faladat!' },
    ce_fine: { id: 'ce_fine', say: 'Pénzbírság sújtotta a kincstáradat!' },
    ce_gates: { id: 'ce_gates', say: 'Zárt kapuk! Ebben a körben nem küldhetsz ki katonát: se támadni, se segíteni.' },
    ce_embargo: { id: 'ce_embargo', say: 'Embargó! Ebben a körben legfeljebb három katonát vehetsz.' },
    ce_halfWalls: { id: 'ce_halfWalls', say: 'Féláras falak! Ebben a körben minden fal fél áron épül.' },
    ce_feast: { id: 'ce_feast', say: 'Fosztogatók ünnepe! A bejutott katonák több zsákmányt visznek.' },
    ce_mercy: { id: 'ce_mercy', say: 'Királyi kegyelem! Mindenki visszakap két várpontot.' },
    // ráadáskör-sorsolás
    draw_mg_szinkaosz: { id: 'draw_mg_szinkaosz', say: 'Sorsolás! A ráadáskör minijátéka a Színkáosz.' },
    draw_mg_szallitmany: { id: 'draw_mg_szallitmany', say: 'Sorsolás! A ráadáskör minijátéka a Hibás szállítmány.' },
    draw_mg_futar: { id: 'draw_mg_futar', say: 'Sorsolás! A ráadáskör minijátéka a Királyi futár.' },
    draw_mg_kovacs: { id: 'draw_mg_kovacs', say: 'Sorsolás! A ráadáskör minijátéka a Kovácsmester.' },
    draw_du_hoki: { id: 'draw_du_hoki', say: 'A párbaj pedig a léghoki lesz. Utána még egyszer kinyílik a királyi kincstár!' },
    draw_du_kupa: { id: 'draw_du_kupa', say: 'A párbaj pedig a flipperes kupadobás lesz. Utána még egyszer kinyílik a királyi kincstár!' },
    draw_du_foci: { id: 'draw_du_foci', say: 'A párbaj pedig a foci lesz. Utána még egyszer kinyílik a királyi kincstár!' },
    draw_du_golf: { id: 'draw_du_golf', say: 'A párbaj pedig a golf lesz. Utána még egyszer kinyílik a királyi kincstár!' },
  };

  root.KoronaHelp = { INTRO, PHASE, OUTCOME, BRIEF_START, SIEGE_STEP, SPOKEN };
})(typeof window !== 'undefined' ? window : globalThis);
