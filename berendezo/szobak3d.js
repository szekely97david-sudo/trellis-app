/* A háló három választható elrendezése, a nappali (n3; az n1, n2 12-30-án kikerült) és a dolgozó (kis szoba + közlekedő egyben, d1), a lakas3d.js hívja: window.SZOBAK3D(api).
   A helyek a 2026-12-30-i ChatGPT-tervből valók, lakáskoordinátában (cm); a háló origója (0,359).
   Kiválasztáskor a bútorok rendes items-elemek lesznek (valt:'n1' stb.), ezért mozgathatók, színezhetők, és elrendezésenként külön mentődnek.
   A választás: feluletek/<terv>__szoba-<0|1|3> {def:{v}}. A láthatóságot a berendezo.html lat() függvénye dönti el. */
window.SZOBAK3D=function(A){
'use strict';
const B=A.B,TOLGY='#d6b88f',FRONT='#ece5d8',SZOVET='#cdc1ad',SOTET='#2a2c30',BEL='#e4d8c4';
const Q=['#2f4b66','#8f3f33','#5f7a6c','#c8982f','#54405e','#7690a3','#a98663','#43484d','#d8c6a5','#b8674a'];
const HY=359;
// b = [x0,x1,y0,y1] a szobán belül; r: 0 = lefelé néz, 90 = balra, 180 = felfelé, 270 = jobbra
const t=(k,name,kind,b,r,o)=>({k,name,kind,b,r,o:o||{}});
const kanape=()=>t('kanape','Kanapé 230×90','sofa',[170,400,252,342],180,{h:90,kar:12,color:SZOVET});
const tv=x=>t('tv','TV a falon, 150 széles','tv',[x,x+150,0,8],0,{h:88,z:75,color:SOTET});
const gardrob=(w,z)=>t('gardrob','Gardrób '+w+'×58, plafonig','gardrob',[0,w,0,58],0,{h:262,clr:50,vak:9,belso:z,color:FRONT});
const konyves=()=>t('konyv','Könyvespolc 57×28, plafonig','konyvespolc',[10,38,285,342],270,{h:262,color:TOLGY});
const asztal=(x0,x1,y0,y1,r)=>t('iro','Íróasztal 110×60','table',[x0,x1,y0,y1],r,{h:75,color:TOLGY});
const szek=(x,y,r)=>t('szek','Dolgozószék','chair',[x-25,x+25,y-25,y+25],r,{h:88,color:'#8a8f8c'});
const szarito=(x0,x1,y0,y1,r)=>t('szarito','Ruhaszárító, kinyitva 122×56','szarito',[x0,x1,y0,y1],r,{h:100,clr:60,color:'#e8e9ea'});
const etkezo=(x0,x1,y0,y1,r)=>t('etkezo','Összecsukott étkezőasztal 75×25','csukott',[x0,x1,y0,y1],r,{h:75,ny:1,color:TOLGY});
const szekek=()=>t('szekek','4 összecsukott szék','csukszek',[507,530,181,226],90,{h:85,color:TOLGY});
const agy=(b,r)=>t('agy','Saját ágy 146×210','bed',b,r,{h:50,fej:120,color:TOLGY});
const ejj=(k,b,r)=>t(k,'Éjjeliszekrény','drawers',b,r,{h:50,color:TOLGY});
const kisPolc=()=>t('polcb','Fali polcok 30×18','falipolc',[15,45,0,18],0,{h:127,z:90,polcok:[0,45,90,125],color:TOLGY});
const sekely=()=>t('sekely','Sekély polcos szekrény 130×25','konyvespolc',[157,287,0,25],0,{h:240,color:TOLGY});

const DOLG=()=>[t('tarolo','Tárolófal 228×30, plafonig','tarolofal',[487,517,461,689],90,{h:262,clr:38,color:TOLGY}),
 t('alacsony','Alacsony gardrób 120×50, 125 magas','alacsony',[300,420,495,545],180,{h:125,clr:40,color:FRONT}),
 t('liro','Saját L-íróasztal 120×135','ldesk',[300,420,545,680],0,{h:75,aw:40,ad:60,color:TOLGY}),
 t('parafa','Parafa térelválasztó 120 széles','parafa',[300,420,545,547],0,{h:50,z:75,color:'#b98d5e'}),
 t('monitor','Két monitor','monitor',[304,416,551,573],0,{h:48,z:75,color:SOTET}),
 t('szek','Irodai szék','irodaszek',[350,410,610,670],180,{h:122,color:'#25272b'}),
 t('lampa','Asztali lámpa','lampa',[306,322,612,628],0,{h:24,z:75,color:'#fff1d6'}),
 t('polcf','Fali polcok az asztal fölött 75×22','falipolc',[300,322,605,680],270,{h:62,z:130,polcok:[0,32],nov:1,color:TOLGY}),
 t('polcn','Felső növénypolcok 217×20','falipolc',[300,517,359,379],0,{h:50,z:210,polcok:[0,26],nov:1,color:TOLGY})];

/* Fürdő: 641–797 × 228–384, az ajtó a bal falon (y 277–337), a kád és a lefolyó a jobb falnál.
   f1: a mosógép ott áll, ahová a pár tette (ajtófal melletti sarok); f2: a kád helyén zuhanytálca, a kád bal végén a gép. */
const EMELV=50,mosogep=(b,r)=>t('mosogep','Saját mosógép','washer',b,r,{h:85,z:EMELV,clr:45,sajat:'g-sajat-mosogep',color:'#f1f1ef'});
const emelveny=(b,r)=>t('emelveny','Emelvény kosárral, fiókokkal','emelveny',b,r,{h:EMELV,clr:38,color:TOLGY});
const felsoF=(b,r)=>t('felso','Felső szekrény','felsoszekr',b,r,{h:70,z:155,color:FRONT});

const VALT={
 f1:{r:6,n:'1. Kád marad',rov:'Mosógép emelvényen, alatta szennyeskosár és fiókok',jo:['A mosógép ajtajának közepe kb. 93 cm magasan van, nem kell hajolni.','Alatta kihúzható szennyeskosár és két kis fiók, fölötte szekrény.','A gép és a kád közti 18 cm-es résbe keskeny polc fér, mögötte marad hely a csöveknek.'],
  ro:['A 60 cm-es ajtónyílásból 55 cm marad szabadon.','A gép előtt 57 cm van a mosdóig, pakoláskor ennyi helyen kell elférni.'],
  l:()=>[emelveny([641,701,228,282],0),mosogep([641,701,228,282],0),t('keskeny','Polc','keskeny',[702,718,243,281],0,{h:135,color:TOLGY}),felsoF([641,701,228,258],0)]},
 f2:{r:6,n:'2. Zuhanyzó a kád helyén',rov:'80×90-es zuhanytálca, mellette a mosógép emelvényen',jo:['A mosógép kikerül az ajtó mellől: a teljes 60 cm-es nyílás szabad.','A gép előtt kb. 57 cm hely van, és ugyanúgy van alatta kosár, fölötte szekrény.','Az ajtó melletti sarokba még egy 40×30-as szekrény is befér.','A zuhany a kád mostani lefolyója felőli oldalra kerül.'],
  ro:['A zuhanyba a mosdó és a mosógép között kb. 50 cm-en lehet belépni; keskenyebb mosdóval kényelmesebb.','A mosdót kb. 9 cm-rel a törölközőszárító felé kell tolni.','Bontás, vízszigetelés, burkolás kell, és a mosógép vizét, lefolyóját is át kell vinni.'],
  l:()=>[emelveny([738,792,229,289],90),mosogep([738,792,229,289],90),felsoF([767,797,229,289],90),t('zuhany','Zuhanytálca','zuhanyf',[717,797,294,384],0,{h:205,color:'#f4f3f0'}),
   t('mosdo','Mosdó','fmosdo',[656,712,339,384],180,{h:14,z:72,clr:38,color:'#f6f6f5'}),t('sarok','Sarokszekrény','drawers',[641,681,228,258],0,{h:135,clr:30,color:FRONT})]},
 d1:{r:3,n:'1. Dolgozó és gardrób egyben',rov:'Tárolófal, alacsony gardrób az asztal előtt, bontott gipszkarton fallal',jo:['Rengeteg tároló: a két nagy bútor együtt kb. 2,5 m³.','A tárolófal és az asztal között 67 cm az út, elöl szabad az átjáró.','A közlekedőből nem látszik rá a gépedre, a fény mégis átjön.'],
  ro:['A gipszkarton falat és a kis szoba ajtaját el kell bontani, így a dolgozó nem csukható be.','Az 50 cm mély gardrób vállfának szűk, 125 cm magasan csak ing, póló, nadrág lóg el benne.'],l:DOLG},
 n3:{r:0,n:'Kiinduló nappali',rov:'A felülnézetben koppints egy bútorra, és állítsd a méretét',jo:[],ro:[],
  l:()=>[gardrob(200,[85,50,57]),tv(210),t('etkezo','Étkezőasztal 120×80','table',[10,90,20,140],270,{h:75,color:TOLGY}),kanape(),asztal(405,515,282,342,180),szek(434,280,0),szarito(474,530,105,227,90),konyves()]},
 h1:{r:1,n:'1. Magas szekrény az ágy mellett',rov:'Fali polcok az ajtók mellett',jo:['Van rendes mélységű (55 cm) szekrény.','Az ágy mindkét oldala járható: 88 és 58 cm.'],
  ro:['Csak egy keskeny szekrény van.','A jobb polc nagy részét a nyitott közlekedőajtó eltakarja.'],ajanl:1,
  l:()=>[t('magas','Magas szekrény 55×55','wardrobe',[0,55,288,343],180,{h:240,clr:55,color:FRONT}),ejj('ejb',[55,88,308,343],180),agy([88,234,133,343],180),ejj('ejj',[234,264,308,343],180),kisPolc(),
   t('polcj','Fali polcok 131×20','falipolc',[156,287,0,20],0,{h:112,z:90,polcok:[0,35,70,105],color:TOLGY})]},
 h2:{r:1,n:'2. Szekrény az ágy fölött',rov:'Áthidaló felső szekrény és sekély polcos szekrény',jo:['Az ágy mellett szellősebb, mindkét oldalon 35-ös éjjeliszekrény.','A legtöbb polc.'],
  ro:['Nincs vállfás ruhának való szekrény.','Az ágy fölötti szekrény nyomasztó lehet, és erős rögzítés kell hozzá.'],
  l:()=>[ejj('ejb',[53,88,308,343],180),agy([88,234,133,343],180),ejj('ejj',[234,269,308,343],180),t('felso','Áthidaló felső szekrény 210×35','felsoszekr',[56,266,308,343],180,{h:45,z:210,color:FRONT}),kisPolc(),sekely()]},
 h3:{r:1,n:'3. Elforgatott ágy',rov:'Fejtámla a kis szoba falánál',jo:['Az ágy végénél, az ablak felé 82 cm marad.','A nappalival szembeni fal üresen marad.'],
  ro:['Az ágy egyik oldalán csak 41 cm van.','A közlekedőajtó íve 23 cm-re jön az ágyhoz.','Nincs vállfás ruhának való szekrény.'],
  l:()=>[agy([82,292,156,302],90),ejj('ejb',[257,292,136,156],90),ejj('ejj',[257,292,302,332],90),kisPolc(),sekely()]}};
const SZOBA=[{n:'Nappali',v:['n3'],nez:{ajto:['Az ajtóból',500,55,238,-10],kanape:['A kanapéról',285,275,0,-2,112],ablak:['Az ablaktól',60,215,95,-10],halo:['A hálóajtóból',105,325,48,-8]}},
 {n:'Háló',v:['h1','h2','h3'],nez:{nappali:['A nappaliajtóból',102,385,170,-14],kozl:['A közlekedőajtóból',272,440,222,-14],ablak:['Az ablaktól',45,470,95,-12],agy:['Az ágy felől',60,600,35,-6]}}];
SZOBA[3]={n:'Dolgozó',v:['d1'],nez:{terv:['Fentről, mint a képen',418,384,180,-34,232],folyoso:['A folyosóról',506,378,207,-13],halo:['A hálóajtóból',312,440,125,-10],szek:['A székből',380,640,0,-4,122],ablak:['Az ablaktól',455,680,342,-12]}};
SZOBA[6]={n:'Fürdő',v:['f1','f2'],nez:{fent:['Fentről',742,374,320,-46,240,{f2:[655,378,48,-46,240]}],ajto:['Az ajtóból',648,310,75,-24],gep:['A mosógép felé',690,366,345,-30,undefined,{f2:[654,300,72,-34]}],szemben:['A kád felől',788,330,285,-24]}};
const elo={kosar:false,fugg:false,gard:false,etk:false,alacs:false,tarolo:false};// csak ezen az eszközön, nem mentődik

/* ---------- Választás ---------- */
const valasztott=r=>B.valaszt(r);
const sorok=v=>VALT[v].l().map(q=>{const b=q.b,dy=VALT[v].r===1?HY:0,W=b[1]-b[0],D=b[3]-b[2],f=q.r%180!==0,s=Object.assign({name:q.name,w:f?D:W,d:f?W:D,kind:q.kind,cat:({0:'Nappali',1:'Hálószoba',3:'Étkező, dolgozó',6:'Fürdő'})[VALT[v].r],clr:0},q.o);
 return ['items',(A.plan()+'-'+v+'-'+q.k).replace(/[^\w-]/g,''),{plan:A.plan(),valt:v,cat:'v-'+v+'-'+q.k,x:(b[0]+b[1])/2,y:(b[2]+b[3])/2+dy,r:q.r,snap:s}]});
const meglevo=v=>[...B.S.items.entries()].filter(e=>e[1].plan===A.plan()&&e[1].valt===v);
function valaszd(r,v){const k='szoba-'+r;let l=[['feluletek',A.docId(k),{plan:A.plan(),key:k,def:{v}}]];if(v&&VALT[v]&&!meglevo(v).length)l=l.concat(sorok(v));A.mentTobb(l)}
function alaphelyzet(r){const v=valasztott(r);if(!VALT[v])return;const uj=sorok(v),ids=uj.map(q=>q[1]);A.mentTobb(meglevo(v).filter(e=>ids.indexOf(e[0])<0).map(e=>['items',e[0],null]).concat(uj))}

/* ---------- Saját, elhozható bútorok (a berendezo.html builtins listájából, sajat:1) ----------
   Egy-egy darab van belőlük; koppintásra abba a szobába kerülnek, ahol állsz, a mosógép és a fürdőszobai polc a fürdőbe. */
const sajatok=()=>B.builtins.filter(c=>c.sajat),sajatja=id=>[...B.S.items.entries()].find(e=>(e[1].cat===id||e[1].valt&&e[1].snap&&e[1].snap.sajat===id)&&B.lat(e[1])),FURDO=6,vesszo=n=>String(n).replace('.',',');
const HOL=r=>r===3?[3,2]:[r],szobaja=it=>A.roomAt(it.x,it.y),HELYNEV=['a nappaliban','a hálóban','a közlekedőben','a dolgozóban','az előszobában','a folyosón','a fürdőben','a WC-ben','a konyhában'];
// jelöltnél: ne álljon polc, szekrény elé (40 cm) és az ágy mellé (45 cm)
function elall(it){const k=B.catOf(it),a=(it.r||0)*Math.PI/180;for(const o of B.S.items.values()){if(!B.lat(o)||o.cat===it.cat)continue;const c=B.catOf(o),agy=c.kind==='bed';if(c.z||!agy&&!/^(konyvespolc|shelf|wardrobe|drawers|gardrob|alacsony|tarolofal)$/.test(c.kind))continue;const b=(o.r||0)*Math.PI/180;
  for(let i=0;i<=8;i++)for(let j=0;j<=4;j++){const u=(i/8-.5)*(k.w-2),v=(j/4-.5)*(k.d-2),x=it.x+u*Math.cos(a)-v*Math.sin(a)-o.x,y=it.y+u*Math.sin(a)+v*Math.cos(a)-o.y,p=x*Math.cos(b)+y*Math.sin(b),q=-x*Math.sin(b)+y*Math.cos(b);
   if(agy?Math.abs(p)<c.w/2+45&&Math.abs(q)<c.d/2+45:Math.abs(p)<c.w/2&&q>0&&q<c.d/2+40)return true}}return false}
function sajatHely(c,r){const terv=r===FURDO&&/^f/.test(valasztott(FURDO));const mk=(x,y,f,z)=>Object.assign({plan:A.plan(),cat:c.id,x,y,r:f,snap:B.snapshotOf(c)},z||c.sajatM?{m:{w:c.w,d:c.d,h:c.h,z:z||0}}:{}),jo=it=>!B.gondok(it).length&&!elall(it),W=c.w,D=c.d;
 if(r===FURDO&&!terv){// az ajtótól balra eső sarok: mosógép 5 cm csőhellyel a faltól, a kád mellett; a polc a tetején, vagy nélküle a sarokban
  if(c.kind==='washer')return mk(719-W/2,233+D/2,0);const g=sajatja('g-sajat-mosogep'),p=g&&szobaja(g[1])===FURDO?mk(g[1].x,228+D/2,0,B.catOf(g[1]).h+1):mk(719-W/2,228+D/2,0);return p}
 const tobbi=()=>[...B.S.items.entries()].filter(e=>B.lat(e[1])&&e[1].cat!==c.id),ossz=()=>tobbi().reduce((s,e)=>s+B.gond(e[0]).length,0);
 // egy hely akkor jó, ha a többi bútor nyitási helyét sem foglalja el
 const alap=ossz(),zavar=it=>{const S=B.S.items;S.set('_proba',it);const n=ossz();S.delete('_proba');return n>alap};
 const list=[],tv=tobbi().map(e=>e[1]).find(it=>B.catOf(it).kind==='tv'&&szobaja(it)===r),kan=tobbi().map(e=>e[1]).find(it=>B.catOf(it).kind==='sofa'&&szobaja(it)===r);
 if(tv&&c.id==='g-sajat-tv')list.push(mk(tv.x,D/2,0));
 for(const q of HOL(r)){const p=B.rooms.filter(o=>!o.fixed)[q].p,xs=p.map(v=>v[0]),ys=p.map(v=>v[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),racs=[];
  for(let x=x0+W/2+5;x<=x1-W/2;x+=10)for(let y=y0+D/2+5;y<=y1-D/2;y+=10)racs.push(mk(Math.round(x),Math.round(y),0));
  const m=kan?[kan.x,kan.y]:[(x0+x1)/2,(y0+y1)/2];racs.sort((a,b)=>Math.hypot(a.x-m[0],a.y-m[1])-Math.hypot(b.x-m[0],b.y-m[1]));
  if(c.kind!=='table'){for(let x=x0+W/2;x<=x1-W/2;x+=5)list.push(mk(x,y0+D/2,0),mk(x,y1-D/2,180));for(let y=y0+W/2;y<=y1-W/2;y+=5)list.push(mk(x1-D/2,y,90),mk(x0+D/2,y,270))}
  list.push(...(c.kind==='table'?racs:racs.map(it=>Object.assign(it,{kozep:1}))))}
 const szabad=list.filter(jo);return szabad.find(it=>!zavar(it))||szabad[0]||null}
const polcM=(it,z)=>{const c=B.catOf(it);return {w:c.w,d:c.d,h:c.h,z}};// a magasság (z) mindig az it.m-ben van, a snap-et a katalógus felülírja
function sajatBe(id,r){const regi=sajatja(id),c0=sajatok().find(q=>q.id===id),c=regi&&regi[1].m?Object.assign({},B.catOf(regi[1]),{id,z:0,sajatM:1}):c0;let it=sajatHely(c,r);const van=!!it,kozep=van&&it.kozep;if(it)delete it.kozep;
 if(!it){const p=B.rooms.filter(o=>!o.fixed)[r].p;it={plan:A.plan(),cat:id,x:Math.round((p[0][0]+p[2][0])/2),y:Math.round((p[0][1]+p[2][1])/2),r:0,snap:B.snapshotOf(c)}}
 if(regi&&regi[1].szin)it.szin=regi[1].szin;
 const k=regi?regi[0]:'sajat-'+B.uid(),l=[['items',k,it]],p=sajatja('g-sajat-furdopolc');
 if(c.kind==='washer'&&r===FURDO&&p&&szobaja(p[1])===FURDO&&!B.catOf(p[1]).z)l.push(['items',p[0],Object.assign({},p[1],{x:it.x,y:228+B.catOf(p[1]).d/2,r:0,m:polcM(p[1],c.h+1)})]);
 A.mentTobb(l);A.valassz(k);if(kozep)A.uzen('Fal mellett most nincs neki szabad hely, ezért beljebb tettem.');if(!van)A.uzen('Most nincs neki szabad hely itt, ezért középre tettem. Húzd arrébb, vagy tegyél el előle valamit.')}
function sajatKi(id){const e=sajatja(id);if(!e)return;if(e[1].valt){A.mentTobb([['items',e[0],null]]);return}const l=[['items',e[0],null]],p=sajatja('g-sajat-furdopolc');
 if(id==='g-sajat-mosogep'&&p&&B.catOf(p[1]).z&&Math.hypot(p[1].x-e[1].x,p[1].y-e[1].y)<60){const u=Object.assign({},p[1],{m:polcM(p[1],0)});l.push(['items',p[0],u])}A.mentTobb(l)}
function sajatHtml(r){const cel=c=>c.kind==='washer'||c.id==='g-sajat-furdopolc'?FURDO:r===FURDO?0:r;
 return '<b class="cim">Saját bútoraink</b><p class="small">Koppints arra, amit megnéznétek a lakásban. Utána a képen húzhatod, emelheted. Ha már bent van, koppintásra kijelöli.</p><div class="vlista sajat">'+sajatok().map(c=>{const e=sajatja(c.id),t=cel(c),v=t+':'+c.id,m=e?B.catOf(e[1]):c,g=e?B.gond(e[0]):[],h=e?szobaja(e[1]):-1,itt=HOL(r).indexOf(h)>=0;
  return '<div><button data-sv="sj" data-svv="'+v+'" aria-pressed="'+!!e+'" class="'+(e?'on':'')+'"><b>'+A.esc(c.name)+'</b><span>'+[m.w,m.d,m.h].map(vesszo).join(' × ')+' cm'+(e?' · '+(HELYNEV[h]||'a falban')+(g.some(q=>q[0]==='b')?', ütközik':g.length?', szűkösen':', elfér'):t===FURDO?' · a fürdőbe kerül':'')+'</span></button>'+(e?'<button data-sv="sjki" data-svv="'+v+'" aria-label="'+A.esc(c.name)+' kivétele">Kivesz</button>':'')+(e&&!e[1].valt&&!itt&&r!==FURDO?'<button data-sv="sjide" data-svv="'+r+':'+c.id+'" aria-label="'+A.esc(c.name)+' áthozása ide">Ide</button>':'')+'</div>'}).join('')+'</div>'}

/* ---------- Kezelőpanel ---------- */
const g=(a,v,n,on)=>'<button data-sv="'+a+'" data-svv="'+v+'" class="'+(on?'on':'')+'">'+n+'</button>';
function valaszto(r){const m=valasztott(r);return '<b class="cim">'+SZOBA[r].n+(SZOBA[r].v.length>1?': melyiket nézzük?':'')+'</b><div class="vlista">'+SZOBA[r].v.map(v=>'<button data-sv="v" data-svv="'+r+':'+v+'" aria-pressed="'+(m===v)+'" class="'+(m===v?'on':'')+'"><b>'+VALT[v].n+(VALT[v].ajanl?' ★':'')+'</b><span>'+VALT[v].rov+'</span></button>').join('')+'</div>'}
function panelHtml(r){const v=VALT[valasztott(r)];let o=valaszto(r);if(v){
  if(r===0)o+='<div class="seg">'+g('gard','',elo.gard?'Gardrób becsukása':'Gardrób kinyitása',elo.gard)+([...B.S.items.values()].some(i=>B.lat(i)&&B.catOf(i).kind==='csukott')?g('etk','',elo.etk?'Asztal összecsukása':'Étkezés 4 főre',elo.etk):'')+'</div>';
  if(r===3)o+='<div class="seg">'+g('alacs','',elo.alacs?'Gardrób becsukása':'Gardrób kinyitása',elo.alacs)+g('tarolo','',elo.tarolo?'Tárolófal becsukása':'Tárolófal kinyitása',elo.tarolo)+'</div>';
  if(r===6)o+='<div class="seg">'+g('kosar','',elo.kosar?'Kosár és fiókok betolása':'Kosár és fiókok kihúzása',elo.kosar)+(valasztott(6)==='f2'?g('fugg','',elo.fugg?'Függöny elhúzása':'Függöny behúzása',elo.fugg):'')+'</div>';
  if(v.jo.length+v.ro.length&&!meglevo(valasztott(r)).some(e=>e[1].m))o+='<ul class="small vjr">'+v.jo.map(s=>'<li>✓ '+s+'</li>').join('')+v.ro.map(s=>'<li>– '+s+'</li>').join('')+'</ul>'}
 o+=r===0?sajatHtml(0):A.res('sz-sajat'+r,'Saját bútoraink',sajatHtml(r).replace('<b class="cim">Saját bútoraink</b>',''));
 o+=A.res('sz-nez'+r,'Honnan nézzem?','<div class="seg">'+Object.keys(SZOBA[r].nez).map(k=>g('nez',r+':'+k,SZOBA[r].nez[k][0])).join('')+'</div>');
 return o+A.res('sz-tobb'+r,'Visszaállítás, üres szoba','<p class="small">Amit arrébb teszel, az csak ebben az elrendezésben változik. Amit te magad raksz le a felülnézetben, az mindegyikben látszik.</p><div class="seg">'+(v?g('alap',r,'Eredeti helyzet visszaállítása'):'')+g('v',r+':','Üres szoba',!v)+'</div>')+'<button data-a="ujbutor">+ Új bútor a felülnézetben</button>'}
function kattint(s){const a=s.sv,p=(s.svv||'').split(':');if(a==='v')valaszd(+p[0],p[1]);if(a==='sj'){const e=sajatja(p[1]);if(!e&&p[1]==='g-sajat-mosogep'&&/^f/.test(valasztott(FURDO))){const v=valasztott(FURDO),q=sorok(v).find(q=>q[2].snap.sajat);A.mentTobb([q]);A.valassz(q[1])}else e?A.valassz(e[0]):sajatBe(p[1],+p[0])}if(a==='sjide')sajatBe(p[1],+p[0]);if(a==='sjki')sajatKi(p[1]);if(a==='alap')alaphelyzet(+p[0]);if(a==='kosar'||a==='fugg'||a==='alacs'||a==='tarolo'){elo[a]=!elo[a];A.piszkos()}if(a==='gard'){elo.gard=!elo.gard;A.piszkos()}if(a==='etk'){elo.etk=!elo.etk;A.piszkos()}
 if(a==='nez'){let n=SZOBA[+p[0]].nez[p[1]];const kul=n[6]&&n[6][valasztott(+p[0])];if(kul)n=[n[0]].concat(kul);A.kamera(n[1],n[2],n[3],n[4],n[5])}A.panel(true)}
const mod=[0,1,2,3].map(r=>({r,panelHtml:()=>panelHtml(r),kattint}));mod.push({r:6,panelHtml:()=>panelHtml(6),kattint});// 4 = fürdő

/* ---------- Rajzolás: igaz, ha ezt a fajtát itt rajzoltuk meg ----------
   bx(u,v,z,szél,mély,mag,szín): u = balról jobbra, v = hátulról előre, a bútor közepétől */
function konyvek(bx,u0,u1,v,z,mely,hely,mag){let u=u0+1,i=0;while(u<u1-5){const w=2.4+(i*7+mag)%4*.7,m=Math.min(hely-3,18+(i*5+mag*3)%9);if((i+mag)%9===8){u+=7;i++;continue}bx(u+w/2,v,z,w-.25,mely,m,Q[(i*3+mag)%10]);u+=w;i++}}
const LEV=['#4f7f35','#5f9440','#3f6e2c','#76a850'];
// futónövény cserépben: u, v a bútoron, z a cserép alja, le = meddig lóg le, ki = merre lóg (v irányban)
function noveny(h,it,bx,u,v,z,le,ki,mag){const a=(it.r||0)*Math.PI/180;let s=mag*7919+13;const r=()=>{s=(s*1103+12345)%65521;return s/65521},lev=(p,q,m,n,o)=>A.doboz(h,it.x+p*Math.cos(a)-q*Math.sin(a),it.y+p*Math.sin(a)+q*Math.cos(a),m,n,n*.72,o||1.2,LEV[Math.floor(r()*4)],r()*180);
 A.henger(h,it.x+u*Math.cos(a)-v*Math.sin(a),it.y+u*Math.sin(a)+v*Math.cos(a),z,6,6,10,'#efeae1',0);
 for(let i=0;i<34;i++){const f=r()*6.28,t=r()*11;lev(u+Math.cos(f)*t,v+Math.sin(f)*t*.7,z+9+r()*11*(1-t/16),4.5+r()*3)}
 for(let k=0;k<4;k++){const x=u-9+k*6,l=le*(.55+r()*.45);for(let q=0;q<l;q+=3.6)lev(x+(r()-.5)*4,v+ki+(r()-.5)*2.5,z+7-q,2.6+r()*1.6,3.4)}}
function rajzol(h,it,c,q){const bx=q.bx,w=c.w,d=c.d,m=q.m,S=q.S,so=q.so,L=-w/2,F=d/2,z0=c.z||0;switch(c.kind){
 case 'rug':{// c.fel: bolyhos | rovid | szott | csikos; c.alak: kerek
  const fel=c.fel||'rovid',ker=c.alak==='kerek',a=(it.r||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a),zf=q.zf,W=w/2,X=(u,v)=>[it.x+u*co-v*si,it.y+u*si+v*co],bent=(u,v)=>ker?(u/W)*(u/W)+(v/F)*(v/F)<1:Math.abs(u)<W&&Math.abs(v)<F,rgb=k=>[1,3,5].map(i=>Math.min(1,parseInt(S.slice(i,i+2),16)/255*k)),UP=[0,0,1];
  let s=7919;const r=()=>{s=(s*1103+12345)%65521;return s/65521};
  const lap=(m,sz)=>ker?A.henger(h,it.x,it.y,zf,W,F,m,sz,it.r||0):bx(0,0,0,w,d,m,sz);
  const negy=(u0,u1,v0,v1,z,k)=>{const p=(u,v)=>{const x=X(u,v);return A.V(h,[x[0],x[1],zf+z],UP,0,0,k)},e=p(u0,v0),f=p(u1,v0),g=p(u1,v1),i=p(u0,v1);A.haromszog(h,e,f,g);A.haromszog(h,e,g,i)};
  if(fel==='bolyhos'){lap(1.4,A.arnyH(S,.84));const n=Math.max(2.3,Math.sqrt(w*d/9000));// sűrű, minden irányba dőlő szálak, a szélén kissé túllógnak
   for(let u=-W+n/2;u<W;u+=n)for(let v=-F+n/2;v<F;v+=n){const x=u+(r()-.5)*n,y=v+(r()-.5)*n;if(!bent(x,y))continue;const t=r()*6.283,l=2.6+r()*2.6,b=1.3+n*.35,g=rgb(.86+r()*.2),z=2.6+r()*1.8,ct=Math.cos(t),st=Math.sin(t),nn=[-(ct*co-st*si)*.3,-(ct*si+st*co)*.3,.95],p=(p0,p1,z1,k)=>{const q1=X(p0,p1);return A.V(h,[q1[0],q1[1],zf+z1],nn,0,0,k)};
    A.haromszog(h,p(x-st*b,y+ct*b,1,g.map(e=>e*.9)),p(x+st*b,y-ct*b,1,g.map(e=>e*.9)),p(x+ct*l,y+st*l,z,g))}
   return true}
  const m=fel==='rovid'?1.4:.8,cs=fel==='csikos',lep=cs?Math.max(8,d/18):Math.max(3,Math.sqrt(w*d/2500));lap(m,A.arnyH(S,.9));
  if(cs){const N=Math.round(d/lep);for(let i=0;i<N;i++){const v0=-F+d*i/N,v1=v0+d/N,vm=(v0+v1)/2,u=ker?W*Math.sqrt(Math.max(0,1-vm*vm/F/F)):W;negy(-u,u,v0,v1,m+.1,rgb(i%2?.68:1))}}
  else{const nu=Math.round(w/lep),nv=Math.round(d/lep),be=fel==='szott'?0:Math.min(7,w/12);for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u=-W+w*i/nu,v=-F+d*j/nv,um=u+w/nu/2,vm=v+d/nv/2;if(!bent(um,vm))continue;const szel=be&&!bent(um+Math.sign(um)*be,vm+Math.sign(vm)*be);negy(u,u+w/nu,v,v+d/nv,m+.1,rgb(fel==='szott'?((i+j)%2?.86:1.02)+r()*.04:(szel?.82:.97)+r()*.05))}}
  return true}
 case 'washer':{bx(0,-1,0,w,d-2,m);bx(0,F-.6,1,w-.6,1.2,m-2,A.arnyH(S,1.03));bx(0,F+.2,m-13,w-3,.6,10,'#dfe2e4');bx(L+11,F+.6,m-12,16,.6,8,'#f7f7f6');bx(w*.12,F+1,m-11,6,1.4,6,'#8d9297');bx(w*.34,F+.6,m-10.5,12,.6,5,'#25292f');
  const kor=(R,v,s)=>{const n=14;for(let i=0;i<n;i++){const y=-R+R*2*(i+.5)/n;bx(0,F+v,m*.46+y-R/n,2*Math.sqrt(R*R-y*y),1.2,R*2/n,s)}};kor(w*.29,.7,'#c3c8cc');kor(w*.225,1.5,'#39414a');bx(w*.25,F+2.4,m*.46-3,2,1.4,6,'#8d9297');return true}
 case 'emelveny':{// felül peremes lap (a gép ne vándoroljon le), alatta balra kosár, jobbra két kis fiók
  const ny=elo.kosar?Math.min(36,d-12):0,T=m-5,kw=(w-9)*.64,fw=w-9-kw,ku=L+3+kw/2,fu=w/2-3-fw/2;bx(0,0,T,w,d,4,S);for(const u of [-1,1])bx(u*(w/2-.6),0,m-1,1.2,d,1.6,A.arnyH(S,.9));bx(0,F-.6,m-1,w,1.2,1.6,A.arnyH(S,.9));
  bx(0,-F+.8,0,w,1.6,T,A.arnyH(S,.8));for(const u of [L+1.5,ku+kw/2+1.5,w/2-1.5])bx(u,0,0,3,d,T,S);bx(0,0,0,w,d,3,S);
  const bw=kw-2,bd=d-6,bh=T-10,FON='#cbb491',v=ny;for(const u of [-1,1])bx(ku+u*(bw/2-.7),v,4,1.4,bd,bh,FON);for(const q of [-1,1])bx(ku,v+q*(bd/2-.7),4,bw,1.4,bh,FON);bx(ku,v,3.4,bw,bd,1.4,FON);for(let i=1;i<6;i++)bx(ku,v+bd/2+.2,4+bh*i/6,bw,.6,.8,A.arnyH(FON,.78));bx(ku,v+bd/2+.5,4+bh-7,12,.8,3,'#6d5a40');
  bx(ku-bw*.2,v-bd*.15,6,bw*.5,bd*.55,bh-6,'#7690a3');bx(ku+bw*.2,v+bd*.1,6,bw*.46,bd*.6,bh-9,'#f2f0ea');bx(ku-bw*.1,v+bd*.27,6,bw*.6,bd*.34,bh-11,'#b8674a');
  const fh=(T-4)/2;for(let i=0;i<2;i++){const z=3.4+i*fh,q=i?ny:ny*.6,dd=d-5;bx(fu,q-1,z,fw-1.4,dd-2,1.2,BEL);for(const u of [-1,1])bx(fu+u*(fw/2-1.2),q-1,z,1,dd-2,fh*.6,BEL);bx(fu,q+dd/2+.6,z,fw-.8,1.8,fh-.8,FRONT);bx(fu,q+dd/2+2,z+fh-6,7,1.2,1.4,SOTET);for(let j=0;j<3;j++)bx(fu,q-dd*.28+j*13,z+1.2,fw*.6,9,fh*.5+j*2,Q[(i*4+j*3)%10])}
  return true}
 case 'keskeny':{const n=Math.max(2,Math.round(m/32));for(const u of [-1,1])bx(u*(w/2-.8),0,0,1.6,d,m,S);bx(0,-F+.6,0,w,1.2,m,A.arnyH(S,.9));for(let i=0;i<=n;i++)bx(0,0,(m-1.8)*i/n,w-3,d,1.8,S);
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)bx(0,F-7-j*10,(m-1.8)*i/n+1.8,w*.5,7.5,14+(i*3+j*4)%9,['#f4f2ee','#7fa7b5','#d9c48f','#a3b19b','#c98f7c'][(i*2+j)%5]);return true}
 case 'fmosdo':{const a=(it.r||0)*Math.PI/180,p=(u,v)=>[it.x+u*Math.cos(a)-v*Math.sin(a),it.y+u*Math.sin(a)+v*Math.cos(a)];let q=p(0,0);bx(0,-F+7,z0,w*.9,14,m,S);A.henger(h,q[0],q[1],z0,w/2-.5,F-.5,m,S,it.r||0);q=p(0,3);A.henger(h,q[0],q[1],z0+m,w*.38,F*.62,.3,'#d4d8da',it.r||0);bx(0,-F+6,z0+m,3,3,14,'#b9bcc0');bx(0,-F+12,z0+m+13,2.4,14,2.2,'#b9bcc0');bx(0,-F+8,z0-22,4,4,22,'#c4c8cc');return true}
 case 'zuhanyf':{// w = a falra merőleges mélység (a jobb él a kád mögötti fal), d = szélesség; a hátsó él (−d/2) a mosógép felőli válaszlap
  const W=w/2,CS='#b9bcc0',FG='#e9e4d8';bx(0,0,0,w,d,3,S);bx(0,0,3,w-8,d-8,.3,'#e2e2df');for(const u of [-1,1])bx(u*(W-2),0,3,4,d,2,S);for(const v of [-1,1])bx(0,v*(F-2),3,w-8,4,2,S);bx(W-24,F-20,3.3,11,11,.6,CS);
  bx(W-30.5,-F-1.5,0,61,2,m,'#d3e2e3');bx(W-61.5,-F-1.5,0,2,3,m,CS);bx(W-30.5,-F-1.5,m,63,3,1.6,CS);// tejüveg válaszlap
  bx(-4,F-2,95,18,4,5,CS);bx(-4,F-3,100,2.2,2.2,95,CS);bx(-4,F-16,194,2.2,26,2,CS);bx(-4,F-30,190,22,22,1.6,CS);bx(W-6,F-9,112,11,16,1.6,CS);bx(W-7,F-12,113.6,5,5,17,'#7fa7b5');bx(W-7,F-5,113.6,5,5,14,'#d9c48f');
  bx(-W+1,0,m-3,2,d,2,CS);bx((-W+W-61)/2,-F+1,m-3,Math.max(2,w-61),2,2,CS);
  if(elo.fugg){const n=Math.round(d/5);for(let i=0;i<n;i++)bx(-W+1+(i%2?1.2:-1.2),-F+d*(i+.5)/n,9,1.6,d/n+.6,m-13,A.arnyH(FG,i%2?1:.92));const k=Math.max(2,Math.round((w-61)/5));for(let i=0;i<k;i++)bx(-W+(w-61)*(i+.5)/k,-F+1+(i%2?1:-1),9,(w-61)/k+.6,1.6,m-13,A.arnyH(FG,i%2?1:.92))}
  else for(let i=0;i<6;i++)bx(-W+2+(i%2?1.8:-1.2),F-1.5-i*2.4,9,3.4,2.6,m-13,A.arnyH(FG,i%2?1:.9));return true}
 case 'tv':bx(0,-F+2,z0+m*.3,w*.4,4,m*.4,'#55585c');bx(0,1,z0,w,d-2,m,'#17181b');bx(0,F+.05,z0+2,w-4,.3,m-4,'#2b3440');return true;
 case 'gardrob':{const T=Math.min(245,m),K=T/245,vak=c.vak||0,zo=c.belso||[w],ossz=zo.reduce((a,b)=>a+b,0),k=[L];zo.forEach(a=>k.push(k[k.length-1]+w*a/ossz));
  bx(0,-1,T,w,d-6,m-T,S);// takarás a díszlécig, kissé hátrahúzva
  const ny=elo.gard;if(!ny)bx(0,-1,8,w,d-2,T-8,S);bx(0,-3,0,w,d-8,8,so);
  if(vak)bx(L+vak/2,F-1,8,vak-.3,2,T-8,S);
  const lap=[];zo.forEach((a,i)=>{const s=i?k[i]:k[0]+vak,e=k[i+1];if(i===0){lap.push([s,(s+e)/2,1]);lap.push([(s+e)/2,e,0])}else lap.push([s,e,i%2])});
  for(const l of lap){const b=l[1]-l[0];if(ny){const u=l[2]?l[0]+1:l[1]-1;bx(u,F+b/2,8,1.8,b-.4,T-8.4,S)}else{bx((l[0]+l[1])/2,F-1,8.2,b-.4,2,T-8.6,A.arnyH(S,1.03));bx(l[2]?l[1]-4:l[0]+4,F+1,95,1.4,2,30,SOTET)}}
  if(ny){bx(0,-F+.5,8,w,1,T-8,BEL);for(const u of k)bx(Math.max(L+.9,Math.min(-L-.9,u)),-1,8,1.8,d-3,T-8,BEL);for(const z of [8,212*K,T-2])bx(0,-1,z,w-2,d-3,1.8,BEL);
   zo.forEach((a,i)=>{const s=k[i]+3,e=k[i+1]-3,b=e-s,kz=(s+e)/2,ruha=(z,hs)=>{z*=K;hs*=K;bx(kz,-1,z,b,2.4,2.4,'#b9bec3');for(let j=0,n=Math.floor(b/6.5);j<n;j++)bx(s+(j+.5)*b/n,-1,z-4-hs+(j*7)%12,4.4,Math.min(44,d-5),hs-(j*7)%12,Q[(j*3+i*2+(z>150?1:4))%10])};
    if(i===0){ruha(203,82);ruha(105,82)}else if(i===1)ruha(203,140);
    else{for(let j=0;j<3;j++){bx(kz,0,10+j*20,b,d-6,18.6,A.arnyH(BEL,1.04));bx(kz,F-2,22+j*20,14,1.6,1.4,SOTET)}for(let j=0;j<4;j++){bx(kz,-1,72+j*35*K,b,d-4,1.8,BEL);for(let o=0;o<2;o++)for(let p=0;p<3;p++)bx(kz+(o-.5)*b*.48,0,73.8+j*35*K+p*6.5*K,b*.42,36,6*K,Q[(j*2+o*3+p)%10])}}
    bx(kz,-1,214*K,b*.8,Math.min(40,d-6),22*K,i%2?'#8fa3ab':'#c2a27a')})}
  return true}
 case 'konyvespolc':{const T=m>250?245:m,n=Math.round(T/35),osz=w>90?2:1;if(m>T)bx(0,-1,T,w,d-3,m-T,S);bx(0,-F+.5,0,w,1,T,A.arnyH(S,.9));for(let i=0;i<=osz;i++)bx(L+1+(w-2)*i/osz,0,0,2,d,T,S);
  for(let i=0;i<=n;i++)bx(0,0,i===n?T-2:6+(T-8)*i/n,w-3,d-.6,2,S);for(let i=0;i<n;i++)for(let o=0;o<osz;o++){const s=L+2+(w-2)*o/osz,e=L+(w-2)*(o+1)/osz,z=8+(T-8)*i/n;if((i+o)%4===3)bx((s+e)/2,0,z,(e-s)*.7,d-6,20,'#c2a27a');else konyvek(bx,s,e-((i+o)%3)*6,0,z,Math.min(19,d-6),(T-8)/n,i*3+o)}
  return true}
 case 'falipolc':if(c.nov){(c.polcok||[0]).forEach((z,i)=>{const Z=z0+z;bx(0,0,Z,w,d,2.6,S);const n=w>150?3:1;for(let j=0;j<n;j++){const u=n===1?(i?w*.28:-w*.28):-w*.38+w*.38*j+(i?14:0);if(i===(c.polcok.length-1)||n===1)noveny(h,it,bx,u,1,Z+2.6,n===1?24:20,d/2+1,j*3+i+1);else{bx(u,0,Z+2.6,34,d-5,7,'#efebe3');bx(u+1,0,Z+9.6,29,d-7,5,'#8b8984')}}if(n===1)konyvek(bx,i?-w*.42:w*.02,i?-w*.02:w*.42,0,Z+2.6,15,28,i*3+2)});return true}
  (c.polcok||[0]).forEach((z,i)=>{bx(0,0,z0+z,w,d,2.2,S);if(w>60){konyvek(bx,L+3,L+w*(.35+(i%3)*.12),-1,z0+z+2.2,14,30,i*3);bx(w*.36,0,z0+z+2.2,20,14,14,i%2?'#a3b19b':'#c2a27a')}else bx((i%2?1:-1)*4,0,z0+z+2.2,12,11,12+i*2,Q[(i*3+5)%10])});return true;
 case 'tarolofal':{const n=Math.max(1,Math.round(w/38)),b=w/n,AL=86,ny=elo.tarolo,sor=Math.max(1,Math.round((m-AL)/35)),hz=(m-AL-3)/sor;bx(0,-F+.6,0,w,1.2,m,A.arnyH(S,.92));bx(0,-2,0,w,d-6,7,so);
  for(let i=0;i<=n;i++)bx(L+.9+(w-1.8)*i/n,0,7,1.8,d-2,m-7,S);bx(0,0,AL,w,d,3,S);bx(0,0,m-2,w,d-1,2,S);
  for(let i=0;i<n;i++){const s=L+b*i,k=s+b/2;if(ny){bx(s+(i%2?b-1:1),F+b/2-1,7.5,1.8,b-1,AL-8,FRONT);bx(k,0,8,b-2,d-3,1.8,BEL);bx(k,0,46,b-2,d-3,1.8,BEL);bx(k,0,10,b*.8,d-8,24,'#c2a27a');bx(k,0,48,b*.76,d-9,9,Q[(i*3)%10]);bx(k,0,57,b*.7,d-9,8,Q[(i*3+4)%10])}
   else{bx(k,F-1,7.5,b-.6,2,AL-8,FRONT);bx(s+(i%2?4:b-4),F+.7,AL-24,1.2,1.4,14,SOTET)}
   for(let j=0;j<sor;j++){const z=AL+3+j*hz,q=(i*2+j*3)%7;if(j)bx(k,0,z-2,b-2,d-2,2,S);
    if(q===1&&j<sor-1)noveny(h,it,bx,k,3,z,j?30:10,F-2,i*5+j+1);else if(q===2||q===5){bx(k,0,z,b*.78,d-7,15,'#ece7dd');bx(k,0,z+15.3,b*.72,d-8,8,q===5?'#6f6c68':'#d9d2c4')}else if(q===4){bx(k-7,0,z,12,d-8,20,'#4d4b49');bx(k+7,0,z,12,d-8,16,'#a98663')}else konyvek(bx,s+2,s+b*(q===0?.95:.75),0,z,20,hz-3,i*3+j)}}
  return true}
 case 'alacsony':{const n=Math.max(1,Math.round(w/40)),b=(w-1)/n,ny=elo.alacs,T=m-3;bx(0,0,T,w,d,3,TOLGY);bx(0,-2,0,w-2,d-6,7,so);
  if(!ny){bx(0,-1,7,w-1,d-3,T-7,S);for(let i=0;i<n;i++){bx(-w/2+.5+b*(i+.5),F-1,7.4,b-.6,2,T-8,A.arnyH(S,1.03));bx(-w/2+.5+b*(i+.5)+b*.4,F+.7,T-28,1.2,1.4,16,SOTET)}}
  else{bx(0,-F+.6,7,w-1,1.2,T-7,BEL);bx(0,-1,7,w-2,d-3,1.8,BEL);for(let i=0;i<=n;i++)bx(L+1+(w-2)*i/n,-1,7,1.8,d-3,T-7,BEL);
   for(let i=0;i<n;i++){const k=L+.5+b*(i+.5),e=b-4;bx(i===n-1&&i?k+b/2-1.2:k-b/2+1.2,F+b/2-1,7.5,1.8,b-1,T-8.4,S);
    if(i<2||n>3&&i<n-1){bx(k,-1,T-7,e,2.2,2.2,'#b9bec3');for(let j=0;j<6;j++){const l=Math.min(T-22,74+(j*7+i*5)%16);bx(k-e/2+(j+.5)*e/6,-1,T-9-l,4,40,l,Q[(j*3+i*4)%10])}}
    else for(let j=0;9+j*27+20<T;j++){const z=9+j*27;if(j)bx(k,-1,z-2,e+2,d-4,1.8,BEL);for(let p=0;p<3;p++)bx(k,-1,z+p*6.4,e*.86,36,6,Q[(j*2+p*3)%10])}}}
  noveny(h,it,bx,w*.36,F-13,m,34,14,4);bx(-w*.12,0,m,24,18,3,'#efebe3');bx(-w*.12,0,m+3,20,15,3.4,'#77756f');bx(-w*.34,0,m,13,13,9,'#efeae1');return true}
 case 'parafa':bx(0,0,z0,w,d,m,S);bx(0,0,z0+m-1.2,w,d+.3,1.4,TOLGY);return true;
 case 'monitor':for(const e of [-1,1]){const u=e*w/4;bx(u,-2,z0,20,14,1.4,'#3a3c40');bx(u,-5,z0+1.4,4,3,16,'#3a3c40');bx(u,-1,z0+14,w/2-1,3,m-14,S);bx(u,.7,z0+15,w/2-3,.5,m-16,'#33485c')}return true;
 case 'irodaszek':{for(const g of [0,90]){const x=it.x,y=it.y;A.doboz(h,x,y,4,w*.92,4,3,S,(it.r||0)+g+45)}for(const e of [[-1,-1],[1,-1],[-1,1],[1,1]])bx(e[0]*w*.31,e[1]*d*.31,0,5,5,5,'#111214');A.henger(h,it.x,it.y,7,2.6,2.6,36,'#5b5e63',0);
  bx(0,2,43,50,48,7,A.arnyH(S,1.25));bx(0,-F+7,48,5,3,14,'#3c3f44');bx(0,-F+6,58,46,4,46,A.arnyH(S,1.15));bx(0,-F+4,104,5,3,6,'#3c3f44');bx(0,-F+6,108,28,5,14,S);for(const e of [-1,1]){bx(e*26,0,46,3,5,20,'#3c3f44');bx(e*26,3,66,7,26,3,S)}return true}
 case 'lampa':A.henger(h,it.x,it.y,z0,6,6,3,'#efe3cd',0);A.henger(h,it.x,it.y,z0+3,2.4,2.4,m-13,'#efe3cd',0);A.henger(h,it.x,it.y,z0+m-10,w/2,d/2,8,S,0);A.henger(h,it.x,it.y,z0+m-2,w*.36,d*.36,2,S,0);return true;
 case 'felsoszekr':{bx(0,-1,z0,w,d-2,m,S);const n=Math.max(1,Math.round(w/52));for(let i=0;i<n;i++)bx(L+w*(i+.5)/n,F-1,z0+.3,w/n-.5,2,m-.6,A.arnyH(S,1.03));return true}
 case 'csukott':if(elo.etk&&c.ny){asztalNyitva(h,S,so,w);return true}bx(0,0,m-3,w,d,3,S);for(const v of [-1,1])bx(0,v*(F-1),m-34,w-1,2,31,S);for(const u of [-1,1])bx(u*(w/2-6),0,0,4,d-8,m-3,so);return true;
 case 'csukszek':if(elo.etk)return true;for(let i=0;i<4;i++){const v=-F+3+i*(d-6)/3;for(const u of [-1,1])bx(u*(w/2-3),v,0,3,2.4,m,so);bx(0,v,m-14,w-6,2.2,12,S);bx(0,v,30,w-6,2.8,34,S)}return true;
 case 'szarito':{const f='#b9bec3';for(const u of [-1,1])for(const v of [-1,1])bx(u*w*.24,v*(F-3),0,2.2,2.2,m-2,f);for(const v of [-1,1]){bx(0,v*(F-1),m-2,w,2,2,S);bx(0,v*(F-3),12,w*.48,2,2,f)}for(const u of [-1,-.45,.45,1])bx(u*(w/2-1),0,m-2,2,d,2,S);for(let i=1;i<8;i++)bx(0,-F+d*i/8,m-1.2,w-3,.8,.8,f);
  [[1,-34,40,52],[1,24,44,38],[3,-20,34,60],[3,34,30,46],[5,-36,36,44],[5,14,46,56],[7,-10,50,40]].forEach((r,i)=>bx(r[1]*w/122,-F+d*r[0]/8,m-1-r[3],r[2]*w/122,1.6,r[3]+1.4,['#f2f0ea','#7690a3','#dcb9ae','#43484d','#f0dc9c','#a3b19b','#ffffff'][i]));return true}}
 return false}
function asztalNyitva(h,S,so,w){const X0=242.5-w/2,X1=242.5+w/2;// kinyitva: x 205–280, y 140–250; négy szék a két hosszú oldalon
 const b=(x0,x1,y0,y1,z,m,s)=>A.doboz(h,(x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,m,s,0);b(X0,X1,140,250,72,3,S);for(const x of [X0+9,X1-13])for(const y of [172,214])b(x,x+4,y,y+4,0,72,so);
 for(const x of [X0-25,X1+25])for(const y of [167.5,222.5]){const bal=x<240,x0=x-21,x1=x+21;for(const i of [x0,x1-3])for(const j of [y-20,y+17])b(i,i+3,j,j+3,0,44,so);b(x0,x1,y-20,y+20,44,3,S);bal?b(x0,x0+3,y-20,y+20,47,38,S):b(x1-3,x1,y-20,y+20,47,38,S)}}
const CSS='#v3b .vlista{display:grid;gap:6px;margin:8px 0}#v3b .vlista button{display:block;width:100%;height:auto;min-height:56px;text-align:left;white-space:normal;padding:8px 12px;margin:0;line-height:1.3}#v3b .vlista b,#v3b .vlista span{display:block}#v3b .vlista span{font-size:14px;opacity:.85}#v3b .vlista button.on{background:var(--dim);color:var(--bg);border-color:var(--dim)}#v3b .sajat>div{display:flex;gap:6px}#v3b .sajat>div>button{width:auto}#v3b .sajat>div>button:first-child{flex:1}#v3b .sajat>div>button:not(:first-child){flex:none;min-height:44px;text-align:center}#v3b .vjr{list-style:none;padding:0;margin:8px 0 12px}#v3b .vjr li{margin:3px 0}';
return {sajatHtml,sajatHely,VALT,SZOBA,elo,mod,valaszto,kattint,rajzol,CSS,valaszd,sorok}};
