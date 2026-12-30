/* Az előszoba nyitható 3D modellje (szekrény, macskarész, ülőke, cipősszekrény, fogas). A lakas3d.js hívja: window.ELOSZOBA3D(api).
   EGY adatmodell: ebből készül a 3D, az ütközésvizsgálat, a felülnézet és a méretrajz is.
   Lakáskoordináta (cm): x jobbra, y a bejárattól befelé, z a padlótól. A szekrény eleje x=741, mélysége 56, y 0–170. */
window.ELOSZOBA3D=function(A){
'use strict';
const H=262,X0=741,X1=797,XB=743,R=Math.PI/180,FEM='#b9bec3',SOTET='#24262a';
const FRONT='eloszoba-front',FA='eloszoba-fa',BELSO='eloszoba-belso',FOGO='eloszoba-fogo',PARNA='eloszoba-parna';
const FALSZ={t:'szin',c:'#e9e4da'},PADLO={t:'lap',c:'#cfc9be',w:60,h:60,m:'beton',g:'#a59e92',f:2,e:0},NINCS={t:'szin',c:'#cfc9be',ki:1};
const ALAP={'eloszoba-front':{t:'szin',c:'#ebe6dc'},'eloszoba-fa':{t:'fa',c:'#b98a5a',w:12,h:120},'eloszoba-belso':{t:'szin',c:'#ddcdb4'},'eloszoba-fogo':{t:'szin',c:'#2b2b2b'},'eloszoba-parna':{t:'szin',c:'#7d8f7c'},
 'padlo-4':PADLO,'padlo-5':PADLO,'mezo-4':NINCS,'mezo-5':NINCS};
const ANYAG={'eloszoba-front':'Ajtók, fiókok','eloszoba-fa':'Fa részek: ülőke, fogas','eloszoba-belso':'Szekrény belseje','eloszoba-fogo':'Fogantyúk, akasztók','eloszoba-parna':'Ülőpárna'};
const ETETO={
 tul:{n:'A szekrény túlsó végében',le:'Süllyesztett fülke a padló közelében, kb. 60 cm-re az alomtól. Senki nem rúgja fel, a tálakat nem kell elvenni az alomfiók elől, és a kaja nincs közvetlenül az alom mellett. Ezt javaslom.'},
 mellett:{n:'Közvetlenül az alom mellett',le:'Ugyanez a fülke az alomfiók szomszédságában. Minden macskadolog egy helyen van, de sok macska nem szeret az alma mellett enni.'},
 pad:{n:'Az ülőke alatt',le:'A tálak a pad alatt állnak, a cipősfiók így 100 cm széles lehet. Viszont az éppen használt cipőnek nem marad hely a pad alatt.'}};
const NEVEK={kul:'eloszoba'};

/* ---------- Beállítás, állapot ---------- */
const aktiv=()=>true;
const beall=()=>{const d=A.B.S.feluletek.get(A.docId(NEVEK.kul)),b=Object.assign({eteto:'tul'},d&&d.def||{});if(!ETETO[b.eteto])b.eteto='tul';return b};
const cel={},most={};let uz='',sor=[],reszek=new Map(),tomb=[],lapok=[],alap2=[];

/* ---------- Merev mozgások: 12 szám, soronként [r r r t] ---------- */
const szor=(a,b)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<4;j++)o.push(a[i*4]*b[j]+a[i*4+1]*b[4+j]+a[i*4+2]*b[8+j]+(j===3?a[i*4+3]:0));return o};
const pont=(m,p)=>[0,1,2].map(i=>m[i*4]*p[0]+m[i*4+1]*p[1]+m[i*4+2]*p[2]+m[i*4+3]);
const inv=m=>{const o=[];for(let i=0;i<3;i++)o.push(m[i],m[4+i],m[8+i],-(m[i]*m[3]+m[4+i]*m[7]+m[8+i]*m[11]));return o};
const tol=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z];
const rz=(x,y,f)=>{const c=Math.cos(f*R),s=Math.sin(f*R);return [c,-s,0,x-c*x+s*y,s,c,0,y-s*x-c*y,0,0,1,0]};
const rx=(y,z,f)=>{const c=Math.cos(f*R),s=Math.sin(f*R);return [1,0,0,0,0,c,-s,y-c*y+s*z,0,s,c,z-s*y-c*z]};
const sima=q=>q*q*(3-2*q);
const glM=g=>{const p=[0,2,1],o=new Array(16).fill(0);o[15]=1;for(let r=0;r<3;r++){for(let c=0;c<3;c++)o[c*4+r]=g[p[r]*4+p[c]];o[12+r]=g[p[r]*4+3]}return o};

/* ---------- Építőelemek ---------- */
function test(resz,M,bx){const t={M,bx:bx||[],h:{}};if(resz)resz.testek.push(t);
 t.a=szin=>{if(t.h[szin])return t.h[szin];const kul=ANYAG[szin]?szin:'',h=A.halo(kul,kul?'Előszoba – '+ANYAG[szin].toLowerCase():'',4,kul?null:A.sz(szin),{modul:'elo'});if(resz){h.nyit=resz.key;h.test=t}return t.h[szin]=h};
 t.b=(szin,x0,y0,z0,x1,y1,z1)=>A.doboz(t.a(szin),(x0+x1)/2,(y0+y1)/2,z0,Math.abs(x1-x0),Math.abs(y1-y0),z1-z0);
 t.c=(szin,cx,cy,z0,r,m,r2)=>A.henger(t.a(szin),cx,cy,z0,r,r2||r,m,'#ffffff');
 return t}
const uj=(key,nev,mod,o)=>{const r=Object.assign({key,nev,mod,testek:[],gyerek:[],ido:.7},o||{});reszek.set(key,r);if(r.szulo&&reszek.has(r.szulo))reszek.get(r.szulo).gyerek.push(key);if(most[key]===undefined)most[key]=0;if(cel[key]===undefined)cel[key]=0;return r};
const all=(mod,nev,b)=>tomb.push({mod,nev,b});
const rajzra=(fal,n,s0,s1,z0,z1,f,o)=>lapok.push(Object.assign({fal,n,s0,s1,z0,z1,f},o||{}));
let T=null;
// nyíló ajtó a szekrény síkján; elso = a zsanér a bejárat felőli oldalon
function ajto(key,nev,mod,y0,y1,z0,z1,elso,fogoZ){const g=.2,r=uj(key,nev,mod),h=elso?y0+.1:y1-.1,e=elso?1:-1,K=test(r,t=>rz(X0,h,e*90*sima(t)),[[X0,y0+g,z0+g,XB,y1-g,z1-g]]);
 K.b(FRONT,X0,y0+g,z0+g,XB,y1-g,z1-g);const s=elso?y1-4:y0+4;K.b(FOGO,X0-2.2,s-.6,fogoZ,X0,s+.6,fogoZ+Math.min(18,z1-z0-10))}
function fiok(key,nev,mod,y0,y1,z0,z1,ki,tart){const g=.2,r=uj(key,nev,mod),bz=Math.min(z1-3,z0+(z1-z0)*.75),K=test(r,t=>tol(-ki*sima(t),0,0),[[X0,y0+g,z0+g,XB,y1-g,z1-g],[XB,y0+3,z0+2,XB+50,y1-3,bz]]),c='#d9d2c6';
 K.b(FRONT,X0,y0+g,z0+g,XB,y1-g,z1-g);K.b(c,XB,y0+3,z0+2,XB+50,y1-3,z0+3);K.b(c,XB,y0+3,z0+3,XB+50,y0+4.2,bz);K.b(c,XB,y1-4.2,z0+3,XB+50,y1-3,bz);K.b(c,XB+48.8,y0+4.2,z0+3,XB+50,y1-4.2,bz);
 const k=(y0+y1)/2,w=Math.min(22,(y1-y0)*.4);K.b(FOGO,X0-2.2,k-w/2,z1-5,X0,k+w/2,z1-3.8);if(tart)tart(K);return K}
const cipo=(K,x,y,z,c)=>{for(const i of [-1,1]){K.b('#efece6',x-13,y+i*5-4,z,x+13,y+i*5+4,z+2);K.b(c,x-12,y+i*5-3.6,z+2,x+12,y+i*5+3.6,z+5);K.b(c,x+1,y+i*5-3.6,z+5,x+12,y+i*5+3.6,z+9)}};
const cipoY=(K,x,y,z,c)=>{for(const i of [-1,1]){K.b('#efece6',x+i*5-4,y-13,z,x+i*5+4,y+13,z+2);K.b(c,x+i*5-3.6,y-12,z+2,x+i*5+3.6,y+12,z+5);K.b(c,x+i*5-3.6,y+1,z+5,x+i*5+3.6,y+12,z+9)}};
const tal=(x,y,z,c,b)=>{T.c('#f3f1ec',x,y,z,7.5,4.5);T.c(b,x,y,z+4.5,6.2,.4);T.c(c,x,y,z+4.4,7.6,.3)};
const Q=['#2f4b66','#8f3f33','#5f7a6c','#c8982f','#54405e','#7690a3','#a98663','#43484d'];

/* ---------- Az előszoba ---------- */
function epit(){reszek=new Map();tomb=[];lapok=[];alap2=[];const b=beall();T=test(null,null);
 const M0=XB,M1=X1-.8;// a korpusz mélysége
 // háta, oldalai, teteje, lábazat
 T.b(BELSO,M1,0,0,X1,170,H);for(const y of [[0,1.8],[69.1,70.9],[168.2,170]])T.b(BELSO,M0,y[0],8,M1,y[1],H);T.b(BELSO,M0,1.8,260.2,M1,168.2,H);T.b(SOTET,747,0,0,M1,170,8);T.b(SOTET,X0-.05,0,0,747,170,.3);for(const y of [[-.1,.25],[169.75,170.1]]){T.b(BELSO,X0,y[0],0,M0+.5,y[1],H);T.b(BELSO,X0,y[0],0,749,y[1],8.2)}T.b(BELSO,X0,0,261.4,M0+.5,170,H);
 all('fal','a szekrény válaszfala',[M0,69.1,8,M1,70.9,H]);all('hat','a szekrény háta',[M1-1,0,0,X1,170,H]);
 const lap=(y0,y1,z)=>T.b(BELSO,M0+.5,y0,z,M1,y1,z+1.8);
 // 1. oszlop: alomfiók, macskás fiók, táska, két pulóverrekesz
 for(const z of [66.2,88.2,140,179,216.4])lap(1.8,69.1,z);
 {const r=uj('alom','Alomfiók','alom',{ido:1.1}),K=test(r,t=>tol(-52*sima(t),0,0),[[X0,.4,8.4,XB,69.8,65.8],[XB,5,9.5,XB+50,51,34]]);
  // csak homloklap és tálcalap; oldalfala szándékosan nincs
  const n0=40,n1=62,a0=21,a1=46;K.b(FRONT,X0,.4,8.4,XB,n0,65.8);K.b(FRONT,X0,n1,8.4,XB,69.8,65.8);K.b(FRONT,X0,n0,8.4,XB,n1,a0);K.b(FRONT,X0,n0,a1,XB,n1,65.8);
  K.b(FA,X0-.8,n0-2,a0-2,X0,n1+2,a0);K.b(FA,X0-.8,n0-2,a1,X0,n1+2,a1+2);K.b(FA,X0-.8,n0-2,a0,X0,n0,a1);K.b(FA,X0-.8,n1,a0,X0,n1+2,a1);K.b('#9fa5a6',X0+.6,n0+.3,a0+.3,X0+1.1,n1-.3,a1-.3);
  for(let i=0;i<9;i++)K.b(SOTET,X0-.15,8+i*2.2,50,X0,9+i*2.2,59);K.b(FOGO,X0-2.2,24,62,X0,46,63.2);
  K.b(FA,XB,3,9.6,XB+50,67,11.4);K.b(FEM,XB,4,8.4,XB+50,7,9.6);K.b(FEM,XB,63,8.4,XB+50,66,9.6);K.b(FA,XB+48.6,3,11.4,XB+50,67,13.4);
  // alomtálca magas peremmel
  const P='#e8e6e1',G='#7f8c92';K.b(P,747,6,11.4,790,50,13);K.b(P,747,6,13,749,50,30);K.b(P,788,6,13,790,50,34);K.b(P,749,6,13,788,8,34);K.b(P,749,48,13,788,50,30);K.b('#c9b99c',749,8,13,788,48,19);K.b(G,746.2,5.2,33.4,790.8,7.4,35.4);K.b(G,787,7.4,33.4,790.8,50.8,35.4);
  for(let i=0;i<26;i++)K.b(i%3?'#b7a688':'#ddd0b6',751+(i*17%35),10+(i*23%35),19,753+(i*17%35),12+(i*23%35),19.7);
  const r2=uj('tart','Az alom tartálya','alom',{szulo:'alom',ido:1.1}),K2=test(r2,t=>szor(tol(-52*sima(most.alom||0),0,0),tol(0,46*sima(t),0)),[[750,51.5,11.6,787,65.5,29]]);
  K2.b('#8fa3ab',750,51.5,11.6,787,65.5,27);K2.b('#5d7078',749.4,51,27,787.6,66,29);K2.b('#dfe5e7',762,65.5,19,775,67,22);
  rajzra('S','Alomfiók',0,70,8,66,'macska',{lyuk:[n0,n1,a0,a1]});rajzra('S','Alom, táp, lapát',0,70,66,90,'fiok')}
 fiok('mfiok','Fiók: alom, táp, lapát','mfiok',0,70,66,90,42,K=>{K.b('#c8982f',750,8,69.2,770,24,80);K.b('#7690a3',750,28,69.2,766,44,79);K.b(SOTET,772,48,69.2,775,64,71)});
 all('taska','a táskarekesz',[M0+1,2,90,M1,69,140]);all('pul','a pulóverrekesz',[M0+1,2,141,M1,69,217]);
 T.b('#3f4a57',752,14,90,786,56,124);T.b('#323b46',751,20,96,752,50,114);T.b('#22272e',766,26,124,768,44,133);T.b('#22272e',766,26,131,768,44,133);// az egy nagy táska
 for(const [z,k] of [[141.8,0],[180.8,3]])for(let i=0;i<2;i++)for(let j=0;j<4;j++)T.b(Q[(k+i*3+j)%8],750,6+i*32,z+j*6.4,788,34+i*32,z+j*6.4+5.8);
 ajto('t1','Táska és pulóver, bal ajtó','taskaajto',0,35,90,218,true,96);ajto('t2','Táska és pulóver, jobb ajtó','taskaajto',35,70,90,218,false,96);
 rajzra('S','Táska, 2 pulóverrekesz',0,70,90,218,'ajto',{ajto:2,polc:[141,180]});
 // 2. oszlop: 100 cm ruharúd, alatta cipőfiókok és az etetőfülke
 lap(70.9,168.2,42.2);lap(70.9,168.2,216.4);T.b(FEM,769,70.9,203,771.4,168.2,205.4);
 {const n=13;for(let i=0;i<n;i++){const y=77+i*7,h=i%4===3?112:i%3?78:92;T.b('#3a3d42',769.4,y-.2,199,771,y+.2,203);T.b(Q[(i*3)%8],749,y-2.3,199-h,790,y+2.3,197);T.b(Q[(i*3)%8],756,y-1.6,197,784,y+1.6,199.5)}all('ruha','a ruhák',[749,74,80,790,166,205])}
 let c0=70,c1=170,fk=null;if(b.eteto==='tul'){c1=130;fk=[130,170]}if(b.eteto==='mellett'){c0=110;fk=[70,110]}
 const dt=(c1-c0)/2;[[8,25],[25,42.2]].forEach((z,i)=>fiok('cf'+i,(i?'Felső':'Alsó')+' cipőfiók','cf',c0,c1,z[0],z[1]+(i?1.8:0),44,K=>{const m=Math.floor((c1-c0-8)/23);for(let j=0;j<m;j++)cipo(K,768,c0+4+(j+.5)*(c1-c0-8)/m,z[0]+3,Q[(j*3+i*2+1)%8])}));
 rajzra('S','2 cipőfiók',c0,c1,8,44,'fiok',{fiok:2});
 if(fk){const y=fk[0]===70?70.9:fk[0],v=fk[1]===170?168.2:fk[1];T.b(FA,M0-1.6,y,8,775,v,9.8);T.b(FA,773,y,9.8,775,v,42.2);T.b(FA,X0,y,9.8,773,y+1.8,42.2);T.b(FA,X0,v-1.8,9.8,773,v,42.2);T.b(FA,X0,y,40.6,773,v,42.1);T.b(FA,X0,y,42.1,M0+.4,v,44);
  all('fulke','az etetőfülke',[X0+1,y,8,775,v,42]);tal(757,(y+v)/2-9.2,9.8,'#7d8f7c','#a9cfe0');tal(757,(y+v)/2+9.2,9.8,'#7d8f7c','#8a5a3c');rajzra('S','Víz, kaja',fk[0],fk[1],8,44,'macska')}
 ajto('k1','Kabátos ajtó, bal','kabat',70,120,44,218,true,100);ajto('k2','Kabátos ajtó, jobb','kabat',120,170,44,218,false,100);rajzra('S','Kabát, pulóver – rúd 205-ön',70,170,44,218,'ajto',{ajto:2,rud:205});
 // felső, ritkán használt sor
 [[0,35,1],[35,70,0],[70,120,1],[120,170,0]].forEach((q,i)=>ajto('f'+i,'Felső szekrény, '+(i+1)+'. ajtó','felso',q[0],q[1],218,261.6,!!q[2],222));
 T.b('#b9a88c',752,8,218.4,788,62,246);T.b('#8fa3ab',752,78,218.4,788,112,240);rajzra('S','Szezonális',0,70,218,262,'felso',{ajto:2});rajzra('S','Szezonális',70,170,218,262,'felso',{ajto:2});
 all('szekreny','a szekrény',[M0+4,0,0,X1,170,8]);

 // szemközti fal: ülőke + cipősszekrény egyben (y 187–223)
 const Y=187,Yf=222.6,u0=632,u1=690;
 T.b(FA,u0,Y,0,u0+3.6,Yf,42.4);T.b(FA,u0,Y,42.4,u1,Yf,46);T.b(PARNA,u0+1.5,Y+.5,46,u1-1,Yf-1,50);all('pad','az ülőke',[u0,Y,0,u1,223,50]);
 if(b.eteto==='pad'){T.b('#a7b0a4',u0+6,Y+1,0,u1-3,Y+26,.7);tal(650,Y+13,.7,'#7d8f7c','#a9cfe0');tal(672,Y+13,.7,'#7d8f7c','#8a5a3c')}
 else{T.b(FA,u0+3.6,Y+1,17,u1,Yf,19);cipoY(T,648,Y+16,0,Q[1]);cipoY(T,674,Y+16,0,Q[7]);cipoY(T,648,Y+16,19,Q[0]);cipoY(T,674,Y+16,19,Q[6])}
 const s0=u1,s1=740.8,ZT=80;T.b(FA,s0,Y,0,s0+1.8,Yf,ZT-2);T.b(FA,s1-1.8,Y,0,s1,Yf,ZT-2);T.b(FA,s0,Y-.4,ZT-2,s1,Yf,ZT);T.b(BELSO,s0+1.8,Yf-1,6,s1-1.8,Yf,ZT-2);T.b(SOTET,s0+1.8,Y+5,0,s1-1.8,Yf-1,6);all('cipos','a cipősszekrény',[s0,Y+2.2,0,s1,223,ZT]);
 [[6.4,41.6],[42,77.6]].forEach((z,i)=>{const r=uj('b'+i,(i?'Felső':'Alsó')+' billenős cipőtartó','cipos',{ido:.8}),K=test(r,t=>rx(Y+1,z[0]+1,38*sima(t)),[[s0+2.2,Y,z[0],s1-2.2,Y+2,z[1]]]);
  K.b(FRONT,s0+2,Y,z[0],s1-2,Y+2,z[1]);K.b(FOGO,s0+18,Y-2,z[1]-5,s1-18,Y,z[1]-3.8);K.b('#d9d2c6',s0+3,Y+2,z[0]+1,s1-3,Y+13,z[0]+2);K.b('#d9d2c6',s0+3,Y+12,z[0]+2,s1-3,Y+13,z[0]+22);for(let j=0;j<2;j++)for(const e of [-1,1])K.b(Q[(i*2+j*5+2)%8],s0+14+j*23+e*4.6-3.6,Y+3,z[0]+2,s0+14+j*23+e*4.6+3.6,Y+11,z[0]+27)});
 rajzra('F','Ülőke, alatta '+(b.eteto==='pad'?'víz, kaja':'cipő'),u0,u1,0,50,'pad');rajzra('F','Cipősszekrény',s0,s1,0,ZT,'fiok',{fiok:2});
 // tükör: fölötte és előtte nincs fogas
 T.b(FOGO,637,221.6,66,683,223,194);T.b('#c9d6da',638.2,221.2,67.2,681.8,221.7,192.8);rajzra('F','Tükör',637,683,66,194,'tukor');
 // L alakú fogas a sarokban
 const f0=692,z0=92,z1=196,fc=A.stilus(FA).c||'#b98a5a',sf='#'+[1,3,5].map(i=>Math.round(parseInt(fc.slice(i,i+2),16)*.6).toString(16).padStart(2,'0')).join('');T.b(sf,f0,222,z0,740.8,223,z1);T.b(sf,739.8,171.5,z0,740.8,222,z1);for(let x=f0+1.5;x<738;x+=4)T.b(fc,x,220.4,z0,x+2.2,222,z1);for(let y=173;y<219;y+=4)T.b(fc,738.2,y,z0,739.8,y+2.2,z1);
 T.b(FA,f0,199,z1,740.8,223,z1+2.4);T.b(FA,718,171.5,z1,740.8,199,z1+2.4);T.b('#cdbf9f',724,176,z1+2.4,738,194,z1+15);T.c('#7d8f7c',707,212,z1+2.4,9,9);
 for(const x of [698,710,722])T.b(FOGO,x-.8,212.4,174,x+.8,220.4,175.6);for(const y of [178,190,202])T.b(FOGO,730.2,y-.8,174,738.2,y+.8,175.6);
 const kabX=(x,c,h)=>{T.b(c,x-17,208,170-h,x+17,217,166);T.b(c,x-11,209,166,x+11,216,171);T.b(c,x-21,209,120,x-16,216,162);T.b(c,x+16,209,120,x+21,216,162)},kabY=(y,c,h)=>{T.b(c,726,y-15,170-h,735,y+15,166);T.b(c,727,y-9,166,734,y+9,171)};
 kabX(711,'#c4552f',66);kabY(190,'#2f4b66',76);
 rajzra('F','Fogas, 3 akasztó',f0,741,92,196,'fogas');rajzra('F','Kalappolc',f0,741,196,199,'fogas');rajzra('S','Fogas, 3 akasztó',171,223,92,196,'fogas');
 all('ruhafogas','a fogason lógó ruha',[726,175,95,736,205,171]);

 alap2=[[X0,0,56,70,'Alom · táska · pulóver','#dfeee4'],[X0,70,56,100,'Kabátok · cipő','#f3e8d6'],[u0,Y,u1-u0,36,'Ülőke','#e3c49c'],[s0,Y,51,36,'Cipős','#e3c49c']].map(q=>({r:q.slice(0,4),n:q[4],c:q[5]}));
 if(fk)alap2.push({r:[X0,fk[0],34,40],n:'víz, kaja',c:'#cfe6ee',kis:1});
 for(const k in cel)if(!reszek.has(k)){delete cel[k];delete most[k]}}

/* ---------- Ütközés és mozgás ---------- */
function pontok(b){const o=[],n=[0,1,2].map(i=>Math.max(1,Math.min(7,Math.ceil((b[i+3]-b[i])/9)))),r=.7,k=(i,j)=>{const a=b[i]+r,c=b[i+3]-r;return c<=a?(b[i]+b[i+3])/2:a+(c-a)*j/n[i]};
 for(let i=0;i<=n[0];i++)for(let j=0;j<=n[1];j++)for(let l=0;l<=n[2];l++){if(i&&i<n[0]&&j&&j<n[1]&&l&&l<n[2])continue;o.push([k(0,i),k(1,j),k(2,l)])}return o}
const benne=(p,b,r)=>p[0]>b[0]+r&&p[0]<b[3]-r&&p[1]>b[1]+r&&p[1]<b[4]-r&&p[2]>b[2]+r&&p[2]<b[5]-r;
function utkozik(res,t){for(const V of res.testek){const M=V.M(t);for(const b of V.bx)for(const p0 of (b.P||(b.P=pontok(b)))){const p=pont(M,p0);
  for(const s of tomb)if(s.mod!==res.mod&&benne(p,s.b,.5))return s.nev;
  if(p[1]<-.6)return 'a fal';if(A.ajtoNyitva()&&p[0]<668&&p[1]<99&&p[2]<205)return 'a kinyitott bejárati ajtó';
  for(const [k,m] of reszek){if(m.mod===res.mod)continue;for(const W of m.testek){const l=pont(inv(W.M(most[k])),p);for(const w of W.bx)if(benne(l,w,.4))return m.nev.toLowerCase()}}}}
 return ''}
function kapcsol(key,be){const r=reszek.get(key);if(!r)return;const n=be===undefined?(cel[key]>.5?0:1):be;cel[key]=n;if(n&&r.szulo&&cel[r.szulo]<.5)kapcsol(r.szulo,1);if(!n)r.gyerek.forEach(k=>kapcsol(k,0));uz='';A.kerj()}
function lep(dt){let m=false;for(const [k,r] of reszek){if(most[k]===cel[k])continue;
  if(cel[k]>most[k]&&r.szulo&&most[r.szulo]<.97){if(cel[r.szulo]<.5){cel[k]=most[k];continue}m=true;continue}
  if(cel[k]<most[k]&&r.gyerek.some(g=>most[g]>.02)){m=true;continue}
  const d=dt/r.ido,u=cel[k]>most[k]?Math.min(cel[k],most[k]+d):Math.max(cel[k],most[k]-d),mi=utkozik(r,u);
  if(mi&&!utkozik(r,most[k])){uz=r.nev+': itt elakad, útban van '+(/^az? /.test(mi)?mi:'ez: '+mi)+'.';cel[k]=most[k];sor=[];A.panel(true);m=true;continue}
  most[k]=u;m=true}
 if(!m&&sor.length){sor.shift()();m=true}return m}
const matrix=h=>h.test?glM(h.test.M(most[h.nyit])):null;
const vissza=h=>{const g=h.test.M(most[h.nyit]);return {m:g,i:inv(g)}};
function akad(x,y){for(const s of tomb)if(s.b[2]<140&&s.b[5]>25&&s.mod!=='ruhafogas'&&x>s.b[0]&&x<s.b[3]&&y>s.b[1]&&y<s.b[4])return true;
 for(const [k,r] of reszek)for(const V of r.testek){const I=inv(V.M(most[k]));for(const b of V.bx)for(const z of [20,60,100])if(benne(pont(I,[x,y,z]),b,0))return true}return false}
const dolga=()=>{if(sor.length)return true;for(const k of reszek.keys())if(most[k]!==cel[k])return true;return false};

/* ---------- Kezelőpanel ---------- */
const NEZ={be:[560,108,88,-9,'Szekrény'],alom:[628,150,48,-30,'Macskarész',140],szem:[655,60,172,-12,'Ülőke, tükör, fogas'],kaja:[665,150,95,-40,'Etető',120],folyoso:[587,330,18,-8,'A folyosóról']};
const odaall=k=>{let n=NEZ[k];if(k==='kaja'&&beall().eteto==='pad')n=[655,110,178,-35,'',120];A.kamera(n[0],n[1],n[2],n[3],n[5])};
let szr=FRONT;const SZR=Object.keys(ANYAG).map(k=>[k,ANYAG[k]]).concat([['falak','Falak'],['padlo-4','Padló'],['plafon-4','Mennyezet']]);
const FAK=[['Nyír','#e0c9a0'],['Bükk','#d3a878'],['Tölgy','#c79a68'],['Meleg tölgy','#b98a5a'],['Füstölt tölgy','#94704c'],['Dió','#6f4b32'],['Wenge','#3f2c22']];
const szrK=()=>szr==='falak'?[0,1,2,3].map(i=>'fal-4-'+i).concat([1,2,3].map(i=>'fal-5-'+i)):szr==='padlo-4'?['padlo-4','padlo-5']:[szr];
const kijelol=k=>{if(ANYAG[k])szr=k};
function szinek(){const d=A.stilus(szrK()[0]),s=(t,c)=>'<button data-k="fest" data-kv="'+t+c[1]+'" class="'+(d.c===c[1]&&(t==='fa')===(d.t==='fa')?'on':'')+'" style="background:'+c[1]+'" title="'+c[0]+'" aria-label="'+(t==='fa'?'Fa: ':'')+c[0]+'"></button>';
 return '<div class="pal">'+A.PAL().map(c=>s('sz',c)).join('')+'</div><p class="small">Famintás:</p><div class="pal">'+FAK.map(c=>s('fa',c)).join('')+'</div><button data-k="szin">Egyéni szín, csempe, saját kép…</button>'}
function fest(v){const fa=v.slice(0,2)==='fa',c=v.slice(2);A.mentTobb(szrK().map(k=>{const r=A.stilus(k),d=fa?{t:'fa',c,w:15,h:120}:r.t==='lap'?Object.assign({},r,{c}):{t:'szin',c};if(r.ah)d.ah=r.ah;return ['feluletek',A.docId(k),{plan:A.plan(),key:k,def:d}]}))}
function panelHtml(){const b=beall(),e=A.esc,ny=[...reszek.keys()].filter(k=>most[k]>.5).length,g=(k,v,n,on)=>'<button data-k="'+k+'" data-kv="'+v+'" class="'+(on?'on':'')+'">'+n+'</button>';
 return (uz?'<p class="uz">'+e(uz)+'</p>':'')+'<p class="small">Koppints egy ajtóra vagy fiókra, és kinyílik. Ha valami útban van, megáll, és ideírom, mi az.</p>'
 +'<div class="seg">'+g('mind','','Mindent kinyit')+g('csuk','','Mindent becsuk'+(ny?' ('+ny+')':''))+'</div>'
 +'<b>Nézőpont</b><div class="seg">'+Object.keys(NEZ).map(k=>g('nez',k,NEZ[k][4])).join('')+'</div>'
 +'<b>Alomfiók</b><p class="small">Csak homloklapja van, oldalfala nincs. Teljesen kihúzva a tartály oldalra kivehető. A tálcának kb. 62 cm széles, 48 cm mély és 50 cm magas hely jut.</p>'+g('mutat','alom','Mutasd az alomtisztítást')
 +'<br><br><b>Hol egyen és igyon a macska?</b><div class="seg w">'+Object.keys(ETETO).map(k=>g('eteto',k,ETETO[k].n,b.eteto===k)).join('')+'</div><p class="small">'+e(ETETO[b.eteto].le)+'</p>'
 +'<b>Színek</b><div class="seg">'+SZR.map(k=>g('szr',k[0],k[1],szr===k[0])).join('')+'</div>'+szinek()
 +'<br><br>'+g('rajz','','Méretrajz')}
const csukd=()=>{sor=[];for(const k of reszek.keys())cel[k]=0};
function kattint(s){const v=s.kv;uz='';switch(s.k){
 case 'mind':csukd();for(const k of reszek.keys())if(!/^(alom|tart|cf\d|mfiok|b\d)$/.test(k))cel[k]=1;break;
 case 'csuk':csukd();break;case 'nez':odaall(v);break;
 case 'eteto':sor=[];A.ment('feluletek',A.docId(NEVEK.kul),{plan:A.plan(),key:NEVEK.kul,def:Object.assign(beall(),{eteto:v})});odaall('kaja');break;
 case 'mutat':csukd();odaall('alom');sor=[()=>kapcsol('alom',1),()=>kapcsol('tart',1)];break;
 case 'szr':szr=v;break;case 'fest':fest(v);break;case 'szin':A.valaszt(szrK()[0],'Előszoba – '+SZR.find(q=>q[0]===szr)[1].toLowerCase(),szr==='falak');return;
 case 'rajz':A.rajzlap('Előszoba – méretrajz',rajzHtml());return}
 A.kerj();A.panel(true)}

/* ---------- Felülnézet és méretrajz ugyanebből a modellből ---------- */
const SZIN={macska:'#cfe6ee',fiok:'#e3d6c0',ajto:'#f3ecdf',felso:'#f6f2ea',pad:'#e3c49c',tukor:'#e4edf0',fogas:'#d9bd94'};
const sz1=v=>String(Math.round(v*10)/10).replace('.',',');
const felirat=(x,y,w,h,n)=>{let l=[n];if(n.length*3.4>w&&n.includes(' ')){const s=n.split(' '),k=Math.ceil(s.length/2);l=[s.slice(0,k).join(' '),s.slice(k).join(' ')]}const f=Math.min(8,h/(l.length*1.25),w/Math.max.apply(0,l.map(q=>q.length))*1.75);if(f<2.5)return '';return l.map((q,i)=>'<text x="'+x+'" y="'+(y+f*(.35+i*1.15-(l.length-1)*.57))+'" font-size="'+f+'" font-weight="600">'+q+'</text>').join('')};
function meret(cs,p,fg){cs=[...new Set(cs.map(v=>Math.round(v*10)/10))].sort((a,b)=>a-b);let o='';cs.forEach((c,i)=>{o+=fg?'<path d="M'+(p-2)+' '+(c+2)+'l4 -4"/>':'<path d="M'+(c-2)+' '+(p+2)+'l4 -4"/>';if(!i)return;const q=cs[i-1],k=(c+q)/2,s=sz1(c-q);o+=fg?'<path d="M'+p+' '+q+'V'+c+'"/>'+(c-q>9?'<text transform="translate('+(p-3)+' '+k+') rotate(-90)">'+s+'</text>':''):'<path d="M'+q+' '+p+'H'+c+'"/>'+(c-q>7?'<text x="'+k+'" y="'+(p-2.5)+'">'+s+'</text>':'')});return '<g class="mr">'+o+'</g>'}
function falNezet(f){const L=f==='S'?223:114,b=f==='S'?0:627,X=s=>f==='S'?s:741-s,l=lapok.filter(q=>q.fal===f);let o='<rect width="'+L+'" height="'+H+'" class="fl"/>';
 for(const q of l){const x=Math.min(X(q.s0),X(q.s1)),w=q.s1-q.s0,y=H-q.z1,h=q.z1-q.z0;o+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+SZIN[q.f]+'" class="el"/>';if(q.ajto)o+='<path class="vk" d="M'+(x+w/2)+' '+y+'v'+h+'"/>';if(q.fiok)o+='<path class="vk" d="M'+x+' '+(y+h/2)+'h'+w+'"/>';if(q.polc)q.polc.forEach(z=>{o+='<path class="vk" stroke-dasharray="3 2" d="M'+x+' '+(H-z)+'h'+w+'"/>'});if(q.rud)o+='<path class="vk" stroke-dasharray="3 2" d="M'+x+' '+(H-q.rud)+'h'+w+'"/>';if(q.lyuk)o+='<rect class="vk" x="'+q.lyuk[0]+'" y="'+(H-q.lyuk[3])+'" width="'+(q.lyuk[1]-q.lyuk[0])+'" height="'+(q.lyuk[3]-q.lyuk[2])+'"/>';
  o+=felirat(q.lyuk?20:x+w/2,y+h/2,q.lyuk?38:w-3,h,q.n)}
 const al=[0,L].concat(...l.filter(q=>q.z0<=10).map(q=>[X(q.s0),X(q.s1)])),fg=[0,H].concat(...l.map(q=>[H-q.z0,H-q.z1]).filter(q=>q[0]!==H-196));
 return '<figure'+(f==='S'?' class="nagy"':'')+'><figcaption>'+(f==='S'?'Szekrény és a mellette lévő fal':'Az ajtóval szembeni fal')+' <span>'+L+' × '+H+' cm</span></figcaption><svg style="max-height:560px" viewBox="-24 -8 '+(L+34)+' '+(H+34)+'">'+o+meret(al,H+12)+meret(fg,-9,true)+'<text x="0" y="'+(H+22)+'" font-size="6" text-anchor="start">← '+(f==='S'?'bejárat':'szekrény')+'</text><text x="'+L+'" y="'+(H+22)+'" font-size="6" text-anchor="end">'+(f==='S'?'fürdő fala':'folyosó')+' →</text></svg></figure>'}
function felulnezet(){let o='';for(const q of alap2){const r=q.r,all=r[3]>r[2]*1.2,k=[r[0]+r[2]/2,r[1]+r[3]/2];o+='<rect x="'+r[0]+'" y="'+r[1]+'" width="'+r[2]+'" height="'+r[3]+'" fill="'+q.c+'" class="el"/>'+(all?'<g transform="rotate(-90 '+k[0]+' '+k[1]+')">'+felirat(q.kis?k[0]:k[0],k[1]+(q.kis||q.n[0]!=='K'?0:19),r[3]-4,20,q.n)+'</g>':felirat(k[0],k[1],r[2]-4,20,q.n))}
 return o+'<rect x="691" y="1" width="50" height="68" class="vk" stroke-dasharray="4 3"/>'+felirat(716,35,46,24,'alomfiók kihúzva')+'<path d="M692 222H740V172" fill="none" stroke="#8a6b3c" stroke-width="3"/>'}
function rajzHtml(){return '<div class="rs">'+falNezet('S')+falNezet('F')+'<figure><figcaption>Felülnézet <span>195 × 223 cm</span></figcaption><svg viewBox="530 -34 292 284"><path d="M546 0H566M666 0H741M546 223V93M546 7V0M627 223H741" stroke="#262a30" stroke-width="3" fill="none"/><path d="M666 0V100A100 100 0 0 1 566 0" class="vk" stroke-dasharray="4 3"/>'+felulnezet()+'<g transform="translate(546 0)">'+meret([0,20,120,195,251],-14)+'</g><g transform="translate(818 0)">'+meret([0,70,170,223],0,true)+'</g>'+meret([627,632,690,741],238)+'</svg></figure></div><p class="small">Szekrény: 170 cm széles, 56 cm mély, 262 cm magas. Tervezési ábra, nem gyártási rajz; rendelés előtt mérjetek újra.</p>'}
return {aktiv,dolga,kijelol,alap:k=>ALAP[k]||(/^fal-[45]-\d$/.test(k)?FALSZ:undefined),epit,lep,matrix,vissza,akad,kapcsol,panelHtml,kattint,odaall,felulnezet,tomor:()=>alap2.filter(q=>!q.kis).map(q=>({r:q.r,n:q.n})),rejtve:()=>false,_proba:{cel,most,reszek:()=>reszek,tomb:()=>tomb,utkozik,rajzHtml,beall,ETETO}};
};
