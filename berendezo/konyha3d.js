/* A konyha nyitható 3D modellje, minden tervváltozatban ugyanez a konyha. A lakas3d.js hívja meg (window.KONYHA3D(api)), előtte kell betölteni.
   EGY adatmodell: ebből készül a 3D, az ütközésvizsgálat, a felülnézet és a négy falnézet is.
   Helyi koordináta (cm): x=0 kis szoba fala, x=250,5 csöves fal, y=0 bejárati fal, y=223 ablakos fal, z a padlótól. */
window.KONYHA3D=function(A){
'use strict';
const OX=546.5,OY=479,W=250.5,D=223,H=262,R=Math.PI/180;
const FEHER='#f4f2ee',BELSO='konyha-belso',FEM='#b9bec3',SOTET='#2b2e33',FOGO='konyha-fogo';
const ALAP={'konyha-belso':{t:'szin',c:'#efe9df'},'konyha-fogo':{t:'szin',c:'#6f7276'},'konyha-huto':{t:'szin',c:'#e6e9ec'},'konyha-also':{t:'szin',c:'#5f7a6c'},'konyha-felso':{t:'szin',c:'#efece4'},'konyha-pult':{t:'fa',c:'#c79a68',w:12,h:120},'padlo-8':{t:'lap',c:'#d9d3c8',w:60,h:60,m:'beton',g:'#a79d8f',f:2,e:0},'plafon-8':{t:'szin',c:'#f7f6f3'},
 'fal-8-0':{t:'szin',c:'#d5ddd6'},'fal-8-1':{t:'szin',c:'#d5ddd6'},'fal-8-2':{t:'szin',c:'#d5ddd6'},'fal-8-3':{t:'szin',c:'#d5ddd6'}};
const ANYAG={'konyha-also':'Alsó ajtók, fiókok','konyha-felso':'Felső ajtók','konyha-pult':'Munkapult','konyha-huto':'Hűtő','konyha-fogo':'Fogantyúk','konyha-belso':'Szekrények belseje, polcok'};
const FELSO={
 ferde:{n:'Ferde ajtós',le:'Egy átlós ajtó, mögötte mély, ötszögletű polcok. Ezt mutatta a referenciafotód.'},
 harmonika:{n:'Harmonikaajtós, derékszögű',le:'Az ajtó követi a sarkot, és összehajtva nyílik. Nem lóg be a pult fölé, nagy a nyílása.'},
 forgo:{n:'Ferde ajtós + forgópolc',le:'Kerek polcok: a hátsó üveg is előreforgatható. A sarkaiban elvész egy kis hely.'},
 vak:{n:'Két egyenes szekrény',le:'Az egyik végigfut a sarokig, a másik nekifut. A legolcsóbb, de a sarok mélye nehezen elérhető.'},
 nyitott:{n:'Nyitott sarokpolc',le:'Nincs ajtó, minden kéznél van. Legyen rajta szép dolog, mert zsírosodik és porosodik.'}};

/* ---------- Beállítás, állapot ---------- */
const aktiv=()=>true;
const beall=()=>{const d=A.B.S.feluletek.get(A.docId('konyha'));return Object.assign({felso:'ferde'},d&&d.def||{})};
const cel={},most={};let szekek=false,rejt=false,uz='',sor=[];
let reszek=new Map(),tomb=[],lapok=[];

/* ---------- Merev mozgások: 12 szám, soronként [r r r t] ---------- */
const E=[1,0,0,0,0,1,0,0,0,0,1,0];
const szor=(a,b)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<4;j++)o.push(a[i*4]*b[j]+a[i*4+1]*b[4+j]+a[i*4+2]*b[8+j]+(j===3?a[i*4+3]:0));return o};
const pont=(m,p)=>[0,1,2].map(i=>m[i*4]*p[0]+m[i*4+1]*p[1]+m[i*4+2]*p[2]+m[i*4+3]);
const inv=m=>{const o=[];for(let i=0;i<3;i++){o.push(m[i],m[4+i],m[8+i],-(m[i]*m[3]+m[4+i]*m[7]+m[8+i]*m[11]))}return o};
const tol=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z];
const rz=(x,y,f)=>{const c=Math.cos(f*R),s=Math.sin(f*R);return [c,-s,0,x-c*x+s*y,s,c,0,y-s*x-c*y,0,0,1,0]};
const rx=(y,z,f)=>{const c=Math.cos(f*R),s=Math.sin(f*R);return [1,0,0,0,0,c,-s,y-c*y+s*z,0,s,c,z-s*y-c*z]};
const ry=(x,z,f)=>{const c=Math.cos(f*R),s=Math.sin(f*R);return [c,0,-s,x-c*x+s*z,0,1,0,0,s,0,c,z-s*x-c*z]};
const sima=q=>q*q*(3-2*q),fz=(t,a,b)=>sima(Math.max(0,Math.min(1,(t-a)/(b-a))));
const glM=m=>{const g=szor(szor(tol(OX,OY,0),m),tol(-OX,-OY,0)),p=[0,2,1],o=new Array(16).fill(0);o[15]=1;for(let r=0;r<3;r++){for(let c=0;c<3;c++)o[c*4+r]=g[p[r]*4+p[c]];o[12+r]=g[p[r]*4+3]}return o};

/* ---------- Építőelemek ---------- */
// egy "test" egy mozgó (vagy M nélkül álló) darab; anyagonként külön háló
let felsoE=false;
function test(resz,M,bx){const t={M,bx:bx||[],h:{}};if(resz)resz.testek.push(t);
 t.a=szin=>{if(t.h[szin])return t.h[szin];const kul=ALAP[szin]&&ANYAG[szin]?szin:'',h=A.halo(kul,kul?'Konyha – '+ANYAG[szin].toLowerCase():'',8,kul?null:A.sz(szin),{felso:felsoE});if(resz){h.nyit=resz.key;h.test=t;h.resz=resz}return t.h[szin]=h};
 t.b=(szin,x0,y0,z0,x1,y1,z1)=>A.doboz(t.a(szin),OX+(x0+x1)/2,OY+(y0+y1)/2,z0,Math.abs(x1-x0),Math.abs(y1-y0),z1-z0);
 t.f=(szin,fal,s0,t0,z0,s1,t1,z1)=>{const p=hova(fal,s0,t0),q=hova(fal,s1,t1);t.b(szin,Math.min(p[0],q[0]),Math.min(p[1],q[1]),z0,Math.max(p[0],q[0]),Math.max(p[1],q[1]),z1)};
 t.r=(szin,cx,cy,z0,w,d,m,sz)=>A.doboz(t.a(szin),OX+cx,OY+cy,z0,w,d,m,null,sz);
 t.c=(szin,cx,cy,z0,r,m,r2)=>A.henger(t.a(szin),OX+cx,OY+cy,z0,r,r2||r,m,'#ffffff');
 t.p=(szin,pts,z,v)=>{const h=t.a(szin),g=pts.map(q=>[q[0]+OX,q[1]+OY]),k=[0,1].map(i=>g.reduce((s,q)=>s+q[i],0)/g.length);A.sokszog(h,g,z+v,true,k[0],k[1]);A.sokszog(h,g,z,false,k[0],k[1]);
  g.forEach((a,i)=>{const b=g[(i+1)%g.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)return;const U=[(b[0]-a[0])/L,(b[1]-a[1])/L,0];let n=[U[1],-U[0],0];if(n[0]*((a[0]+b[0])/2-k[0])+n[1]*((a[1]+b[1])/2-k[1])<0)n=[-n[0],-n[1],0];A.lapos(h,[a[0],a[1],z],U,[0,0,1],L,v,n,0,0,null,40)})};
 return t}
// fal: B bejárati, C csöves, A ablakos, K kis szoba. s = a fal mentén, t = a faltól befelé
const hova=(f,s,t)=>f==='B'?[s,t]:f==='C'?[W-t,s]:f==='A'?[s,D-t]:[t,s];
const teg=(f,s0,t0,z0,s1,t1,z1)=>{const p=hova(f,s0,t0),q=hova(f,s1,t1);return [Math.min(p[0],q[0]),Math.min(p[1],q[1]),z0,Math.max(p[0],q[0]),Math.max(p[1],q[1]),z1]};
const uj=(key,nev,mod,o)=>{const r=Object.assign({key,nev,mod,testek:[],gyerek:[],ido:.7},o||{});reszek.set(key,r);if(r.szulo&&reszek.has(r.szulo))reszek.get(r.szulo).gyerek.push(key);if(most[key]===undefined)most[key]=0;if(cel[key]===undefined)cel[key]=0;return r};
const all=(mod,nev,b)=>tomb.push({mod,nev,b});
const rajzra=(n,fal,s0,s1,t0,t1,z0,z1,f,o)=>lapok.push(Object.assign({n,fal,s0,s1,t0,t1,z0,z1,f},o||{}));
let ALLO=null;
function korpusz(mod,nev,f,s0,s1,t1,z0,z1,polc,szin){const c=szin||BELSO,T=ALLO;T.f(c,f,s0,0,z0,s0+1.6,t1,z1);T.f(c,f,s1-1.6,0,z0,s1,t1,z1);T.f(c,f,s0+1.6,0,z0,s1-1.6,t1,z0+1.6);T.f(c,f,s0+1.6,0,z1-1.6,s1-1.6,t1,z1);T.f(c,f,s0+1.6,0,z0+1.6,s1-1.6,.6,z1-1.6);
 for(const z of polc||[])T.f(c,f,s0+1.6,.6,z,s1-1.6,t1-2,z+1.6);all(mod,nev,teg(f,s0,0,z0,s1,t1,z1))}
// nyíló ajtó: t = a külső síkja a faltól; elso = a zsanér a kisebb s oldalon
function ajto(key,nev,mod,f,s0,s1,z0,z1,t,elso,szin,o){const v=o&&o.v||2,r=uj(key,nev,mod,o),e=(f==='B'||f==='C'?1:-1)*(elso?1:-1),p=hova(f,elso?s0+.2:s1-.2,t),fok=o&&o.fok||92,g=.25;
 const T=test(r,q=>rz(p[0],p[1],e*fok*sima(q)),[teg(f,s0+g,t-v,z0+g,s1-g,t,z1-g)]);T.f(szin,f,s0+g,t-v,z0+g,s1-g,t,z1-g);
 const s=elso?s1-4:s0+4,al=o&&o.fent;const fz0=z1-z0<30?(z0+z1)/2-6:al?z0+4:z1-22;T.f(FOGO,f,s-.6,t,fz0,s+.6,t+2,fz0+Math.min(16,z1-z0-6));return T}
function fiok(key,nev,mod,f,s0,s1,z0,z1,t,mely,ki,szin,o){const r=uj(key,nev,mod,o),a=hova(f,0,0),b=hova(f,0,1),n=[b[0]-a[0],b[1]-a[1]],g=.25,bz=Math.min(z1-4,z0+(z1-z0)*.75);
 const T=test(r,q=>tol(n[0]*ki*sima(q),n[1]*ki*sima(q),0),[teg(f,s0+g,t-2,z0+g,s1-g,t,z1-g),teg(f,s0+3,t-mely,z0+2,s1-3,t-2,bz)]);
 if(szin)T.f(szin,f,s0+g,t-2,z0+g,s1-g,t,z1-g);const c=o&&o.belso||'#d9dcde';T.f(c,f,s0+3,t-mely,z0+2,s1-3,t-2,z0+3);T.f(c,f,s0+3,t-mely,z0+3,s0+4.2,t-2,bz);T.f(c,f,s1-4.2,t-mely,z0+3,s1-3,t-2,bz);T.f(c,f,s0+4.2,t-mely,z0+3,s1-4.2,t-mely+1.2,bz);
 if(szin){const k=(s0+s1)/2,w=Math.min(18,(s1-s0)*.5);T.f(FOGO,f,k-w/2,t,z1-5,k+w/2,t+2,z1-3.8)}return T}
const SZ=['#b9574a','#d6a243','#7f9a6b','#d9cbb0','#6d8fa8','#8c6a4f'];
const uveg=(T,x,y,z,r,m,i)=>{T.c(SZ[i%6],x,y,z,r,m);T.c('#efefec',x,y,z+m,r*.92,1.6)};
const szek=(x,y,Q)=>{const T=Q||ALLO;T.r('#c79a68',x,y,61,34,30,3,90);for(const i of [-1,1])for(const j of [-1,1])T.b(SOTET,x+i*12-1,y+j*13-1,0,x+i*12+1,y+j*13+1,61);for(const i of [-1,1])T.b(SOTET,x+i*12-1,y-13,20,x+i*12+1,y+13,22)};
const edeny=(T,x,y,z,r,m)=>{T.c('#8d9297',x,y,z,r,m);T.c('#5b5f64',x,y,z+m,r*.95,1)};

/* ---------- Felső és derékszögű sarkok ---------- */
// C sarokpont, (sx,sy) befelé mutat; a = hossz x mentén, b = y mentén; da, db = a csatlakozó szekrények mélysége
function sarok(key,nev,C,sx,sy,a,b,da,db,z0,z1,stil,szin,polc){const T=ALLO,q=(u,v)=>[C[0]+sx*u,C[1]+sy*v],mod=key,g=.3;
 const doboz=(t,c,u0,v0,zz0,u1,v1,zz1)=>{const p=q(u0,v0),r=q(u1,v1);t.b(c,Math.min(p[0],r[0]),Math.min(p[1],r[1]),zz0,Math.max(p[0],r[0]),Math.max(p[1],r[1]),zz1)};
 const bx=(u0,v0,zz0,u1,v1,zz1)=>{const p=q(u0,v0),r=q(u1,v1);return [Math.min(p[0],r[0]),Math.min(p[1],r[1]),zz0,Math.max(p[0],r[0]),Math.max(p[1],r[1]),zz1]};
 const jel=sx*sy;// tükrözött sarokban a forgásirány is fordul
 doboz(T,BELSO,a-1.6,0,z0,a,da-2,z1);doboz(T,BELSO,0,b-1.6,z0,db-2,b,z1);
 all(mod,nev,bx(0,0,z0,a,da,z1));all(mod,nev,bx(0,da,z0,db,b,z1));
 const zs=[z0].concat(polc,[z1-1.6]);
 if(stil==='ferde'||stil==='nyitott'||stil==='forgo'){const P=[[0,0],[a,0],[a,da-1],[db-1,b],[0,b]].map(p=>q(p[0],p[1]));
  let koz=null;if(stil==='forgo'){const L=Math.hypot(a-db,b-da);let jo=0;for(let u=12;u<a;u+=1)for(let v=12;v<b;v+=1){const d=((a-u)*(b-da)+(da-v)*(a-db))/L,m=Math.min(u,v,a-u,b-v,d);if(m>jo){jo=m;koz=[u,v]}}koz.push(jo-2.5)}
  zs.forEach((z,i)=>{if(!koz||i===0||i===zs.length-1)T.p(BELSO,P,z,1.6)});
  if(koz){const r=uj(key+'-f',nev+' – forgópolc',mod,{szulo:key,ido:2.4,forog:1}),k=q(koz[0],koz[1]),F=test(r,t=>rz(k[0],k[1],360*sima(t)),[]);F.c(FEM,k[0],k[1],z0+1.6,1.2,z1-z0-3.2);
   (polc.length?[z0+3].concat(polc):[z0+3]).forEach((z,j)=>{F.c('#e6e0d4',k[0],k[1],z,koz[2],1.4);for(let i=0;i<5;i++){const f=i*72*R+j;uveg(F,k[0]+Math.cos(f)*koz[2]*.62,k[1]+Math.sin(f)*koz[2]*.62,z+1.4,4.6,12+((i*7+j*3)%9),i+j)}})}
  else zs.slice(0,-1).forEach((z,j)=>{for(let i=0;i<3;i++){const p=q(14+i*13,14+((i*11+j*5)%14));uveg(T,p[0],p[1],z+1.6,5,13+((i*5+j*7)%9),i+j*2)}});
  if(stil!=='nyitott'){const p=q(a,da),e=q(db,b),L=Math.hypot(e[0]-p[0],e[1]-p[1]),f=Math.atan2(e[1]-p[1],e[0]-p[0])/R,ki=[sx*(b-da),sy*(a-db)],n=Math.hypot(ki[0],ki[1]),m=[(p[0]+e[0])/2,(p[1]+e[1])/2],r=uj(key,nev+' ajtaja',mod,{}),X=szor(tol(m[0],m[1],0),rz(0,0,f));
   const K=test(r,t=>rz(p[0],p[1],-jel*100*sima(t)),[{b:[-L/2+g,-1,z0+g,L/2-g,1,z1-g],X}]);K.r(szin,m[0],m[1],z0+g,L-2*g,2,z1-z0-2*g,f);const h=[e[0]+(p[0]-e[0])*.12+ki[0]/n*2,e[1]+(p[1]-e[1])*.12+ki[1]/n*2];K.r(FOGO,h[0],h[1],z1-z0<60?(z0+z1)/2-6:z0+4,1.4,1.8,13,f)}}
 else{zs.forEach(z=>{doboz(T,BELSO,0,0,z,a,da-2,z+1.6);doboz(T,BELSO,0,da-2,z,db-2,b,z+1.6)});
  zs.slice(0,-1).forEach((z,j)=>{for(let i=0;i<3;i++){const p=i<2?q(12+i*20,Math.min(13,da/2)):q(Math.min(12,db/2),b*.72);uveg(T,p[0],p[1],z+1.6,4.8,12+((i*5+j*7)%9),i+j*2+1)}});
  if(stil==='harmonika'){const r=uj(key,nev+' ajtaja',mod,{ido:.9}),p=q(a,da),k=q(db,da),e=-jel,MA=t=>rz(p[0],p[1],e*86*sima(t)),MB=t=>szor(MA(t),rz(k[0],k[1],e*88*sima(t)));
   const T1=test(r,MA,[bx(db+g,da-2,z0+g,a-g,da,z1-g)]);doboz(T1,szin,db+g,da-2,z0+g,a-g,da,z1-g);const T2=test(r,MB,[bx(db-2,da+g,z0+g,db,b-g,z1-g)]);doboz(T2,szin,db-2,da+g,z0+g,db,b-g,z1-g);doboz(T2,FOGO,db,b-4,(z0+z1)/2-6,db+1.8,b-2.8,(z0+z1)/2+6)}
  else{const e=-jel,p=q(a,da),r=uj(key,nev+' ajtaja',mod,{}),T1=test(r,t=>rz(p[0],p[1],e*92*sima(t)),[bx(db+g,da-2,z0+g,a-g,da,z1-g)]);doboz(T1,szin,db+g,da-2,z0+g,a-g,da,z1-g);doboz(T1,FOGO,db+3,da,z0+4,db+4.2,da+1.8,z0+16);
   const p2=q(db,b),r2=uj(key+'-2',nev+', másik ajtó',mod,{}),T2=test(r2,t=>rz(p2[0],p2[1],-e*92*sima(t)),[bx(db-2,da+g,z0+g,db,b-g,z1-g)]);doboz(T2,szin,db-2,da+g,z0+g,db,b-g,z1-g);doboz(T2,FOGO,db,da+3,z0+4,db+1.8,da+4.2,z0+16)}}}

/* ---------- A konyha ---------- */
function epit(){reszek=new Map();tomb=[];lapok=[];const b=beall(),also='konyha-also',fel='konyha-felso',pult='konyha-pult';felsoE=false;ALLO=test(null,null);const T=ALLO;
 const sar=90,mg=45,m0=75+mg,m1=W-sar;
 // mosogatógép
 T.f('#c9cdd0','B',75.2,0,6,76.4,57,91);T.f('#c9cdd0','B',m0-1.4,0,6,m0-.2,57,91);T.f('#c9cdd0','B',76.4,0,6,m0-1.4,57,12);T.f('#c9cdd0','B',76.4,0,89,m0-1.4,57,91);T.f('#aeb4b8','B',76.4,0,12,m0-1.4,2,89);all('mgep','a mosogatógép',teg('B',75,0,0,m0,59,91));T.f(also,'B',75.3,57,10,m0-.3,61,27.6);
 {const r=uj('mgep','Mosogatógép ajtaja','mgep',{ido:.9}),K=test(r,t=>rx(61,28,-90*sima(t)),[teg('B',75.3,58,28,m0-.3,61,90.5)]);K.f(also,'B',75.3,59,28,m0-.3,61,90.5);K.f('#c9cdd0','B',77,57.5,30,m0-2,59,88);K.f(FOGO,'B',75+mg/2-10,61,84,75+mg/2+10,63,85.2)}
 [['mgep-1','Alsó kosár',30,50],['mgep-2','Felső kosár',60,80]].forEach((k,i)=>{const r=uj(k[0],'Mosogatógép – '+k[1].toLowerCase(),'mgep',{szulo:'mgep'}),K=test(r,t=>tol(0,49*sima(t),0),[teg('B',79,6,k[2],m0-4,55,k[3])]);for(let j=0;j<=7;j++){const s=79+(mg-8)*j/7;K.f('#8f979d','B',s-.3,6,k[2],s+.3,55,k[2]+.6)}for(const y of [6,30,54.4])K.f('#8f979d','B',79,y,k[2],m0-4,y+.6,k[2]+.6);
  for(const s of [79,m0-4.6])K.f('#8f979d','B',s,6,k[2]+10,s+.6,55,k[2]+10.6);for(const y of [6,54.4])K.f('#8f979d','B',79,y,k[2]+10,m0-4,y+.6,k[2]+10.6);if(!i)for(let j=0;j<5;j++)K.b('#f7f7f5',88+j*(mg-26)/4,14,k[2]+1,89+j*(mg-26)/4,36,k[2]+20);else for(let j=0;j<4;j++)K.c('#dfe9ee',86+j*(mg-24)/3,20,k[2]+1,3.6,10)});
 rajzra('Mosogatógép','B',75,m0,0,61,0,91,'gep');
 // mosogató
 const mk=(m0+m1)/2,mw=Math.min(40,m1-m0-8),mz=mk-mw/2,mv=mk+mw/2;
 {T.f(BELSO,'B',m0,0,10,m0+1.6,59,91);T.f(BELSO,'B',m1-1.6,0,10,m1,59,91);T.f(BELSO,'B',m0+1.6,0,10,m1,57,11.6);all('mosogato','a mosogatószekrény',teg('B',m0,0,10,m1,59,91));
  T.f('#8e979c','B',mk-2,26,40,mk+2,30,74);T.f('#8e979c','B',mk-2,8,38,mk+2,30,42);T.c('#d8dadb',mk-10,44,11.6,5,22);T.c('#5f8fae',m0+9,20,11.6,4,24);
  ajto('mos1','Mosogató alatti ajtó','mosogato','B',m0,m1,10,91,61,true,also);
  rajzra('Mosogató','B',m0,m1,0,61,10,91,'viz',{med:[mz,mv]})}
 // lábazat
 T.f(SOTET,'B',75,0,0,m1+8,55,9.6);T.f(SOTET,'C',61,0,0,113.5,55,9.6);
 // alsó sarok
 {all('sarok','a sarokszekrény',[160.5,0,10,W,59,91]);all('sarok','a sarokszekrény',[191.5,59,10,W,90,91]);T.b(BELSO,160.5,0,10,162,59,91);T.f(BELSO,'C',88.5,0,10,90,59,91);
  [[10,37],[37.3,64],[64.3,91]].forEach((z,i)=>{const r=uj('sfiok'+i,['Alsó','Középső','Felső'][i]+' sarokfiók','sarok',{ido:1}),K=test(r,t=>tol(-37*sima(t),37*sima(t),0),[{b:[-19,-60,z[0]+2,19,12,z[1]-6],X:szor(tol(189.5,61,0),rz(0,0,45))}]),k=30/Math.SQRT2,zt=z[1]-7-z[0],cx=189.5+k,cy=61-k,u=1/Math.SQRT2;
   K.b(also,160.8,59,z[0]+.2,191.5,61,z[1]-.2);K.b(also,189.5,61,z[0]+.2,191.5,89.7,z[1]-.2);K.r('#d9dcde',cx,cy,z[0]+2,38,58,1.2,45);for(const s of [-1,1])K.r('#d9dcde',cx+s*18.6*u,cy+s*18.6*u,z[0]+2,1.2,58,zt,45);K.r('#d9dcde',cx+28.5*u,cy-28.5*u,z[0]+2,38,1.2,zt,45);
   K.b(FOGO,172,61,z[1]-5,183,63,z[1]-3.8);K.b(FOGO,187.5,67,z[1]-5,189.5,78,z[1]-3.8);if(i<2){edeny(K,cx-12*u,cy+12*u,z[0]+3.2,14,12);edeny(K,cx+16*u,cy-16*u,z[0]+3.2,12,13)}else for(let j=0;j<4;j++)uveg(K,cx+(j*13-20)*u,cy-(j*13-20)*u,z[0]+3.2,5.5,13,j)});
  const F=fiok('fiok0','Keskeny kihúzós','fiokos','C',90,113.5,10,91,61,54,46,also);for(let i=0;i<4;i++)uveg(F,W-14-i*11,101.7,13,4.5,24,i);T.f(BELSO,'C',112,0,10,113.5,59,91);all('fiokos','a keskeny elem',teg('C',90,0,10,113.5,59,91));rajzra('Sarokfiók','B',m1,W,0,61,10,91,'sarok',{fiok:3});rajzra('Sarokfiók','C',0,90,0,61,10,91,'sarok',{fiok:3});rajzra('Kihúzós','C',90,113.5,0,61,10,91,'also')}
 // sütő, főzőlap
 {all('suto','a sütő',teg('C',113.5,0,10,173.5,59,91));T.f(SOTET,'C',113.7,0,30,115,58,91);T.f(SOTET,'C',172,0,30,173.3,58,91);T.f(SOTET,'C',115,0,30,172,58,33);T.f(SOTET,'C',115,0,76,172,58,78);T.f('#3a3d42','C',115,0,33,172,3,76);T.f(SOTET,'C',113.7,56,78.3,173.3,61,90.8);for(let i=0;i<5;i++)T.f(FEM,'C',121+i*11,61,82.5,125+i*11,63.4,86.5);
  fiok('sutof','Sütő alatti fiók','suto','C',113.5,173.5,10,29.7,61,50,40,also);
  const r=uj('suto','Sütőajtó','suto',{ido:.9}),K=test(r,t=>ry(189.5,31,90*sima(t)),[teg('C',113.8,58,31,173.2,61,78)]);K.f('#17191c','C',113.8,58.5,31,173.2,61,78);K.f(FEM,'C',120,61,73,167,63.2,74.4);
  const r2=uj('tepsi','Tepsi','suto',{szulo:'suto'}),K2=test(r2,t=>tol(-36*sima(t),0,0),[teg('C',118,8,50,169,55,54)]);K2.f('#6b6f75','C',118,8,50,169,55,51);K2.f('#6b6f75','C',118,54,51,169,55,54);K2.f('#c98a4b','C',126,16,51,160,46,55);
  T.b(SOTET,196,114.5,95,246,172.5,96);for(const y of [128,158])for(const x of [209,234]){T.c('#55595f',x,y,96,5.5,1.4);T.b('#1b1d20',x-9,y-.6,97.4,x+9,y+.6,98.6);T.b('#1b1d20',x-.6,y-9,97.4,x+.6,y+9,98.6)}
  rajzra('Beépített sütő','C',113.5,173.5,0,61,10,91,'tuz');rajzra('Gázfőzőlap','C',114.5,172.5,4,54,95,98,'tuz',{lang:1})}
 // munkapult 95 cm, medencével
 {const P=(x0,y0,x1,y1)=>T.b(pult,x0,y0,91,x1,y1,95);P(75,0,mz,62);P(mv,0,W,62);P(mz,0,mv,11);P(mz,49,mv,62);P(188.5,62,W,173.5);all('pult','a munkapult',[75,0,91,W,62,95]);all('pult','a munkapult',[188.5,62,91,W,173.5,95]);
  const V='#c3c8cb';T.b(V,mz,11,76,mv,49,77);T.b(V,mz,11,77,mz+.8,49,94.6);T.b(V,mv-.8,11,77,mv,49,94.6);T.b(V,mz,11,77,mv,11.8,94.6);T.b(V,mz,48.2,77,mv,49,94.6);T.c('#7d8388',mk,30,77,3,.5);T.c('#90979b',mk,6.5,95,1.5,27);T.b('#90979b',mk-1.1,6.5,120,mk+1.1,25,122);T.b('#90979b',mk-1.1,23,115,mk+1.1,25.2,120)}
 rajzra('Munkapult 95','B',75,W,0,62,91,95,'pult');rajzra('Munkapult 95','C',0,173.5,0,62,91,95,'pult');
 // ablakpult 88, alatta szekrény
 T.b(pult,58,173.5,84,W,D,88);T.b(pult,58,171,84,188.5,173.5,88);all('ablakpult','az ablakpult',[58,173.5,84,W,D,88]); const av=124;korpusz('ablaksz','az ablak alatti szekrény','A',97,av,47.5,10,84,[46]);T.f(SOTET,'A',97,0,0,av,43,9.6);
 ajto('ab1','Ablak alatti szekrény ajtaja','ablaksz','A',97,av,10,83.7,49.5,true,also,{fok:88});
 for(const z of [11.6,47.6]){uveg(T,105,204,z,5,22,z|0);uveg(T,116,204,z,5,18,(z|0)+2);uveg(T,105,189,z,5,16,(z|0)+3);uveg(T,116,189,z,5,24,(z|0)+4)}
 // a tűzhely melletti sarok, a gázcső környéke szabadon marad
 {// két bárszék a pult alatt; előbb a jobb oldali jön ki, utána a bal, végül a kerekes szekrény gurul a helyükre
   if(!szekek){const R2=uj('szk2','Jobb oldali bárszék','szk2',{ido:1.6}),R1=uj('szk1','Bal oldali bárszék','szk1',{ido:1.6,szulo:'szk2'}),bx=x=>[[x-15,177,0,x+15,211,64]];
    szek(172,194,test(R2,t=>tol(-138*fz(t,.4,.85),-90*fz(t,0,.4)+33*fz(t,.8,1),0),bx(172)));szek(141,194,test(R1,t=>tol(17*fz(t,0,.18)-80*fz(t,.5,1),-86*fz(t,.18,.5)+4*fz(t,.8,1),0),bx(141)))}
   const r=uj('kont','Kihúzható fiókos szekrény','kont',{ido:1.3,szulo:szekek?'':'szk1'}),K=test(r,t=>tol(-45*sima(t),0,0),[[189.5,174,1,231.5,221.5,80]]);
   K.b(also,189.5,174,6,191,221.5,80);K.b(BELSO,230,176,6,231.5,221.5,80);K.b(BELSO,191,220,6,230,221.5,80);K.b(BELSO,191,176,6,230,220,7.5);K.b(also,189.5,174,79,231.5,221.5,80.4);K.b(FOGO,188.2,186,64,189.5,206,66);for(const x of [193.5,227.5])for(const y of [180,216])K.c(SOTET,x,y,0,2.4,6);
   [[7.6,31],[31.3,54.7],[55,78.8]].forEach((z,i)=>{const q=uj('kf'+i,'Kihúzható szekrény – '+['alsó','középső','felső'][i]+' fiók','kont',{szulo:'kont'}),F=test(q,t=>tol(-45*sima(most.kont||0),-42*sima(t),0),[[191.3,174,z[0],229.8,176,z[1]],[193,176,z[0]+1,228,218,z[1]-6]]);
    F.b(also,191.2,174,z[0],229.8,176,z[1]);F.b(FOGO,202,173.8,z[1]-3.4,219,174.1,z[1]-1.6);const c='#d9dcde',a=z[0]+1,f=z[1]-6;F.b(c,193,176,a,228,218,a+1);F.b(c,193,176,a+1,194.2,218,f);F.b(c,226.8,176,a+1,228,218,f);F.b(c,194.2,216.8,a+1,226.8,218,f);
    if(i<2){edeny(F,204,190,a+1,9,11);edeny(F,217,206,a+1,8.5,12)}else for(let k=0;k<5;k++)F.b('#c9ccd0',197,180+k*7,a+1,222,182+k*7,a+3)})
  rajzra('Ablakpult 88','A',58,W,0,52,84,88,'pult');rajzra('Ablak alatti szekrény','A',97,av,0,49.5,10,84,'also');rajzra('2 bárszék helye','A',124,189.5,0,49.5,0,84,'szek');rajzra('Kihúzható fiókos','A',189.5,232,0,49,0,80,'sarok',{fiok:3})}
 all('radiator','a radiátor',[60,197,8,95,D,72]);rajzra('Radiátor','A',60,95,0,26,10,70,'rad');
 // felhajtható lap + kapuláb (alaphelyzetben a "fent" állapot van megrajzolva)
 {const r=uj('pult','Felhajtható pult','pultlap',{ido:1.5}),L=test(r,t=>rx(171,84.5,90*(1-fz(t,0,.6))),[[58.5,106,84.5,128.5,170.8,88]]),K=test(r,t=>rz(95.2,172.2,90*(1-fz(t,.5,1))),[[94,128,4,96.4,171,83.6]]);
  L.b(pult,58.5,106,84.5,128.5,170.8,88);for(const x of [66,121])L.b(FEM,x-3,163,83.9,x+3,170.8,84.5);for(const q of [[128,131.5],[167.5,171]])K.b(pult,94,q[0],q[0]===128?1:4,96.4,q[1],83.6);K.b(pult,94,131.5,79,96.4,167.5,83.6);K.b(pult,94,131.5,12,96.4,167.5,16);
  rajzra('Felhajtható pult (lehajtva)','A',58.5,128.5,52,55.5,19.5,84.5,'hajt',{lapos:1})}
 if(szekek)for(const p of [[34,137],[151,143]]){szek(p[0],p[1]);all('szek','a bárszék',[p[0]-15,p[1]-17,0,p[0]+15,p[1]+17,64])}
 // hűtő: a fűtéscső miatt 5 cm-rel előrébb
 {const c='konyha-huto';T.f(c,'A',1,5,1,2.5,61,190);T.f(c,'A',55.5,5,1,57,61,190);T.f(c,'A',2.5,5,1,55.5,61,5);T.f(c,'A',2.5,5,187,55.5,61,190);T.f(FEHER,'A',2.5,5,5,55.5,8,187);T.f(c,'A',2.5,8,69,55.5,61,72);for(const z of [96,120,144,166])T.f('#dfeaf0','A',2.5,8,z,55.5,56,z+1);for(const z of [26,47])T.f('#e8eef1','A',3,8,z,55,58,z+18);all('huto','a hűtő',teg('A',1,5,0,57,61,190));
  for(let i=0;i<4;i++)uveg(T,12+i*11,190,97+(i%3)*24,4.4,14,i);T.b('#d9b84a',18,184,73,44,206,84);
  ajto('huto1','Hűtőajtó','huto','A',1,57,71,189.5,66,true,'konyha-huto',{v:5,fok:90});ajto('huto2','Fagyasztóajtó','huto','A',1,57,3,70.5,66,true,'konyha-huto',{v:5,fok:90});rajzra('Hűtő','A',1,57,5,66,0,190,'huto',{oszt:71})}
 // kamrapolc a bejáratnál
 {const z=[4,34,62,94,116,138,160,182];T.f(BELSO,'K',20,0,0,21.6,17,200);T.f(BELSO,'K',93.4,0,0,95,17,200);T.f(BELSO,'K',21.6,0,0,93.4,.6,200);
  z.forEach((q,j)=>{const a=21.6,n=j<3?5:8,k=j<3?29.1:28,v=j<3?86.5:88;T.f(BELSO,'K',a,.6,q,93.4,17,q+1.6);T.f(FEM,'K',a,16.2,q+6,93.4,16.8,q+6.8);for(let i=0;i<n;i++)uveg(T,8.6,k+i*(v-k)/(n-1),q+1.6,j<3?5.6:3.7,j<3?21:12+((i*5+j*3)%5),i+j)});
  T.f(BELSO,'K',21.6,0,198.4,93.4,17,200);all('kamra','a kamrapolc',teg('K',20,0,0,95,17,200));rajzra('Kamrapolc','K',20,95,0,17,0,200,'kamra',{polc:z});}
 // mikró a sarokban, 45 fokban
 {const u=1/Math.SQRT2,p=(s,n)=>[221.5+s*u-n*u,29+s*u+n*u],K=T;const a0=p(0,0);K.r('#3a3d42',a0[0],a0[1],97,48,32,28,45);for(const q of [[-20,-12],[20,-12],[-20,12],[20,12]]){const c=p(q[0],q[1]);K.c(SOTET,c[0],c[1],95,1.5,2)}const bel=p(-5,16.1);K.r('#e8e4d8',bel[0],bel[1],100,33,.4,22,45);const g=p(18,16.4);K.r('#1d1f22',g[0],g[1],98,11,.8,26,45);all('mikro','a mikró',[205,12,95,238,46,125]);
  const h=p(-23.5,17.5),d=p(-6,17),f=p(9.5,18.8),r=uj('mikro','Mikró ajtaja','mikro',{}),M=test(r,t=>rz(h[0],h[1],95*sima(t)),[]);M.r('#1d1f22',d[0],d[1],98,35,1.6,26,45);M.r(FEM,f[0],f[1],101,1.2,1.6,20,45);rajzra('Mikró','C',10,48,10,46,95,125,'gep',{csakfal:1});rajzra('Mikró','B',204,241,10,46,95,125,'gep')}
 // air fryer a bejárat felőli végen
 {T.b(SOTET,79,6,95,106,31,100);T.b(SOTET,79,6,114,106,34,125);T.b(SOTET,79,6,100,81,31,114);T.b(SOTET,104,6,100,106,31,114);all('fryer','az air fryer',[79,6,95,106,31,125]);const r=uj('fryer','Air fryer kosara','fryer',{}),K=test(r,t=>tol(0,24*sima(t),0),[[81.5,9,100.5,103.5,34,113]]);K.b('#3a3d42',79,31.2,96,106,34,113.8);K.b('#55595f',82,9,100.4,103,31.2,101.4);for(const x of [82,102])K.b('#55595f',x,9,101.4,x+1,31.2,112);K.b(FEM,89,34,103,96,41,106);rajzra('Air fryer','B',79,106,6,34,95,125,'gep')}
 // ablakszárny
 {const r=uj('ablak','Ablakszárny','ablak',{ido:1.1}),M=t=>rz(66,234,-90*sima(t)),K=test(r,M,[[66,234,93,184.5,238,243]]);K.b('#f5f5f3',66,234,93,184.5,239,99);K.b('#f5f5f3',66,234,237,184.5,239,243);K.b('#f5f5f3',66,234,99,72,239,237);K.b('#f5f5f3',178.5,234,99,184.5,239,237);K.b('#d0d2d3',180.6,231.5,160,182.2,234,173);rajzra('Ablak','A',64,186.5,-30,0,90,246,'ablak')}
 // felső szekrények
 felsoE=true;ALLO=test(null,null);const F=b.felso,U=ALLO;
 korpusz('f1','a felső szekrény','B',75,145,30,150,260,[178,205,232]);ajto('f1a','Felső szekrény a mosogatógép fölött, bal','f1','B',75,110,150,260,32,true,fel,{fent:1});ajto('f1b','Felső szekrény a mosogatógép fölött, jobb','f1','B',110,145,150,260,32,false,fel,{fent:1});rajzra('Felső szekrény','B',75,145,0,32,150,260,'felso',{ajto:2});
 korpusz('f2','a felső szekrény','B',145,190.5,30,150,260,[178,205,232]);ajto('f2','Felső szekrény a mosogató fölött','f2','B',145,190.5,150,260,32,true,fel,{fent:1});rajzra('Felső szekrény','B',145,190.5,0,32,150,260,'felso',{ajto:1});
 korpusz('f3','a felső szekrény','C',60,113.5,30,150,260,[178,205,232]);ajto('f3a','Felső szekrény a főzőlap mellett, bal','f3','C',60,86.75,150,260,32,true,fel,{fent:1});ajto('f3b','Felső szekrény a főzőlap mellett, jobb','f3','C',86.75,113.5,150,260,32,false,fel,{fent:1});rajzra('Felső szekrény','C',60,113.5,0,32,150,260,'felso',{ajto:2});
 [[84,20],[98,20],[122,20],[136,20],[156,18],[172,18]].forEach((p,i)=>[151.6,179.6,206.6].forEach((z,j)=>uveg(U,p[0],p[1]-4,z,5,11+((i*5+j*7)%10),i+j)));for(const y of [73,98])for(const z of [151.6,179.6,206.6])U.c('#f7f7f5',W-16,y,z,9,7);
 sarok('fs1','Fő felső sarok',[W,0],-1,1,60,60,32,32,150,240,F,fel,[180,210]);rajzra('Felső sarok','B',190.5,W,0,32,150,240,'fsarok');rajzra('Felső sarok','C',0,60,0,32,150,240,'fsarok',{ut:1});
 U.f('#dddddb','B',226,0,244,246,1.2,258);for(let i=0;i<5;i++)U.f('#8f9295','B',228,1.2,246+i*2.3,244,1.5,247+i*2.3);rajzra('Szellőző','B',226,246,0,1,244,258,'szell');
 korpusz('f5','a páraelszívó fölötti szekrény','C',113.5,173.5,30,170,260,[200,230]);U.f(FEM,'C',134,.6,171.6,153,16,258.4);ajto('f5a','Szekrény a páraelszívó fölött, bal','f5','C',113.5,143.5,170,260,32,true,fel,{fent:1});ajto('f5b','Szekrény a páraelszívó fölött, jobb','f5','C',143.5,173.5,170,260,32,false,fel,{fent:1});for(const y of [123,164])for(const z of [171.6,201.6,231.6])uveg(U,W-15,y,z,5.5,12+(y+z)%8,Math.round(y+z));
 U.f('#c9ced2','C',113.7,0,165,173.3,31,169.8);U.f('#5a5e63','C',119,4,164.5,168,29,165);all('elszivo','a páraelszívó',teg('C',113.5,0,165,173.5,31,170));{const r=uj('elszivo','Páraelszívó kihúzható lapja','elszivo',{}),K=test(r,t=>tol(-15*sima(t),0,0),[teg('C',114,31,165.3,173,33,169.6)]);K.f('#aeb4b8','C',114,14,165.3,173,33,166.3);K.f('#c9ced2','C',114,31.2,165.3,173,33,169.6)}
 rajzra('Szekrény, alatta elszívó','C',113.5,173.5,0,32,170,260,'felso',{ajto:2});rajzra('Páraelszívó','C',113.5,173.5,0,33,165,170,'gep',{ut:1});
 sarok('fs2','Ajtó fölötti sarok',[0,0],1,1,75,60,32,25,212,262,F,fel,[]);rajzra('Ajtó fölötti sarok','B',0,75,0,32,212,262,'fsarok');rajzra('Ajtó fölötti sarok','K',0,60,0,25,212,262,'fsarok',{ut:1});
 korpusz('f4','a magas felső szekrény','K',60,163,23,205,262,[233]);ajto('f4a','Magas felső szekrény, bejárat felőli','f4','K',60,111.5,205,262,25,true,fel);ajto('f4b','Magas felső szekrény, ablak felőli','f4','K',111.5,163,205,262,25,false,fel);rajzra('Magas felső szekrény','K',60,163,0,25,205,262,'felso',{ajto:2});for(let i=0;i<5;i++)U.b(SZ[i],4,68+i*18,206.6,18,80+i*18,222);
 sarok('fs3','Hűtő fölötti sarok',[0,D],1,-1,60,60,32,25,197,262,F,fel,[229]);rajzra('Hűtő fölötti sarok','A',0,60,0,32,197,262,'fsarok');rajzra('Hűtő fölötti sarok','K',163,D,0,25,197,262,'fsarok',{ut:1});
 felsoE=false;ALLO=test(null,null);
 // gázcsap
 ALLO.b('#e3dccb',240,196,138,243,214,140);ALLO.b('#e0a400',239,192,137,244,196,141);rajzra('Gázcső','C',212.5,217.5,5,10,0,262,'gaz');rajzra('Gázcső','A',240,245,5,10,0,262,'gaz');
 for(const k in cel)if(!reszek.has(k)){delete cel[k];delete most[k]}}

/* ---------- Ütközés: a mozgó darab pontjait a többi doboz saját rendszerében nézzük ---------- */
const doboz=q=>q.b?q:{b:q,X:null};
function pontok(q){const o=[],b=q.b,n=[0,1,2].map(i=>Math.max(1,Math.min(7,Math.ceil((b[i+3]-b[i])/9)))),r=.7,k=(i,j)=>{const a=b[i]+r,c=b[i+3]-r;return c<=a?(b[i]+b[i+3])/2:a+(c-a)*j/n[i]};
 for(let i=0;i<=n[0];i++)for(let j=0;j<=n[1];j++)for(let l=0;l<=n[2];l++){if(i&&i<n[0]&&j&&j<n[1]&&l&&l<n[2])continue;const p=[k(0,i),k(1,j),k(2,l)];o.push(q.X?pont(q.X,p):p)}return o}
const benne=(p,b,r)=>p[0]>b[0]+r&&p[0]<b[3]-r&&p[1]>b[1]+r&&p[1]<b[4]-r&&p[2]>b[2]+r&&p[2]<b[5]-r;
function utkozik(res,t){for(const T of res.testek){const M=T.M(t);for(const q0 of T.bx){const q=doboz(q0),P=q.P||(q0.P=pontok(q));
  for(const p0 of P){const p=pont(M,p0);
   if(res.key!=='ablak'&&(p[0]<-.6||p[0]>W+.6||p[1]>D+.6||p[1]<-.6&&p[0]>75))return 'a fal';
   for(const s of tomb)if(s.mod!==res.mod&&s.nev&&benne(p,s.b,.5))return s.nev;
   for(const [k,m] of reszek){if(m.mod===res.mod)continue;for(const V of m.testek)for(const w0 of V.bx){const w=doboz(w0),MV=V.M(most[k]);let l=pont(inv(MV),p);if(w.X)l=pont(inv(w.X),l);if(benne(l,w.b,.4))return m.nev.toLowerCase()}}}}}
 return ''}
function kapcsol(key,be){const r=reszek.get(key);if(!r)return;const n=be===undefined?(r.forog?1:cel[key]>.5?0:1):be;if(r.forog){if(n){most[key]=0;cel[key]=1}else most[key]=cel[key]=0}else cel[key]=n;
 if(n&&r.szulo&&cel[r.szulo]<.5)kapcsol(r.szulo,1);if(!n)r.gyerek.forEach(k=>kapcsol(k,0));uz='';A.kerj()}
function lep(dt){let m=false;for(const [k,r] of reszek){if(most[k]===cel[k])continue;
  if(cel[k]>most[k]&&r.szulo&&most[r.szulo]<.97){if(cel[r.szulo]<.5){cel[k]=most[k];continue}m=true;continue}
  if(cel[k]<most[k]&&r.gyerek.some(g=>most[g]>.02&&!reszek.get(g).forog)){m=true;continue}
  const d=dt/r.ido,uj=cel[k]>most[k]?Math.min(cel[k],most[k]+d):Math.max(cel[k],most[k]-d);
  if(!r.forog){const mi=utkozik(r,uj);if(mi&&!utkozik(r,most[k])){uz=r.nev+': itt elakad, útban van '+(/^az? /.test(mi)?mi:'ez: '+mi)+'.';cel[k]=most[k];A.panel(true);m=true;continue}}
  most[k]=uj;m=true}
 if(!m&&sor.length){const s=sor.shift();s();m=true}return m}
const matrix=h=>h.test?glM(h.test.M(most[h.nyit])):null;
const vissza=h=>{const g=szor(szor(tol(OX,OY,0),h.test.M(most[h.nyit])),tol(-OX,-OY,0));return {m:g,i:inv(g)}};
// séta közben ne lehessen átmenni a bútoron
function akad(gx,gy){const p=[gx-OX,gy-OY,0];if(p[0]<-2||p[0]>W+2||p[1]<-2||p[1]>D+2)return false;for(const s of tomb)if(s.b[2]<140&&s.b[5]>25&&p[0]>s.b[0]&&p[0]<s.b[3]&&p[1]>s.b[1]&&p[1]<s.b[4])return true;
 for(const [k,r] of reszek)for(const T of r.testek)for(const q0 of T.bx){const q=doboz(q0),I=inv(T.M(most[k]));for(const z of [30,60,86,120]){let l=pont(I,[p[0],p[1],z]);if(q.X)l=pont(inv(q.X),l);if(benne(l,q.b,0))return true}}return false}

/* ---------- Kezelőpanel ---------- */
const NEZ={be:[36,14,150,-12,'Bejárat'],alul:[88,138,55,-27,'Alsó sarok',150],felul:[140,112,45,14,'Felső sarok'],tuz:[112,120,88,-14,'Főzőlap'],ablak:[135,72,186,-18,'Ablakpult'],huto:[70,85,205,-8,'Hűtő'],kamra:[150,95,292,-10,'Kamrapolc'],tsarok:[66,88,134,-20,'Tűzhely melletti sarok',118]};
const odaall=k=>{const n=NEZ[k];A.kamera(OX+n[0],OY+n[1],n[2],n[3],n[5])};
const allit=o=>{const b=beall();A.ment('feluletek',A.docId('konyha'),{plan:A.plan(),key:'konyha',def:Object.assign(b,o)})};
const video=q=>'https://www.youtube.com/watch?v='+q;
let szr='konyha-also';const SZR=Object.keys(ANYAG).map(k=>[k,ANYAG[k]]).concat([['falak','Falak'],['padlo-8','Padló'],['plafon-8','Mennyezet']]);
const FAK=[['Nyír','#e0c9a0'],['Bükk','#d3a878'],['Tölgy','#c79a68'],['Füstölt tölgy','#94704c'],['Dió','#6f4b32'],['Wenge','#3f2c22']];
const szrK=()=>szr==='falak'?[0,1,2,3].map(i=>'fal-8-'+i):[szr];
function szinek(){const d=A.stilus(szrK()[0]),s=(t,c)=>'<button data-k="fest" data-kv="'+t+c[1]+'" class="'+(d.c===c[1]&&(t==='fa')===(d.t==='fa')?'on':'')+'" style="background:'+c[1]+'" title="'+c[0]+'" aria-label="'+(t==='fa'?'Fa: ':'')+c[0]+'"></button>';
 return '<div class="pal">'+A.PAL().map(c=>s('sz',c)).join('')+'</div><p class="small">Famintás:</p><div class="pal">'+FAK.map(c=>s('fa',c)).join('')+'</div><button data-k="szin">Egyéni szín, csempe, saját kép…</button><br><br>'}
function fest(v){const fa=v.slice(0,2)==='fa',c=v.slice(2);A.mentTobb(szrK().map(k=>{const r=A.stilus(k),d=fa?{t:'fa',c,w:15,h:120}:r.t==='lap'?Object.assign({},r,{c}):{t:'szin',c};if(r.ah)d.ah=r.ah;return ['feluletek',A.docId(k),{plan:A.plan(),key:k,def:d}]}))}
const kijelol=k=>{if(k==='konyha-also'||k==='konyha-felso'||k==='konyha-huto')szr=k};
function panelHtml(){const b=beall(),e=A.esc,nyitva=[...reszek.values()].filter(r=>most[r.key]>.5&&!r.forog).length,g=(k,v,n,on)=>'<button data-k="'+k+'" data-kv="'+v+'" class="'+(on?'on':'')+'">'+n+'</button>';
 return (uz?'<p class="uz">'+e(uz)+'</p>':'')+'<p class="small">Koppints bármelyik ajtóra, fiókra, tálcára vagy a felhajtható pultra. A színe lejjebb állítható. Ha valami útban van, a mozgás megáll, és ide kiírom, mi az.</p>'
 +'<div class="seg">'+g('pult','','Pult '+(cel.pult?'lehajtása':'felhajtása'),cel.pult)+g('eves','',szekek?'Evés vége':'Evés ketten',szekek)+g('ablak','','Ablak',cel.ablak)+g('csuk','','Mindent becsuk'+(nyitva?' ('+nyitva+')':''))+'</div>'
 +'<b>Nézőpont</b><div class="seg">'+Object.keys(NEZ).map(k=>g('nez',k,NEZ[k][4])).join('')+'</div>'
 +'<b>Színek</b><div class="seg">'+SZR.map(k=>g('szr',k[0],k[1],szr===k[0])).join('')+'</div>'+szinek()
 +'<b>Tűzhely melletti sarok, székek</b><p class="small">A két bárszék az ablakpult alatt áll. Ha kiveszed őket, a sarokból a helyükre gurul a kerekes szekrény, és feléd nyílik a három fiókja.</p>'+g('mutat','tsarok','Mutasd, hogyan működik')
 +'<br><br><b>Alsó sarok a mosogatónál: sarokfiók</b><p class="small">Három mély fiók jön ki átlósan a sarokból. Felülről mindent látsz.</p>'+g('mutat','also','Mutasd, hogyan működik')+' <a class="lk" target="_blank" rel="noopener" href="'+e(video('YUDXQpW-A3w'))+'">Videó az igaziról ↗</a>'
 +'<br><br><b>Felső sarkok</b><div class="seg w">'+Object.keys(FELSO).map(k=>g('felso',k,FELSO[k].n,b.felso===k)).join('')+'</div><p class="small">'+e(FELSO[b.felso].le)+'</p>'+g('mutat','felso','Mutasd, hogyan működik')+' '+g('rejt','',rejt?'Felső szekrények vissza':'Felső szekrények elrejtése',rejt)
 +'<br><br>'+g('rajz','','Alaprajz és falnézetek')}
function csukd(){for(const [k,r] of reszek){cel[k]=0;if(r.forog)most[k]=0}}
function kattint(s){const v=s.kv;uz='';switch(s.k){
 case 'pult':if(szekek){szekek=false;A.piszkos()}kapcsol('pult');break;
 case 'eves':sor=[];if(szekek){szekek=false;A.piszkos()}else{const nyit=cel.pult;csukd();cel.pult=1;sor.push(()=>{if(most.pult>.99){szekek=true;A.piszkos()}});if(nyit)A.kerj()}break;
 case 'ablak':kapcsol('ablak');break;case 'csuk':sor=[];szekek=false;csukd();A.piszkos();break;
 case 'nez':odaall(v);break;
 case 'felso':sor=[];csukd();for(const k in most)if(/^fs/.test(k)){most[k]=0;cel[k]=0}allit({felso:v});odaall('felul');sor.push(()=>mutat('felso'));break;
 case 'mutat':mutat(v);break;case 'rejt':rejt=!rejt;break;case 'szr':szr=v;break;case 'fest':fest(v);break;case 'szin':A.valaszt(szrK()[0],'Konyha – '+SZR.find(q=>q[0]===szr)[1].toLowerCase(),szr==='falak');return;case 'rajz':rajzok();return}
 A.kerj();A.panel(true)}
function mutat(m){const f=beall()[m];rejt=false;odaall(m==='tsarok'?'tsarok':m==='also'?'alul':'felul');sor=[];const l=m==='tsarok'?['szk2','szk1','kont','kf2']:m==='felso'?(f==='nyitott'?[]:f==='vak'?['fs1']:f==='forgo'?['fs1','fs1-f']:['fs1']):['sfiok2'];
 if(szekek){szekek=false;A.piszkos()}if(cel.pult)kapcsol('pult',0);l.forEach(k=>{if(reszek.has(k)){kapcsol(k,0);most[k]=0}});
 l.forEach(k=>sor.push(()=>kapcsol(k,1)));if(m==='also'){sor.push(()=>kapcsol('sfiok2',0));sor.push(()=>kapcsol('sfiok1',1))}if(!l.length)uz='A nyitott polcon nincs mit kinyitni.';A.kerj()}

/* ---------- Alaprajz és falnézetek ugyanebből a modellből ---------- */
const SZIN={gep:'#dfeee4',viz:'#cfe6ee',sarok:'#e2d3ef',also:'#cbd9d0',tuz:'#f5cdb0',pult:'#e3c49c',rad:'#f3c4bb',hajt:'#f3e2c4',huto:'#d5dce6',kamra:'#efe0b8',felso:'#f6ead9',fsarok:'#eadcf5',szell:'#cfe9d6',ablak:'#dcecfa',gaz:'#f0b429',szek:'#d9c2a3'};
const szam=v=>String(Math.round(v*10)/10).replace('.',',');
function felirat(x,y,w,h,n,m){if(!n||w<15||h<9)return '';let f=Math.min(8,w/Math.max(4,n.length)*1.75);if(f<5.2&&n.includes(' ')){const s=n.split(' ');if(s.length>1){const k=Math.ceil(s.length/2),a=s.slice(0,k).join(' '),b=s.slice(k).join(' ');f=Math.min(7,w/Math.max(a.length,b.length)*1.75);return '<text x="'+x+'" y="'+(y-f*.5)+'" font-size="'+f+'" font-weight="600">'+a+'</text><text x="'+x+'" y="'+(y+f*.6)+'" font-size="'+f+'" font-weight="600">'+b+'</text>'+(m&&h>24?'<text x="'+x+'" y="'+(y+f*1.8)+'" font-size="'+Math.min(5.4,w/m.length*1.8)+'">'+m+'</text>':'')}}
 return '<text x="'+x+'" y="'+(y+(m&&h>16?-1:f*.35))+'" font-size="'+f+'" font-weight="600">'+n+'</text>'+(m&&h>16?'<text x="'+x+'" y="'+(y+f*.95)+'" font-size="'+Math.min(5.6,w/m.length*1.8)+'">'+m+'</text>':'')}
function meret(cs,y,fg){let o='';for(let i=0;i<cs.length;i++){const c=cs[i];o+=fg?'<path d="M'+(y-2)+' '+(c+2)+'l4 -4"/>':'<path d="M'+(c-2)+' '+(y+2)+'l4 -4"/>';if(i){const p=cs[i-1],k=(c+p)/2,s=szam(Math.abs(c-p));o+=fg?'<path d="M'+y+' '+p+'V'+c+'"/><text transform="translate('+(y-3)+' '+k+') rotate(-90)">'+s+'</text>':'<path d="M'+p+' '+y+'H'+c+'"/>'+(Math.abs(c-p)>7?'<text x="'+k+'" y="'+(y-2.5)+'">'+s+'</text>':'')}}return '<g class="mr">'+o+'</g>'}
const uniq=l=>[...new Set(l.map(v=>Math.round(v*100)/100))].sort((a,b)=>a-b);
function falNezet(f){const L=f==='B'||f==='A'?W:D,tuk=f==='A'||f==='K',X=s=>tuk?L-s:s,nev={B:'Bejárati fal',C:'Csöves fal',A:'Ablakos fal',K:'Kis szoba felőli fal'}[f],vg={B:['kis szoba','csöves fal'],C:['bejárat','ablak'],A:['csöves fal','kis szoba'],K:['ablak','bejárat']}[f];
 let o='<rect width="'+L+'" height="'+H+'" class="fl"/>';if(f==='B')o+='<rect x="0" y="'+(H-200)+'" width="75" height="200" fill="#fff" stroke="#262a30"/>'+felirat(37.5,H-100,75,60,'Bejárat','75');
 const l=lapok.filter(q=>q.fal===f).sort((a,b)=>(a.f==='pult'?1:a.f==='hajt'?2:0)-(b.f==='pult'?1:b.f==='hajt'?2:0));for(const q of l){const a=X(q.s0),b=X(q.s1),x=Math.min(a,b),w=Math.abs(b-a),y=H-q.z1,h=q.z1-q.z0;o+='<g'+(q.f==='hajt'?' opacity=".8"':'')+'><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+SZIN[q.f]+'" class="el"'+(q.f==='hajt'?' stroke-dasharray="4 2"':'')+'/>';
  if(q.ajto===2)o+='<path class="vk" d="M'+(x+w/2)+' '+y+'v'+h+'"/>';if(q.fiok)for(let i=1;i<q.fiok;i++)o+='<path class="vk" d="M'+x+' '+(y+h*i/q.fiok)+'h'+w+'"/>';if(q.polc)q.polc.forEach(z=>{o+='<path class="vk" d="M'+x+' '+(H-z)+'h'+w+'"/>'});if(q.oszt)o+='<path class="vk" d="M'+x+' '+(H-q.oszt)+'h'+w+'"/>';
  o+=felirat(x+w/2,y+h/2,w,h,q.n,szam(w)+' × '+szam(h))+'</g>'}
 const als=uniq([0,L].concat(...l.filter(q=>q.z0<=10&&!/gaz|hajt|pult|rad/.test(q.f)).map(q=>[X(q.s0),X(q.s1)])).concat(f==='B'?[75]:[])),fl=uniq([0,L].concat(...l.filter(q=>/felso|fsarok/.test(q.f)||q.n==='Páraelszívó').map(q=>[X(q.s0),X(q.s1)])));
 return '<figure><figcaption>'+nev+' <span>'+szam(L)+' × '+H+' cm</span></figcaption><svg viewBox="-24 -20 '+(L+34)+' '+(H+44)+'">'+o+meret(fl,-7)+meret(als,H+12)+meret([H,H-95,H-150,0],-9,true)+'<text x="0" y="'+(H+21)+'" font-size="6" text-anchor="start">← '+vg[0]+'</text><text x="'+L+'" y="'+(H+21)+'" font-size="6" text-anchor="end">'+vg[1]+' →</text></svg></figure>'}
function felulnezet(fent,csak){let o=csak?'':'<rect x="-9" y="-9" width="'+(W+18)+'" height="'+(D+18)+'" fill="#262a30"/><rect width="'+W+'" height="'+D+'" class="fl"/><rect x="0" y="-9.5" width="75" height="9.5" fill="#fff"/><rect x="64" y="'+D+'" width="122.5" height="9.5" fill="#dcecfa" stroke="#262a30"/>'+felirat(37,-4.5,75,9,'BEJÁRAT')+felirat(125,D+4.7,120,9,'ABLAK');
 const kesz=[];for(const q of lapok){if(q.ut||q.csakfal||q.lapos||!q.n||/ablak|gaz|szell/.test(q.f))continue;const fe=/^f/.test(q.f)&&q.f!=='fryer'||q.n==='Páraelszívó';if(fe!==!!fent&&!(fent&&q.f==='pult'))continue;if(!fent&&q.f==='pult')continue;const t=teg(q.fal,q.s0,q.t0,0,q.s1,q.t1,1),fs=q.f==='fsarok',w=t[3]-t[0],h=t[4]-t[1];
  if(fs){const p={B:q.s0>100?[[W,0],[190.5,0],[190.5,32],[218.5,60],[W,60]]:[[0,0],[75,0],[75,32],[25,60],[0,60]],A:[[0,D],[60,D],[60,D-32],[25,D-60],[0,D-60]]}[q.fal],b=beall().felso,p2=b==='harmonika'||b==='vak'?p.slice(0,3).concat([[p[3][0],p[2][1]]],p.slice(3)):p;kesz.push('<polygon points="'+p2.map(r=>r.join(',')).join(' ')+'" fill="'+SZIN.fsarok+'" class="el"/>'+felirat(q.fal==='B'&&q.s0>100?W-24:q.fal==='B'?30:23,q.fal==='A'?D-24:18,46,20,q.n));continue}
  let e='<rect x="'+t[0]+'" y="'+t[1]+'" width="'+w+'" height="'+h+'" fill="'+(fent&&q.f==='pult'?'#f7f1e7':SZIN[q.f])+'" class="el"/>';if(!(fent&&q.f==='pult'))e+=h>w*1.8&&w<30?'<g transform="rotate(-90 '+(t[0]+w/2)+' '+(t[1]+h/2)+')">'+felirat(t[0]+w/2,t[1]+h/2,h,w,q.n)+'</g>':felirat(t[0]+w/2,t[1]+(q.n==='Mosogatógép'?h*.78:q.n==='Sarokfiók'&&q.fal==='C'?h*.8:h/2),w,q.n==='Mosogatógép'?24.5:h,q.n,szam(w)+' × '+szam(h));if(q.med)e+='<rect x="'+q.med[0]+'" y="11" width="'+(q.med[1]-q.med[0])+'" height="38" rx="5" class="vk"/>';if(q.f==='pult'&&fent)kesz.unshift(e);else kesz.push(e)}
 o+=kesz.join('');if(!fent){o+='<path class="vk" d="M170 80 L189.5 61 M176 47.5L203 74.5L244 33.500L217 6.5Z"/>';
  o+=felirat(78,184,38,26,'Ablakpult','88 cm')+'<path d="M58 171H188.5" class="el"/><rect x="58.5" y="106" width="70" height="65" fill="#f3e2c4" fill-opacity=".6" class="el" stroke-dasharray="4 2"/>'+felirat(93.5,136,70,40,'Felhajtható pult','70 × 65')+[[34,137],[151,143]].map(p=>'<rect x="'+(p[0]-15)+'" y="'+(p[1]-17)+'" width="30" height="34" rx="5" fill="#fff" stroke="#6b4fa0" stroke-dasharray="3 2"/>'+felirat(p[0],p[1],30,12,'bárszék')).join('')+'<circle cx="242.5" cy="8" r="3" fill="#1f7ae0"/><circle cx="242.5" cy="215" r="3" fill="#e0a400"/>'
  +'<g class="zl"><path d="M17 57H75"/><text x="46" y="54">58</text><path d="M80 61V106"/><text x="87" y="86">45</text></g>'}
 if(csak)return o;const sar=90,mg=45;
 return '<figure class="nagy"><figcaption>'+(fent?'Felülnézet – felső szekrények':'Felülnézet – alsó szint')+' <span>250,5 × 223 cm</span></figcaption><svg viewBox="-34 -34 '+(W+66)+' '+(D+64)+'">'+o+(fent?meret([0,75,145,190.5,W],-18):meret([0,75,75+mg,W-sar,W],-18))+(fent?meret([0,60,163,D],-18,true):meret([0,20,95,157,D],-18,true))+(fent?'<g transform="translate('+(W+30)+' 0)">'+meret([0,60,113.5,173.5,D],0,true)+'</g>':'<g transform="translate('+(W+30)+' 0)">'+meret(sar===61?[0,61,66,113.5,173.5,D]:[0,sar,113.5,173.5,D],0,true)+'</g>')+(fent?'':meret([0,58,97,124,189.5,232,W],D+22))+'</svg></figure>'}
const RCSS='#v3kr{max-width:1180px;width:94vw;max-height:92vh}#v3kr .rs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:16px}#v3kr figure{margin:0;background:#fff;color:#1c2127;border:1px solid #d9dde2;border-radius:10px;padding:10px}#v3kr figcaption{font-weight:600;font-size:17px;margin-bottom:4px}#v3kr figcaption span{font-weight:400;font-size:13px;color:#5d6670}#v3kr svg{width:100%;height:auto;display:block}#v3kr text{fill:#1c2127;text-anchor:middle}#v3kr .fl{fill:#fff;stroke:#262a30;stroke-width:1}#v3kr .el{stroke:#262a30;stroke-width:.8}#v3kr .vk{fill:none;stroke:#4b535c;stroke-width:.6}#v3kr .mr path{stroke:#2557c9;stroke-width:.7;fill:none}#v3kr .mr text{fill:#2557c9;font-size:6.5px;font-weight:600}#v3kr .zl path{stroke:#2b7a4b;stroke-width:1}#v3kr .zl text{fill:#2b7a4b;font-size:7px;font-weight:700}';
function rajzHtml(){const b=beall();return '<div class="rs">'+felulnezet(false)+felulnezet(true)+falNezet('B')+falNezet('C')+falNezet('A')+falNezet('K')+'</div><p class="small">Alsó sarok: '+'Sarokfiók'+' · felső sarkok: '+FELSO[b.felso].n+'. Minden rajz a 3D modellből készül. Tervezési ábra, nem gyártási rajz.</p>'}
function rajzok(){rajzlap('Konyha – alaprajz és falnézetek',rajzHtml())}
function rajzlap(cim,html){let d=document.getElementById('v3kr');if(!d){const s=document.createElement('style');s.textContent=RCSS;document.head.appendChild(s);d=document.createElement('dialog');d.id='v3kr';document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target.id==='v3krx')d.close()})}
 d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px"><h2 style="margin:0">'+A.esc(cim)+'</h2><button type="button" id="v3krx" class="pri">Bezárás</button></div>'+html;if(!d.open)d.showModal()}
const dolga=()=>{if(sor.length)return true;for(const k of reszek.keys())if(most[k]!==cel[k])return true;return false};
return {rajzlap,felulnezet:()=>felulnezet(false,true),tomor:()=>tomb.filter(s=>s.nev&&s.b[2]<140&&s.b[5]>25).map(s=>({n:s.nev,r:[s.b[0]+OX,s.b[1]+OY,s.b[3]-s.b[0],s.b[4]-s.b[1]]})),aktiv,dolga,kijelol,alap:k=>ALAP[k],epit,lep,matrix,vissza,akad,kapcsol,panelHtml,kattint,odaall,rejtve:h=>rejt&&h.felso,_proba:{cel,most,css:RCSS,reszek:()=>reszek,tomb:()=>tomb,utkozik,rajzHtml,beall}};
};
