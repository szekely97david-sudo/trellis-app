/* A nappali és a háló választható elrendezései (3-3), a lakas3d.js hívja: window.SZOBAK3D(api).
   A helyek a 2026-12-30-i ChatGPT-tervből valók, lakáskoordinátában (cm); a háló origója (0,359).
   Kiválasztáskor a bútorok rendes items-elemek lesznek (valt:'n1' stb.), ezért mozgathatók, színezhetők, és elrendezésenként külön mentődnek.
   A választás: feluletek/<terv>__szoba-<0|1> {def:{v}}. A láthatóságot a berendezo.html lat() függvénye dönti el. */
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

const VALT={
 n1:{r:0,n:'1. Íróasztal a TV mellett',rov:'Szárító a jobb alsó sarokban, 170-es gardrób',jo:['A legjobban szétváló helyek: lehet egyszerre dolgozni és teregetni.','A bejárat mellett 90 cm az út.'],
  ro:['A szárító közvetlenül a kanapé mellett áll.','Étkezéskor a dolgozószéket be kell tolni.'],ajanl:1,
  l:()=>[gardrob(170,[70,45,48]),tv(175),asztal(330,440,0,60,0),szek(380,62,180),kanape(),szarito(408,530,286,342,180),etkezo(505,530,105,180,90),szekek(),konyves()]},
 n2:{r:0,n:'2. Íróasztal a sarokban',rov:'Szárító az ajtó és a TV között, 155-ös gardrób',jo:['Az íróasztal csendesebb helyen, a sarokban van.'],
  ro:['Belépve rögtön a kiterített ruhák látszanak.','Teregetéskor szűkebb a bejárat.','A TV 50 cm-rel balra van a kanapé közepétől.'],
  l:()=>[gardrob(155,[65,40,42]),tv(160),szarito(316,438,0,56,0),kanape(),asztal(420,530,282,342,180),szek(475,280,0),etkezo(505,530,105,180,90),szekek(),konyves()]},
 n3:{r:0,n:'3. A legnagyobb gardrób',rov:'200-as gardrób, szárító a jobb falnál',jo:['30 cm-rel több gardrób, mint az elsőben.','A TV pontosan a kanapéval szemben van.'],
  ro:['A dolgozószék és a teregetőhely átfedi egymást: egyszerre nem kényelmes.','A 4 összecsukott széknek nincs kijelölt helye.'],
  l:()=>[gardrob(200,[85,50,57]),tv(210),etkezo(365,440,0,25,0),kanape(),asztal(405,515,282,342,180),szek(434,280,0),szarito(474,530,105,227,90),konyves()]},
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
const SZOBA=[{n:'Nappali',v:['n1','n2','n3'],nez:{ajto:['Az ajtóból',500,55,238,-10],kanape:['A kanapéról',285,275,0,-2,112],ablak:['Az ablaktól',60,215,95,-10],halo:['A hálóajtóból',105,325,48,-8]}},
 {n:'Háló',v:['h1','h2','h3'],nez:{nappali:['A nappaliajtóból',102,385,170,-14],kozl:['A közlekedőajtóból',272,440,222,-14],ablak:['Az ablaktól',45,470,95,-12],agy:['Az ágy felől',60,600,35,-6]}}];
const elo={gard:false,etk:false};// csak ezen az eszközön, nem mentődik

/* ---------- Választás ---------- */
const valasztott=r=>B.valaszt(r);
const sorok=v=>VALT[v].l().map(q=>{const b=q.b,dy=VALT[v].r?HY:0,W=b[1]-b[0],D=b[3]-b[2],f=q.r%180!==0,s=Object.assign({name:q.name,w:f?D:W,d:f?W:D,kind:q.kind,cat:VALT[v].r?'Hálószoba':'Nappali',clr:0},q.o);
 return ['items',(A.plan()+'-'+v+'-'+q.k).replace(/[^\w-]/g,''),{plan:A.plan(),valt:v,cat:'v-'+v+'-'+q.k,x:(b[0]+b[1])/2,y:(b[2]+b[3])/2+dy,r:q.r,snap:s}]});
const meglevo=v=>[...B.S.items.entries()].filter(e=>e[1].plan===A.plan()&&e[1].valt===v);
function valaszd(r,v){const k='szoba-'+r;let l=[['feluletek',A.docId(k),{plan:A.plan(),key:k,def:{v}}]];if(v&&VALT[v]&&!meglevo(v).length)l=l.concat(sorok(v));A.mentTobb(l)}
function alaphelyzet(r){const v=valasztott(r);if(!VALT[v])return;const uj=sorok(v),ids=uj.map(q=>q[1]);A.mentTobb(meglevo(v).filter(e=>ids.indexOf(e[0])<0).map(e=>['items',e[0],null]).concat(uj))}

/* ---------- Kezelőpanel ---------- */
const g=(a,v,n,on)=>'<button data-sv="'+a+'" data-svv="'+v+'" class="'+(on?'on':'')+'">'+n+'</button>';
function valaszto(r){const m=valasztott(r);return '<b class="cim">'+SZOBA[r].n+': melyiket nézzük?</b><div class="vlista">'+SZOBA[r].v.map(v=>'<button data-sv="v" data-svv="'+r+':'+v+'" aria-pressed="'+(m===v)+'" class="'+(m===v?'on':'')+'"><b>'+VALT[v].n+(VALT[v].ajanl?' ★':'')+'</b><span>'+VALT[v].rov+'</span></button>').join('')+'</div>'}
function panelHtml(r){const v=VALT[valasztott(r)];let o=valaszto(r);if(v){
  if(r===0)o+='<div class="seg">'+g('gard','',elo.gard?'Gardrób becsukása':'Gardrób kinyitása',elo.gard)+g('etk','',elo.etk?'Asztal összecsukása':'Étkezés 4 főre',elo.etk)+'</div>';
  o+='<ul class="small vjr">'+v.jo.map(s=>'<li>✓ '+s+'</li>').join('')+v.ro.map(s=>'<li>– '+s+'</li>').join('')+'</ul>'}
 o+=A.res('sz-nez'+r,'Honnan nézzem?','<div class="seg">'+Object.keys(SZOBA[r].nez).map(k=>g('nez',r+':'+k,SZOBA[r].nez[k][0])).join('')+'</div>');
 return o+A.res('sz-tobb'+r,'Visszaállítás, üres szoba','<p class="small">Amit arrébb teszel, az csak ebben az elrendezésben változik. Amit te magad raksz le a felülnézetben, az mindegyikben látszik.</p><div class="seg">'+(v?g('alap',r,'Eredeti helyzet visszaállítása'):'')+g('v',r+':','Üres szoba',!v)+'</div>')+'<button data-a="ujbutor">+ Új bútor a felülnézetben</button>'}
function kattint(s){const a=s.sv,p=(s.svv||'').split(':');if(a==='v')valaszd(+p[0],p[1]);if(a==='alap')alaphelyzet(+p[0]);if(a==='gard'){elo.gard=!elo.gard;A.piszkos()}if(a==='etk'){elo.etk=!elo.etk;A.piszkos()}
 if(a==='nez'){const n=SZOBA[+p[0]].nez[p[1]];A.kamera(n[1],n[2],n[3],n[4],n[5])}A.panel(true)}
const mod=[0,1].map(r=>({r,panelHtml:()=>panelHtml(r),kattint}));

/* ---------- Rajzolás: igaz, ha ezt a fajtát itt rajzoltuk meg ----------
   bx(u,v,z,szél,mély,mag,szín): u = balról jobbra, v = hátulról előre, a bútor közepétől */
function konyvek(bx,u0,u1,v,z,mely,hely,mag){let u=u0+1,i=0;while(u<u1-5){const w=2.4+(i*7+mag)%4*.7,m=Math.min(hely-3,18+(i*5+mag*3)%9);if((i+mag)%9===8){u+=7;i++;continue}bx(u+w/2,v,z,w-.25,mely,m,Q[(i*3+mag)%10]);u+=w;i++}}
function rajzol(h,it,c,q){const bx=q.bx,w=c.w,d=c.d,m=q.m,S=q.S,so=q.so,L=-w/2,F=d/2,z0=c.z||0;switch(c.kind){
 case 'tv':bx(0,-F+2,z0+m*.3,w*.4,4,m*.4,'#55585c');bx(0,1,z0,w,d-2,m,'#17181b');bx(0,F+.05,z0+2,w-4,.3,m-4,'#2b3440');return true;
 case 'gardrob':{const T=245,vak=c.vak||0,zo=c.belso||[w],ossz=zo.reduce((a,b)=>a+b,0),k=[L];zo.forEach(a=>k.push(k[k.length-1]+w*a/ossz));
  bx(0,-1,T,w,d-6,m-T,S);// takarás a díszlécig, kissé hátrahúzva
  const ny=elo.gard;if(!ny)bx(0,-1,8,w,d-2,T-8,S);bx(0,-3,0,w,d-8,8,so);
  if(vak)bx(L+vak/2,F-1,8,vak-.3,2,T-8,S);
  const lap=[];zo.forEach((a,i)=>{const s=i?k[i]:k[0]+vak,e=k[i+1];if(i===0){lap.push([s,(s+e)/2,1]);lap.push([(s+e)/2,e,0])}else lap.push([s,e,i%2])});
  for(const l of lap){const b=l[1]-l[0];if(ny){const u=l[2]?l[0]+1:l[1]-1;bx(u,F+b/2,8,1.8,b-.4,T-8.4,S)}else{bx((l[0]+l[1])/2,F-1,8.2,b-.4,2,T-8.6,A.arnyH(S,1.03));bx(l[2]?l[1]-4:l[0]+4,F+1,95,1.4,2,30,SOTET)}}
  if(ny){bx(0,-F+.5,8,w,1,T-8,BEL);for(const u of k)bx(Math.max(L+.9,Math.min(-L-.9,u)),-1,8,1.8,d-3,T-8,BEL);for(const z of [8,212,T-2])bx(0,-1,z,w-2,d-3,1.8,BEL);
   zo.forEach((a,i)=>{const s=k[i]+3,e=k[i+1]-3,b=e-s,kz=(s+e)/2,ruha=(z,hs)=>{bx(kz,-1,z,b,2.4,2.4,'#b9bec3');for(let j=0,n=Math.floor(b/6.5);j<n;j++)bx(s+(j+.5)*b/n,-1,z-4-hs+(j*7)%12,4.4,44,hs-(j*7)%12,Q[(j*3+i*2+(z>150?1:4))%10])};
    if(i===0){ruha(203,82);ruha(105,82)}else if(i===1)ruha(203,140);
    else{for(let j=0;j<3;j++){bx(kz,0,10+j*20,b,d-6,18.6,A.arnyH(BEL,1.04));bx(kz,F-2,22+j*20,14,1.6,1.4,SOTET)}for(let j=0;j<4;j++){bx(kz,-1,72+j*35,b,d-4,1.8,BEL);for(let o=0;o<2;o++)for(let p=0;p<3;p++)bx(kz+(o-.5)*b*.48,0,73.8+j*35+p*6.5,b*.42,36,6,Q[(j*2+o*3+p)%10])}}
    bx(kz,-1,214,b*.8,40,22,i%2?'#8fa3ab':'#c2a27a')})}
  return true}
 case 'konyvespolc':{const T=m>250?245:m,n=Math.round(T/35),osz=w>90?2:1;if(m>T)bx(0,-1,T,w,d-3,m-T,S);bx(0,-F+.5,0,w,1,T,A.arnyH(S,.9));for(let i=0;i<=osz;i++)bx(L+1+(w-2)*i/osz,0,0,2,d,T,S);
  for(let i=0;i<=n;i++)bx(0,0,i===n?T-2:6+(T-8)*i/n,w-3,d-.6,2,S);for(let i=0;i<n;i++)for(let o=0;o<osz;o++){const s=L+2+(w-2)*o/osz,e=L+(w-2)*(o+1)/osz,z=8+(T-8)*i/n;if((i+o)%4===3)bx((s+e)/2,0,z,(e-s)*.7,d-6,20,'#c2a27a');else konyvek(bx,s,e-((i+o)%3)*6,0,z,Math.min(19,d-6),(T-8)/n,i*3+o)}
  return true}
 case 'falipolc':(c.polcok||[0]).forEach((z,i)=>{bx(0,0,z0+z,w,d,2.2,S);if(w>60){konyvek(bx,L+3,L+w*(.35+(i%3)*.12),-1,z0+z+2.2,14,30,i*3);bx(w*.36,0,z0+z+2.2,20,14,14,i%2?'#a3b19b':'#c2a27a')}else bx((i%2?1:-1)*4,0,z0+z+2.2,12,11,12+i*2,Q[(i*3+5)%10])});return true;
 case 'felsoszekr':{bx(0,-1,z0,w,d-2,m,S);const n=Math.max(1,Math.round(w/52));for(let i=0;i<n;i++)bx(L+w*(i+.5)/n,F-1,z0+.3,w/n-.5,2,m-.6,A.arnyH(S,1.03));return true}
 case 'csukott':if(elo.etk&&c.ny){asztalNyitva(h,S,so);return true}bx(0,0,m-3,w,d,3,S);for(const v of [-1,1])bx(0,v*(F-1),m-34,w-1,2,31,S);for(const u of [-1,1])bx(u*(w/2-6),0,0,4,d-8,m-3,so);return true;
 case 'csukszek':if(elo.etk)return true;for(let i=0;i<4;i++){const v=-F+3+i*(d-6)/3;for(const u of [-1,1])bx(u*(w/2-3),v,0,3,2.4,m,so);bx(0,v,m-14,w-6,2.2,12,S);bx(0,v,30,w-6,2.8,34,S)}return true;
 case 'szarito':{const f='#b9bec3';for(const u of [-1,1])for(const v of [-1,1])bx(u*w*.24,v*(F-3),0,2.2,2.2,m-2,f);for(const v of [-1,1]){bx(0,v*(F-1),m-2,w,2,2,S);bx(0,v*(F-3),12,w*.48,2,2,f)}for(const u of [-1,-.45,.45,1])bx(u*(w/2-1),0,m-2,2,d,2,S);for(let i=1;i<8;i++)bx(0,-F+d*i/8,m-1.2,w-3,.8,.8,f);
  [[1,-34,40,52],[1,24,44,38],[3,-20,34,60],[3,34,30,46],[5,-36,36,44],[5,14,46,56],[7,-10,50,40]].forEach((r,i)=>bx(r[1],-F+d*r[0]/8,m-1-r[3],r[2],1.6,r[3]+1.4,['#f2f0ea','#7690a3','#dcb9ae','#43484d','#f0dc9c','#a3b19b','#ffffff'][i]));return true}}
 return false}
function asztalNyitva(h,S,so){// kinyitva: x 205–280, y 140–250; négy szék a két hosszú oldalon
 const b=(x0,x1,y0,y1,z,m,s)=>A.doboz(h,(x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,m,s,0);b(205,280,140,250,72,3,S);for(const x of [214,267])for(const y of [172,214])b(x,x+4,y,y+4,0,72,so);
 for(const x of [180,305])for(const y of [167.5,222.5]){const bal=x<240,x0=x-21,x1=x+21;for(const i of [x0,x1-3])for(const j of [y-20,y+17])b(i,i+3,j,j+3,0,44,so);b(x0,x1,y-20,y+20,44,3,S);bal?b(x0,x0+3,y-20,y+20,47,38,S):b(x1-3,x1,y-20,y+20,47,38,S)}}
const CSS='#v3b .vlista{display:grid;gap:6px;margin:8px 0}#v3b .vlista button{display:block;width:100%;height:auto;min-height:56px;text-align:left;white-space:normal;padding:8px 12px;margin:0;line-height:1.3}#v3b .vlista b,#v3b .vlista span{display:block}#v3b .vlista span{font-size:14px;opacity:.85}#v3b .vlista button.on{background:var(--dim);color:var(--bg);border-color:var(--dim)}#v3b .vjr{list-style:none;padding:0;margin:8px 0 12px}#v3b .vjr li{margin:3px 0}';
return {VALT,SZOBA,elo,mod,valaszto,kattint,rajzol,CSS,valaszd,sorok}};
