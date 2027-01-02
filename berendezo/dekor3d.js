/* Dekoráció fül: dekor darabok rajza, két kész összeállítás helyiségenként, alapbútorok. A lakas3d.js hívja: window.DEKOR3D(api).
   Minden darab rendes items-elem: snap {kind:'dekor', dt:<fajta>, v:<változat>, allo:1 ha a padlón áll}; a kész összeállításé dek:'t1' | 't2', az egyenként betetté dek:'e'.
   A helyeket a mindenkori bútorokhoz keresi (falon, bútor tetején, sarokban), nem rögzített koordinátákkal. ES2017. */
window.DEKOR3D=function(A){
'use strict';
const B=A.B,mix=(...a)=>Object.assign({},...a),PI=Math.PI,hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),Z3=[0,0,1];
const LEV=['#4f7f35','#5f9440','#3f6e2c','#76a850'],REZ='#b08d4f',CSEREP='#e9e3d8';

/* ---------- Fajták: név, szélesség, mélység, magasság, hol a helye ---------- */
// hol: padlo | fal (z = alja) | lap (bútor tetején) | kanape | agy | takaro | ablak | szonyeg
const DB={
 noveny:{n:'Nagy növény',w:46,d:46,h:160,hol:'padlo',allo:1,c:'#e9e3d8',vn:['Fikusz','Anyósnyelv']},
 novenyk:{n:'Kis növény',w:22,d:22,h:32,hol:'lap',c:'#e9e3d8'},
 futo:{n:'Futónövény',w:30,d:24,h:26,hol:'lap',c:'#e9e3d8'},
 vaza:{n:'Váza ágakkal',w:22,d:22,h:58,hol:'lap',c:'#b8674a'},
 gyertya:{n:'Gyertyák tálcán',w:30,d:15,h:20,hol:'lap',c:'#efe6d6'},
 konyv:{n:'Könyvek, tálka',w:27,d:20,h:14,hol:'lap',c:'#a98663'},
 alampa:{n:'Asztali lámpa',w:22,d:22,h:42,hol:'lap',c:'#f1e6cf'},
 tal:{n:'Gyümölcstál',w:28,d:28,h:15,hol:'lap',c:'#c2a27a'},
 fuszer:{n:'Fűszernövények',w:42,d:14,h:26,hol:'lap',c:'#b98a5a'},
 kep:{n:'Kép',w:50,d:3,h:70,z:115,hol:'fal',c:'#b98a5a',vn:['Növényes kép','Íves kép','Tájkép']},
 kep3:{n:'Három kép egymás mellett',w:128,d:3,h:52,z:125,hol:'fal',c:'#b98a5a'},
 tukor:{n:'Kerek tükör',w:70,d:4,h:70,z:115,hol:'fal',c:'#b08d4f'},
 ora:{n:'Falióra',w:34,d:4,h:34,z:165,hol:'fal',c:'#2b2b2b'},
 koszoru:{n:'Zöld koszorú',w:40,d:7,h:40,z:140,hol:'fal',c:'#5f7a4c'},
 polcka:{n:'Kis fali polc növénnyel',w:45,d:14,h:40,z:135,hol:'fal',c:'#b98a5a'},
 torolkozo:{n:'Törölközők rúdon',w:50,d:9,h:62,z:80,hol:'fal',c:'#a3b19b'},
 allolampa:{n:'Állólámpa',w:38,d:38,h:155,hol:'padlo',allo:1,c:'#f1e6cf'},
 kosar:{n:'Fonott kosár pléddel',w:42,d:42,h:46,hol:'padlo',allo:1,c:'#c49a6c'},
 parna:{n:'Díszpárna',w:42,d:15,h:38,hol:'kanape',c:'#a3b19b'},
 pled:{n:'Takaró az ágyra',w:146,d:52,h:2,hol:'takaro',c:'#a3b19b'},
 fuggony:{n:'Függöny',w:220,d:9,h:172,z:82,hol:'ablak',c:'#efe6d6'},
 szonyeg:{n:'Szőnyeg',w:160,d:110,h:1.2,hol:'szonyeg',c:'#efe6d6'}};

/* ---------- Rajz ---------- */
function rajzol(h,it,c,q){
 if(c.kind==='chair'){szek(c,q);return true}
 if(c.kind!=='dekor')return false;
 const S=q.S,so=q.so,w=c.w,d=c.d,m=q.m,F=d/2,a=(it.r||0)*PI/180,co=Math.cos(a),si=Math.sin(a),zf=q.zf,bx=q.bx;
 const P=(u,v,z)=>[it.x+u*co-v*si,it.y+u*si+v*co,zf+z],N=(u,v,z)=>{const l=Math.hypot(u,v,z)||1;return [(u*co-v*si)/l,(u*si+v*co)/l,z/l]};
 let s=97+(c.v||0)*31;const r=()=>{s=(s*1103+12345)%65521;return s/65521};
 const poli=(pt,n,sz)=>{const k=hx(sz),t=pt.map(p=>A.V(h,P(p[0],p[1],p[2]),N(n[0],n[1],n[2]),0,0,k));for(let i=1;i<t.length-1;i++)A.haromszog(h,t[0],t[i],t[i+1])};
 const forg=(u,v,pr,sz,n)=>{n=n||14;const k=hx(sz),T=pr.map((p,i)=>{const e=pr[Math.max(0,i-1)],f=pr[Math.min(pr.length-1,i+1)],nr=f[1]-e[1],nz=e[0]-f[0];return Array.from({length:n+1},(_,j)=>{const t=j/n*2*PI;return A.V(h,P(u+Math.cos(t)*p[0],v+Math.sin(t)*p[0],p[1]),N(Math.cos(t)*nr,Math.sin(t)*nr,nz||1e-6),0,0,k)})});
  for(let i=0;i<T.length-1;i++)for(let j=0;j<n;j++){if(pr[i][0]>.01)A.haromszog(h,T[i][j],T[i][j+1],T[i+1][j+1]);if(pr[i+1][0]>.01)A.haromszog(h,T[i][j],T[i+1][j+1],T[i+1][j])}};
 // levél: rombusz, mindkét oldala látszik
 const level=(u,v,z,ir,em,l,sl,sz)=>{const cu=Math.cos(ir)*Math.cos(em),cv=Math.sin(ir)*Math.cos(em),cz=Math.sin(em),pu=-Math.sin(ir),pv=Math.cos(ir),p=[[u,v,z],[u+cu*l*.5+pu*sl/2,v+cv*l*.5+pv*sl/2,z+cz*l*.5+.4],[u+cu*l,v+cv*l,z+cz*l],[u+cu*l*.5-pu*sl/2,v+cv*l*.5-pv*sl/2,z+cz*l*.5+.4]],n=[-Math.cos(ir)*Math.sin(em),-Math.sin(ir)*Math.sin(em),Math.cos(em)+.01];poli(p,n,sz);poli(p,n.map(x=>-x),A.arnyH(sz,.82))};
 const lz=()=>LEV[Math.floor(r()*4)];
 const cserep=(u,v,z,R,mg,sz)=>{forg(u,v,[[R*.74,z],[R,z+mg],[R*.86,z+mg],[R*.84,z+mg-1.5],[0,z+mg-1.5]],sz);forg(u,v,[[R*.84,z+mg-1.4],[0,z+mg-1.3]],'#5a4634')};
 const bokor=(u,v,z,R,mg,n,l)=>{for(let i=0;i<n;i++){const t=r()*6.283,k=Math.sqrt(r()),x=R*k*.55;level(u+Math.cos(t)*x,v+Math.sin(t)*x,z+r()*mg,t+r()-.5,.9-k*.9+r()*.3,l*(.75+r()*.5),l*.55,lz())}};
 const kor=(u,z,R,v,sz,n)=>{n=n||28;poli(Array.from({length:n},(_,i)=>[u+Math.cos(i/n*2*PI)*R,v,z+Math.sin(i/n*2*PI)*R]),[0,1,0],sz)};
 const gyuru=(u,z,R1,R2,v0,v1,sz)=>{const n=28;for(let i=0;i<n;i++){const t=i/n*2*PI,e=(i+1)/n*2*PI,p=(R,x,v)=>[u+Math.cos(x)*R,v,z+Math.sin(x)*R];poli([p(R1,t,v1),p(R2,t,v1),p(R2,e,v1),p(R1,e,v1)],[0,1,0],sz);poli([p(R2,t,v0),p(R2,t,v1),p(R2,e,v1),p(R2,e,v0)],[Math.cos(t),0,Math.sin(t)],sz)}};
 // bekeretezett kép: u = közepe, b = alja, kw × kh, motívum
 const kepe=(u,b,kw,kh,mot)=>{const k=2,v0=-F,V1=F,x0=u-kw/2,x1=u+kw/2;bx(u,0,b,kw,d,kh,S);const v=V1+.06,pp=Math.min(kw,kh)*.12,ax=x0+k+pp,bxx=x1-k-pp,az=b+k+pp,bz=b+kh-k-pp,W=bxx-ax,HH=bz-az,tg=(a0,a1,c0,c1,vv,sz)=>poli([[a0,vv,c0],[a1,vv,c0],[a1,vv,c1],[a0,vv,c1]],[0,1,0],sz);
  tg(x0+k,x1-k,b+k,b+kh-k,v,'#faf8f3');tg(ax,bxx,az,bz,v+.05,mot===1?'#efe2d0':mot===2?'#dfe6e6':'#f3eee2');const e=v+.1;
  if(mot===0){poli([[u-.5,e,az+HH*.06],[u+.5,e,az+HH*.06],[u+.3,e,bz-HH*.1],[u-.3,e,bz-HH*.1]],[0,1,0],'#4d6b3c');for(let i=0;i<6;i++)for(const o of [-1,1]){const z=az+HH*(.16+i*.12),l=W*(.4-i*.035);poli([[u,e+.04,z],[u+o*l*.5,e+.04,z+HH*.035],[u+o*l,e+.04,z+HH*.13],[u+o*l*.42,e+.04,z+HH*.105]],[0,1,0],LEV[(i+(o>0?1:0))%4])}}
  else if(mot===1){const iv=(R,sz,vv)=>{const t=[];for(let i=0;i<=16;i++)t.push([u+Math.cos(i/16*PI)*R,vv,az+HH*.42+Math.sin(i/16*PI)*R]);t.push([u-R,vv,az+HH*.08],[u+R,vv,az+HH*.08]);poli(t,[0,1,0],sz)};iv(W*.42,'#b8674a',e);iv(W*.31,'#efe2d0',e+.05);iv(W*.24,'#c8982f',e+.1);iv(W*.13,'#2f4b66',e+.15);kor(u+W*.24,bz-HH*.12,Math.min(W*.11,HH*.1),e+.05,'#2b2b2b',18)}
  else{kor(u+W*.16,az+HH*.72,Math.min(W,HH)*.13,e,'#d9a441',20);[['#9fb3b5',.56,.1],['#6d8790',.42,.13],['#3f5a66',.26,.1],['#243642',.13,.06]].forEach((g,i)=>{const t=[[ax,e+.05*(i+1),az]];for(let j=0;j<=10;j++)t.push([ax+W*j/10,e+.05*(i+1),az+HH*(g[1]+g[2]*Math.sin(j*.7+i*2.1))]);t.push([bxx,e+.05*(i+1),az]);for(let j=1;j<t.length-2;j++){const p=t[j],o=t[j+1];poli([[p[0],p[1],az],[o[0],o[1],az],o,p],[0,1,0],g[0])}})}};
 const parna=(pw,ph,pd,sz)=>{const n=8,k=hx(sz);for(const o of [1,-1]){const g=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=i/n*2-1,y=j/n*2-1,v=Math.pow(Math.max(0,(1-x*x*x*x)*(1-y*y*y*y)),.55)*pd/2,u=x*pw/2*(1-.07*(1-y*y)),z=ph/2+y*ph/2*(1-.07*(1-x*x));g.push(A.V(h,P(u,o*v-z/ph*5+2.5,z),N(x*x*x*.8,o,y*y*y*.8+.12),0,0,k))}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const t=j*(n+1)+i;A.haromszog(h,g[t],g[t+1],g[t+n+2]);A.haromszog(h,g[t],g[t+n+2],g[t+n+1])}}};
 switch(c.dt){
 case 'noveny':cserep(0,0,0,w*.36,m*.2,S);if(c.v===1){for(let i=0;i<17;i++){const t=r()*6.283,x=r()*w*.2,l=m*(.42+r()*.38),e=r()*6.283,k=i%2?'#4d7a45':'#3a6138';for(const o of [0,1]){const n=[Math.cos(e),Math.sin(e),0],p=[-Math.sin(e),Math.cos(e)],u=Math.cos(t)*x,v=Math.sin(t)*x,du=Math.cos(t)*l*.13,dv=Math.sin(t)*l*.13;poli([[u-p[0]*2.6,v-p[1]*2.6,m*.19],[u+p[0]*2.6,v+p[1]*2.6,m*.19],[u+du*.6+p[0]*3.4,v+dv*.6+p[1]*3.4,m*.19+l*.6],[u+du,v+dv,m*.19+l],[u+du*.6-p[0]*3.4,v+dv*.6-p[1]*3.4,m*.19+l*.6]],o?n.map(y=>-y):n,k)}}}
  else{forg(0,0,[[1.9,m*.18],[1.5,m*.6],[.8,m*.9]],'#7a5f43',8);for(let i=0;i<120;i++){const z=m*(.4+r()*.52),t=r()*6.283,x=w*.34*Math.sin(Math.min(1,(z/m-.33)/.62)*PI*.86)*(.35+r()*.75);level(Math.cos(t)*x*.6,Math.sin(t)*x*.6,z,t,-.25+r()*.9,11+r()*6,7.5,lz())}}return true;
 case 'novenyk':cserep(0,0,0,w*.34,m*.34,S);bokor(0,0,m*.33,w*.5,m*.3,46,w*.34);return true;
 case 'futo':cserep(0,-1,0,7.5,11,S);bokor(0,-1,11,15,6,44,7.5);for(let k=0;k<5;k++){const u=-w*.36+k*w*.18,l=Math.min(14+r()*24,(c.z||0)+5);for(let z=0;z<l;z+=2.6)level(u+(r()-.5)*3,F+1+(r()-.5)*2,9-z,r()*6.283,-.7+r()*.5,5,3.6,lz())}return true;
 case 'vaza':forg(0,0,[[w*.2,0],[w*.38,m*.1],[w*.4,m*.2],[w*.2,m*.34],[w*.16,m*.4],[w*.2,m*.43],[w*.14,m*.42],[0,m*.36]],S);for(let i=0;i<7;i++){const t=i*.9+r(),l=m*(.42+r()*.2),x=w*.5*(.5+r()*.6),n=7;for(let j=0;j<n;j++){const k=j/n,u=Math.cos(t)*x*k*k,v=Math.sin(t)*x*k*k,z=m*.4+l*k;forg(u,v,[[.35,z],[.3,z+l/n]],'#7a5f43',4);if(j>1)for(const o of [-1,1])level(u,v,z,t+o*1.1,.55,7,2.8,i%3===2?'#c9b183':lz())}}return true;
 case 'gyertya':bx(0,0,0,w,d,1.4,A.arnyH(REZ,1));[[-9,1,2.9,m-3.2],[0,-2,2.5,m*.62],[8.5,1.5,3.2,m*.42]].forEach(g=>{const u=g[0]*w/30;forg(u,g[1],[[g[2],1.4],[g[2],1.4+g[3]],[0,1.4+g[3]-.3]],S,12);forg(u,g[1],[[.12,1.4+g[3]],[.75,2.6+g[3]],[0,4.4+g[3]]],'#ffc95e',6)});return true;
 case 'konyv':bx(0,0,0,w,d,3,S);bx(.6,0,.4,w-.6,d-.9,2.2,'#f1ece0');bx(-.8,.5,3,w*.92,d*.94,2.8,'#3f4f5c');bx(0,.5,3.4,w*.9,d*.9,2,'#f1ece0');bx(.8,-.3,5.8,w*.8,d*.86,2.4,'#d8c6a5');forg(1,0,[[2.6,8.2],[6.2,11],[6.8,m],[6.1,m],[2.4,9],[0,8.9]],'#efece4');return true;
 case 'alampa':forg(0,0,[[w*.28,0],[w*.28,1.4],[1,2.4],[.9,m*.6]],REZ);forg(0,0,[[w*.5,m*.52],[w*.36,m]],S);forg(0,0,[[w*.35,m-.2],[0,m-.1]],'#fff6df');return true;
 case 'tal':forg(0,0,[[w*.2,0],[w*.36,m*.16],[w*.5,m*.55],[w*.47,m*.56],[w*.32,m*.24],[0,m*.2]],S,18);[[-5,-3,'#c0392f'],[4,-5,'#d9912b'],[6,4,'#7f9d3a'],[-4,5,'#d9912b'],[0,0,'#c0392f',4]].forEach(g=>{const R=w*.145,z=m*.34+(g[3]||0);forg(g[0],g[1],[0,1,2,3,4,5,6].map(i=>[Math.sin(i/6*PI)*R,z+R-Math.cos(i/6*PI)*R]),g[2],10)});return true;
 case 'fuszer':for(const o of [-1,1])bx(0,o*(F-.5),0,w,1,9,S);for(const o of [-1,1])bx(o*(w/2-.5),0,0,1,d,9,S);bx(0,0,0,w-1,d-1,1,so);for(let i=0;i<3;i++){const u=(i-1)*w*.31;cserep(u,0,1,5,9,'#c97c55');bokor(u,0,10,9,m*(.25+i*.07),34,i===1?5:3.8)}return true;
 case 'kep':kepe(0,0,w,m,c.v||0);return true;
 case 'kep3':for(let i=0;i<3;i++)kepe((i-1)*w*.345,0,w*.305,m,[0,1,2][(i+(c.v||0))%3]);return true;
 case 'tukor':{const R=Math.min(w,m)/2;gyuru(0,m/2,R-2.2,R,-F,F,S);kor(0,m/2,R-2,F-1.2,'#c9d8de');const v=F-1.1;poli([[-R*.5,v,m/2-R*.55],[-R*.28,v,m/2-R*.7],[R*.52,v,m/2+R*.5],[R*.32,v,m/2+R*.68]],[0,1,0],'#dfe9ed');return true}
 case 'ora':{const R=Math.min(w,m)/2,z=m/2;gyuru(0,z,R-1.5,R,-F,F,S);kor(0,z,R-1.3,F-.8,'#faf8f3');const mut=(t,l,sl,v)=>{const x=Math.sin(t),y=Math.cos(t);poli([[-y*sl,v,z+x*sl],[y*sl,v,z-x*sl],[x*l+y*sl,v,z+y*l-x*sl],[x*l-y*sl,v,z+y*l+x*sl]],[0,1,0],'#23252a')};for(let i=0;i<12;i++){const t=i*PI/6,x=Math.sin(t),y=Math.cos(t),p=(R1,o)=>[x*R1+y*o,F-.7,z+y*R1-x*o];poli([p(R*.72,-.5),p(R*.72,.5),p(R*.85,.5),p(R*.85,-.5)],[0,1,0],'#23252a')}mut(5.28,R*.5,.9,F-.6);mut(1.05,R*.72,.6,F-.5);return true}
 case 'koszoru':{const R=w*.36,K=A.arnyH(S,1);for(let i=0;i<90;i++){const t=i/90*6.283*1,x=R+(r()-.5)*5,u=Math.cos(t)*x,z=m/2+Math.sin(t)*x,l=7,e=t+1.5+(r()-.5)*1.5,v=-F+1.5+r()*(d-3),p=[[u,v,z],[u+Math.cos(e)*l*.5-Math.sin(e)*1.9,v+1,z+Math.sin(e)*l*.5+Math.cos(e)*1.9],[u+Math.cos(e)*l,v+.6,z+Math.sin(e)*l],[u+Math.cos(e)*l*.5+Math.sin(e)*1.9,v+1,z+Math.sin(e)*l*.5-Math.cos(e)*1.9]];poli(p,[(r()-.5)*.8,1,(r()-.3)*.8],A.arnyH(K,.75+r()*.5))}return true}
 case 'polcka':bx(0,0,0,w,d,2.2,S);for(const o of [-1,1])bx(o*w*.36,-F+1,-7,1.6,2,7,so);cserep(-w*.26,0,2.2,5.6,9,CSEREP);bokor(-w*.26,0,11,12,11,46,7);forg(w*.12,0,[[3,2.2],[3,12],[0,11.8]],'#efe6d6',12);forg(w*.34,0,[[2.6,2.2],[4,8],[2,14],[2.6,18],[1.8,17.8],[0,12]],'#b8674a',12);return true;
 case 'torolkozo':bx(0,F-2,m-2.4,w,1.8,1.8,REZ);for(const o of [-1,1])bx(o*(w/2-1),0,m-2.4,1.8,d-2,1.8,REZ);[[-.25,m-3,S],[.25,m*.72,'#f4f0e7']].forEach(g=>{bx(g[0]*w,F-.6,m-.6-g[1],w*.42,1,g[1],g[2]);bx(g[0]*w,F-3.4,m-.6-g[1]*.8,w*.42,1,g[1]*.8,g[2]);bx(g[0]*w,F-2,m-.7,w*.42,3.8,1,g[2]);bx(g[0]*w,F-.05,m-g[1]+6,w*.42,.3,2.4,A.arnyH(g[2],.82))});return true;
 case 'allolampa':forg(0,0,[[w*.36,0],[w*.36,2],[1.2,3],[1,m*.84]],c.v===1?REZ:'#3a3c40');forg(0,0,[[w*.5,m*.78],[w*.38,m]],S,18);forg(0,0,[[w*.37,m-.2],[0,m-.1]],'#fff6df',18);return true;
 case 'kosar':{const n=9;for(let i=0;i<n;i++){const z=m*.72*i/n,R=w*(.36+.1*Math.sin((i+.5)/n*PI*.8));forg(0,0,[[R-.5,z],[R+.5,z+m*.04],[R-.5,z+m*.08]],i%2?S:A.arnyH(S,.86),18)}forg(0,0,[[w*.38,m*.7],[0,m*.66]],A.arnyH(S,.6),18);forg(-2,1,[[w*.36,m*.66],[w*.34,m*.84],[w*.2,m*.97],[0,m]],'#efe6d6',12);return true}
 case 'parna':parna(w,m,d,S);return true;
 case 'pled':{bx(0,0,0,w+3,d,1.6,S);for(const o of [-1,1])bx(o*(w/2+1.6),0,-27,1.4,d,28,S);for(let i=0;i<4;i++)bx(0,-F+d*(i+.5)/4,1.5,w+3.2,d*.05,.35,A.arnyH(S,i%2?.84:1.14));return true}
 case 'fuggony':{bx(0,-F+3,m-4,w+4,2,2,REZ);const B1=Math.min(w*.2,50),n=7;for(const o of [-1,1])for(let i=0;i<n;i++){const u=o*(w/2-B1*(i+.5)/n);bx(u,-F+3.5+(i%2?1.6:-1.2),0,B1/n+.5,3.4,m-3,A.arnyH(S,i%2?1:.9))}return true}}
 return true}

// hagyományos, háttámlás szék: a háttámla a −d oldalon
function szek(c,q){const bx=q.bx,w=c.w,d=c.d,m=q.m,S=q.S,so=q.so,U=Math.min(46,m*.52),l=3.4;for(const u of [-1,1]){bx(u*(w/2-l/2),d/2-l/2,0,l,l,U-3,so);bx(u*(w/2-l/2),-d/2+l/2,0,l,l,m,so);bx(u*(w/2-l/2),0,U*.36,l*.6,d-l*2,2.4,so)}
 bx(0,0,U-4,w-1,d-1,2.4,so);bx(0,.6,U-1.6,w+.6,d-.4,3.6,S);if(m>U+14){bx(0,-d/2+l/2,m-10,w-l*2,2.2,9.4,S);const k=m-10-U-6,n=Math.max(3,Math.round((w-8)/9));bx(0,-d/2+l/2,U+6,w-l*2,1.8,3,so);for(let i=0;i<n;i++)bx(-w/2+l+(w-l*2)*(i+.5)/n,-d/2+l/2,U+8,2.2,1.4,k,so)}}

/* ---------- Szabad hely keresése ---------- */
const H1=c=>A.butorH(c),szog=n=>((Math.round(Math.atan2(-n[0],n[1])*1800/PI)/10)%360+360)%360;
// a bútor téglalapjai a lakásban: L alaknál kettő
function teglak(it){const c=B.catOf(it),a=(it.r||0)*PI/180,C=Math.cos(a),S=Math.sin(a),L=c.L||c.kind==='ldesk',ad=c.ad||60,aw=c.aw||40,f=it.flip?-1:1,z0=c.z||0,z1=z0+H1(c),l=L?[[-c.w/2,c.w/2,-c.d/2,-c.d/2+ad],[-c.w/2,-c.w/2+aw,-c.d/2+ad,c.d/2]]:[[-c.w/2,c.w/2,-c.d/2,c.d/2]];
 return l.map(q=>{const u=(q[0]+q[1])/2*f,v=(q[2]+q[3])/2,W=(q[1]-q[0])/2,D=(q[3]-q[2])/2,x=it.x+u*C-v*S,y=it.y+u*S+v*C,ew=Math.abs(C)*W+Math.abs(S)*D,eh=Math.abs(S)*W+Math.abs(C)*D;return [x-ew,y-eh,x+ew,y+eh,z0,z1]})}
const FIX={6:[[719,228,797,384,0,63],[666,339,720,384,60,105],[641,338,651,384,55,192],[790,244,797,368,78,184]],7:[[699,408,749,452,0,178]]};
function akadalyok(){const o=[];for(const it of B.S.items.values())if(B.lat(it)&&B.catOf(it).kind!=='rug')o.push(...teglak(it));B.rads.forEach(q=>o.push([q[0],q[1],q[0]+q[2],q[1]+q[3],0,80]));for(const m of A.beepitett())o.push(m);for(const k in FIX)o.push(...FIX[k]);return o}
const utk=(l,x0,y0,x1,y1,z0,z1)=>l.some(b=>x0<b[2]&&x1>b[0]&&y0<b[3]&&y1>b[1]&&z0<b[5]&&z1>b[4]);
const szobai=(r,re)=>{const c=A.csop(r);return [...B.S.items.values()].filter(it=>B.lat(it)&&c.indexOf(A.roomAt(it.x,it.y))>=0&&re.test(B.catOf(it).kind))};
function darab(dt,o){const D=DB[dt],c=mix({name:D.vn&&o.v!==undefined?D.vn[o.v]:D.n,w:D.w,d:D.d,h:D.h,kind:'dekor',cat:'Dekoráció',clr:0,color:o.c||D.c,dt},D.z?{z:D.z}:{},D.allo?{allo:1}:{},o.v?{v:o.v}:{});for(const k of ['w','d','h','z','name'])if(o[k]!==undefined)c[k]=o[k];return c}
const elem=(c,x,y,r,z)=>{const s=mix(c);if(z!==undefined)s.z=Math.round(z*10)/10;if(!s.z)delete s.z;return {plan:A.plan(),cat:'dekor-'+s.dt,x:Math.round(x*10)/10,y:Math.round(y*10)/10,r,snap:s}};
function falHely(r,c,ak,o){const hg=o.hova?szobai(r,o.hova)[0]:null,jo=[],kozel=A.csop(r);for(const q of kozel)for(const e of A.elek(A.ROOMS[q])){if(e.L<c.w+6)continue;for(let s=c.w/2+3;s<=e.L-c.w/2-3;s+=4){const x=e.a[0]+e.u[0]*s,y=e.a[1]+e.u[1]*s;let ok=true;
  for(let t=-c.w/2-3;ok&&t<=c.w/2+3;t+=5){const px=x+e.u[0]*t,py=y+e.u[1]*t,l=A.lyuk(px-e.n[0],py-e.n[1],q);if(l&&l[0]<c.z+c.h+3&&l[1]>c.z-3||c.z<200&&B.inDoor(px+e.n[0]*5,py+e.n[1]*5))ok=false}
  if(!ok)continue;const ew=Math.abs(e.u[0])*(c.w/2+6)+Math.abs(e.n[0])*6,eh=Math.abs(e.u[1])*(c.w/2+6)+Math.abs(e.n[1])*6,cx=x+e.n[0]*6.5,cy=y+e.n[1]*6.5;if(utk(ak,cx-ew,cy-eh,cx+ew,cy+eh,c.z-3,c.z+c.h+3))continue;
  // ha van hozzá bútor (kanapé, ágy), annak a közepéhez minél közelebb; különben a fal közepe felé
  jo.push([hg?Math.hypot(x-hg.x,y-hg.y):Math.abs(s-e.L/2)-e.L*.25,elem(c,x+e.n[0]*(c.d/2+.3),y+e.n[1]*(c.d/2+.3),szog(e.n))])}}
 jo.sort((a,b)=>a[0]-b[0]);return jo.length?jo[0][1]:null}
const PULT={8:[[607,656,795,700,88],[737,543,795,591,95]],4:[[692,190,739,221,80]]};
// milyen messze van a darab a bútor elejétől: a futónövény az elejére kerül, hogy legyen hová lelógnia
const elol=(q,x,y,ex,ey)=>{const a=q[5]*PI/180,nx=-Math.sin(a),ny=Math.cos(a);return Math.abs(nx)>.7?(nx>0?q[2]-x-ex:x-ex-q[0]):(ny>0?q[3]-y-ey:y-ey-q[1])};
function lapHely(r,c,ak,o){const re=o.hova||/^(table|round|drawers|shelf|ldesk|konyvespolc|alacsony|box)$/,l=[],jo=[];szobai(r,re).forEach((it,k)=>{const b=B.catOf(it),t=(b.z||0)+H1(b);if(t>(o.max||135)||t<25||b.dt)return;teglak(it).forEach((q,j)=>l.push([q[0],q[1],q[2],q[3],t,it.r||0,k+j*.5]))});
 const g=A.csop(r)[0];(PULT[g]||[]).forEach((q,k)=>l.push([q[0],q[1],q[2],q[3],q[4],g===8?k?90:180:180,(o.pult?-9:3)+(o.pult===2?-k:k)]));
 for(const q of l){const al=Math.abs(Math.sin(q[5]*PI/180))>.7,ex=(al?c.d:c.w)/2,ey=(al?c.w:c.d)/2,mx=(q[0]+q[2])/2,my=(q[1]+q[3])/2,fx=(o.u===undefined?.55:o.u)*((q[2]-q[0])/2-ex),fy=(o.u===undefined?.55:o.u)*((q[3]-q[1])/2-ey);
  for(let x=q[0]+ex+1;x<=q[2]-ex-.9;x+=3)for(let y=q[1]+ey+1;y<=q[3]-ey-.9;y+=3){if(utk(ak,x-ex,y-ey,x+ex,y+ey,q[4]+.5,q[4]+c.h))continue;jo.push([q[6]*60+Math.abs(Math.abs(x-mx)-fx)+Math.abs(Math.abs(y-my)-fy)*.6+(c.dt==='futo'?elol(q,x,y,ex,ey)*6:0),elem(c,x,y,q[5],q[4])])}}
 jo.sort((a,b)=>a[0]-b[0]);return jo.length?jo[0][1]:null}
function padloHely(r,c,ak,uj){const jo=[];for(const q of A.csop(r)){const E=A.elek(A.ROOMS[q]),p=A.ROOMS[q].p;for(const e of E)for(let s=c.w/2+3;s<=e.L-c.w/2-3;s+=6)for(const t of [3,30]){const x=e.a[0]+e.u[0]*s+e.n[0]*(c.d/2+t),y=e.a[1]+e.u[1]*s+e.n[1]*(c.d/2+t),R=c.w/2;
  if([[-R,-R],[R,-R],[R,R],[-R,R]].some(k=>!B.inPoly(x+k[0],y+k[1],p))||utk(ak,x-R-1,y-R-1,x+R+1,y+R+1,0,c.h))continue;jo.push([Math.min(...p.map(k=>Math.hypot(k[0]-x,k[1]-y)))+t*2,elem(c,x,y,szog(e.n))])}}
 jo.sort((a,b)=>a[0]-b[0]);const M=B.S.items,lista=[...M.entries()].filter(e=>B.lat(e[1])&&e[1].snap&&e[1].snap.dt===undefined),sz=()=>lista.reduce((o,e)=>o+B.gond(e[0]).length,0);let alap=-1,n=0;
 for(const j of jo){if(B.gondok(j[1]).length)continue;if(alap<0)alap=sz();if(++n>12)break;M.set('_dek',j[1]);const k=sz();M.delete('_dek');if(k<=alap)return j[1]}return null}
function parnaHely(r,c,o,uj){const agy=o.agy,b=szobai(r,agy?/^bed$/:/^sofa$/).sort((p,q)=>B.catOf(q).w-B.catOf(p).w)[0];if(!b)return null;const k=B.catOf(b),L=k.L,ad=L?k.ad||90:k.d,t=Math.min(24,ad*.28),kr=L?Math.min(18,k.w*.12):k.kar||Math.min(18,k.w*.15),f=b.flip?-1:1,bal=-k.w/2+(L?t:kr)+c.w/2+2,jb=k.w/2-kr-c.w/2-2,a=(b.r||0)*PI/180,hely=agy?[-.24,.24,0].map(q=>q*k.w):[bal,jb,bal+c.w*.72,jb-c.w*.72,0];
 const v=agy?-k.d/2+62:-k.d/2+t+c.d/2+1,z=(k.z||0)+(agy?H1(k):47),foglalt=[...B.S.items.values()].concat(uj).filter(q=>B.catOf(q).dt==='parna');
 for(const u of hely){const vv=v+(Math.abs(u)<Math.abs(jb)-5&&!agy?4:0),x=b.x+u*f*Math.cos(a)-vv*Math.sin(a),y=b.y+u*f*Math.sin(a)+vv*Math.cos(a);if(!foglalt.some(q=>Math.hypot(q.x-x,q.y-y)<20))return elem(c,x,y,b.r||0,z)}return null}
function keres(r,dt,o,ak,uj){const c=darab(dt,o),hol=o.agy?'agy':DB[dt].hol;
 if(hol==='fal'){for(const z of [c.z,c.z+20,c.z+40,c.z-20])if(z+c.h<255&&z>50){const e=falHely(r,mix(c,{z}),ak,o);if(e)return e}return null}
 if(hol==='lap')return lapHely(r,c,ak,o);if(hol==='padlo')return padloHely(r,c,ak,uj);if(hol==='kanape'||hol==='agy')return parnaHely(r,c,o,uj)||(hol==='kanape'?parnaHely(r,c,{agy:1},uj):null);
 if(hol==='takaro'){const b=szobai(r,/^bed$/)[0];if(!b)return null;const k=B.catOf(b),a=(b.r||0)*PI/180,v=k.d/2-c.d/2-9;c.w=k.w;return elem(c,b.x-v*Math.sin(a),b.y+v*Math.cos(a),b.r||0,(k.z||0)+H1(k)+4)}
 if(hol==='ablak'){const i=[0,1,3,8].findIndex(q=>A.csop(r).indexOf(q)>=0);if(i<0)return null;const q=B.wins[i],all=q[3]>q[2];c.w=Math.round((all?q[3]:q[2])+8);const x=all?q[0]+q[2]+c.d/2+.2:q[0]+q[2]/2,y=all?q[1]+q[3]/2:q[1]-c.d/2-.2;return elem(c,x,y,all?270:180)}
 // szőnyeg: a dohányzóasztal, az ajtó vagy a helyiség közepe alá
 if([...B.S.items.values()].some(q=>B.lat(q)&&!q.dek&&B.catOf(q).kind==='rug'&&A.csop(r).indexOf(A.roomAt(q.x,q.y))>=0))return 'van';
 const p=A.ROOMS[o.sr===undefined?r:o.sr].p,X=p.map(q=>q[0]),Y=p.map(q=>q[1]),as=o.hova&&szobai(r,o.hova).sort((m,n)=>H1(B.catOf(m))-H1(B.catOf(n)))[0],cx=o.x!==undefined?o.x:as?as.x:(Math.min(...X)+Math.max(...X))/2,cy=o.y!==undefined?o.y:as?as.y:(Math.min(...Y)+Math.max(...Y))/2,kl=(v,e,l)=>Math.max(Math.min(...l)+e+4,Math.min(Math.max(...l)-e-4,v));
 return {plan:A.plan(),cat:'szonyeg',x:Math.round(kl(cx,c.w/2,X)),y:Math.round(kl(cy,c.d/2,Y)),r:0,snap:{name:'Szőnyeg',w:c.w,d:c.d,kind:'rug',cat:'Dekoráció',clr:0,color:c.color,fel:o.fel||'szott'}}}

/* ---------- Kész összeállítások: 1. természetes, 2. elegáns ---------- */
const NEVEK={t1:['Természetes','Növények, fa, világos és zöld árnyalatok'],t2:['Elegáns','Sötétkék, szilva és sárgaréz, lámpák, tükör']},NAVY='#26344f',SZILVA='#59343c',KREM='#efe6d6',ZSALYA='#a3b19b',TERRA='#b8674a';
const DOH=/^(table|round)$/,SAB={
 0:{t1:[['szonyeg',{w:200,d:140,c:KREM,hova:DOH}],['fuggony',{c:KREM}],['noveny',{v:0}],['kep3',{hova:/^sofa$/}],['parna',{c:ZSALYA}],['parna',{c:KREM,v:1}],['parna',{c:TERRA}],['vaza',{hova:DOH,u:0}],['konyv',{hova:DOH}],['futo',{hova:/^(shelf|drawers|konyvespolc)$/}],['novenyk',{hova:/^(shelf|drawers|konyvespolc|table)$/}]],
  t2:[['szonyeg',{w:200,d:140,c:'#8f8a86',hova:DOH,fel:'rovid'}],['fuggony',{c:NAVY}],['allolampa',{v:1}],['kep',{v:1,w:60,h:80,c:'#b08d4f',hova:/^sofa$/}],['tukor',{}],['parna',{c:SZILVA}],['parna',{c:'#c8982f'}],['parna',{c:'#d9d2c4',v:1}],['gyertya',{hova:DOH}],['vaza',{hova:DOH,c:NAVY,u:0}],['alampa',{hova:/^(shelf|drawers|konyvespolc|table)$/,c:'#f1e6cf'}]]},
 1:{t1:[['fuggony',{c:KREM}],['pled',{c:ZSALYA}],['parna',{agy:1,c:TERRA}],['parna',{agy:1,c:ZSALYA,v:1}],['alampa',{hova:/^drawers$/,u:0}],['novenyk',{hova:/^drawers$/,u:0}],['kep',{v:0}],['kosar',{}],['szonyeg',{w:160,d:110,c:KREM}]],
  t2:[['fuggony',{c:NAVY}],['pled',{c:NAVY}],['parna',{agy:1,c:SZILVA}],['parna',{agy:1,c:'#c8982f'}],['alampa',{hova:/^drawers$/,u:0,c:'#f4ead6'}],['gyertya',{hova:/^drawers$/,u:0}],['tukor',{}],['kep',{v:1,c:'#b08d4f'}],['szonyeg',{w:160,d:110,c:'#8f8a86',fel:'rovid'}]]},
 2:{t1:[['fuggony',{c:KREM}],['novenyk',{hova:/^ldesk$/}],['kep',{v:0}],['ora',{c:'#b98a5a'}],['konyv',{hova:/^(ldesk|table)$/}],['noveny',{v:1}]],
  t2:[['fuggony',{c:NAVY}],['gyertya',{hova:/^(ldesk|table)$/}],['kep',{v:2,c:'#b08d4f'}],['ora',{}],['vaza',{hova:/^(ldesk|table)$/,c:NAVY,h:46}],['allolampa',{v:1}]]},
 4:{t1:[['szonyeg',{w:75,d:45,c:'#b59a76',x:616,y:30,sr:4}],['koszoru',{}],['kep',{v:0,w:42,h:58}],['polcka',{}],['novenyk',{w:18,d:18,h:24}]],
  t2:[['szonyeg',{w:75,d:45,c:'#43484d',x:616,y:30,sr:4,fel:'rovid'}],['kep3',{c:'#b08d4f'}],['tukor',{w:56,h:56}],['gyertya',{}],['ora',{}]]},
 6:{t1:[['szonyeg',{w:45,d:65,c:ZSALYA,x:688,y:308,fel:'rovid'}],['polcka',{}],['torolkozo',{c:ZSALYA}],['novenyk',{w:16,d:16,h:18,hova:/^(washer|keskeny|drawers|shelf)$/,max:140,u:0}]],
  t2:[['szonyeg',{w:45,d:65,c:NAVY,x:688,y:308,fel:'rovid'}],['torolkozo',{c:NAVY}],['kep',{v:1,w:34,h:46,c:'#b08d4f'}],['gyertya',{w:24,d:13,h:16,hova:/^(washer|keskeny|drawers|shelf)$/,max:140,u:0}]]},
 7:{t1:[['polcka',{}],['kep',{v:0,w:34,h:46}]],t2:[['kep',{v:1,w:40,h:56,c:'#b08d4f'}],['koszoru',{c:'#4d6150',w:34,h:34}]]},
 8:{t1:[['fuszer',{pult:1}],['tal',{pult:1,u:.1}],['ora',{c:'#b98a5a'}],['kep',{v:0,w:36,h:48}]],t2:[['tal',{pult:1,u:.1,c:'#2f3540'}],['vaza',{pult:1,c:NAVY,h:44}],['ora',{}],['kep',{v:1,w:36,h:48,c:'#b08d4f'}]]}};
const kulcs=r=>A.csop(r)[0],hany=r=>{const c=A.csop(r);return [...B.S.items.entries()].filter(e=>B.lat(e[1])&&e[1].dek&&(e[1].dr!==undefined?A.csop(e[1].dr)[0]===c[0]:c.indexOf(A.roomAt(e[1].x,e[1].y))>=0))};
const sabl=r=>SAB[kulcs(r)]||(kulcs(r)===3?SAB[2]:null),bent=r=>{const e=hany(r).find(q=>/^t\d$/.test(q[1].dek));return e?e[1].dek:''};
function sablon(r,t){const regi=hany(r).filter(e=>/^t\d$/.test(e[1].dek)),M=B.S.items;if(!t){A.mentTobb(regi.map(e=>['items',e[0],null]));return}
 regi.forEach(e=>M.delete(e[0]));const uj=[];let nem=[];try{const ak=akadalyok();for(const q of sabl(r)[t]){const e=keres(r,q[0],q[1],ak,uj);if(e==='van')continue;if(!e){nem.push(DB[q[0]].n.toLowerCase());continue}e.dek=t;e.dr=kulcs(r);uj.push(e);if(e.snap.kind!=='rug')ak.push(...teglak(e))}}finally{regi.forEach(e=>M.set(e[0],e[1]))}
 A.mentTobb(regi.map(e=>['items',e[0],null]).concat(uj.map(e=>['items','dk-'+B.uid(),e])));A.uzen('„'+NEVEK[t][0]+'”: '+uj.length+' darab került be.'+(nem.length?' Nem volt szabad hely: '+nem.join(', ')+'.':''))}
function egyet(r,dt){const V={},D=DB[dt],van=hany(r).filter(e=>e[1].snap&&e[1].snap.dt===dt).length,o=D.vn?{v:van%D.vn.length}:{};let e=keres(r,dt,o,akadalyok(),[]);if(e==='van'){A.uzen('Ebben a helyiségben már van szőnyeg. Koppints rá, ha mást szeretnél.');return}const hiany=!e;if(!e){const h=A.HELY(r);e=elem(darab(dt,o),h[0],h[1],0,D.hol==='lap'||D.hol==='kanape'?0:undefined)}
 e.dek='e';e.dr=kulcs(r);const id='dk-'+B.uid();A.mentTobb([['items',id,e]]);A.valassz(id);A.uzen(hiany?'Nem találtam neki szabad helyet, ezért középre tettem. Húzd oda, ahová szeretnéd.':'Betettem. Húzd arrébb, ha máshol szeretnéd.')}

/* ---------- Alapbútorok ---------- */
const ALAP=['szek','etk4','kerek','iroda','dohany','fotel','kan2','kan3','polc','komod','tv','ejjeli','rsz100','agy160','isz'].map(k=>'g-'+k);
function szekHely(r,c){for(const t of szobai(r,/^(table|round|ldesk)$/).filter(q=>H1(B.catOf(q))>60))for(const q of teglak(t)){const W=c.w,D=c.d,l=[];for(const e of [[0,-1,180],[0,1,0],[-1,0,90],[1,0,270]]){const f=e[0]!==0,ho=f?q[3]-q[1]:q[2]-q[0];for(let s=W/2;s<=ho-W/2+1;s+=W/2)l.push({plan:A.plan(),cat:c.id,x:Math.round(f?(e[0]<0?q[0]-D/2+14:q[2]+D/2-14):q[0]+s),y:Math.round(f?q[1]+s:(e[1]<0?q[1]-D/2+14:q[3]+D/2-14)),r:(e[2]+180)%360,snap:B.snapshotOf(c)})}
  const j=l.find(it=>!B.gondok(it).length);if(j)return j}return null}
function alapBe(r,id){if(r===2&&A.csop(2).length>1)r=3;const c=B.builtins.find(q=>q.id===id);if(!c)return;let it=c.kind==='chair'?szekHely(r,c):null;if(!it){it=A.hely(c,r);if(it)delete it.kozep}const van=!!it;if(!it){const h=A.HELY(r);it={plan:A.plan(),cat:id,x:h[0],y:h[1],r:0,snap:B.snapshotOf(c)}}const k='i-'+B.uid();A.mentTobb([['items',k,it]]);A.valassz(k);A.uzen(van?'Betettem. Húzd a helyére, a méretét is átírhatod.':'Most nincs neki szabad hely, ezért középre tettem.')}

/* ---------- Panel ---------- */
const g=(a,v,n,on)=>'<button data-dk="'+a+'" data-dv="'+A.esc(v)+'" class="'+(on?'on':'')+'">'+n+'</button>';
function panelHtml(r){const b=bent(r),l=hany(r);let o='<b class="cim">'+A.esc(A.csopNev(r))+'</b>';
 if(sabl(r))o+='<p class="small">Kész összeállítás, koppintásra bekerül. A másikra koppintva lecseréli, az egyenként betett darabok maradnak.</p><div class="vlista">'+['t1','t2'].map(t=>'<button data-dk="sab" data-dv="'+t+'" aria-pressed="'+(b===t)+'" class="'+(b===t?'on':'')+'"><b>'+NEVEK[t][0]+'</b><span>'+NEVEK[t][1]+'</span></button>').join('')+(b?g('sab','','Összeállítás kivétele'):'')+'</div>';
 o+='<p class="alc">Dekor egyenként</p><div class="dkr">'+Object.keys(DB).map(k=>g('egy',k,DB[k].n)).join('')+'</div><p class="alc">Alapbútorok</p><div class="dkr">'+ALAP.map(id=>B.builtins.find(c=>c.id===id)).filter(Boolean).map(c=>g('alap',c.id,A.esc(c.name)+'<small>'+c.w+'×'+c.d+'</small>')).join('')+'</div>';
 if(l.length)o+='<p class="alc">Ami most bent van ('+l.length+')</p><div class="dkl">'+l.map(e=>'<div>'+g('val',e[0],A.esc(B.catOf(e[1]).name))+'<button data-dk="ki" data-dv="'+A.esc(e[0])+'" aria-label="'+A.esc(B.catOf(e[1]).name)+' kivétele">×</button></div>').join('')+'</div>';
 return o}
function kattint(s,r){const v=s.dv;if(s.dk==='sab')sablon(r,v);if(s.dk==='egy')egyet(r,v);if(s.dk==='alap')alapBe(r,v);if(s.dk==='val')A.valassz(v);if(s.dk==='ki')A.mentTobb([['items',v,null]]);A.panel(true)}
const CSS='#v3b .alc{font-weight:600;margin:16px 0 6px}#v3b .dkr{display:grid;grid-template-columns:1fr 1fr;gap:6px}#v3b .dkr button{margin:0;min-height:44px;height:auto;white-space:normal;line-height:1.25;padding:6px 8px;font-size:14px}#v3b .dkr small{display:block;opacity:.75}#v3b .dkl{display:grid;gap:6px}#v3b .dkl>div{display:flex;gap:6px}#v3b .dkl button{margin:0;min-height:44px}#v3b .dkl button:first-child{flex:1;text-align:left;white-space:normal}#v3b .dkl button:last-child{min-width:44px;padding:0}';
return {DB,SAB,rajzol,panelHtml,kattint,CSS,sablon,egyet,alapBe,hany,teglak,keres}};
