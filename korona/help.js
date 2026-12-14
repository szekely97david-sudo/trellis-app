/* A KORONA ÁRA — narráció és súgó.
   Minden narrátorszöveg ÁLLANDÓ (nincs benne név vagy szám a játékból), ezért felvehető emberi hangon:
   a tablet a hang/<id>.mp3 fájlt játssza le, ha van; ha nincs, a böngésző felolvassa a szöveget.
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
      say: 'Várurak és úrhölgyek, üdvözöllek benneteket a Korona Ára játékban! Mindenkinek van egy vára. Négy téli körön át védjük a várunkat, és aki a végén a legtöbb győzelmi pontot gyűjti, azé az ünnepi korona. A győzelmi pontot egy kis csillag jelöli. A tabletet a játékvezető kezeli: ő lép mindig tovább. Most röviden elmondom a szabályokat. Nem kell mindent megjegyezni, minden résznél újra elmondom, mi a teendő.' },
    { id: 'intro_2', title: 'Egy kör menete', icon: '🔄',
      bullets: ['🤫 Titkos küldetés', '🎮 Minijáték → arany', '🤺 Párbaj: kettesével egymás ellen → még több arany', '💰 Minden második körben: királyi kincstár', '🛡️ Haditervezés: katona, fal, támadás', '⚔️ Ostrom, lépésről lépésre', '📜 Eredmények'],
      say: 'Egy kör így zajlik. Először titokban választotok egy küldetést. Aztán egy rövid ügyességi játék jön a telefonon, amivel aranyat kerestek. Utána párbaj: kettesével játszotok egymás ellen, mindenki a saját telefonján, és a győztes sok aranyat visz. Minden második körben kinyílik a királyi kincstár is. Ezután katonát és falat vesztek, és ha mertek, megtámadjátok egymást. A kör végén jön az ostrom, lépésről lépésre, és kiderül, ki védte meg a várát.' },
    { id: 'intro_3', title: 'A várad', icon: '🏰',
      bullets: ['Négy oldala van: Észak, Kelet, Dél, Nyugat. Mindegyiket külön kell védeni.', '❤️ 10 várpont: a vár épsége. Minden betörő támadó 1 várpontot visz el, egy ostromban legfeljebb 4-et.', 'Fal minden oldalra építhető: 🪵 fakerítés (40 arany) 1 nyilat fog fel, 🧱 kőfal (90 arany) 3-at.', 'A fal megmarad a következő körökre is.'],
      say: 'Nézzük a várat! Mindenkinek van egy vára, négy oldallal: észak, kelet, dél és nyugat. Minden oldalt külön kell védeni, mert nem tudjuk, honnan jönnek a támadók. A vár épségét a várpont mutatja, ez a kis szív. Tízzel kezdtek. Minden támadó, aki bejut a várba, elvisz egy várpontot, de egy ostromban legfeljebb négyet. Az oldalakra falat is építhettek. A fakerítés olcsó, és egy nyilat fog fel. A kőfal drágább, és három nyilat fog fel. A fal megmarad a következő körökre is.' },
    { id: 'intro_4', title: 'A katonáid', icon: '⚔️',
      bullets: ['Kezdésként 2 🏹 íjászod és 2 🛡️ kardosod van.', '🏹 Íjász (40 arany): messziről lő, mielőtt a támadó odaér. Egy nyíl kell a leterítéséhez.', '🛡️ Kardos (50 arany): közelharcban erős, pajzsos. Két nyíl kell hozzá, és két íjászt is legyőz.', 'Ostrom: előbb nyílzápor, aztán közelharc. Akit senki nem állít meg, betör.'],
      say: 'Most a katonák! Kezdésként mindenkinek van két íjásza és két kardosa, és bármikor vehettek még. Az íjász negyven arany. Messziről lő, így a támadók egy részét leteríti, még mielőtt odaérnének. Viszont gyenge: egyetlen nyíl elég neki. A kardos ötven arany. Pajzsa van, két nyíl kell hozzá, és közelharcban két íjászt is legyőz. Az ostrom két lépésben zajlik. Először mindkét oldal íjászai lőnek, a falak felfogják a nyilak egy részét. Aztán jön a közelharc. Aki támadó ezután is talpon marad, az betör a várba. Tipp: minden oldalra jusson védő!' },
    { id: 'intro_5', title: 'Arany és győzelmi pont ⭐', icon: '💰',
      bullets: ['Aranyat a minijáték, a kincstár és a rablás hoz.', 'A kör végén kamatot kapsz: a megmaradt aranyad felét, de legfeljebb 100 aranyat.', 'Megvédted a várad: +10 ⭐ · küldetés: +15 ⭐ · megnyert párbaj, helyes tipp, sikeres támadás: +5 ⭐', 'A végén: minden megmaradt várpont +5 ⭐, és minden 25 arany +1 ⭐'],
      say: 'Az aranyat a minijátékkal, a kincstárral és rablással szerzitek. A kör végén kamatot kaptok: a megmaradt arany felét, de legfeljebb száz aranyat. A puszta gyűjtögetés tehát nem éri meg, a felhalmozott kincs ráadásul csábítja a rablókat! Győzelmi pontot kaptok, ha megvéditek a várat, ha teljesítitek a küldetést, ha megnyeritek a párbajt, ha jól tippeltek, és ha a katonáitok betörnek valaki más várába. A játék végén a megmaradt várpontok és az arany is pontot ér. Aki nem ügyes a minijátékokban, az is nyerhet: a jó védekezés legalább annyit ér.' },
    { id: 'intro_6', title: 'Hogyan játszunk?', icon: '📱',
      bullets: ['Mindig figyeljetek a narrátorra: elmondja, mi jön.', 'A telefonon csak a saját dolgaidat látod. Fent: 💰 arany, ❤️ várpont, ⭐ pont.', 'Ha végeztél, nyomd meg a „Kész” gombot.', 'Óra csak a titkos döntésnél, a minijátéknál és a kincstárnál van.', 'Az 1. kör tanulókör: még nem támadhatjátok egymást.'],
      say: 'Így játszunk. Mindig megállunk, és elmondom, mi következik. A telefonotokon csak a saját dolgaitokat látjátok, a képernyő tetején az aranyatokat, a várpontotokat és a győzelmi pontotokat. Ha valamivel végeztetek, nyomjátok meg a Kész gombot. Óra csak néhány helyen ketyeg, máskor nyugodtan beszélgethettek. Az első kör tanulókör, még nem támadhatjátok egymást. Ha valami nem világos, kérdezzetek bátran! Kezdjük!' },
  ];

  // ---------- fázisok ----------
  // first: első alkalommal elmondott szöveg; short: a későbbi körökben (null = nem mond semmit)
  const PHASE = {
    secret: { title: 'Titkos küldetés', icon: '🤫',
      todo: ['Nézd meg a 2 küldetéskártyádat.', 'Nyomd meg az „Ezt választom” gombot annál, amit teljesíteni tudsz (vagy egyiknél se).', 'Takard el a telefonod!'],
      why: 'Ha a kör végére teljesül: jutalom (többnyire arany) és +15 ⭐.',
      first: { id: 'secret_1', say: 'Titkos küldetés! Mindenki két kártyát kap a telefonjára. Mindkettő egy kis feladat erre a körre. Válassz egyet, amit szerinted teljesíteni tudsz, vagy egyiket se. Ha a kör végére sikerül, aranyat és győzelmi pontot kapsz. Takarjátok el a telefont! A játékvezető indítja az órát, harminc másodpercetek lesz.' },
      short: { id: 'secret_2', say: 'Titkos küldetés! Két új kártya érkezett, válasszatok egyet. A játékvezető indítja az órát.' } },
    secret_letter: { title: 'Titkos küldetés és titkos levél', icon: '🕯️',
      todo: ['Válassz egy küldetést a 2 kártyádból.', 'Olvasd el a leveledet. A telefonod megírja: valódi ajánlat (a döntésed számít) vagy csak álca.', 'Nyomd meg: Elfogadom vagy Elutasítom.', 'Válassz egy játékost a levél alatti tipphez.', 'Ha nem döntesz időben: a kártékony ajánlat életbe lép, a kedvező elvész!'],
      why: 'Az Árnyéktanács titokban árthat vagy segíthet — és senki nem tudja meg, ki volt.',
      first: { id: 'letter_1', say: 'Titkos küldetés, és mostantól titkos levél is! Mindenki kap egy pecsétes levelet. Néhány levél valódi ajánlat: egy esemény, ami mindenkit vagy egy kiválasztott játékost sújt, vagy éppen segít. Ha elfogadod, életbe lép, ha kell, kifizeted az árát, és senki nem tudja meg, hogy te voltál. Más levél csak álca. A telefonod a levél alján megírja, melyik a tiéd: valódi ajánlat, vagy álca. Ha álca, akkor is nyomj meg egy gombot, hogy a szomszédod ne lássa a különbséget. A levél alatt mindenki tippelhet is: kinek a várába törnek be a legtöbben? Vigyázat: ha nem döntesz időben, a kártékony ajánlat magától életbe lép, a kedvező pedig elvész! Takarjátok el a telefont, a játékvezető indítja az órát.' },
      short: { id: 'letter_2', say: 'Titkos fázis! Új küldetéskártyák és új levelek érkeztek. Válasszatok küldetést, és döntsetek a levélről. A játékvezető indítja az órát.' } },
    mg_intro: { title: 'Minijáték', icon: '🎮',
      todo: ['Figyeld a szabályt!', 'A játékvezető indítja: 60 másodperc.'],
      why: 'Mindenki kap aranyat; a jobb eredmény többet ér.',
      first: { id: 'mg_1', say: 'Jön a minijáték! Egyperces ügyességi játék a telefonon. Mindenki kap aranyat, de a jobb eredmény többet ér. Elmondom a szabályát, és ha mindenki készen áll, a játékvezető indítja.' },
      short: { id: 'mg_2', say: 'Jön a minijáték!' } },
    mg_szinkaosz: { id: 'mg_szinkaosz', say: 'A neve: Színkáosz. A telefonon egy szín neve jelenik meg, alatta színes gombok. Fent mindig kiírja, mit keresel: a szó jelentését, vagy a betűk színét. Érintsd meg a jó színt! A végén a gombok ugrálni is fognak. A hibás érintés pontot von le.' },
    mg_szallitmany: { id: 'mg_szallitmany', say: 'A neve: Hibás szállítmány. A telefonon sok egyforma jel van, de egy kicsit más. Keresd meg, és érintsd meg minél gyorsabban! A rács egyre nagyobb lesz.' },
    mg_futar: { id: 'mg_futar', say: 'A neve: Királyi futár. A rácson néhány mező egymás után felvillan. Jegyezd meg a sorrendet, és érintsd meg ugyanígy! Az útvonal egyre hosszabb lesz.' },
    mg_kovacs: { id: 'mg_kovacs', say: 'A neve: Kovácsmester. Egy fehér mutató szalad ide-oda. Nyomd meg az Ütés gombot, amikor a mutató a zöld sávban van! Ha mellé ütsz, egy másodpercig nem üthetsz újra, ezért a nyomkodás nem segít. Minden jó ütés után a zöld sáv máshová kerül, és a mutató kicsit gyorsul.' },
    minigame: { title: 'Minijáték', icon: '🎮', todo: ['Játssz a telefonon!'], why: 'Minden pont aranyat ér.',
      first: { id: 'mg_rajt', say: 'Rajt! Mindenki a telefonját figyelje!' }, short: { id: 'mg_rajt', say: 'Rajt! Mindenki a telefonját figyelje!' } },
    mg_result: { title: 'Minijáték vége', icon: '🏅', todo: ['Nézd meg, mennyi aranyat kaptál (fent: 💰).', 'Nyomd meg a „Kész” gombot.'], why: 'Az arany a haditervezésnél kell: katonára és falra.',
      first: { id: 'mgres_1', say: 'Vége a minijátéknak! A tableten látjátok, ki hány pontot ért el, és mennyi aranyat kapott. A saját aranyatok a telefon tetején látszik.' },
      short: { id: 'mgres_2', say: 'Vége! A tableten látjátok, ki mennyi aranyat kapott.' } },
    tips_treasury: { title: 'Tippelés a kincstár előtt', icon: '🎯', todo: ['Válassz egy játékost mindkét kérdésnél.', 'Nyomd meg a „Kész” gombot.'], why: 'Minden helyes tipp: +25 arany és +5 ⭐.',
      first: { id: 'tips_tr_1', say: 'Mindjárt kinyílik a királyi kincstár, de előbb tippeljetek! Ki száll ki elsőként, és ki viszi haza a legtöbb aranyat? Minden helyes tipp aranyat és győzelmi pontot ér.' },
      short: { id: 'tips_2', say: 'Tippeljetek! Két kérdés vár a telefonon. Minden helyes tipp aranyat és pontot ér.' } },
    treasury: { title: 'Királyi kincstár', icon: '💰',
      todo: ['A ládába folyamatosan kerül az arany.', 'Nyomd meg a nagy KISZÁLLOK gombot: viszed, ami addig összegyűlt.', 'Ha bezárul a kapu, aki bent maradt, nem kap semmit!'],
      why: 'Minél tovább maradsz, annál több — de annál nagyobb a veszély (a tableten látszik).',
      first: { id: 'treasury_1', say: 'Kinyílik a királyi kincstár! A ládába folyamatosan kerül az arany. A telefonotokon van egy nagy Kiszállok gomb: ha megnyomod, hazaviszed, ami addig összegyűlt. De a kapu bármikor bezárulhat, és minél tovább vártok, annál nagyobb rá az esély. A tableten látjátok a ládát és a veszélyt. Aki bent marad, amikor a kapu bezárul, üres kézzel megy haza!' },
      short: { id: 'treasury_2', say: 'Ismét kinyílik a királyi kincstár! Aki bent ragad, üres kézzel megy haza.' } },
    tips_result: { title: 'A tippek eredménye', icon: '🎯', todo: ['Nézd meg a helyes válaszokat a tableten.', 'Nyomd meg a „Kész” gombot.'], why: 'Minden helyes tipp: +25 arany és +5 ⭐.', first: null, short: null },
    treasury_result: { title: 'A kincstár bezárult', icon: '💰', todo: ['Nyomd meg a „Kész” gombot.'], why: '', first: null, short: null },
    council: { title: 'Az Árnyéktanács', icon: '🕯️', todo: ['Figyeljétek, mi történt!'], why: 'Hogy ki fogadta el az ajánlatot, az titok marad.',
      first: { id: 'council_1', say: 'Az Árnyéktanács döntött! Hogy közületek ki volt, az örök titok marad.' }, short: null },
    council_quiet: { title: 'Az Árnyéktanács', icon: '🕯️', todo: [], why: '',
      first: { id: 'council_quiet', say: 'Karácsonyi béke: az Árnyéktanács ebben a körben hallgatott.' }, short: null },
    planning1: { title: 'Haditervezés', icon: '🛡️',
      todo: ['Vegyél katonát és falat a telefonon.', 'Oszd el a katonákat a 4 oldalra — vagy nyomd meg az „Elosztás magától” gombot.', 'Ha kész vagy, nyomd meg a „Kész” gombot.'],
      why: 'Nem tudni, honnan jönnek a támadók: ne hagyj üres oldalt!',
      first: { id: 'plan_1', say: 'Haditervezés! Most nincs óra, nyugodtan gondoljátok végig. A telefonon katonát és falat vehettek, aztán szétosztjátok a védőket a vár négy oldalára. Nem tudjuk, honnan jönnek a támadók, ezért ne hagyjatok üres oldalt. Ha nem tudjátok, hogyan osszátok el, nyomjátok meg az Elosztás magától gombot. Ha végeztetek, nyomjátok meg a Kész gombot.' },
      short: null },
    planning2: { title: 'Haditervezés — támadhattok is!', icon: '⚔️',
      todo: ['Vegyél, és védd a 4 oldalt.', 'A „Támadás” fülön küldhetsz legfeljebb 6 katonát egy ellenfél várára.', 'Ha kész vagy, nyomd meg a „Kész” gombot.'],
      why: 'Ha a katonáid bejutnak: aranyat rabolnak és +5 ⭐ — de otthon kevesebb a védő.',
      first: { id: 'plan_2', say: 'Haditervezés, és mostantól egymást is megtámadhatjátok! A telefonon a Támadás fülön kiválaszthattok egy ellenfelet, és legfeljebb hat katonát küldhettek rá. Ha bejutnak, aranyat rabolnak, és győzelmi pontot kaptok. Az élen álló várából még több arany jár! De aki elmegy támadni, az otthon nem véd. Hogy ki kit támad, az az ostromig titok. Szövetkezni szabad, garancia nincs!' },
      short: { id: 'plan_3', say: 'Haditervezés! Vásároljatok, védjétek a négy oldalt, és ha mertek, támadjatok. Ha végeztetek, nyomjátok meg a Kész gombot.' } },
    siege: { title: 'Ostrom!', icon: '⚔️', todo: ['Nézd a telefonodon a saját várad: honnan, hányan, kik jönnek.', '🟡 íjász · 🔷 páncélos · színes karika: egy játékos serege.', 'A játékvezető lépésenként halad: felvonulás, nyílzápor, közelharc, betörés.'], why: '', first: null, short: null },
    results: { title: 'A kör eredménye', icon: '📜', todo: ['Hallgassátok meg az eredményeket!', 'Nyomd meg a „Kész” gombot.'], why: 'A kamat (a megmaradt arany fele, legfeljebb 100) már hozzájött. Ha elfogyott a várpontod, nem estél ki: a falaid romlottak, de tovább játszol.',
      first: { id: 'results_1', say: 'Jöjjenek a kör eredményei! A kamat már hozzájött az aranyatokhoz.' }, short: null },
    duel: { title: 'Párbaj!', icon: '🤺',
      todo: ['Nézd meg a telefonodon, ki az ellenfeled.', 'Mindenki a saját telefonján játszik: fent a pálya (te és az ellenfeled), lent a nagy NYOMD gomb.', 'Ha vége, várjátok meg a többi párt.'],
      why: 'Győzelem: +150 arany és +5 ⭐. Vereség: +50 arany. Az arany katonára és támadásra kell!',
      first: { id: 'duel_1', say: 'Párbaj! Most kettesével játszotok egymás ellen: az első helyezett a másodikkal, a harmadik a negyedikkel, és így tovább. Mindenki a saját telefonján játszik, és ott látja az ellenfelét is. Csak egyetlen nagy gomb van: Nyomd! A győztes százötven aranyat és győzelmi pontot kap, a vesztes ötvenet.' },
      short: { id: 'duel_2', say: 'Párbaj! Nézzétek meg, ki az ellenfeletek.' } },
    duel_hoki: { id: 'duel_hoki', tip: 'Az ütőd magától jár jobbra-balra; nyomásra előrecsap. Három gól nyer.', say: 'A játék: léghoki. Az ütőd magától jár jobbra-balra a kapud előtt. Ha megnyomod a gombot, előrecsap, és elüti a korongot. Lődd be a másik kapujába! Aki előbb lő három gólt, nyer.' },
    duel_auto: { id: 'duel_auto', tip: 'Nyomásra sávot váltasz. Aki ládának megy, pontot ad a másiknak.', say: 'A játék: autóverseny. Mindketten ugyanazon az úton mentek, egymás mellett. Ládák jönnek szembe: a gombbal sávot váltasz. Aki nekimegy egy ládának, az pontot ad a másiknak. Három pontig megy, és egyre gyorsabb.' },
    duel_kupa: { id: 'duel_kupa', tip: 'A labda végiggurul a flipperen; nyomásra elüti. Minél később, annál messzebbre. 3 kupa nyer.', say: 'A játék: flipperes kupadobás. A labda leesik a flipperedre, és végiggurul rajta. Ha megnyomod a gombot, a flipper elüti. Minél később ütsz, annál messzebbre repül. A középső öt kupa közül amibe beletalálsz, az a tiéd, még ha az ellenfeledé volt is. Aki elsőként szerez három kupát, nyer. Ha lejár az idő, a több kupa nyer.' },
    duel_golf: { id: 'duel_golf', tip: 'Az erőmérő ide-oda jár; a zöld jelnél üss! Három lyuk nyer.', say: 'A játék: golf. Mindketten a saját sziklátokról ütötök a sziget lyukába. Fent egy erőmérő jár ide-oda. Akkor nyomd meg a gombot, amikor a mutató a zöld jelnél van! A szél miatt a jel minden lyuknál máshol van. Aki előbb talál be háromszor, nyer.' },
    duel_result: { title: 'A párbajok eredménye', icon: '🤺', todo: ['Nézd meg, mennyi aranyat kaptál.', 'Nyomd meg a „Tovább” gombot.'], why: 'Az arany a haditervezésnél kell.',
      first: { id: 'duelres_1', say: 'Vége a párbajoknak! A tableten látjátok, ki nyert. A győztesek százötven aranyat és győzelmi pontot kaptak, a vesztesek ötven aranyat.' }, short: { id: 'duelres_2', say: 'Vége a párbajoknak! Az aranyat mindenki megkapta.' } },
    vote: { title: 'Ráadáskör?', icon: '🎲', todo: ['Szavazz a telefonon: Igen vagy Nem.'], why: 'Kell a többség igen szavazata.',
      first: { id: 'vote_1', say: 'Vége a negyedik körnek! Játsszunk még egy ráadáskört? Szavazzatok a telefonon! Ha a többség igent mond, jön még egy kör.' }, short: null },
    vote_result: { title: 'A szavazás eredménye', icon: '🎲', todo: [], why: '', first: null, short: null },
    draw: { title: 'Sorsolás', icon: '🎲', todo: ['Figyeljétek a tabletet!'], why: '',
      first: { id: 'draw_1', say: 'Sorsolás! A tableten látjátok, milyen minijáték és milyen esemény jön a ráadáskörben.' }, short: null },
    final: { title: 'Végeredmény', icon: '🏆', todo: ['Gratulálunk!'], why: '',
      first: { id: 'final_1', say: 'Vége a játéknak! Most hozzáadjuk a megmaradt várpontokat és az aranyat is. Lássuk, kié az ünnepi korona!' }, short: null },
  };

  // kimenetel-bemondások (állandó szöveg, a részletek a tableten)
  const OUTCOME = {
    tr_closed: { id: 'tr_closed', say: 'Csattant a vasrács! Aki bent maradt, üres kézzel nézheti a karácsonyfát.' },
    tr_allout: { id: 'tr_allout', say: 'Mindenki kiszállt, mielőtt a kapu bezárult. Ügyes!' },
    tips_res: { id: 'tips_res', say: 'Lássuk a tippeket! A tableten a helyes válaszok.' },
    vote_yes: { id: 'vote_yes', say: 'A többség igent mondott: jön a ráadáskör!' },
    vote_no: { id: 'vote_no', say: 'Nincs ráadáskör. Jöjjön az eredményhirdetés!' },
  };
  // a briefing után, amikor a játékvezető indítja az órát
  const BRIEF_START = { secret: { id: 'start_secret', say: 'Pecsétre fel, indul az óra!' }, treasury: { id: 'start_treasury', say: 'Nyílik a kincstár! Ki bírja tovább idegekkel?' },
    duel: { id: 'start_duel', say: 'Felkészülni… Rajt! Mindenki a telefonját figyelje!' } };
  // ostrom: a játékvezető lépteti
  const SIEGE_STEP = [
    { id: 'siege_s0', say: 'Ostrom! Felvonulnak a seregek. Nézd meg a telefonodon a saját várad: melyik oldalról hányan jönnek, és ki küldte őket. A sárga kör íjász, a kék négyzet páncélos kardos. A színes karika azt jelenti, hogy egy játékos serege jön rád.' },
    { id: 'siege_s1', say: 'Első lépés: nyílzápor! Az íjászok lőnek, a védők és a támadók is. Akit eltalálnak, elhalványul. A fal felfogja a támadók nyilainak egy részét.' },
    { id: 'siege_s2', say: 'Második lépés: közelharc! A támadók a falhoz érnek, és összecsapnak a védőkkel. Egy kardos két íjászt is legyőz.' },
    { id: 'siege_s3', say: 'Harmadik lépés: aki támadó még talpon maradt, betör a várba. Minden betörő egy várpontot visz, és aranyat rabol. Akinél senki nem jutott be, tíz győzelmi pontot kap!' },
  ];

  root.KoronaHelp = { INTRO, PHASE, OUTCOME, BRIEF_START, SIEGE_STEP };
})(typeof window !== 'undefined' ? window : globalThis);
