/* Lakásberendező – bejárható 3D nézet, burkolat-, szekrény- és LED-tervező.
   A berendezo.html tölti be; onnan a window.BER adja a helyiségeket, a bútorokat és a mentést.
   Saját, kicsi WebGL-rajzoló (nincs külső könyvtár). Koordináták: x, y = alaprajz cm; z = magasság cm.
   Szándékosan ES2017: a böngésző nélküli próba (_ai/proba3d.py) régi motoron fut, ezért nincs benne ?. és {...}. */
(function(){
'use strict';
const B=window.BER,$=id=>document.getElementById(id),esc=B.esc,H=262;
const mix=(...a)=>Object.assign({},...a);

/* ---------- Helyiségek, nyílások ---------- */
const NEV=['Nappali','Háló','Közlekedő','Kis szoba','Előszoba','Folyosó','Fürdő','WC','Konyha'];
const src=B.rooms.filter(r=>!r.fixed).map(r=>r.p);
const ROOMS=src.map((p,i)=>({n:NEV[i],i,zf:i===6||i===7?6.5:0,g:i===5?4:i,p:i===2?[[300,359],[517,359],[517,456],[300,487]]:p}));
// magasság: a bejárati, a fürdő- és a WC-ajtó mért, a többi 200 feltevés
const NYIL=[['Konyhabejárat',200],['Folyosó – közlekedő',200],['Nappaliajtó',200],['Nappali – háló',200],['Háló – közlekedő',200],['Kis szoba ajtaja',200],['Fürdőajtó',198],['WC-ajtó',196],['Bejárati ajtó',210]]
 .map((a,i)=>({n:a[0],h:a[1]+(i===6||i===7?6.5:0),i,zf:i===6||i===7?6.5:0,p:B.openings[i]}));
/* A d1 elrendezésben (dolgozó) nincs gipszkarton fal: a két helyiség közös határig ér, a fény is közös */
const egyben=()=>B.valaszt(3)==='d1',KULON=[ROOMS[2].p,ROOMS[3].p],EGYBEN=[[[300,359],[517,359],[517,458],[300,489.5]],[[300,489.5],[517,458],[517,702],[300,702]]];
function falBont(){const e=egyben(),p=e?EGYBEN:KULON;ROOMS[2].p=p[0];ROOMS[3].p=p[1];ROOMS[2].g=e?3:2}
const LAPOK=[8,2,3,4,5,6,7];// B.doors sorrendje -> nyílás
const ABL=[[89,154,1,.6],[89,154,1,.6],[87,157,0],[90,156,0]].map((a,i)=>({z0:a[0],z1:a[0]+a[1],ket:a[2],r:B.wins[i]}));
const SZEKR=[741,0,56,170];
const inR=(x,y,r)=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3];
const roomAt=(x,y)=>ROOMS.findIndex(r=>B.inPoly(x,y,r.p));
const walkable=(x,y)=>roomAt(x,y)>=0||NYIL.some(o=>o.i!==8&&B.inPoly(x,y,o.p));
const szabadFal=(x,y)=>{for(let a=0;a<8;a++)if(!walkable(x+16*Math.cos(a*Math.PI/4),y+16*Math.sin(a*Math.PI/4)))return false;return true};
const butorban=(x,y)=>{const ak=(p,q)=>KON.akad(p,q)||ELO.akad(p,q);if(ak(x,y))return true;for(let a=0;a<8;a++)if(ak(x+14*Math.cos(a*Math.PI/4),y+14*Math.sin(a*Math.PI/4)))return true;return false};
const szabad=(x,y)=>szabadFal(x,y)&&(!butorban(x,y)||butorban(kam.x,kam.y));// ha már bútorban áll, kiengedjük

/* ---------- Mostani burkolatok (a 2026-12-29-i fotók alapján) ---------- */
const sz=c=>({t:'szin',c}),lap=(c,w,h,m,g,f,e)=>({t:'lap',c,w,h,m:m||'sima',g:g||'#9a9184',f:f===undefined?2:f,e:e?1:0});
const MOZ={t:'lap',c:'#d5d8d3',w:2.5,h:2.5,m:'vegyes',g:'#b9bab4',f:2,e:0};
const FEHM=lap('#ebe9e6',60,60,'marvany','#8d8a86',2),GRAN=lap('#8f8c8b',30,30,'granit','#5f5b59',1);
const MEZO={0:0,1:[[78,412,136,240]],4:[[562,18,161,187]],5:[[562,205,49,264]],6:[[655,243,56,126]]};
const CSIK={0:{r:[60,60,410,222],v:1.6},1:{par:[[63,412,15,240],[214,412,15,240]]},2:{r:[326,385,174,60],v:1.2},3:{r:[335,515,150,150],v:1.2}};
const PMEZO={0:[70,55,390,232],1:[50,410,192,240],3:[340,525,137,137]};
const DEF={
 'padlo-0':lap('#cdc5bb',60,60,'beton','#857b70',2),'csik-0':sz('#5c5044'),'plafon-0':sz('#f1f0ee'),'pmezo-0':sz('#dcdcae'),
 'padlo-1':lap('#c0b5a5',45,45,'beton','#8f8475',2),'mezo-1':lap('#eceaea',45,40,'marvany','#8b8784',2),'csik-1':lap('#dda377',15,40,'marvany','#a8764f',1),'plafon-1':sz('#eceaf1'),'pmezo-1':sz('#d3a2cf'),
 'padlo-2':FEHM,'csik-2':sz('#a08648'),'padlo-3':FEHM,'csik-3':sz('#a08648'),'plafon-3':sz('#efefef'),'pmezo-3':sz('#aeaeb1'),
 'padlo-4':FEHM,'mezo-4':GRAN,'padlo-5':FEHM,'mezo-5':GRAN,'padlo-6':FEHM,'mezo-6':lap('#22222a',42,42,'sima','#8a8a8a',2),
 'padlo-7':lap('#d9ccaa',40,40,'sima','#a99c7c',2),'padlo-8':lap('#d6cec2',60,60,'beton','#a79d8f',2),
 'fal-0':sz('#e0e2c9'),'fal-1':sz('#ddb7dc'),'fal-2':sz('#e4e5d0'),'fal-2-2':lap('#c0ab92',60,90,'sima','#a8937b',1),
 'fal-3':sz('#a8abb4'),'fal-3-0':lap('#c9b190',60,90,'sima','#a8937b',1),
 'fal-4':sz('#ece7e0'),'fal-4-0':lap('#e4d8b8',40,30,'sima','#c0a55c',6),'fal-4-1':lap('#e2dcd3',60,60,'marvany','#a59d92',2),'fal-4-2':lap('#cfc5bb',114,90,'marvany','#a59d92',2),
 'fal-5':mix(sz('#ece8e6'),{ah:110}),'fal-5-also':lap('#e2dfcf',40,110,'beton','#cfcab4',2),'fal-4-3':mix(sz('#ece8e6'),{ah:110}),'fal-4-3-also':lap('#e2dfcf',40,110,'beton','#cfcab4',2),
 'fal-6':lap('#e9e8e6',60,40,'sima','#4f443b',5),'fal-6-3':lap('#a42338',20,40,'sima','#e6d9d9',2),
 'fal-7':lap('#d9d5ca',20,30,'sima','#b3ad9f',2),'fal-7-1':sz('#e8d2a2'),
 'fal-8-0':lap('#e6e2dc',60,30,'sima','#c2bbb0',2),'fal-8-1':lap('#99938f',60,40,'granit','#847e7a',1),'fal-8-2':MOZ,'fal-8-3':mix(sz('#eeeef0'),{ah:125}),'fal-8-3-also':MOZ,
 'plafon':sz('#f0efec'),'tok':sz('#ded2b9'),'ablak':sz('#f3f3f1'),'kuszob':sz('#a99a80'),
 'ajto-0':sz('#54151d'),'ajto-1':sz('#d5e0d8'),'ajto':sz('#e5dbc8')};
// a dolgozó látványtervének burkolatai; amit a pár maga színez át, az marad
const UJDEF={'padlo-2':{t:'fa',c:'#cfb18a',w:15,h:120},'padlo-3':{t:'fa',c:'#cfb18a',w:15,h:120},'csik-2':{t:'szin',c:'#cfb18a',ki:1},'csik-3':{t:'szin',c:'#cfb18a',ki:1},'pmezo-3':{t:'szin',c:'#f3f0ea',ki:1},'plafon-2':sz('#f3f0ea'),'plafon-3':sz('#f3f0ea'),'fal-2':sz('#efe6d9'),'fal-3':sz('#efe6d9')};
const parentKeys=k=>{const o=[k],m=k.match(/^(fal-\d)-\d(-also)?$/);if(m)o.push(m[1]+(m[2]||''));if(/^plafon-/.test(k))o.push('plafon');if(/^ajto-/.test(k))o.push('ajto');return o};
const alap=k=>{k=k.split('@')[0];const kd=KON.alap(k)||ELO.alap(k);if(kd)return kd;if(egyben())for(const q of parentKeys(k))if(UJDEF[q])return UJDEF[q];for(const q of parentKeys(k))if(DEF[q])return DEF[q];return /also$/.test(k)?lap('#e8e4dc',20,20):sz('#e9e6df')};
const plan=()=>B.S.plan,docId=k=>plan()+'__'+k;
const stilus=k=>{const d=B.S.feluletek.get(docId(k));if(d&&d.def)return d.def;return k.indexOf('@')>0?stilus(k.split('@')[0]):alap(k)};

/* ---------- Mentés, visszavonás ---------- */
const undo=[];
function ment(col,id,val){const regi=B.S[col].get(id)||null;undo.push([[col,id,regi]]);if(undo.length>60)undo.shift();if(val)B.put(col,id,val);else B.del(col,id);piszkos()}
// bútor mentése: a rajta lévő dekor vele megy
function mentB(id,uj){const v=B.vele(B.S.items.get(id),uj);v.length?mentTobb([['items',id,uj]].concat(v.map(q=>['items',q[0],q[1]]))):ment('items',id,uj)}
function mentTobb(l){undo.push(l.map(a=>[a[0],a[1],B.S[a[0]].get(a[1])||null]));l.forEach(a=>a[2]?B.put(a[0],a[1],a[2]):B.del(a[0],a[1]));piszkos()}
function vissza(){const l=undo.pop();if(!l)return;l.forEach(a=>a[2]?B.put(a[0],a[1],a[2]):B.del(a[0],a[1]));piszkos()}

/* ---------- Minták rajzolása ---------- */
function rnd(s){let a=s|0;return()=>{a=(a*1664525+1013904223)|0;return((a>>>8)&0xffff)/65536}}
const hex=c=>/^#[0-9a-f]{6}$/i.test(c||'')?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):[220,216,208];
const arny=(c,k)=>'rgb('+hex(c).map(v=>Math.max(0,Math.min(255,Math.round(v*k)))).join(',')+')';
const vilagos=c=>{const h=hex(c);return h[0]*.3+h[1]*.6+h[2]*.1>110};
const kepek=new Map();// mintaId -> Image
function kepe(id){const m=B.S.mintak.get(id);if(!m||!/^data:image\/(jpeg|png|webp);base64,/.test(m.img||''))return null;let e=kepek.get(id);if(!e||e.forras!==m.img){e={forras:m.img,im:new Image(),kesz:false};e.im.onload=()=>{e.kesz=true;texek.clear();piszkos()};e.im.src=m.img;kepek.set(id,e)}return e.kesz?e.im:null}
const N=512;
function blokk(d){// hány lap fér a mintába, és ez hány cm
 if(d.t==='szin')return [1,1,100,100];
 if(d.t==='fa'){const w=d.w||15;return [1,4,(d.h||120),w*4]}
 const w=Math.max(1,d.w||30),h=Math.max(1,d.h||30),cel=w<8?16:w<35?4:2;let nx=cel,ny=Math.max(1,Math.round(cel*w/h));if(d.e&&ny%2)ny++;ny=Math.min(ny,32);return [nx,ny,nx*w,ny*h]}
function festCsempe(g,d,x,y,w,h,r){const m=d.m||'sima',k=vilagos(d.c);
 g.fillStyle=arny(d.c,m==='vegyes'?.86+r()*.22:.985+r()*.03);g.fillRect(x,y,w+1,h+1);
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 if(m==='marvany')for(let i=0;i<5;i++){g.strokeStyle=k?'rgba(95,90,92,'+(.06+r()*.2)+')':'rgba(255,255,255,'+(.08+r()*.22)+')';g.lineWidth=.6+r()*w*.012;let px=x+r()*w,py=y-5;g.beginPath();g.moveTo(px,py);while(py<y+h){px+=(r()-.35)*w*.16;py+=h*(.05+r()*.1);g.lineTo(px,py)}g.stroke()}
 if(m==='beton')for(let i=0;i<26;i++){const cx=x+r()*w,cy=y+r()*h,s=w*(.08+r()*.25),q=g.createRadialGradient(cx,cy,0,cx,cy,s),t=r()<.5?'0,0,0':'255,255,255',a=.03+r()*.05;q.addColorStop(0,'rgba('+t+','+a+')');q.addColorStop(1,'rgba('+t+',0)');g.fillStyle=q;g.fillRect(cx-s,cy-s,2*s,2*s)}
 if(m==='granit')for(let i=0,n=Math.min(2600,w*h/7);i<n;i++){g.fillStyle=arny(d.c,.6+r()*.75);const s=1+r()*2.4;g.fillRect(x+r()*w,y+r()*h,s,s)}
 g.restore()}
function festMinta(d){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),b=blokk(d),r=rnd(7+Math.round((d.w||1)*13+(d.h||1)*7)),W=N/b[0],Hh=N/b[1];
 if(d.t==='szin'){g.fillStyle=arny(d.c,1);g.fillRect(0,0,N,N);return c}
 if(d.t==='fa'){for(let j=0;j<4;j++){const y=j*N/4,to=r()*N;g.fillStyle=arny(d.c,.9+r()*.18);g.fillRect(0,y,N,N/4);for(let i=0;i<34;i++){g.strokeStyle='rgba(50,28,10,'+(.03+r()*.1)+')';g.lineWidth=.5+r()*1.5;let yy=y+r()*N/4;g.beginPath();g.moveTo(0,yy);for(let x=0;x<=N;x+=64)g.lineTo(x,yy+Math.sin(x/N*Math.PI*2)*2.5*r());g.stroke()}
   g.fillStyle='rgba(30,18,8,.45)';g.fillRect(0,y,N,1.4);g.fillRect(to,y,1.4,N/4)}return c}
 const im=d.t==='kep'?kepe(d.kep):null;
 for(let j=0;j<b[1];j++)for(let i=-1;i<b[0];i++){const x=i*W+(d.e&&j%2?W/2:0),y=j*Hh;if(x>=N)continue;
  if(d.t==='kep'){if(im)g.drawImage(im,x,y,W+1,Hh+1);else{g.fillStyle='#d9d5cd';g.fillRect(x,y,W+1,Hh+1)}}else{const q=(d.e&&j%2&&i===-1)||(d.e&&j%2&&i===b[0]-1)?rnd(900+j):r;festCsempe(g,d,x,y,W,Hh,q)}}
 const f=(d.f||0)/10;if(f>0){g.fillStyle=arny(d.g||'#9a9184',1);const fx=Math.max(.8,f/b[2]*N),fy=Math.max(.8,f/b[3]*N);
  for(let j=0;j<b[1];j++){g.fillRect(0,j*Hh-fy/2,N,fy);if(j===0)g.fillRect(0,N-fy/2,N,fy);for(let i=0;i<=b[0];i++)g.fillRect(i*W+(d.e&&j%2?W/2:0)-fx/2,j*Hh,fx,Hh)}}
 return c}

/* ---------- Hálók ---------- */
let halok=[],cur=null;
function halo(kulcs,cimke,szoba,def,o){cur=mix({kulcs,cimke,szoba,def:def||stilus(kulcs),pos:[],nor:[],uv:[],alb:[],idx:[],hely:0},o||{});cur.b=blokk(cur.def);halok.push(cur);return cur}
const V=(h,p,n,u,v,a)=>{h.pos.push(p[0],p[2],p[1]);h.nor.push(n[0],n[2],n[1]);h.uv.push(u/h.b[2],v/h.b[3]);const c=a||[1,1,1];h.alb.push(c[0],c[1],c[2]);return h.pos.length/3-1};
function haromszog(h,a,b,c){// a normál felől nézve óramutatóval ellentétes legyen
 const P=h.pos,g=(i,k)=>P[i*3+k],u=[0,1,2].map(k=>g(b,k)-g(a,k)),w=[0,1,2].map(k=>g(c,k)-g(a,k)),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],m=h.nor;
 if(n[0]*m[a*3]+n[1]*m[a*3+1]+n[2]*m[a*3+2]>=0)h.idx.push(a,b,c);else h.idx.push(a,c,b)}
// téglalap: O sarok, U és Vv egységirány, hosszak, n normál, uv-kezdet, rácsköz
function lapos(h,O,U,Vv,lu,lv,n,u0,v0,a,racs,vj){if(lu<=.01||lv<=.01)return;const r=racs||25,nu=Math.max(1,Math.ceil(lu/r)),nv=Math.max(1,Math.ceil(lv/r)),t=[];vj=vj||1;
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const s=lu*i/nu,q=lv*j/nv;t.push(V(h,[O[0]+U[0]*s+Vv[0]*q,O[1]+U[1]*s+Vv[1]*q,O[2]+U[2]*s+Vv[2]*q],n,u0+s,v0+vj*q,a))}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*(nu+1)+i;haromszog(h,t[k],t[k+1],t[k+nu+2]);haromszog(h,t[k],t[k+nu+2],t[k+nu+1])}}
function vag(p,x0,y0,x1,y1){const f=[[q=>q[0]-x0,0,x0],[q=>x1-q[0],0,x1],[q=>q[1]-y0,1,y0],[q=>y1-q[1],1,y1]];
 for(const s of f){const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=s[0](a),db=s[0](b);if(da>=0)o.push(a);if(da*db<0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}p=o;if(p.length<3)return []}return p}
function sokszog(h,p,z,fel,u0,v0){const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),n=[0,0,fel?1:-1],r=25;
 for(let y=y0;y<y1-.01;y+=r)for(let x=x0;x<x1-.01;x+=r){const c=vag(p,x,y,Math.min(x+r,x1),Math.min(y+r,y1));if(c.length<3)continue;const t=c.map(q=>V(h,[q[0],q[1],z],n,q[0]-u0,q[1]-v0));for(let i=1;i<t.length-1;i++)haromszog(h,t[0],t[i],t[i+1])}}
// doboz (forgatható a függőleges tengely körül): kozep, méret, szög
function doboz(h,cx,cy,z0,w,d,mag,szin,szog,racs){const a=(szog||0)*Math.PI/180,X=[Math.cos(a),Math.sin(a),0],Y=[-Math.sin(a),Math.cos(a),0],Z=[0,0,1],c=szin?hex(szin).map(v=>v/255):null,g=racs||60;
 const p=(u,v,z)=>[cx+X[0]*u+Y[0]*v,cy+X[1]*u+Y[1]*v,z],ne=q=>q.map(v=>-v);
 lapos(h,p(-w/2,-d/2,z0+mag),X,Y,w,d,Z,0,0,c,g);lapos(h,p(-w/2,-d/2,z0),X,Y,w,d,ne(Z),0,0,c,g);
 lapos(h,p(-w/2,d/2,z0),X,Z,w,mag,Y,0,0,c,g,-1);lapos(h,p(w/2,-d/2,z0),ne(X),Z,w,mag,ne(Y),0,0,c,g,-1);
 lapos(h,p(w/2,d/2,z0),ne(Y),Z,d,mag,X,0,0,c,g,-1);lapos(h,p(-w/2,-d/2,z0),Y,Z,d,mag,ne(X),0,0,c,g,-1)}
function henger(h,cx,cy,z0,rx,ry,mag,szin,szog){const c=hex(szin).map(v=>v/255),a=(szog||0)*Math.PI/180,n=20,P=t=>{const u=rx*Math.cos(t),v=ry*Math.sin(t);return [cx+u*Math.cos(a)-v*Math.sin(a),cy+u*Math.sin(a)+v*Math.cos(a)]};
 for(let i=0;i<n;i++){const t0=i/n*2*Math.PI,t1=(i+1)/n*2*Math.PI,p=P(t0),q=P(t1),n0=[(p[0]-cx)/rx,(p[1]-cy)/rx,0],n1=[(q[0]-cx)/rx,(q[1]-cy)/rx,0];
  const A=V(h,[p[0],p[1],z0],n0,0,0,c),D=V(h,[q[0],q[1],z0],n1,0,0,c),E=V(h,[q[0],q[1],z0+mag],n1,0,0,c),G=V(h,[p[0],p[1],z0+mag],n0,0,0,c);haromszog(h,A,D,E);haromszog(h,A,E,G);
  const K=V(h,[cx,cy,z0+mag],[0,0,1],0,0,c),L=V(h,[p[0],p[1],z0+mag],[0,0,1],0,0,c),M=V(h,[q[0],q[1],z0+mag],[0,0,1],0,0,c);haromszog(h,K,L,M)}}

/* ---------- Falak: a nyílások mintavétellel ---------- */
const mods=()=>(B.S.plans.get(plan())||{}).mods||[];
function lyuk(x,y,sajat){// mi van a fal síkja mögött 1 cm-rel
 const ms=mods();if(ms.some(m=>m.t==='falaz'&&inR(x,y,m.r)))return null;
 if(ms.some(m=>m.t==='bont'&&inR(x,y,m.r)))return [0,H,'bont'];
 if(inR(x,y,SZEKR))return [0,H,'szekr'];
 const r=roomAt(x,y);if(r>=0&&r!==sajat)return [0,H,'nyitott'];
 for(const o of NYIL)if(B.inPoly(x,y,o.p))return [0,o.h,'ajto',o];
 for(let i=0;i<4;i++)if(inR(x,y,ABL[i].r))return [ABL[i].z0,ABL[i].z1,'ablak',i];
 return null}
function falak(r){r.p.forEach((a,e)=>{const b=r.p[(e+1)%r.p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),U=[(b[0]-a[0])/L,(b[1]-a[1])/L,0],be=[-U[1],U[0],0],Z=[0,0,1];
  const k='fal-'+r.i+'-'+e,def=stilus(k),nev=r.n+', '+oldal(r,U),ah=Math.min(H,def.ah||0);
  const fo=halo(k,nev,r.i,def,{fal:1}),al=ah?halo(k+'-also',nev+' – alsó sáv',r.i,null,{fal:1,also:1}):null;
  const resz=(s0,s1,z0,z1)=>{if(ah>z0&&al)lapos(al,[a[0]+U[0]*s0,a[1]+U[1]*s0,z0],U,Z,s1-s0,Math.min(z1,ah)-z0,be,s0,-z0,null,25,-1);const q=Math.max(z0,ah);if(z1>q)lapos(fo,[a[0]+U[0]*s0,a[1]+U[1]*s0,q],U,Z,s1-s0,z1-q,be,s0,-(q-ah),null,25,-1)};
  const jel=l=>l?l[2]+(l[3]&&l[3].n||l[3]||'')+l[0]+l[1]:'',at=s=>lyuk(a[0]+U[0]*s-be[0],a[1]+U[1]*s-be[1],r.i);
  let s0=0,l=at(.25);for(let s=.75;;s+=.5){const v=s>=L,m=v?null:at(s);if(!v&&jel(m)===jel(l))continue;const s1=v?L:s-.25;
   if(!l)resz(s0,s1,r.zf,H);else{if(l[0]>0)resz(s0,s1,r.zf,l[0]);if(l[1]<H)resz(s0,s1,l[1],H);if(l[2]==='ajto')keret(r,a,U,be,s0,s1,l[1])}
   if(v)break;s0=s1;l=m}})}
const oldal=(r,U)=>Math.abs(U[0])>.9?(U[0]>0?'bejárat felőli fal':'konyha felőli fal'):(U[1]>0?'jobb oldali fal':'ablak felőli fal');
const oldalNev={ // közérthetőbb nevek a gyakori falakra
 'fal-0-0':'Nappali, hosszú teli fal','fal-0-1':'Nappali, az előszoba felőli fal','fal-0-2':'Nappali, a háló felőli fal','fal-0-3':'Nappali, ablakos fal',
 'fal-1-0':'Háló, a nappali felőli fal','fal-1-1':'Háló, a kis szoba felőli fal','fal-1-2':'Háló, a nappalival szembeni fal','fal-1-3':'Háló, ablakos fal',
 'fal-2-0':'Közlekedő, a nappali felőli fal','fal-2-1':'Közlekedő, a folyosó felőli fal','fal-2-2':'Közlekedő, gipszkarton fal','fal-2-3':'Közlekedő, a háló felőli fal',
 'fal-3-0':'Kis szoba, gipszkarton fal','fal-3-1':'Kis szoba, a konyha felőli fal','fal-3-2':'Kis szoba, ablakos fal','fal-3-3':'Kis szoba, a háló felőli fal',
 'fal-4-0':'Előszoba, bejárati fal','fal-4-1':'Előszoba, a szekrény melletti fal','fal-4-2':'Előszoba, a fürdő fala','fal-4-3':'Előszoba, a nappali felőli fal',
 'fal-5-1':'Folyosó, a fürdő és WC felőli fal','fal-5-2':'Folyosó, a konyha felőli fal','fal-5-3':'Folyosó, a kis szoba felőli fal',
 'fal-6-0':'Fürdő, az előszoba felőli fal','fal-6-1':'Fürdő, a kád mögötti fal','fal-6-2':'Fürdő, a mosdó fala','fal-6-3':'Fürdő, az ajtó fala',
 'fal-7-0':'WC, bal fal','fal-7-1':'WC, hátsó fal','fal-7-2':'WC, jobb fal','fal-7-3':'WC, az ajtó fala',
 'fal-8-0':'Konyha, bejárati fal','fal-8-1':'Konyha, a pult fala','fal-8-2':'Konyha, ablakos fal','fal-8-3':'Konyha, a kis szoba felőli fal'};
const cimke=h=>(oldalNev[h.kulcs.replace('-also','')]?oldalNev[h.kulcs.replace('-also','')]+(h.also?' – alsó sáv':''):h.cimke);
let tokH=null;
function keret(r,a,U,be,s0,s1,h){const sz=Math.atan2(U[1],U[0])*180/Math.PI,p=s=>[a[0]+U[0]*s+be[0]*.8,a[1]+U[1]*s+be[1]*.8],t=(s,z,w,m)=>{const q=p(s);tokH.szobak.push([tokH.pos.length/3,r.i]);doboz(tokH,q[0],q[1],z,w,1.6,m,null,sz)};
 t(s0-3,r.zf,6,h-r.zf+6);t(s1+3,r.zf,6,h-r.zf+6);t((s0+s1)/2,h,s1-s0,6)}
function nyilasok(){const ku=halo('kuszob','Küszöbök',4,null,{szobak:[]});
 const el=(p,z0,z1,h,r)=>p.forEach((a,e)=>{const b=p[(e+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),U=[(b[0]-a[0])/L,(b[1]-a[1])/L,0],ki=[U[1],-U[0],0],m=[(a[0]+b[0])/2+ki[0]*1.5,(a[1]+b[1])/2+ki[1]*1.5],q=roomAt(m[0],m[1]);
  if(q<0){h.szobak.push([h.pos.length/3,r]);lapos(h,[a[0],a[1],z0],U,[0,0,1],L,z1-z0,[-ki[0],-ki[1],0],0,0,null,40,-1)}
  else if(ROOMS[q].zf<z0){ku.szobak.push([ku.pos.length/3,q]);lapos(ku,[a[0],a[1],ROOMS[q].zf],U,[0,0,1],L,z0-ROOMS[q].zf,ki,0,0)}});
 const falazott=o=>{const c=[0,1].map(k=>o.p.reduce((s,q)=>s+q[k],0)/o.p.length);return mods().some(m=>m.t==='falaz'&&inR(c[0],c[1],m.r))};
 for(const o of NYIL){if(falazott(o)||o.i===5&&egyben())continue;const c=[0,1].map(k=>o.p.reduce((s,q)=>s+q[k],0)/o.p.length);let r=[2,2,0,0,1,3,6,7,4][o.i];if(o.i===0)r=8;
  ku.szobak.push([ku.pos.length/3,r]);sokszog(ku,o.p,o.zf+.05,true,c[0],c[1]);tokH.szobak.push([tokH.pos.length/3,r]);sokszog(tokH,o.p,o.h,false,0,0);el(o.p,o.zf,o.h,tokH,r)}
 mods().filter(m=>m.t==='bont').forEach(m=>{const p=[[m.r[0],m.r[1]],[m.r[0]+m.r[2],m.r[1]],[m.r[0]+m.r[2],m.r[1]+m.r[3]],[m.r[0],m.r[1]+m.r[3]]];ku.szobak.push([ku.pos.length/3,8]);sokszog(ku,p,.05,true,0,0)})}
function ablakok(){const h=halo('ablak','Ablakok, párkányok',0,null,{szobak:[]}),rs=[0,1,3,8];
 ABL.forEach((w,i)=>{h.szobak.push([h.pos.length/3,rs[i]]);const r=w.r,p=[[r[0],r[1]],[r[0]+r[2],r[1]],[r[0]+r[2],r[1]+r[3]],[r[0],r[1]+r[3]]],fg=r[3]>r[2],L=fg?r[3]:r[2],mz=w.z1-w.z0;
  sokszog(h,p,w.z0,true,0,0);sokszog(h,p,w.z1,false,0,0);
  p.forEach((a,e)=>{const b=p[(e+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(Math.abs(l-L)<.1)return;const U=[(b[0]-a[0])/l,(b[1]-a[1])/l,0];lapos(h,[a[0],a[1],w.z0],U,[0,0,1],l,mz,[-U[1],U[0],0],0,0)});
  const k=(s,z,ls,lz)=>fg?doboz(h,r[0]+8,r[1]+s,z,6,ls,lz):doboz(h,r[0]+s,r[1]+r[3]-8,z,ls,6,lz);
  k(L/2,w.z0,L,7);k(L/2,w.z1-7,L,7);k(3.5,w.z0,7,mz);k(L-3.5,w.z0,7,mz);if(w.ket)k(L*(1-w.ket*.38),w.z0,12,mz);
  if(fg)doboz(h,r[0]+r[2]+3,r[1]+L/2,w.z0-3,10,L,3);else doboz(h,r[0]+L/2,r[1]-3,w.z0-3,L,10,3)})}
const zart={0:1,5:1,6:1};// ajtólapok állapota ezen az eszközön; induláskor a bejárati, a fürdő- és a WC-ajtó csukva
function ajtok(){B.doors.forEach((d,i)=>{const o=NYIL[LAPOK[i]];if(o.i===5&&egyben())return;if(mods().some(m=>m.t==='falaz'&&inR(d[0][0],d[0][1],[m.r[0]-25,m.r[1]-25,m.r[2]+50,m.r[3]+50])))return;
  const a=d[0],b=zart[i]?d[1]:d[2],L=Math.hypot(b[0]-a[0],b[1]-a[1]),sz=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,r=[4,0,1,1,2,5,5][i],z=o.zf?ROOMS[5].zf+1:1;
  const h=halo('ajto-'+i,o.n+' – ajtólap',r,null,{ajto:i});doboz(h,(a[0]+b[0])/2,(a[1]+b[1])/2,z,L-1,4,o.h-z-1,null,sz);
  const k=halo('','',r,sz0,{});const kx=a[0]+(b[0]-a[0])*.9,ky=a[1]+(b[1]-a[1])*.9;doboz(k,kx,ky,o.zf+100,12,9,2,'#b9a675',sz)})}
const sz0=sz('#ffffff');
/* A nyitható konyha (konyha3d.js) és előszoba (eloszoba3d.js): minden tervváltozatban ugyanazok */
const API={B,V,haromszog,PAL:()=>PAL,stilus:k=>stilus(k),mentTobb:l=>mentTobb(l),halo,doboz,lapos,sokszog,henger,sz,plan:()=>plan(),docId:k=>docId(k),ment:(a,b,c)=>ment(a,b,c),kerj:()=>kerj(),piszkos:()=>piszkos(),panel:e=>panel(e),esc,ajtoNyitva:()=>!zart[0],
  rajzlap:(c,h)=>KON.rajzlap(c,h),
  kamera:(x,y,yaw,p,sz)=>{kam.felul=false;allj(sz);kam.x=x;kam.y=y;kam.yaw=yaw;kam.pitch=p;kerj()},uzen:t=>uzen(t),roomAt,ROOMS,lyuk:(x,y,r)=>lyuk(x,y,r),elek:r=>elek(r),butorH:c=>butorH(c),csop:r=>csop(r),csopNev:r=>csopNev(r),HELY:r=>HELY[r],hely:(c,r)=>SZ.sajatHely(c,r),beepitett:()=>KON._proba.tomb().map(q=>[q.b[0]+546.5,q.b[1]+479,q.b[3]+546.5,q.b[4]+479,q.b[2],q.b[5]]).concat(ELO._proba.tomb().map(q=>[q.b[0],q.b[1],q.b[3],q.b[4],q.b[2],q.b[5]])),valassz:id=>valassz(id),res:(d,c,h)=>res(d,c,h),arnyH:(c,k)=>arnyH(c,k)};
const KON=window.KONYHA3D(API),ELO=window.ELOSZOBA3D(API),SZ=window.SZOBAK3D(API),DEK=window.DEKOR3D(API),modul=h=>h.modul==='elo'?ELO:KON;
// a beépített részek felülnézete és helyfoglalása a 2D-rajzhoz
let fix2=null;
function fix2d(){if(fix2)return fix2;const h=halok,c=cur;halok=[];KON.epit();ELO.epit();halok=h;cur=c;
 return fix2={svg:'<g transform="translate(546.5 479)">'+KON.felulnezet()+'</g>'+ELO.felulnezet(),tomor:KON.tomor().concat(ELO.tomor())}}

/* ---------- Radiátorok, csövek, mostani szaniterek ---------- */
function fixek(){const F='#e3dccb',uj=r=>halo('','',r,sz0,{});
 B.rads.forEach((q,i)=>{const h=uj([0,1,3,8][i]),fg=q[3]>q[2],L=fg?q[3]:q[2],n=Math.max(3,Math.round(L/7));for(let j=0;j<n;j++){const s=L*(j+.5)/n;fg?doboz(h,15,q[1]+s,14,20,L/n-1.6,58,F):doboz(h,q[0]+s,687,14,L/n-1.6,20,58,F)}});
 B.pipes.forEach((q,i)=>{const h=uj([0,1,3,8][i]),fg=q[3]>q[2];for(const z of [16,66])fg?doboz(h,q[2]-2,q[1]+q[3]/2,z,2.4,q[3],2.4,F):doboz(h,q[0]+q[2]/2,702-q[3]+2,z,q[2],2.4,2.4,F)});
 henger(uj(1),5,365,0,1.6,1.6,H,F);henger(uj(1),5,373,0,1.6,1.6,H,F);henger(uj(3),511,694,0,1.6,1.6,H,F);henger(uj(3),503,696,0,1.6,1.6,H,F);henger(uj(8),790,692,0,2.4,2.4,H,F);
 const van=r=>[...B.S.items.values()].some(it=>B.lat(it)&&roomAt(it.x,it.y)===r&&/^(shower|sink|toilet)$/.test(B.catOf(it).kind));// új szaniter váltja a régit; mosógép, polc mellett a régi marad
 const zuh=B.valaszt(6)==='f2';// a zuhanyzós elrendezésben nincs kád, a mosdó arrébb kerül, a törölközőszárító marad
 if(zuh||!van(6)){const h=uj(6),z=6.5;if(!zuh){doboz(h,758,306,z,78,156,50,'#dcd8d4',0,40);doboz(h,758,306,z+50,78,156,6,'#f4f1ee',0,40);doboz(h,758,306,z+56,60,136,.4,'#d9d2cc',0,40);henger(h,693,361,z+68,27,22,14,'#f6f6f5');doboz(h,693,381,z+88,3,8,14,'#b9bcc0')}
  for(let j=0;j<16;j++)doboz(h,646,361,z+60+j*7+(j>4?5:0)+(j>10?5:0),3,40,2.4,'#f2f2f2');for(const y of [342,380])doboz(h,644.5,y,z+56,3,3,128,'#f2f2f2');if(!zuh)doboz(h,795,306,z+80,1,120,100,'#c3cdd2')}
 if(!van(7)){const h=uj(7),z=6.5;henger(h,712,430,z,11,10,30,'#f1f1f0');henger(h,714,430,z+28,24,18,10,'#f4f4f3');henger(h,714,430,z+38,24,18,2.5,'#7d6c7c');doboz(h,739,430,z+140,18,42,34,'#f4f4f3');doboz(h,746,430,z+40,4,4,100,'#f0f0f0')}}

/* ---------- Bútorok ---------- */
const MAG={box:80,bed:50,sofa:82,wardrobe:210,drawers:80,shelf:180,table:75,round:75,chair:85,appl:85,hob:85,sink:85,washer:85,shower:200,toilet:42,rug:1.2,ldesk:75};
// L alak: az asztal és a kanapé egyben rajzolódik, a többi (szekrény, polc) két, sarokban találkozó darabból
function reszek(it,c){if(!c.L||c.kind==='sofa'||c.kind==='ldesk')return [[it,c]];if(c.kind==='table')return [[it,mix(c,{kind:'ldesk'})]];
 const aw=c.aw||40,ad=c.ad||60,f=it.flip?-1:1,a=(it.r||0)*Math.PI/180,p=(u,v)=>({x:it.x+u*f*Math.cos(a)-v*Math.sin(a),y:it.y+u*f*Math.sin(a)+v*Math.cos(a)}),e={L:0,vak:0,belso:null};
 return [[mix(it,p(0,-c.d/2+ad/2)),mix(c,e,{d:ad})],[mix(it,p(-c.w/2+aw/2,ad/2),{r:(it.r||0)-90*f,flip:false}),mix(c,e,{w:c.d-ad,d:aw})]]}
function butorok(){for(const [id,it0] of B.S.items){if(!B.lat(it0))continue;for(const [it,c] of reszek(it0,B.catOf(it0))){const k=c.kind,r=Math.max(0,roomAt(it.x,it.y));let zf=ROOMS[r].zf;
  const hu=/hűt/i.test(c.name)&&k==='appl'?185:/páraelsz/i.test(c.name)?30:0,m=c.h||hu||MAG[k]||80,S=/^#[0-9a-f]{6}$/i.test(it.szin||c.color||'')?(it.szin||c.color):(B.COL[c.cat]||'#e6e1d6'),so=arnyH(S,.72),h=halo('','',r,sz0,{butor:id,cimke:c.name}),w=c.w,d=c.d,f=it.flip?-1:1,a=(it.r||0)*Math.PI/180;
  const bx=(u,v,z,ww,dd,mm,s)=>doboz(h,it.x+u*f*Math.cos(a)-v*Math.sin(a),it.y+u*f*Math.sin(a)+v*Math.cos(a),zf+z,ww,dd,mm,s||S,it.r||0);
  const lab=(ww,dd,mm,u,v)=>{for(const i of [-1,1])for(const j of [-1,1])bx((u||0)+i*(ww/2-4),(v||0)+j*(dd/2-4),0,4,4,mm,so)};
  if(DEK.rajzol(h,it,c,{bx,m,S,so,zf})||SZ.rajzol(h,it,c,{bx,m,S,so,zf})){if(c.z&&!/^(tv|falipolc|parafa|monitor|lampa|felsoszekr|fmosdo)$/.test(k))for(let i=1;i<h.pos.length;i+=3)h.pos[i]+=c.z;continue}zf+=c.z||0;// a felsoroltak maguk számolnak a z-vel
  switch(k){
  case 'bed':bx(0,0,8,w,d,22,so);bx(0,3,30,w-6,d-8,m-30,'#f3f0ea');bx(0,-d/2+3,8,w,6,c.fej?c.fej-8:m+40,S);bx(0,d*.16,m,w-2,d*.64,4,S);if(w>110){bx(-w/4,-d/2+32,m,w*.4,38,11,'#ffffff');bx(w/4,-d/2+32,m,w*.4,38,11,'#ffffff')}else bx(0,-d/2+32,m,w*.7,38,11,'#ffffff');break;
  case 'sofa':if(c.L){const aw=c.aw||90,ad=c.ad||90,t=Math.min(24,ad*.28),kr=Math.min(18,w*.12),P=arnyH(S,1.06),sd=d-ad;bx(0,-d/2+ad/2,8,w,ad,32);bx(-w/2+aw/2,ad/2,8,aw,sd,32);bx(0,-d/2+t/2,40,w,t,m-40);bx(-w/2+t/2,t/2,40,t,d-t,m-40);bx(w/2-kr/2,-d/2+t+(ad-t)/2,40,kr,ad-t,20);
    const b=w-t-kr,n=b>150?2:1;for(let i=0;i<n;i++)bx(-w/2+t+b*(i+.5)/n,-d/2+t+(ad-t)/2,40,b/n-2,ad-t-2,7,P);bx(-w/2+t+(aw-t)/2,ad/2,40,aw-t-2,sd-2,7,P);break}{const kr=c.kar||Math.min(18,w*.15),ht=Math.min(24,d*.28);bx(0,0,8,w,d,32);bx(0,-d/2+ht/2,40,w,ht,m-40);bx(-w/2+kr/2,ht/2,40,kr,d-ht,20);bx(w/2-kr/2,ht/2,40,kr,d-ht,20);const n=w>200?3:w>120?2:1,b=(w-2*kr)/n;for(let i=0;i<n;i++)bx(-w/2+kr+b*(i+.5),ht/2,40,b-2,d-ht-2,7,arnyH(S,1.06));break}
  case 'wardrobe':{bx(0,0,0,w,d,m);const n=Math.max(1,Math.round(w/50));for(let i=0;i<n;i++){bx(-w/2+w*(i+.5)/n,d/2+.6,6,w/n-1,1.2,m-8,arnyH(S,1.05));bx(-w/2+w*(i+(i%2?.12:.88))/n,d/2+2,m*.45,1.5,2,18,'#7d7f82')}break}
  case 'drawers':{bx(0,0,0,w,d,m);const n=Math.max(1,Math.round(m/25));for(let i=0;i<n;i++){bx(0,d/2+.6,3+(m-4)*i/n,w-2,1.2,(m-4)/n-1.2,arnyH(S,1.05));bx(0,d/2+2,3+(m-4)*(i+.75)/n,Math.min(16,w*.3),2,1.5,'#7d7f82')}break}
  case 'shelf':{bx(-w/2+1,0,0,2,d,m);bx(w/2-1,0,0,2,d,m);const n=Math.max(1,Math.round(m/35));for(let i=0;i<=n;i++)bx(0,0,(m-2)*i/n,w-4,d,2);break}
  case 'table':bx(0,0,m-3,w,d,3);lab(w,d,m-3);break;
  case 'ldesk':{const aw=c.aw||40,ad=c.ad||60;bx(0,-d/2+ad/2,m-3,w,ad,3);bx(-w/2+aw/2,ad/2,m-3,aw,d-ad,3);for(const q of [[-w/2+4,-d/2+4],[w/2-4,-d/2+4],[w/2-4,-d/2+ad-4],[-w/2+4,d/2-4],[-w/2+aw-4,d/2-4]])bx(q[0],q[1],0,4,4,m-3,so);break}
  case 'round':henger(h,it.x,it.y,zf+m-3,w/2,d/2,3,S,it.r);henger(h,it.x,it.y,zf,5,5,m-3,so);henger(h,it.x,it.y,zf,w*.25,d*.25,3,so);break;
  case 'chair':lab(w,d,44);bx(0,0,44,w,d,4);bx(0,-d/2+2,48,w,4,Math.max(5,m-48));break;
  case 'hob':bx(0,0,0,w,d,m);bx(0,0,m,w-2,d-4,1,'#23252a');for(const i of [-1,1])for(const j of [-1,1])bx(i*w/4,j*d/4,m+1,14,14,2,'#4b4e55');bx(0,d/2+.6,18,w-8,1.2,m*.5,'#2b2d31');break;
  case 'sink':bx(0,0,0,w,d,m);bx(0,2,m,w*.7,d*.6,.6,'#aeb3b8');bx(0,-d/2+8,m,3,3,24,'#c4c8cc');bx(0,-d/2+15,m+22,3,16,2.5,'#c4c8cc');break;
  case 'washer':case 'appl':bx(0,0,0,w,d,m);bx(0,d/2+.5,3,w-3,1,m-6,arnyH(S,1.05));if(k==='washer')bx(0,d/2+1.4,m*.32,w*.5,1,w*.5,'#3a3f47');else bx(w*.38,d/2+2,m*.55,2,2,Math.min(40,m*.3),'#7d7f82');break;
  case 'shower':bx(0,0,0,w,d,6,'#f2f2f0');bx(0,-d/2+3,6,3,3,m-6,'#b9bcc0');bx(0,-d/2+14,m-4,20,20,1.5,'#b9bcc0');break;
  case 'toilet':bx(0,-d/2+8,0,Math.min(w,38),16,m+38,'#f4f4f3');bx(0,6,0,w*.6,d*.6,m-10,'#f1f1f0');bx(0,8,m-10,w*.9,d*.72,10,'#f6f6f5');break;
  default:bx(0,0,0,w,d,m)}}}}
const arnyH=(c,k)=>'#'+hex(c).map(v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,'0')).join('');

/* ---------- LED-ek és fények ---------- */
const LTIP={korben:'Körbefutó szalag a plafonnál',szalag:'LED-szalag két pont között',spot:'Süllyesztett spot',panel:'Mennyezeti panel',fali:'Fali lámpa',fuggo:'Függőlámpa'};
const LALAP={korben:{lm:800,k:3000,z:250,be:4},szalag:{lm:1000,k:3000},spot:{lm:500,k:3000},panel:{lm:2400,k:4000,m:40},fali:{lm:450,k:2700},fuggo:{lm:900,k:2700,le:60}};
const ledek=()=>[...B.S.ledek.entries()].filter(e=>e[1].plan===plan()&&LTIP[e[1].t]);
function kelvin(k){k=Math.max(1800,Math.min(7000,k||3000))/100;const c=v=>Math.max(0,Math.min(1,v/255));return [1,c(99.47*Math.log(k)-161.12),k<=19?0:c(138.52*Math.log(k-10)-305.04)].map((v,i)=>k>66?[.95,.97,1][i]:v)}
const ledSzin=l=>/^#[0-9a-f]{6}$/i.test(l.szin||'')?hex(l.szin).map(v=>v/255):kelvin(l.k);
function beljebb(p,d){const n=p.length,e=p.map((a,i)=>{const b=p[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];return {a:[a[0]-u[1]*d,a[1]+u[0]*d],u}});
 return e.map((f,i)=>{const g=e[(i+n-1)%n],det=g.u[0]*f.u[1]-g.u[1]*f.u[0];if(Math.abs(det)<1e-6)return f.a;const t=((f.a[0]-g.a[0])*f.u[1]-(f.a[1]-g.a[1])*f.u[0])/det;return [g.a[0]+g.u[0]*t,g.a[1]+g.u[1]*t]})}
const sokszKer=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+Math.hypot(b[0]-a[0],b[1]-a[1])},0);
const hossz=l=>l.t==='korben'?sokszKer(beljebb(ROOMS[l.szoba].p,l.be||4))/100:l.t==='szalag'?Math.hypot(l.x2-l.x,l.y2-l.y,l.z2-l.z)/100:0;
const osszLm=l=>l.t==='korben'||l.t==='szalag'?l.lm*hossz(l):l.lm;
function ledRajz(){for(const [id,l] of ledek()){const r=l.szoba,h=halo('','',r,sz0,{led:id,cimke:LTIP[l.t],feny:1}),c=arnyH('#ffffff',1),s=ledSzin(l),S='#'+s.map(v=>Math.round((.55+.45*v)*255).toString(16).padStart(2,'0')).join('');
  const rud=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dz=Math.abs(b[2]-a[2]);if(dz>L)doboz(h,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.min(a[2],b[2]),1.6,1.6,dz,S);else doboz(h,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2-.6,L,1.6,1.2,S,Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)};
  if(l.t==='korben'){const p=beljebb(ROOMS[r].p,l.be||4);p.forEach((a,i)=>{const b=p[(i+1)%p.length];rud([a[0],a[1],l.z],[b[0],b[1],l.z])})}
  else if(l.t==='szalag')rud([l.x,l.y,l.z],[l.x2,l.y2,l.z2]);
  else if(l.t==='spot')henger(h,l.x,l.y,H-1,4.5,4.5,.9,S),doboz(h,l.x,l.y,H-1.2,8,8,.4,S);
  else if(l.t==='panel')doboz(h,l.x,l.y,H-3,l.m||40,l.m||40,3,S);
  else if(l.t==='fali')doboz(h,l.x,l.y,l.z-9,8,8,18,S);
  else{const q=H-(l.le||60);doboz(h,l.x,l.y,q,.8,.8,l.le||60,'#333333');henger(h,l.x,l.y,q-14,13,13,14,S)}}}
const LAMPA=[[265,171,205,900],[146,530,200,800],[410,415,235,500],[408,595,250,600],[655,110,250,600],[587,340,225,500],[700,300,235,600],[700,430,240,350],[672,590,250,900]];
let mod='nappal',lux=[];
function forrasok(){const f=ROOMS.map(()=>[]),F=ROOMS.map(()=>[0,0,0]),add=(r,p,irany,lm,c,m)=>{const g=ROOMS[r].g;f[g].push({p,irany,lm,c,m});for(let i=0;i<3;i++)F[g][i]+=lm*c[i]};
 if(mod==='nappal')ABL.forEach((w,i)=>{const r=w.r,fg=r[3]>r[2],L=fg?r[3]:r[2],mz=w.z1-w.z0,lm=L*mz/1e4*1700;for(let a=0;a<3;a++)for(let b=0;b<2;b++){const s=L*(a+.5)/3,z=w.z0+mz*(b+.5)/2;add([0,1,3,8][i],fg?[-14,r[1]+s,z]:[r[0]+s,716,z],fg?[1,0,-.25]:[0,-1,-.25],lm/6,[.97,.99,1],1)}});
 if(mod==='este')LAMPA.forEach((l,i)=>add(i,[l[0],l[1],l[2]],null,l[3],kelvin(2800),0));
 for(const [,l] of ledek()){const c=ledSzin(l),r=l.szoba,vonal=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.ceil(L/22));for(let i=0;i<n;i++){const t=(i+.5)/n;add(r,[0,1,2].map(k=>a[k]+(b[k]-a[k])*t),null,l.lm*L/100/n,c,0)}};
  if(l.t==='korben'){const p=beljebb(ROOMS[r].p,Math.max(6,l.be||4));p.forEach((a,i)=>{const b=p[(i+1)%p.length];vonal([a[0],a[1],l.z],[b[0],b[1],l.z])})}
  else if(l.t==='szalag')vonal([l.x,l.y,l.z],[l.x2,l.y2,l.z2]);
  else if(l.t==='spot')add(r,[l.x,l.y,H-2],[0,0,-1],l.lm,c,5);else if(l.t==='panel')add(r,[l.x,l.y,H-4],[0,0,-1],l.lm,c,1);
  else add(r,[l.x,l.y,l.t==='fali'?l.z:H-(l.le||60)-7],null,l.lm,c,0)}
 // szórt fény: a szoba falairól visszaverődve, az ajtónyílásokon át a szomszédba is
 const ossz=[[8,5],[2,5],[0,4],[0,1],[1,2],[2,3]].map(q=>[ROOMS[q[0]].g,ROOMS[q[1]].g,1.7]),A=ROOMS.map(r=>{const p=r.p;return (2*Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0))/2+sokszKer(p)*H)/1e4});A[4]+=A[5];if(ROOMS[2].g===3)A[3]+=A[2];
 let E=ROOMS.map(()=>[0,0,0]);for(let k=0;k<25;k++)E=E.map((e,r)=>[0,1,2].map(i=>{let sz=.6*F[r][i],nv=A[r]*.4;for(const o of ossz){const m=o[0]===r?o[1]:o[1]===r?o[0]:-1;if(m>=0){sz+=o[2]*E[m][i];nv+=o[2]}}return sz/nv}));
 const min=mod==='nappal'?[26,26,27]:[1.1,1.2,1.7];return {f,E:E.map(e=>e.map((v,i)=>v+min[i]))}}
function vilagit(){const L=forrasok(),exp=mod==='nappal'?34:120,ls=ROOMS.map(()=>[0,0]);
 for(const h of halok){const n=h.pos.length/3,out=new Float32Array(n*3);let sj=0,szoba=h.szoba;
  for(let v=0;v<n;v++){if(h.szobak)while(sj<h.szobak.length&&h.szobak[sj][0]<=v)szoba=h.szobak[sj++][1];const g=ROOMS[szoba].g,P=[h.pos[v*3],h.pos[v*3+2],h.pos[v*3+1]],Nn=[h.nor[v*3],h.nor[v*3+2],h.nor[v*3+1]],e=L.E[g].slice();
   if(h.feny){out[v*3]=out[v*3+1]=out[v*3+2]=9;continue}
   for(const q of L.f[g]){const d=[q.p[0]-P[0],q.p[1]-P[1],q.p[2]-P[2]],D2=Math.max(144,d[0]*d[0]+d[1]*d[1]+d[2]*d[2]),D=Math.sqrt(D2),c=(d[0]*Nn[0]+d[1]*Nn[1]+d[2]*Nn[2])/D;if(c<=0)continue;
    let I=q.lm/(4*Math.PI);if(q.irany){const t=-(d[0]*q.irany[0]+d[1]*q.irany[1]+d[2]*q.irany[2])/D;if(t<=0)continue;I=q.lm*(q.m+1)/(2*Math.PI)*Math.pow(t,q.m)}
    const l=I*c/(D2/1e4);e[0]+=l*q.c[0];e[1]+=l*q.c[1];e[2]+=l*q.c[2]}
   if(h.padlo){ls[h.szoba][0]+=(e[0]*.3+e[1]*.6+e[2]*.1);ls[h.szoba][1]++}
   const t=Nn[2]>.5?1:Nn[2]<-.5?.95:Math.abs(Nn[0])>.7?.93:.97;for(let i=0;i<3;i++)out[v*3+i]=t*(1-Math.exp(-e[i]/exp))}
  h.lit=out}
 lux=ls.map(a=>a[1]?a[0]/a[1]:0)}

/* ---------- A teljes jelenet ---------- */
function epit(){falBont();halok=[];tokH=null;const tk=halo('tok','Ajtótokok',4,null,{szobak:[]});tokH=tk;
 for(const r of ROOMS){const p=r.p,x0=Math.min(...p.map(q=>q[0])),y0=r.i===3&&egyben()?359:Math.min(...p.map(q=>q[1]));
  sokszog(halo('padlo-'+r.i,r.n+' – padló',r.i,null,{padlo:1}),p,r.zf,true,x0,y0);
  const mz=MEZO[r.i],md=stilus('mezo-'+r.i);if(mz&&!md.ki){const h=halo('mezo-'+r.i,r.n+' – a padló középső mezője',r.i,md,{mezo:1});mz.forEach(q=>lapos(h,[q[0],q[1],r.zf+.15],[1,0,0],[0,1,0],q[2],q[3],[0,0,1],0,0))}
  const cs=CSIK[r.i],cd=stilus('csik-'+r.i);if(cs&&!cd.ki){const h=halo('csik-'+r.i,r.n+' – díszcsík a padlón',r.i,cd,{mezo:1}),l=cs.par||[[cs.r[0],cs.r[1],cs.r[2],cs.v],[cs.r[0],cs.r[1]+cs.r[3]-cs.v,cs.r[2],cs.v],[cs.r[0],cs.r[1],cs.v,cs.r[3]],[cs.r[0]+cs.r[2]-cs.v,cs.r[1],cs.v,cs.r[3]]];l.forEach(q=>lapos(h,[q[0],q[1],r.zf+.22],[1,0,0],[0,1,0],q[2],q[3],[0,0,1],0,0))}
  sokszog(halo('plafon-'+r.i,r.n+' – mennyezet',r.i,null,{teto:1}),p,H,false,x0,y0);
  const pm=PMEZO[r.i],pd=stilus('pmezo-'+r.i);if(pm&&!pd.ki)lapos(halo('pmezo-'+r.i,r.n+' – a mennyezet középső mezője',r.i,pd,{teto:1,mezo:1}),[pm[0],pm[1],H-1.5],[1,0,0],[0,1,0],pm[2],pm[3],[0,0,-1],0,0);
  falak(r)}
 nyilasok();ablakok();ajtok();fixek();butorok();KON.epit();ELO.epit();ledRajz();falteto();kilatas();
 halok=halok.filter(h=>h.idx.length);vilagit()}
function falteto(){const h=halo('','',0,sz('#3a3f47'),{csakfelul:1,feny:1}),xs=new Set([-30,827]),ys=new Set([-30,732]),be=p=>p.forEach(q=>{xs.add(q[0]);ys.add(q[1])});ROOMS.forEach(r=>be(r.p));NYIL.forEach(o=>o.i!==5&&be(o.p));be([[SZEKR[0],SZEKR[1]],[SZEKR[0]+SZEKR[2],SZEKR[1]+SZEKR[3]]]);
 for(let v=300;v<=525;v+=6)xs.add(v);for(let v=455;v<=492;v+=3)ys.add(v);const X=[...xs].sort((a,b)=>a-b),Y=[...ys].sort((a,b)=>a-b);
 for(let i=0;i<X.length-1;i++)for(let j=0;j<Y.length-1;j++){const w=X[i+1]-X[i],d=Y[j+1]-Y[j];if(w<.05||d<.05)continue;const x=X[i]+w/2,y=Y[j]+d/2;if(roomAt(x,y)>=0||inR(x,y,SZEKR)||NYIL.some(o=>!(o.i===5&&egyben())&&B.inPoly(x,y,o.p)))continue;lapos(h,[X[i],Y[j],H],[1,0,0],[0,1,0],w,d,[0,0,1],0,0,null,900)}}
function kilatas(){const d={t:'kilatas',c:'#bcd3e6'};const k=(r,O,U,n)=>{const h=halo('','',r,d,{csakbent:1,feny:1});h.b=[1,1,3000,-1500];lapos(h,O,U,[0,0,1],3000,1500,n,0,0,null,3000)};
 k(0,[-900,1850,-560],[0,-1,0],[1,0,0]);k(8,[2100,1600,-560],[-1,0,0],[0,-1,0])}
function festKilatas(){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),r=rnd(11),ej=mod!=='nappal',q=g.createLinearGradient(0,0,0,N*.62);q.addColorStop(0,ej?'#0c1426':'#7fb0dd');q.addColorStop(1,ej?'#27314a':'#e6eef4');g.fillStyle=q;g.fillRect(0,0,N,N);
 g.fillStyle=ej?'#141b2a':'#a9b6b0';g.fillRect(0,N*.56,N,N);for(let i=0;i<16;i++){const x=i*34-6+r()*10,w=24+r()*26,t=N*(.45+r()*.1);g.fillStyle=ej?'#1b2334':['#d8d6cc','#cfd2cc','#dccfbb','#c8cdd2'][i%4];g.fillRect(x,t,w,N*.62-t);for(let y=t+4;y<N*.6;y+=7)for(let u=x+3;u<x+w-4;u+=6){g.fillStyle=ej?(r()<.3?'#f1cf83':'#222b3e'):'#8e9aa5';g.fillRect(u,y,3,3.4)}}
 g.fillStyle=ej?'#0f1622':'#7f8b74';for(let i=0;i<70;i++)g.fillRect(r()*N,N*(.6+r()*.05),12,14);g.fillRect(0,N*.64,N,N);return c}

/* ---------- WebGL ---------- */
let gl=null,prog=null,loc={},texek=new Map(),vaszon=null,kell=false,nyitva=false,kivalasztott='';
const VS='attribute vec3 p;attribute vec2 u;attribute vec3 a;attribute vec3 l;uniform mat4 m;varying vec2 vu;varying vec3 va;varying vec3 vl;void main(){vu=u;va=a;vl=l;gl_Position=m*vec4(p,1.0);}';
const FS='precision mediump float;varying vec2 vu;varying vec3 va;varying vec3 vl;uniform sampler2D t;uniform float s;void main(){vec3 c=pow(texture2D(t,vu).rgb*va,vec3(2.2))*min(vl,vec3(1.0));c=pow(c,vec3(0.4545));c=mix(c,vec3(0.15,0.45,1.0),s);gl_FragColor=vec4(c,1.0);}';
function glIndit(){if(gl)return true;gl=vaszon.getContext('webgl',{antialias:true})||vaszon.getContext('experimental-webgl');if(!gl)return false;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o)||'shader');return o};
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
 for(const k of ['p','u','a','l']){loc[k]=gl.getAttribLocation(prog,k);gl.enableVertexAttribArray(loc[k])}for(const k of ['m','t','s'])loc['_'+k]=gl.getUniformLocation(prog,k);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);return true}
function tex(d){const k=JSON.stringify(d)+(d.t==='kilatas'?mod:'');let t=texek.get(k);if(t)return t;const c=d.t==='kilatas'?festKilatas():festMinta(d);t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,8);texek.set(k,t);return t}
function feltolt(){for(const h of regiek){h.gb.forEach(b=>gl.deleteBuffer(b));gl.deleteBuffer(h.ib)}regiek=halok;
 for(const h of halok){h.gb=[h.pos,h.uv,h.alb,h.lit].map(a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a instanceof Float32Array?a:new Float32Array(a),gl.STATIC_DRAW);return b});h.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,h.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(h.idx),gl.STATIC_DRAW)}}
let regiek=[];

/* ---------- Kamera ---------- */
const kam={x:590,y:150,yaw:68,pitch:-6,szem:180,felul:false,oy:25,op:58,od:1150};
const HELY=[[470,60,235,-8],[272,440,222,-14],[480,400,270,-6],[480,670,325,-10],[590,150,68,-8],[587,452,0,-8],[660,306,90,-26],[658,430,90,-22],[590,500,140,-10]];// x, y, irány (0 = a bejárat felé, 90 = jobbra), dőlés
const szor=(a,b)=>{const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o};
function kamera(asp){const R=Math.PI/180;let E,f;
 if(kam.felul){const y=kam.oy*R,p=kam.op*R,d=kam.od*(asp<1?1/Math.max(.5,asp):1);f=[Math.sin(y)*Math.cos(p),-Math.sin(p),-Math.cos(y)*Math.cos(p)];E=[398-f[0]*d,60-f[1]*d,350-f[2]*d]}
 else{const y=kam.yaw*R,p=kam.pitch*R,r=roomAt(kam.x,kam.y);f=[Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)];E=[kam.x,kam.szem+(r>=0?ROOMS[r].zf:0),kam.y]}
 let s=[-f[2],0,f[0]];const l=Math.hypot(s[0],s[2])||1;s=[s[0]/l,0,s[2]/l];const u=[s[1]*f[2]-s[2]*f[1],s[2]*f[0]-s[0]*f[2],s[0]*f[1]-s[1]*f[0]];
 const v=[s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-(s[0]*E[0]+s[1]*E[1]+s[2]*E[2]),-(u[0]*E[0]+u[1]*E[1]+u[2]*E[2]),f[0]*E[0]+f[1]*E[1]+f[2]*E[2],1];
 const fv=kam.felul?45:asp<1?82:68,t=1/Math.tan(fv*R/2),n=kam.felul?60:4,F=6000,pr=[t/asp,0,0,0,0,t,0,0,0,0,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0];return {m:szor(pr,v),E,f,s,u,t,asp}}
const latszik=h=>h.felso&&modul(h).rejtve(h)?false:kam.felul?!h.teto&&!h.csakbent:!h.csakfelul;
function rajzol(){const d=Math.min(window.devicePixelRatio||1,2),w=Math.round(vaszon.clientWidth*d),h=Math.round(vaszon.clientHeight*d);if(!w||!h)return;if(vaszon.width!==w||vaszon.height!==h){vaszon.width=w;vaszon.height=h}
 gl.viewport(0,0,w,h);kam.felul?gl.clearColor(.9,.92,.95,1):gl.clearColor(.75,.83,.9,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const KM=kamera(w/h).m;let elozo=null;gl.uniformMatrix4fv(loc._m,false,new Float32Array(KM));gl.activeTexture(gl.TEXTURE0);gl.uniform1i(loc._t,0);
 for(const q of halok){if(!latszik(q)||!q.gb)continue;const hz=huz&&(q.butor===huz.id||q.butor&&huz.vele.has(q.butor)),mm=hz?huz:q.test||null;if(mm!==elozo){elozo=mm;gl.uniformMatrix4fv(loc._m,false,new Float32Array(hz?szor(KM,huzMatrix()):mm?szor(KM,modul(q).matrix(q)):KM))}gl.bindTexture(gl.TEXTURE_2D,tex(q.def));gl.uniform1f(loc._s,kijelolt(q)&&villan>0||(q.led&&q.led===kivLed||q.butor&&q.butor===kivB)&&villan>0?.28:0);
  [['p',3],['u',2],['a',3],['l',3]].forEach((k,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,q.gb[i]);gl.vertexAttribPointer(loc[k[0]],k[1],gl.FLOAT,false,0,0)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.ib);gl.drawElements(gl.TRIANGLES,q.idx.length,gl.UNSIGNED_SHORT,0)}}
let konyhaKell=false,villan=0,utolso=0,epitKell=true,fut=false;const gomb={},bot={x:0,y:0};
const piszkos=()=>{fix2=null;epitKell=true;kerj();panel()};
const kerj=()=>{kell=true;if(nyitva&&!fut){fut=true;utolso=0;requestAnimationFrame(kor)}};
/* Szemmagasság: állva 180, guggolva 100 (Dávid kérése, 12-31). A Shift vagy a C: röviden nyomva lent marad, nyomva tartva addig guggol, amíg tartja. */
const ALLO=180,GUGGOLO=100;let guggol=false,szemCel=0,gugIdo=0,gugVolt=false;
function gugJel(){const b=$('v3gug');if(b){b.textContent=guggol?'Felállás':'Guggolás';b.setAttribute('aria-pressed',guggol);b.classList.toggle('on',guggol)}}
function allj(sz){guggol=false;szemCel=0;kam.szem=sz||ALLO;gugJel()}
function gugg(be){if(kam.felul)return;guggol=be;szemCel=be?GUGGOLO:ALLO;gugJel();kerj()}
const gugLe=()=>{gugVolt=guggol;gugIdo=Date.now();if(!guggol)gugg(true)},gugFel=()=>{if(!gugIdo)return;const hosszan=Date.now()-gugIdo>300;gugIdo=0;if(gugVolt||hosszan)gugg(false)};
function lep(dt){let mozog=false;if(szemCel&&!kam.felul){const k=szemCel-kam.szem;if(Math.abs(k)<.5){kam.szem=szemCel;szemCel=0}else kam.szem+=k*Math.min(1,dt*11);kell=mozog=true}return seta(dt)||mozog}
function seta(dt){let e=(gomb.w?1:0)-(gomb.s?1:0)-bot.y,o=(gomb.d?1:0)-(gomb.a?1:0)+bot.x,f=(gomb.e?1:0)-(gomb.q?1:0);if(f){kam.yaw+=f*90*dt;kell=true}if(kam.felul||(!e&&!o))return !!f;const l=Math.hypot(e,o);if(l>1){e/=l;o/=l}
 const y=kam.yaw*Math.PI/180,v=(guggol?120:190)*dt,dx=(Math.sin(y)*e+Math.cos(y)*o)*v,dy=(-Math.cos(y)*e+Math.sin(y)*o)*v;if(szabad(kam.x+dx,kam.y))kam.x+=dx;if(szabad(kam.x,kam.y+dy))kam.y+=dy;if(!szemCel){const c=guggol?GUGGOLO:ALLO;if(kam.szem!==c)szemCel=c}kell=true;return true}
function kor(t){if(!nyitva){fut=false;return}const eltelt=utolso?Math.min(.6,(t-utolso)/1000):.016,dt=Math.min(.05,eltelt);utolso=t;let m=lep(dt);let km=false;if(!epitKell)for(let q=eltelt;q>.001;q-=.04){const e1=KON.lep(Math.min(q,.04)),e2=ELO.lep(Math.min(q,.04));if(e1||e2)km=true;else break}if(km){m=true;kell=true;konyhaKell=true}else if(konyhaKell){konyhaKell=false;panel()}if(ful==='felulet'&&!kam.felul&&csop(kamR())[0]!==szinR)szobaValt();if(ful==='dekor'&&csop(kamR())[0]!==szinR){szinR=csop(kamR())[0];if(!kivB)panel()}if(ful==='bejar'&&pmod()!==pmodVolt){panel();szobaSzol()}if(villan>0){villan-=dt;kell=true}
 if(epitKell){epitKell=false;epit();feltolt();luxIr()}if(kell){kell=false;rajzol();fogok()}if(m||villan>0||kell||epitKell||KON.dolga()||ELO.dolga())requestAnimationFrame(kor);else fut=false}

/* ---------- Kijelölés koppintással ---------- */
function sugar(cx,cy){const r=vaszon.getBoundingClientRect(),k=kamera(r.width/r.height),x=((cx-r.left)/r.width*2-1)*k.asp/k.t,y=(1-(cy-r.top)/r.height*2)/k.t;return {o:k.E,d:[0,1,2].map(i=>k.f[i]+k.s[i]*x+k.u[i]*y)}}
function talalat(s0,szur){let jo=null,bt=1e9;for(const h of halok){if(!latszik(h)||h.csakbent||szur&&!szur(h))continue;const moz=h.test?modul(h).vissza(h):null,s=moz?sugarBe(s0,moz.i):s0;const P=h.pos,I=h.idx;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,e1=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],e2=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],d=s.d,q=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]],det=e1[0]*q[0]+e1[1]*q[1]+e1[2]*q[2];if(det<1e-7)continue;
   const T=[s.o[0]-P[a],s.o[1]-P[a+1],s.o[2]-P[a+2]],u=(T[0]*q[0]+T[1]*q[1]+T[2]*q[2])/det;if(u<0||u>1)continue;const w=[T[1]*e1[2]-T[2]*e1[1],T[2]*e1[0]-T[0]*e1[2],T[0]*e1[1]-T[1]*e1[0]],v=(d[0]*w[0]+d[1]*w[1]+d[2]*w[2])/det;if(v<0||u+v>1)continue;
   const t=(e2[0]*w[0]+e2[1]*w[1]+e2[2]*w[2])/det;if(t>1&&t<bt-(h.mezo?.5:0)){bt=t;jo={h,p:[s0.o[0]+s0.d[0]*t,s0.o[2]+s0.d[2]*t,s0.o[1]+s0.d[1]*t],n:[h.nor[a],h.nor[a+2],h.nor[a+1]]}}}}return jo}
const sugarBe=(s,i)=>{const f=(v,w)=>[0,1,2].map(r=>i[r*4]*v[0]+i[r*4+1]*v[2]+i[r*4+2]*v[1]+(w?i[r*4+3]:0)),o=f(s.o,1),d=f(s.d,0);return {o:[o[0],o[2],o[1]],d:[d[0],d[2],d[1]]}};
const mozgat=()=>ful==='bejar'||ful==='dekor',dekR=()=>csop(kamR())[0];
let ful='bejar',kivLed='',rak=null,elso=null,uzenet='';
function koppint(x,y){const t=talalat(sugar(x,y));if(!t)return;if(rak){ledRak(t);return}
 const h=t.h;if(ful==='led'){if(h.led){kivLed=h.led;villan=.8;panel(true);kerj()}return}
 if(ful==='felulet'){// Színezés: semmi nem nyílik ki, csak kiválasztjuk
  if(h.butor){kivalasztott='butor:'+h.butor;kivB=h.butor;kivE='';kivCimke=h.cimke||'Bútor';egesz=false}
  else if(h.led){ful='led';kivLed=h.led}
  else if(!h.kulcs){uzen('Ez csak díszlet, ennek nem állítható a színe.');return}
  else{kivalasztott=h.kulcs;kivE=h.egyedi||'';kivCimke=cimke(h);kivResz=h.resznev||'';kivH=h;kivB='';egesz=!!h.alkatresz;if(h.fal){kivFal=h.kulcs;kivNev=kivCimke;kivalasztott=h.kulcs.replace('-also','');egesz=true}}
  szinR=csop(kamR())[0];
  villan=.8;uzenet='';$('v3p').classList.remove('zart');zNyil();panel(true);$('v3b').scrollTop=0;kerj();return}
 // Bejárás: minden úgy működik, mint az igazi
 if(!h.nyit&&h.ajto===undefined&&!h.butor){const s=sugar(x,y),dt=Math.hypot(t.p[0]-s.o[0],t.p[1]-s.o[2],t.p[2]-s.o[1])/Math.hypot(...s.d);let leg=null;for(const [id,it] of B.S.items){if(!B.lat(it))continue;const q=dobozon(s,it);if(q&&q.t<dt-1&&(!leg||q.t<leg.t))leg={t:q.t,id}}
  if(leg){uzenet='';kivB=leg.id;villan=.8;if(window.innerWidth>900)$('v3p').classList.remove('zart');zNyil();panel(true);kerj();return}}
 if(h.nyit){modul(h).kapcsol(h.nyit);kivB='';panel(true);return}
 if(h.ajto!==undefined){zart[h.ajto]=!zart[h.ajto];kivB='';piszkos();return}
 const nyk=h.butor&&{gardrob:'gard',alacsony:'alacs',tarolofal:'tarolo',emelveny:'kosar',zuhanyf:'fugg'}[B.catOf(B.S.items.get(h.butor)||{}).kind];if(nyk){SZ.elo[nyk]=!SZ.elo[nyk];kivB=h.butor;piszkos();panel(true);return}
 if(h.butor){uzenet='';kivB=h.butor;villan=.8;if(window.innerWidth>900)$('v3p').classList.remove('zart');zNyil();panel(true);kerj();return}
 if(kivB){kivB='';panel(true)}}
let uzIdo=0;
function uzen(t){const u=$('v3u');if(!u||!t)return;u.textContent=t;u.classList.add('on');clearTimeout(uzIdo);uzIdo=setTimeout(()=>u.classList.remove('on'),4500)}
// kijelöl egy bútort, és odafordítja a nézőt (ha másik helyiségben van, átviszi)
function valassz(id){const it=B.S.items.get(id);if(!it)return;kivB=id;villan=.8;$('v3b').scrollTop=0;if(window.innerWidth<=900){$('v3p').classList.add('zart');zNyil()}if(!kam.felul){const r=roomAt(it.x,it.y),c=B.catOf(it),tav=()=>Math.hypot(it.x-kam.x,it.y-kam.y);if(r>=0&&(roomAt(kam.x,kam.y)!==r||tav()<110)){kam.x=HELY[r][0];kam.y=HELY[r][1]}
  allj();kam.yaw=Math.atan2(it.x-kam.x,kam.y-it.y)*180/Math.PI;kam.pitch=Math.max(-60,-Math.atan2(ALLO-15-(c.z||0)-(c.h||80)/2,Math.max(60,tav()))*180/Math.PI)}kerj()}
const zNyil=()=>{$('v3z').textContent=$('v3p').classList.contains('zart')?'▴':'▾'};
const nyitottak=new Set();
const res=(d,c,h)=>'<details class="res" data-d="'+d+'"'+(nyitottak.has(d)?' open':'')+'><summary>'+esc(c)+'</summary>'+h+'</details>';
let pmodVolt;
const pmod=()=>{if(kam.felul)return null;const r=roomAt(kam.x,kam.y);return r===8?KON:r===4||r===5?ELO:r===0||r===1?SZ.mod[r]:r===2||r===3?SZ.mod[3]:r===6?SZ.mod[4]:null};
// telefonon a panel csukva van: belépéskor szólunk, hogy itt lehet választani
function szobaSzol(){if(pmodVolt&&pmodVolt.r!==undefined&&$('v3p').classList.contains('zart'))uzen(SZ.SZOBA[pmodVolt.r].n+(SZ.SZOBA[pmodVolt.r].v.length>1?': '+SZ.SZOBA[pmodVolt.r].v.length+' elrendezés közül választhatsz.':': itt teheted be a berendezést.')+' Nyisd ki a panelt a ▴ gombbal.')}
function pBejar(){pmodVolt=pmod();if(kam.felul&&!kivB)return SZ.valaszto(0)+SZ.valaszto(1)+SZ.valaszto(3)+SZ.valaszto(6)+SZ.sajatHtml(0);if(kivB&&B.S.items.has(kivB)&&B.lat(B.S.items.get(kivB)))return pButor()+'<br><button data-a="kesz">Kész</button>';
 return '<p class="small">Koppints ajtóra, fiókra: kinyílik. Koppints egy bútorra, utána húzhatod, emelheted.</p>'+(kam.felul?'':'<button data-a="szonyeg">+ Szőnyeg ide</button>')+(pmodVolt?pmodVolt.panelHtml():'<button data-a="ujbutor">+ Új bútor a felülnézetben</button>')}
function pDekor(){if(kivB&&B.S.items.has(kivB)&&B.lat(B.S.items.get(kivB)))return '<button data-a="kesz" class="pri">← Vissza a dekorációhoz</button><br>'+pButor();return DEK.panelHtml(dekR())}
let kivE='',kivResz='';
let kivCimke='',kivH=null,kivB='';
/* ---------- Bútor húzása, emelése, forgatása a képen ----------
   Kijelölt bútor: húzva a padlón (vagy ha fel van emelve és falnál van, a falon) megy, a ↕ fogantyú emeli, a ⟲ ⟳ forgat.
   Húzás közben csak a bútor mátrixa változik (huzMatrix), a jelenet a letételkor épül újra. A magasság: it.m.z, a padlótól. */
let huz=null;
const butorC=it=>B.catOf(it),butorH=c=>c.h||MAG[c.kind]||80,vesz=v=>String(Math.round(v*10)/10).replace('.',','),zfAt=(x,y)=>{const r=roomAt(x,y);return r>=0?ROOMS[r].zf:0};
const emelt=(it,z)=>{const c=butorC(it),m=mix(it.m||{},{w:c.w,d:c.d,z:Math.round(z)});if(c.h)m.h=c.h;return mix(it,{m})};
const kiter=(it,n)=>{const c=butorC(it),a=(it.r||0)*Math.PI/180;return Math.abs(Math.cos(a)*n[0]+Math.sin(a)*n[1])*c.w/2+Math.abs(-Math.sin(a)*n[0]+Math.cos(a)*n[1])*c.d/2};
const elek=r=>r.p.map((a,i)=>{const b=r.p[(i+1)%r.p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];return {a,u,n:[-u[1],u[0]],L}});
// a falon belül tartja, és 8 cm-en belül a falhoz húzza; ahol a szomszéd tér nyitott (nincs fal), ott átenged
function falhoz(it,szoba){const r=ROOMS[szoba];if(!r)return it;let x=it.x,y=it.y;for(let k=0;k<2;k++)for(const e of elek(r)){const t=kiter(it,e.n),o=kiter(it,e.u),d=(x-e.a[0])*e.n[0]+(y-e.a[1])*e.n[1],s=(x-e.a[0])*e.u[0]+(y-e.a[1])*e.u[1];if(d>t+8||s+o<1||s-o>e.L-1)continue;
  let nyitott=true;for(let i=0;i<=6&&nyitott;i++){const q=s-o+1+(2*o-2)*i/6,h=[-3,-12].every(m=>walkable(e.a[0]+e.u[0]*q+e.n[0]*m,e.a[1]+e.u[1]*q+e.n[1]*m));nyitott=h}
  if(!nyitott){x+=e.n[0]*(t-d);y+=e.n[1]*(t-d)}}
 return mix(it,{x:Math.round(x*10)/10,y:Math.round(y*10)/10})}
// a bútor háta mögötti fal síkja, ha legfeljebb 15 cm-re van
function hatfal(it){const c=butorC(it),a=(it.r||0)*Math.PI/180,n=[-Math.sin(a),Math.cos(a)],p=[it.x-n[0]*c.d/2,it.y-n[1]*c.d/2];let t=0;while(t<=15&&walkable(p[0]-n[0]*(t-.5),p[1]-n[1]*(t-.5)))t++;return t<=15?{p,n}:null}
const sik=(s,O,n)=>{const d=s.d[0]*n[0]+s.d[2]*n[1];if(Math.abs(d)<1e-4)return null;const t=((O[0]-s.o[0])*n[0]+(O[1]-s.o[2])*n[1])/d;return t>1?[s.o[0]+s.d[0]*t,s.o[2]+s.d[2]*t,s.o[1]+s.d[1]*t]:null};
const vizsz=(s,z)=>{const t=(z-s.o[1])/s.d[1];return t>1&&t<3000&&isFinite(t)?[s.o[0]+s.d[0]*t,s.o[2]+s.d[2]*t]:null};
function vetit(x,y,z){const r=vaszon.getBoundingClientRect(),k=kamera(r.width/r.height),d=[x-k.E[0],z-k.E[1],y-k.E[2]],p=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],f=p(d,k.f);return f<5?null:{x:r.left+(p(d,k.s)/f*k.t/k.asp+1)/2*r.width,y:r.top+(1-p(d,k.u)/f*k.t)/2*r.height,cm:f*2/(k.t*r.height)}}
// a sugár és a bútor befoglaló doboza: a polc nyílásánál, az asztal lábai közt is meg lehessen fogni
function dobozon(s,it){const c=butorC(it);if(c.L||c.kind==='ldesk')return null;const a=(it.r||0)*Math.PI/180,C=Math.cos(a),S=Math.sin(a),z=zfAt(it.x,it.y)+(c.z||0),x=s.o[0]-it.x,y=s.o[2]-it.y,o=[x*C+y*S,-x*S+y*C,s.o[1]],d=[s.d[0]*C+s.d[2]*S,-s.d[0]*S+s.d[2]*C,s.d[1]],A=[-c.w/2,-c.d/2,z],F=[c.w/2,c.d/2,z+butorH(c)];let be=1,ki=1e9;
 for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-9){if(o[i]<A[i]||o[i]>F[i])return null;continue}const p=(A[i]-o[i])/d[i],q=(F[i]-o[i])/d[i];be=Math.max(be,Math.min(p,q));ki=Math.min(ki,Math.max(p,q))}
 return be<ki?{t:be,p:[s.o[0]+s.d[0]*be,s.o[2]+s.d[2]*be,s.o[1]+s.d[1]*be]}:null}
// séta közben csak oda vihető át a bútor, ahová fal nélkül odalátni
const lathato=(x,y)=>{const n=Math.ceil(Math.hypot(x-kam.x,y-kam.y)/6);for(let i=1;i<n;i++)if(!walkable(kam.x+(x-kam.x)*i/n,kam.y+(y-kam.y)*i/n))return false;return true};
function huzKezd(t,cx,cy,mod){const it=B.S.items.get(kivB);if(!it)return false;if(it.lock){uzen('Ez a bútor zárolva van. A felülnézetben oldhatod fel.');return false}
 const c=butorC(it),z=c.z||0,zf=zfAt(it.x,it.y),r=roomAt(it.x,it.y);huz={id:kivB,it0:it,it,mod,cx,cy,z0:z,szoba:r>=0?r:0,el:false,vele:new Set(B.vele(it,it).map(q=>q[0]))};
 if(mod==='emel'){const v=vetit(it.x,it.y,zf+z+butorH(c)/2);huz.cm=(v?v.cm:1)/(kam.felul?Math.max(.35,Math.cos(kam.op*Math.PI/180)):1);return true}
 const f=z>0?hatfal(it):null;
 if(f){const g=sik(sugar(cx,cy),f.p,f.n)||[it.x,it.y,zf+z];huz.mod='fal';huz.f=f;huz.du=(g[0]-it.x)*f.n[1]-(g[1]-it.y)*f.n[0];huz.dz=g[2]-zf-z;return true}
 huz.mod='padlo';const szemZ=kam.felul?1e4:kam.szem+zfAt(kam.x,kam.y);
 if(t.p[2]<szemZ-35){huz.h=t.p[2];huz.p0=t.p}else{const v=vetit(it.x,it.y,zf);huz.h=zf;huz.p0=[it.x,it.y];huz.tol=v?[v.x-cx,v.y-cy]:[0,400]}
 return true}
function huzMegy(cx,cy){const h=huz,c=butorC(h.it);h.el=true;
 if(h.mod==='emel'){let z=h.z0-(cy-h.cy)*h.cm;const max=262-butorH(c);let jo=[0];for(const [id,o] of B.S.items)if(id!==h.id&&B.lat(o)){const q=butorC(o),a=(o.r||0)*Math.PI/180,dx=h.it.x-o.x,dy=h.it.y-o.y;if(q.kind!=='rug'&&Math.abs(dx*Math.cos(a)+dy*Math.sin(a))<q.w/2&&Math.abs(-dx*Math.sin(a)+dy*Math.cos(a))<q.d/2)jo.push((q.z||0)+butorH(q))}// padlóra, bútor tetejére ráugrik
  for(const j of jo)if(Math.abs(z-j)<5)z=j;h.it=emelt(h.it,Math.max(0,Math.min(max,z)))}
 else if(h.mod==='fal'){const s=sugar(cx,cy),itt=roomAt(kam.x,kam.y),t=talalat(s,q=>{const m=/^fal-(\d)-/.exec(q.kulcs||'');return m&&(kam.felul||+m[1]===itt||+m[1]===h.szoba)});let g=null;
  if(t&&Math.abs(t.n[2])<.1){h.f={p:[t.p[0],t.p[1]],n:[t.n[0],t.n[1]]};g=t.p;const r=roomAt(g[0]+t.n[0]*5,g[1]+t.n[1]*5);if(r>=0)h.szoba=r}else g=sik(s,h.f.p,h.f.n);
  if(g){const n=h.f.n,zf=ROOMS[h.szoba].zf;let u=mix(h.it,{r:((Math.round(Math.atan2(-n[0],n[1])*1800/Math.PI)/10)%360+360)%360,x:g[0]-h.du*n[1]+n[0]*c.d/2,y:g[1]+h.du*n[0]+n[1]*c.d/2});u=falhoz(u,h.szoba);let z=g[2]-zf-h.dz;if(z<4)z=0;h.it=emelt(u,Math.max(0,Math.min(262-butorH(c),z)))}}
 else{const s=h.tol?sugar(cx+h.tol[0],cy+h.tol[1]):sugar(cx,cy),g=vizsz(s,h.h);if(g){const x=h.it0.x+g[0]-h.p0[0],y=h.it0.y+g[1]-h.p0[1],r=roomAt(x,y);if(r>=0&&(kam.felul||lathato(x,y)))h.szoba=r;const p=ROOMS[h.szoba].p,X=p.map(q=>q[0]),Y=p.map(q=>q[1]);h.it=falhoz(mix(h.it,{x:Math.max(Math.min(...X),Math.min(Math.max(...X),x)),y:Math.max(Math.min(...Y),Math.min(Math.max(...Y),y))}),h.szoba)}}
 h.gond=null;kerj()}
function huzVege(jo){const h=huz;huz=null;if(!h)return;vaszon.style.cursor='';if(jo&&h.el&&B.S.items.has(h.id))mentB(h.id,h.it);else kerj();panel(true)}
function huzMatrix(){const a0=huz.it0,b=huz.it,a=((b.r||0)-(a0.r||0))*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dz=(butorC(b).z||0)+ROOMS[huz.szoba].zf-huz.z0-zfAt(a0.x,a0.y);return [c,0,s,0,0,1,0,0,-s,0,c,0,b.x-a0.x*c+a0.y*s,dz,b.y-a0.x*s-a0.y*c,1]}
// a fogantyúk és a felirat a bútor fölött
function fogok(){const f=$('v3fog');if(!f)return;const it=mozgat()&&kivB?(huz?huz.it:B.S.items.get(kivB)):null,c=it&&B.lat(it)?butorC(it):null,z=c?c.z||0:0,v=c?vetit(it.x,it.y,(huz?ROOMS[huz.szoba].zf:zfAt(it.x,it.y))+z+butorH(c)):null;if(!v){f.style.display='none';return}
 // a bútor teljes körvonala a képen: a fogantyúk fölé (ha ott nincs hely, alá) kerülnek, hogy a bútort meg lehessen fogni
 let fent=v.y,lent=v.y;{const a=(it.r||0)*Math.PI/180,z0=(huz?ROOMS[huz.szoba].zf:zfAt(it.x,it.y))+z;for(const i of [-.5,.5])for(const j of [-.5,.5])for(const q of [0,butorH(c)]){const k=vetit(it.x+i*c.w*Math.cos(a)-j*c.d*Math.sin(a),it.y+i*c.w*Math.sin(a)+j*c.d*Math.cos(a),z0+q);if(k){fent=Math.min(fent,k.y);lent=Math.max(lent,k.y)}}}
 f.style.display='';$('v3fe1').style.display=c.kind==='rug'?'none':'';f.classList.toggle('huz',!!(huz&&huz.el));const p=huz?huz.gond||(huz.gond=B.gondok(it,kivB)):B.gond(kivB),r=vaszon.getBoundingClientRect();
 const t=(p.length?(p.some(q=>q[0]==='b')?'✕ ':'! ')+p[0][1]:'✓ Elfér')+(z?' · padlótól '+vesz(z)+' cm':'');if($('v3fs').textContent!==t){$('v3fs').textContent=t;$('v3fs').className=p.some(q=>q[0]==='b')?'b':p.length?'w':'o'}$('v3fn').textContent=c.name;
 const w=f.offsetWidth,m=f.offsetHeight;f.style.left=Math.max(8,Math.min(r.width-w-8,v.x-r.left-w/2))+'px';const alja=r.height-m-(window.innerWidth<=900?124:12);let y=fent-r.top-m-10;if(y<8)y=lent-r.top+10<=alja?lent-r.top+10:8;f.style.top=Math.max(8,Math.min(alja,y))+'px'}
const forgat=(it,f)=>falhoz(mix(it,{r:((Math.round((it.r||0)/90)*90+f)%360+360)%360}),Math.max(0,roomAt(it.x,it.y)));
/* Méret: ugyanaz, mint a felülnézetben (B.meretUj), egy darab saját mérete az it.m-ben */
function meretHtml(it){const c=butorC(it);if(c.kind==='rug')return '';const mez=(k,l,v)=>'<div class="emel"><label for="mr-'+k+'">'+l+'</label><div><button data-mm="'+k+':-5" aria-label="'+l+': 5 centivel kevesebb">−</button><input id="mr-'+k+'" data-v="mr-'+k+'" type="number" inputmode="numeric" value="'+esc(Math.round(v*10)/10)+'"><button data-mm="'+k+':5" aria-label="'+l+': 5 centivel több">+</button></div></div>',L=B.isL(c);
 return '<div class="mrk">'+mez('w','Szélesség',c.w)+mez('d','Mélység',c.d)+(c.kind==='falipolc'?'':mez('h','Magasság',B.magas(c)))+(L?mez('aw','Szár szélessége',c.aw||40)+mez('ad','Fő rész mélysége',c.ad||60):'')+'</div>'+(B.LEHET_L.test(c.kind)?'<div class="seg"><button data-mm="egy" class="'+(L?'':'on')+'">Egyenes</button><button data-mm="ell" class="'+(L?'on':'')+'">L alakú</button>'+(L?'<button data-mm="flip">Szár a másik oldalra</button>':'')+'</div>':'')+(it.m&&it.m.w!==undefined&&!it.m.fel?'<button data-mm="er">Eredeti méret</button>':'')}
function meretez(k,v){const it=B.S.items.get(kivB);if(!it)return;if(it.lock){uzen('Ez a bútor zárolva van. A felülnézetben oldhatod fel.');return}let n=null;if(k==='egy'||k==='ell')n=B.formaUj(it,k==='ell');else if(k==='flip')n=mix(it,{flip:!it.flip});else if(k==='er')n=B.eredetiUj(it);else{const c=butorC(it),e=B.meretUj(it,k,v===undefined?0:typeof v==='string'?(k==='h'?B.magas(c):c[k]||0)+ +v:v);n=e.n;if(e.uzen)uzen(e.uzen)}if(n)mentB(kivB,n);panel(true)}
function pButor(){const it=B.S.items.get(kivB);if(!it||!B.lat(it))return '<p class="small">Koppints egy bútorra a képen, és itt mozgathatod.</p>';const c=butorC(it),b=(k,n,l)=>'<button data-b="'+k+'"'+(l?' aria-label="'+l+'"':'')+'>'+n+'</button>',p=B.gond(kivB);
 return '<b class="cim">'+esc(c.name)+'</b><p class="small">'+[c.w,c.d].concat(c.h||[]).map(v=>esc(vesz(v))).join(' × ')+' cm'+(c.h?' (széles × mély × magas)':'')+'</p>'+(p.length?p.map(q=>'<p class="uz">'+esc(q[1])+'</p>').join(''):'<p class="small">✓ Elfér, semmibe nem ütközik.</p>')
 +(c.kind==='rug'?szonyegHtml(it,true)+'<p class="small"><b>Húzd</b> a képen oda, ahová szeretnéd.</p>':'<p class="small"><b>Húzd</b> a képen oda, ahová szeretnéd. A <b>↕</b> fogantyúval emeled fel; ha a falnál van, utána a falon húzhatod tovább.</p>'
 +'<div class="emel"><label for="bz">Magasság a padlótól (cm)</label><div>'+b('le','−','5 centivel lejjebb')+'<input id="bz" data-v="bz" type="number" inputmode="numeric" min="0" max="'+Math.floor(262-butorH(c))+'" value="'+Math.round(c.z||0)+'">'+b('fel','+','5 centivel feljebb')+(c.z?b('fold','Padlóra'):'')+'</div></div>')
 +(c.kind==='rug'?'':'<p class="alc">Méret (cm)</p>'+meretHtml(it))+'<div class="seg">'+b('fb','⟲ Forgat')+b('fj','⟳ Forgat')+b('tor','Kivesz')+'</div>'
 +res('centi','Centire pontosan','<p class="small">A nyilak ahhoz igazodnak, amerre éppen nézel.</p><div class="nyil"><i></i>'+b('t1','↑ 1 cm')+'<i></i>'+b('b1','← 1 cm')+b('k1','↓ 1 cm')+b('j1','→ 1 cm')+'</div>')}
/* Szőnyeg: a felület, a forma, a méret az it.m-ben van (fel, alak, w, d), a szín az it.szin-ben */
const SZFEL=[['bolyhos','Bolyhos'],['rovid','Rövid szálú'],['szott','Szövött'],['csikos','Csíkos']],SZMER=[[80,150],[120,170],[160,230],[200,250],[200,300]];
function szonyegHtml(it,szinnel){const c=butorC(it),fel=c.fel||'rovid',s=it.szin||c.color||'',g=(k,n,on)=>'<button data-rg="'+k+'" class="'+(on?'on':'')+'" aria-pressed="'+!!on+'">'+n+'</button>';
 return '<p class="small">Felület</p><div class="seg">'+SZFEL.map(f=>g('fel:'+f[0],f[1],fel===f[0])).join('')+'</div>'
 +(szinnel?'<p class="small">Szín</p><div class="pal">'+PAL.map(p=>'<button data-rg="szin:'+p[1]+'" class="'+(s===p[1]?'on':'')+'" style="background:'+p[1]+'" title="'+p[0]+'" aria-label="'+p[0]+'"></button>').join('')+'</div><div class="fg">'+szinM('rgszin','Saját szín',/^#[0-9a-f]{6}$/i.test(s)?s:'#efe6d6')+'</div>':'')
 +'<p class="small">Méret</p><div class="seg">'+SZMER.map(m=>g('mer:'+m.join('x'),m.join('×'),Math.min(c.w,c.d)===m[0]&&Math.max(c.w,c.d)===m[1])).join('')+'</div><div class="fg">'+szam('rgw','Szélesség (cm)',c.w,'min="30" max="500"')+szam('rgd','Hosszúság (cm)',c.d,'min="30" max="500"')+'</div>'
 +'<div class="seg">'+g('alak:','Szögletes',c.alak!=='kerek')+g('alak:kerek','Kerek',c.alak==='kerek')+'</div>'}
function szonyegAllit(k,x){const it=B.S.items.get(kivB);if(!it||butorC(it).kind!=='rug')return;if(it.lock){uzen('Ez a szőnyeg zárolva van. A felülnézetben oldhatod fel.');return}
 if(k==='szin'){ment('items',kivB,mix(it,{szin:x}));panel(true);return}
 const c=butorC(it),m=mix(it.m||{},{w:c.w,d:c.d});if(k==='mer'){const p=x.split('x').map(Number),f=c.w>c.d;m.w=f?p[1]:p[0];m.d=f?p[0]:p[1]}else m[k]=x;ment('items',kivB,mix(it,{m}));panel(true)}
// új szőnyeg annak a helyiségnek a közepére, ahol a néző áll
function ujSzonyeg(){const r=ROOMS[Math.max(0,roomAt(kam.x,kam.y))].p,X=r.map(q=>q[0]),Y=r.map(q=>q[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),a=x1-x0,b=y1-y0,k=t=>Math.max(30,Math.floor(t/10)*10),w=k(Math.min(a-20,a>b?230:160)),d=k(Math.min(b-20,a>b?160:230)),id='sz-'+B.uid();
 ment('items',id,{plan:plan(),cat:'szonyeg',x:Math.round((x0+x1)/2),y:Math.round((y0+y1)/2),r:0,snap:{name:'Szőnyeg',w,d,kind:'rug',cat:'Egyéb',clr:0,color:'#efe6d6',fel:'bolyhos'}});valassz(id);panel(true)}
function emelRe(z){const it=B.S.items.get(kivB);if(!it)return;if(it.lock){uzen('Ez a bútor zárolva van. A felülnézetben oldhatod fel.');return}z=Math.max(0,Math.min(262-butorH(butorC(it)),z));if(Math.round(z)!==Math.round(butorC(it).z||0))mentB(kivB,emelt(it,z));panel(true)}
function butorMozdit(k){const it=B.S.items.get(kivB);if(!it)return;if(it.lock){uzen('Ez a bútor zárolva van. A felülnézetben oldhatod fel.');return}uzenet='';if(k==='tor'){mentB(kivB,null);kivB='';panel(true);return}
 const z=butorC(it).z||0;if(k==='fel'||k==='le'){emelRe(z+(k==='fel'?5:-5));return}if(k==='fold'){emelRe(0);return}
 let u;if(k==='fb'||k==='fj')u=forgat(it,k==='fj'?90:-90);else{const n=+k.slice(1),y=Math.round((kam.felul?kam.oy:kam.yaw)/90)*90*Math.PI/180+({t:0,j:1,k:2,b:3})[k[0]]*Math.PI/2;u=mix(it,{x:Math.round((it.x+Math.sin(y)*n)*10)/10,y:Math.round((it.y-Math.cos(y)*n)*10)/10})}mentB(kivB,u);panel(true)}
function ledRak(t){const r=Math.max(0,roomAt(t.p[0]+t.n[0]*3,t.p[1]+t.n[1]*3)),p=t.p.map((v,i)=>Math.round((v+t.n[i]*2)*10)/10),a=LALAP[rak];
 if(rak==='szalag'){if(!elso){elso={p,r};uzenet='Most koppints a szalag másik végére.';panel(true);return}
  const b=p.slice(),e=elso.p,d=[0,1,2].map(i=>Math.abs(b[i]-e[i])),m=Math.max(...d);[0,1,2].forEach(i=>{if(d[i]<m*.08)b[i]=e[i]});ujLed(mix({t:'szalag',szoba:elso.r,x:e[0],y:e[1],z:e[2],x2:b[0],y2:b[1],z2:b[2]},a));return}
 ujLed(mix({t:rak,szoba:r,x:Math.round(p[0]),y:Math.round(p[1]),z:Math.round(p[2])},a))}
function ujLed(l){const id='l-'+B.uid();l.plan=plan();rak=null;elso=null;uzenet='';kivLed=id;ment('ledek',id,l);if(mod==='nappal')uzenet='Lerakva. A fényét Este vagy Csak LED módban látod jól.';panel(true)}

/* ---------- Saját kép: négy sarok, kiegyenesítés, színek ---------- */
function homog(q){// egységnégyzet -> négyszög
 const [a,b,c,d]=q,dx1=b[0]-c[0],dx2=d[0]-c[0],dx3=a[0]-b[0]+c[0]-d[0],dy1=b[1]-c[1],dy2=d[1]-c[1],dy3=a[1]-b[1]+c[1]-d[1],D=dx1*dy2-dx2*dy1||1e-9,g=(dx3*dy2-dx2*dy3)/D,h=(dx1*dy3-dx3*dy1)/D;
 return (u,v)=>{const w=g*u+h*v+1;return [((b[0]-a[0]+g*b[0])*u+(d[0]-a[0]+h*d[0])*v+a[0])/w,((b[1]-a[1]+g*b[1])*u+(d[1]-a[1]+h*d[1])*v+a[1])/w]}}
function egyenget(im,q,arany){const M=1000/Math.max(im.width,im.height),c=document.createElement('canvas');c.width=Math.round(im.width*M);c.height=Math.round(im.height*M);const g=c.getContext('2d');g.drawImage(im,0,0,c.width,c.height);const S=g.getImageData(0,0,c.width,c.height),K=384,w=arany>=1?K:Math.max(48,Math.round(K*arany)),h=arany>=1?Math.max(48,Math.round(K/arany)):K,o=document.createElement('canvas');o.width=w;o.height=h;
 const og=o.getContext('2d'),D=og.createImageData(w,h),f=homog(q.map(p=>[p[0]*c.width,p[1]*c.height]));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=f((x+.5)/w,(y+.5)/h),i=(Math.max(0,Math.min(c.height-1,p[1]|0))*c.width+Math.max(0,Math.min(c.width-1,p[0]|0)))*4,j=(y*w+x)*4;for(let k=0;k<3;k++)D.data[j+k]=S.data[i+k];D.data[j+3]=255}og.putImageData(D,0,0);return {url:o.toDataURL('image/jpeg',.74),szinek:foszin(D.data)}}
function foszin(a){let k=[];const P=[];for(let i=0;i<a.length;i+=4*37)P.push([a[i],a[i+1],a[i+2]]);P.sort((x,y)=>x[0]+x[1]+x[2]-y[0]-y[1]-y[2]);for(let i=0;i<4;i++)k.push(P[Math.floor(P.length*(i+.5)/4)].slice());
 let db=[];for(let t=0;t<8;t++){const s=k.map(()=>[0,0,0,0]);for(const p of P){let b=0,bd=1e9;k.forEach((c,i)=>{const d=(c[0]-p[0])*(c[0]-p[0])+(c[1]-p[1])*(c[1]-p[1])+(c[2]-p[2])*(c[2]-p[2]);if(d<bd){bd=d;b=i}});for(let i=0;i<3;i++)s[b][i]+=p[i];s[b][3]++}k=s.map((q,i)=>q[3]?[q[0]/q[3],q[1]/q[3],q[2]/q[3]]:k[i]);db=s.map(q=>q[3])}
 return k.map((c,i)=>[c,db[i]]).filter(e=>e[1]>0).sort((x,y)=>y[1]-x[1]).map(e=>'#'+e[0].map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''))}
function kepBe(file){const r=new FileReader();r.onload=()=>{const im=new Image();im.onerror=()=>{uzenet='Ezt a képet nem tudom megnyitni. Próbáld JPG vagy PNG formában.';panel(true)};im.onload=()=>vago(im);im.src=r.result};r.readAsDataURL(file)}
function vago(im){const d=$('v3k');let q=[[.08,.08],[.92,.08],[.92,.92],[.08,.92]],fog=-1;
 d.innerHTML='<h2>Burkolat a képről</h2><p class="small">Húzd a négy pontot egy lap négy sarkára. A ferdén fotózott lapot is kiegyenesíti.</p><canvas id="v3kc"></canvas><div class="fg"><div class="w2"><label for="v3kn">Név (pl. bolt és termék)</label><input id="v3kn" maxlength="80" value="Saját burkolat"></div><div><label for="v3kw">Kijelölt rész szélessége (cm)</label><input id="v3kw" type="number" inputmode="decimal" min="1" max="600" value="60"></div><div><label for="v3kh">Magassága (cm)</label><input id="v3kh" type="number" inputmode="decimal" min="1" max="600" value="60"></div></div><div class="dact"><button type="button" id="v3kx">Mégse</button><button type="button" class="pri" id="v3ko">Mentés</button></div>';
 d.showModal();const c=$('v3kc'),W=Math.min(d.clientWidth-36,460),s=Math.min(W/im.width,window.innerHeight*.45/im.height);c.width=im.width*s*2;c.height=im.height*s*2;c.style.width=im.width*s+'px';c.style.height=im.height*s+'px';const g=c.getContext('2d');
 const rajz=()=>{g.drawImage(im,0,0,c.width,c.height);g.strokeStyle='#2d7dff';g.lineWidth=4;g.beginPath();q.forEach((p,i)=>i?g.lineTo(p[0]*c.width,p[1]*c.height):g.moveTo(p[0]*c.width,p[1]*c.height));g.closePath();g.stroke();q.forEach(p=>{g.beginPath();g.arc(p[0]*c.width,p[1]*c.height,18,0,7);g.fillStyle='rgba(255,255,255,.75)';g.fill();g.stroke()})};rajz();
 const poz=e=>{const r=c.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]};
 c.onpointerdown=e=>{const p=poz(e);let b=1e9;q.forEach((t,i)=>{const l=Math.hypot(t[0]-p[0],t[1]-p[1]);if(l<b){b=l;fog=i}});c.setPointerCapture(e.pointerId);q[fog]=p;rajz()};c.onpointermove=e=>{if(fog>=0){q[fog]=poz(e);rajz()}};c.onpointerup=c.onpointercancel=()=>{fog=-1};
 $('v3kx').onclick=()=>d.close();$('v3ko').onclick=()=>{const w=parseFloat($('v3kw').value)||60,h=parseFloat($('v3kh').value)||60,e=egyenget(im,q,w/h),id='m-'+B.uid();d.close();B.put('mintak',id,{nev:$('v3kn').value.trim()||'Saját burkolat',w,h,img:e.url,szinek:e.szinek});if(kivalasztott)modosit({t:'kep',kep:id,w,h,f:2,g:'#9a9184',e:0});else{uzenet='A minta elmentve. Koppints egy falra vagy padlóra, és ott kiválaszthatod.';panel(true)}}}

/* ---------- Színskálák: falak és bútorok helyiségenként ----------
   A RAL-hoz két szín tartozik: a kód hivatalos közelítő színe és a mintaképről (kepek/szinskalak) vett szín. A lilához nincs kód. */
const SKALA=[
 ['taupe','Taupe',[['Világos',1019,'#a48f7a','#beae95'],['Bézs',1011,'#af804f','#a99173'],['Kő',7030,'#939388','#807362'],['Gomba',7006,'#756f61','#73634c'],['Meleg',8025,'#755c49','#6d5740'],['Szürke',7039,'#6b695f','#635746'],['Klasszi\u00adkus',7003,'#7a7b6d','#655543'],['Mély',7022,'#4b4d46','#392c22'],['Barna',8019,'#3f3a3a','#31241b'],['Telt',8014,'#49392d','#2d1c13']]],
 ['oliva','Olíva',[['Világos olíva',6021,'#86a47c','#94987f'],['Nádzöld',6013,'#797c5a','#84795d'],['Olíva\u00adszürke',7002,'#817f68','#776a59'],['Khaki\u00adzöld',6014,'#444337','#564b38'],['Olíva\u00adzöld',6003,'#4b573e','#504c31'],['Barnás olíva',6008,'#35382e','#3f3a26'],['Terep\u00adzöld',6015,'#3d403a','#39352c'],['Gyanta\u00adzöld',6011,'#68825b','#49513d'],['Króm\u00adzöld',6020,'#354733','#292f23'],['Mély olíva',6005,'#0f4336','#142219']]],
 ['greige','Greige',[['Világos',1019,'#a48f7a','#c0ad94'],['Bézs',1011,'#af804f','#a6876a'],['Meleg',7032,'#b9b9a8','#8e7f6c'],['Kő',7030,'#939388','#706050'],['Gomba',7006,'#756f61','#695949'],['Klasszi\u00adkus',7039,'#6b695f','#645b4b'],['Taupe',7044,'#bdbdb2','#92816f'],['Hideg',7042,'#8f9695','#67625c'],['Sötét',7037,'#7c7f7e','#4e4840'],['Mély',7022,'#4b4d46','#3a3329']]],
 ['navy','Navy',[['Pasztell\u00adkék',5024,'#6a93b0','#6f8a9d'],['Galamb\u00adkék',5014,'#6c7c98','#506178'],['Szürkés\u00adkék',5008,'#313c48','#313a4b'],['Zafírkék',5003,'#2a3756','#192944'],['Kobalt\u00adkék',5013,'#232d53','#151f3b'],['Acélkék',5011,'#232c3f','#192032'],['Ultra\u00admarin',5002,'#2b2c7c','#0b1c48'],['Tengerész\u00adkék',5000,'#384c70','#152846'],['Tintakék',5022,'#2f2a5a','#0a1028'],['Feketés\u00adkék',5004,'#1d1f2a','#0c0e17']]],
 ['lila','Lila',[['Orgona',0,'#e0ceda'],['Leven\u00addula',0,'#c1a9bd'],['Mályva',0,'#c1919d'],['Hanga',0,'#95667b'],['Orchi\u00addea',0,'#965974'],['Szilva',0,'#6a394c'],['Füge',0,'#59343c'],['Bor',0,'#4a1727'],['Padli\u00adzsán',0,'#321628'],['Kökény',0,'#2d0f1e']]]];
let skala='taupe',skKep=false,szinR=-1;
const csop=r=>r===4||r===5?[4,5]:(r===2||r===3)&&egyben()?[2,3]:[r],csopNev=r=>{const c=csop(r);return c[0]===4?'Előszoba + folyosó':c.length>1?'Dolgozó + közlekedő':ROOMS[r].n};
const falKulcsok=r=>[].concat(...csop(r).map(q=>ROOMS[q].p.map((_,e)=>'fal-'+q+'-'+e)));
const FRONT={4:['eloszoba-front'],8:['konyha-also','konyha-felso']},NEMB=/^(dekor|tv|monitor|lampa|parafa|szarito|washer|toilet|sink|shower|hob|appl|fmosdo|zuhanyf)$/;
const frontok=r=>FRONT[csop(r)[0]]||[];
const szobaButorai=r=>{const c=csop(r);return [...B.S.items.entries()].filter(e=>{if(!B.lat(e[1])||c.indexOf(roomAt(e[1].x,e[1].y))<0)return false;const k=B.catOf(e[1]);return !NEMB.test(k.kind)&&!/szárító/i.test(k.name)})};
const egeszFal=()=>egesz&&/^fal-/.test(kivalasztott),szobaB=()=>{const m=/^szobabutor:(\d)$/.exec(kivalasztott);return m?+m[1]:-1};
const kamR=()=>Math.max(0,roomAt(kam.x,kam.y));
function selR(){const k=kivalasztott,m=/^(?:fal|padlo|plafon|mezo|csik|pmezo|szobabutor)[-:](\d)/.exec(k);if(m)return +m[1];if(/^konyha-/.test(k))return 8;if(/^eloszoba-/.test(k))return 4;if(/^butor:/.test(k)){const it=B.S.items.get(kivB);if(it)return Math.max(0,roomAt(it.x,it.y))}return kamR()}
function celFal(r){kivalasztott='fal-'+csop(r)[0]+'-0';kivFal=kivalasztott;egesz=true;kivE='';kivB='';kivNev=oldalNev[kivFal]||ROOMS[csop(r)[0]].n+', fal'}
function celButor(r){kivalasztott='szobabutor:'+csop(r)[0];egesz=false;kivE='';kivB='';kivCimke=''}
// séta közben a panel a belépett helyiségre vált, és ugyanaz marad kijelölve (falak vagy bútorok)
function szobaValt(){const r=csop(kamR())[0];if(r===szinR)return;szinR=r;if(kivalasztott&&csop(selR())[0]===r)return;if((szobaB()>=0||/^butor:/.test(kivalasztott)||FNEV[kivalasztott])&&(szobaButorai(r).length||frontok(r).length))celButor(r);else celFal(r);panel()}
const kijelolt=q=>egeszFal()?!!q.fal&&csop(+kivalasztott[4]).indexOf(+q.kulcs[4])>=0:szobaB()>=0?q.butor?villB.has(q.butor):frontok(szobaB()).indexOf(q.kulcs)>=0:!!q.kulcs&&q.kulcs===kivalasztott&&(egesz||!kivE||q.egyedi===kivE);
let villB=new Set(),kivFal='',kivNev='';
function villants(){const r=szobaB();villB=new Set(r<0?[]:szobaButorai(r).map(e=>e[0]));villan=.8;kerj()}
const frontSajat=r=>{const f=frontok(r);return [...B.S.feluletek.keys()].filter(q=>f.some(k=>q===docId(k)||q.indexOf(docId(k)+'@')===0))};
const FNEV={'eloszoba-front':'Beépített szekrény','konyha-also':'Alsó szekrények','konyha-felso':'Felső szekrények'};
// a szoba bútorai egyenként választhatók; az azonos nevűek sorszámot kapnak, kiválasztáskor a képen is felvillannak
function butorLista(){const r=selR(),l=szobaButorai(r).map(e=>{const c=B.catOf(e[1]);return [e[0],c.name,e[1].szin||c.color||B.COL[c.cat]||'#e6e1d6']}),db={},n={};l.forEach(q=>{db[q[1]]=(db[q[1]]||0)+1});
 return '<div class="butl">'+frontok(r).map(k=>[k,FNEV[k],stilus(k).c]).concat(l.map(q=>{const v=q[1];n[v]=(n[v]||0)+1;return [q[0],v+(db[v]>1?' '+n[v]+'.':''),q[2]]})).map(q=>{const on=q[0]===kivB||q[0]===kivalasztott;return '<button data-bt="'+esc(q[0])+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'"><i style="background:'+savok(szinei([q[2]]))+'"></i>'+esc(q[1])+'</button>'}).join('')+'</div>'}
function butorValaszt(id){kivE='';if(FNEV[id]){kivalasztott=id;kivB='';egesz=true;kivCimke=FNEV[id]}else{const it=B.S.items.get(id);if(!it)return;kivalasztott='butor:'+id;kivB=id;egesz=false;kivCimke=B.catOf(it).name}villan=.8;kerj()}
// festésnél a szoba csempés falai is festettek lesznek; a fürdőben és a WC-ben a csempe marad, csak a színe változik
function falFest(r,c,fa){const viz=r===6||r===7;mentTobb(falKulcsok(r).map(k=>{const d=stilus(k);return ['feluletek',docId(k),{plan:plan(),key:k,def:viz&&d.t==='lap'&&!fa?mix(d,{c}):mix(fa?{t:'fa',c,w:15,h:120}:{t:'szin',c},{ah:viz?d.ah||0:0})}]}))}
const szinei=l=>[...new Set(l)].filter(c=>/^#[0-9a-f]{6}$/i.test(c)).slice(0,5),falSzinei=r=>szinei(csop(r).reduce((o,q)=>o.concat(ROOMS[q].p.map((_,e)=>'fal-'+q+'-'+e)),[]).filter(k=>!halok.length||halok.some(h=>h.kulcs===k&&h.pos.length)).map(k=>stilus(k).c)),
 butorSzinei=r=>szinei(frontok(r).map(k=>stilus(k).c).concat(szobaButorai(r).map(e=>e[1].szin||B.catOf(e[1]).color||B.COL[B.catOf(e[1]).cat]||'#e6e1d6')));
const savok=l=>l.length<2?l[0]||'#e6e1d6':'linear-gradient(90deg,'+l.map((c,i)=>c+' '+i*100/l.length+'% '+(i+1)*100/l.length+'%').join(',')+')';
const parKulcs=r=>'parok-'+csop(r)[0],parok=r=>{const d=B.S.feluletek.get(docId(parKulcs(r)));return d&&d.def&&d.def.l?Object.values(d.def.l):[]};
const parIr=(r,l)=>ment('feluletek',docId(parKulcs(r)),l.length?{plan:plan(),key:parKulcs(r),def:{l}}:null);
function parMent(r){const l=parok(r);if(l.length>=12){uzenet='Egy helyiséghez 12 párosítás menthető. Törölj egyet, ami már nem kell.';return}
 const f={},b={};falKulcsok(r).forEach(k=>{for(const q of [k,k+'-also']){const d=B.S.feluletek.get(docId(q));f[q]=d&&d.def?d.def:''}});frontSajat(r).forEach(q=>{f[q.slice(plan().length+2)]=B.S.feluletek.get(q).def});szobaButorai(r).forEach(e=>{b[e[0]]=e[1].szin||''});
 parIr(r,l.concat({fs:falSzinei(r),bs:butorSzinei(r),f,b}))}
function parTesz(r,i){const p=parok(r)[i];if(!p)return;const f=p.f||{},b=p.b||{},o=frontSajat(r).filter(q=>!f[q.slice(plan().length+2)]).map(q=>['feluletek',q,null]);
 for(const k in f)if(f[k]||B.S.feluletek.has(docId(k)))o.push(['feluletek',docId(k),f[k]?{plan:plan(),key:k,def:f[k]}:null]);
 for(const id in b){const it=B.S.items.get(id);if(!it)continue;const n=mix(it);if(b[id])n.szin=b[id];else delete n.szin;o.push(['items',id,n])}mentTobb(o)}
function lepesek(){const r=selR(),vanB=szobaButorai(r).length||frontok(r).length,k=kivalasztott,f=/^fal-/.test(k),b=szobaB()>=0||/^butor:/.test(k)||frontok(r).indexOf(k)>=0,g=(c,n,l,on,ki)=>'<button data-cel="'+c+'" class="'+(on?'on':'')+'" aria-pressed="'+!!on+'"'+(ki?' disabled':'')+'><i style="background:'+savok(l)+'"></i>'+n+'</button>';
 return '<b class="cim">'+esc(csopNev(r))+'</b><div class="lep2">'+g('fal','1. Falak',falSzinei(r),f)+g('butor','2. Bútorok',vanB?butorSzinei(r):[],b,!vanB)+'</div>'}
function parokHtml(){const r=selR(),l=parok(r);if(!szobaButorai(r).length&&!frontok(r).length)return '';return '<div class="parok"><p class="small">'+(l.length?'Elmentett párosítások (fal | bútor), koppintásra felkerülnek:':'Ha tetszik a fal és a bútor együtt, mentsd el, és később összevetheted másikkal.')+'</p>'+l.map((p,i)=>'<div><button data-par="'+i+'" aria-label="'+(i+1)+'. párosítás felrakása"><i style="background:'+savok(szinei(Object.values(p.fs||[])))+'"></i><i style="background:'+savok(szinei(Object.values(p.bs||[])))+'"></i></button><button data-parx="'+i+'" aria-label="'+(i+1)+'. párosítás törlése">×</button></div>').join('')+'<button data-a="parment">+ Ez a párosítás elmentése</button></div>'}
function skalaHtml(d,faKell){const a=SKALA.find(q=>q[0]===skala);let o='<div class="skv">'+SKALA.map(q=>[q[0],q[1],[0,3,7].map(i=>q[2][i][skKep&&q[2][i][3]?3:2])]).concat([['alap','Alapszínek',['#efece4','#c79a68','#5f7a6c']]]).map(q=>'<button data-sk="'+q[0]+'" class="'+(q[0]===skala?'on':'')+'" aria-pressed="'+(q[0]===skala)+'"><i style="background:'+savok(q[2])+'"></i>'+q[1]+'</button>').join('')+'</div>';
 if(!a)return o+'<div class="pal">'+PAL.map(c=>szGomb('sz',c,d)).join('')+'</div>'+(faKell?'<p class="small">Famintás</p><div class="pal">'+FAK.map(c=>szGomb('fa',c,d)).join('')+'</div>':'')+kepPal();
 o+='<div class="skl">'+a[2].map(c=>{const x=skKep&&c[3]?c[3]:c[2];return '<button data-sz="sz'+x+'" class="'+(d.c===x&&d.t!=='fa'&&d.t!=='kep'?'on':'')+'"><i style="background:'+x+'"></i><span>'+c[0]+(c[1]?'<br>'+c[1]:'')+'</span></button>'}).join('')+'</div>';
 return o+(a[0]==='lila'?'<p class="small">Ehhez a skálához nincs festékkód, a színek a képről vannak.</p>':'<div class="seg ket"><button data-fo="0" class="'+(skKep?'':'on')+'">RAL-kód szerint</button><button data-fo="1" class="'+(skKep?'on':'')+'">Ahogy a képen</button></div><p class="small">'+(skKep?'A kép színei szépítettek: ha a kód szerint vesztek festéket, a fal nem ilyen lesz.':'A szám a RAL-kód. A képernyő csak közelíti; vásárlás előtt nézzétek meg színkártyán.')+'</p>')}
const szGomb=(t,c,d)=>'<button data-sz="'+t+c[1]+'" class="'+(d.c===c[1]&&(t==='fa')===(d.t==='fa')&&d.t!=='kep'?'on':'')+'" style="background:'+c[1]+'" title="'+c[0]+'" aria-label="'+(t==='fa'?'Fa: ':'')+c[0]+'"></button>';

/* ---------- Kezelőfelület ---------- */
let egesz=false;
function celok(){const k=kivalasztott,m=k.match(/^fal-(\d)-\d(-also)?$/);if(!egesz)return [kivE||k];
 if(m&&!m[2])return falKulcsok(+m[1]);if(m)return [k].concat(ROOMS[m[1]].p.map((_,e)=>'fal-'+m[1]+'-'+e+(m[2]||'')).filter(q=>q!==k&&(!m[2]||stilus(q.replace('-also','')).ah)));
 if(/^ajto-[1-6]$/.test(k))return [1,2,3,4,5,6].map(i=>'ajto-'+i);return [k]}
const mostani=()=>{if(egeszFal()){const l=falSzinei(+kivalasztott[4]),d=stilus(kivalasztott);return l.length>1?mix(d,{c:''}):l.length?mix(d,{c:l[0]}):d}if(/^butor:/.test(kivalasztott)){const it=B.S.items.get(kivB);return {t:'szin',c:it?it.szin||B.catOf(it).color||'#e6e1d6':'#e6e1d6'}}return stilus(egesz?kivalasztott:kivE||kivalasztott)};
// ha az egész csoport kap színt, az egyenként átfestett darabok is igazodnak
const egyediek=()=>egesz&&!/^(fal|ajto)-/.test(kivalasztott)?[...B.S.feluletek.keys()].filter(q=>q.indexOf(docId(kivalasztott)+'@')===0).map(q=>['feluletek',q,null]):[];
function modosit(v){if(!kivalasztott)return;if(szobaB()>=0)return;if(/^butor:/.test(kivalasztott)){const it=B.S.items.get(kivB);if(it&&v.c)ment('items',kivB,mix(it,{szin:v.c}));return}
 const d=egeszFal()?stilus(kivalasztott):mostani();mentTobb(celok().map(k=>{const regi=stilus(k),uj=mix('ah' in v?regi:mix(d,{ah:regi.ah||0}),v);return ['feluletek',docId(k),{plan:plan(),key:k,def:uj}]}).concat(egyediek()));villan=0}
function szinez(v){const c=v.slice(2),fa=v.slice(0,2)==='fa';if(szobaB()>=0)return;if(egeszFal()){falFest(+kivalasztott[4],c,fa);villan=0;return}if(/^butor:/.test(kivalasztott)){modosit({c});return}if(v.slice(0,2)==='fa')modosit({t:'fa',c,w:15,h:120});else modosit(mostani().t==='lap'?{c}:{t:'szin',c})}
function eredeti(){if(/^butor:/.test(kivalasztott)){const it=mix(B.S.items.get(kivB));delete it.szin;ment('items',kivB,it);return}let k=celok();if(/^fal-/.test(kivalasztott)&&!/also$/.test(kivalasztott))k=k.concat(k.map(q=>q+'-also'));mentTobb(k.filter(q=>B.S.feluletek.has(docId(q))).map(q=>['feluletek',docId(q),null]).concat(egyediek()))}
const opt=(l,v)=>l.map(o=>'<option value="'+esc(o[0])+'"'+(String(o[0])===String(v)?' selected':'')+'>'+esc(o[1])+'</option>').join('');
const szam=(id,l,v,a)=>'<div><label for="'+id+'">'+l+'</label><input id="'+id+'" data-v="'+id+'" type="number" inputmode="decimal" step="any" value="'+esc(v)+'" '+(a||'')+'></div>';
const szinM=(id,l,v)=>'<div><label for="'+id+'">'+l+'</label><input id="'+id+'" data-v="'+id+'" type="color" value="'+esc(v)+'"></div>';
const val=(id,l,o,v)=>'<div><label for="'+id+'">'+l+'</label><select id="'+id+'" data-v="'+id+'">'+opt(o,v)+'</select></div>';
function pFelulet(){if(!kivalasztott&&!kam.felul)celFal(kamR());if(!kivalasztott||/^butor:/.test(kivalasztott)&&!B.S.items.has(kivB))return '<p class="nagyszoveg">Koppints arra, aminek a színét állítanád.</p><p class="small">Falra koppintva a helyiség összes fala egyszerre színeződik. Lehet padló, plafon, ajtó, fiók, pult, bútor is.</p>';
 if(szobaB()>=0)return lepesek()+'<p class="small">Válassz egy bútort a listából, vagy koppints rá a képen. Csak annak a színe változik.</p>'+butorLista()+parokHtml();
 const d=mostani(),k=kivalasztott,egyB=/^butor:/.test(k),but=egyB,fal=/^fal-/.test(k),also=/also$/.test(k),mz=/^(mezo|csik|pmezo)-/.test(k),cs=fal?['Csak ez a fal','Az összes fal']:/^ajto-[1-6]$/.test(k)?['Csak ez az ajtó','Minden belső ajtó']:kivE?['Csak ez az egy','Az összes ilyen']:null;
 const e1=egesz;let o=lepesek()+(egyB||FNEV[k]?butorLista():'')+(egeszFal()?'':'<p class="mi">Most ezt színezed: <b>'+esc(kivE?(egesz?kivCimke:kivResz):kivCimke)+'</b></p>');if(cs)o+='<div class="seg ket"><button data-e="0" class="'+(e1?'':'on')+'">'+cs[0]+'</button><button data-e="1" class="'+(e1?'on':'')+'">'+cs[1]+'</button></div>';
 o+=skalaHtml(d,!egyB);
 let r='<div class="fg">'+szinM('c','Saját szín',/^#[0-9a-f]{6}$/i.test(d.c||'')?d.c:'#e9e6df')+'</div>';
 if(!but){r+='<div class="seg">'+[['szin','Festék'],['lap','Csempe, lap'],['fa','Fa'],['kep','Saját kép']].map(t=>'<button data-t="'+t[0]+'" class="'+(d.t===t[0]?'on':'')+'">'+t[1]+'</button>').join('')+'</div><div class="fg">';
  if(d.t==='lap')r+=val('m','Mintázat',[['sima','Sima'],['marvany','Márvány'],['beton','Beton, kő'],['granit','Gránit'],['vegyes','Kevert árnyalatú mozaik']],d.m);
  if(d.t==='fa')r+=szam('w','Deszka szélessége (cm)',d.w||15,'min="3" max="60"')+szam('h','Hossza (cm)',d.h||120,'min="20" max="400"');
  if(d.t==='lap'||d.t==='kep')r+=szam('w','Lap szélessége (cm)',d.w,'min="1" max="600"')+szam('h','Lap magassága (cm)',d.h,'min="1" max="600"')+szam('f','Fuga (mm)',d.f||0,'min="0" max="30"')+szinM('g','Fuga színe',d.g||'#9a9184')+val('e','Rakás',[[0,'Hálóban'],[1,'Fél lappal eltolva']],d.e||0);
  if(fal&&!also)r+=szam('ah','Külön alsó sáv magassága (cm, 0 = nincs)',d.ah||0,'min="0" max="262"');r+='</div>'+mintaLista();
  if(mz)r+='<button data-a="ki">'+(d.ki?'Visszatesz':'Ez a rész ne legyen')+'</button>'}
 o+=parokHtml();if(egyB&&B.catOf(B.S.items.get(kivB)).kind==='rug')o+=szonyegHtml(B.S.items.get(kivB),false);
 if(egyB)o+=B.catOf(B.S.items.get(kivB)).kind==='rug'?'':res('sz-meret','Méret',meretHtml(B.S.items.get(kivB)));
 return o+res('sz-tobb',but?'Saját szín':'Saját szín, csempe, saját fotó',r)+'<button data-a="alap">Vissza az eredeti színre</button>'}
const FAK=[['Nyír','#e0c9a0'],['Bükk','#d3a878'],['Tölgy','#c79a68'],['Meleg tölgy','#b98a5a'],['Füstölt tölgy','#94704c'],['Dió','#6f4b32'],['Wenge','#3f2c22']];
const PAL=[['Fehér','#ffffff'],['Törtfehér','#efece4'],['Krém','#eadfc8'],['Bézs','#d8c6a5'],['Homokbarna','#c2a27a'],['Tejeskávé','#a98663'],['Karamell','#b0763f'],['Mogyoró','#8d6846'],['Dió','#6b4a32'],['Csokoládé','#4b3022'],['Kávé','#35241c'],['Szürkésbarna','#9b8d7d'],['Világosszürke','#cfd1d1'],['Szürke','#94989a'],['Antracit','#43484d'],['Fekete','#1d1f22'],['Zsályazöld','#a3b19b'],['Szürkészöld','#5f7a6c'],['Olíva','#7a7a4b'],['Sötétzöld','#2f4a3c'],['Halványkék','#bfd0da'],['Galambkék','#7690a3'],['Tengerkék','#2f4b66'],['Türkiz','#4f9a98'],['Vajsárga','#f0dc9c'],['Mustár','#c8982f'],['Terrakotta','#b8674a'],['Téglavörös','#8f3f33'],['Bordó','#5e2530'],['Púder','#dcb9ae'],['Levendula','#b3a8c6'],['Padlizsán','#54405e']];
function kepPal(){const s=new Set();for(const m of B.S.mintak.values())(m.szinek||[]).forEach(c=>/^#[0-9a-f]{6}$/i.test(c)&&s.add(c));return s.size?'<p class="small">Színek a feltöltött képekről:</p><div class="pal">'+[...s].slice(0,24).map(c=>'<button data-sz="sz'+c+'" style="background:'+c+'" title="'+c+'" aria-label="Szín '+c+'"></button>').join('')+'</div>':''}
function mintaLista(){return '<div class="mt">'+[...B.S.mintak.entries()].map(e=>'<div><button data-m="'+esc(e[0])+'" title="'+esc(e[1].nev)+'"><img alt="" src="'+(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(e[1].img||'')?e[1].img:'')+'"><span>'+esc(e[1].nev)+'<br>'+esc(e[1].w)+'×'+esc(e[1].h)+' cm</span></button><button data-mx="'+esc(e[0])+'" aria-label="Minta törlése">×</button></div>').join('')+'<label class="up">+ Kép feltöltése<input type="file" id="v3f" accept="image/*"></label></div>'}
function pLed(){const l=ledek();let o='<div class="seg w">'+Object.keys(LTIP).map(t=>'<button data-l="'+t+'" class="'+(rak===t?'on':'')+'">+ '+LTIP[t]+'</button>').join('')+'</div>';
 const k=B.S.ledek.get(kivLed);if(k&&k.plan===plan()&&LTIP[k.t]){const sz=k.t==='korben'||k.t==='szalag';o+='<b>'+LTIP[k.t]+'</b> <span class="small">'+esc(ROOMS[k.szoba].n)+(sz?', '+hossz(k).toFixed(1).replace('.',',')+' m':'')+'</span><div class="fg">'+szam('lm',sz?'Fényerő (lumen / méter)':'Fényerő (lumen)',k.lm,'min="10" max="10000"')
   +val('k','Fehér árnyalata',[[2700,'2700 K, meleg'],[3000,'3000 K, meleg fehér'],[4000,'4000 K, semleges'],[6000,'6000 K, hideg'],['szin','Színes']],k.szin?'szin':k.k)+(k.szin?szinM('lszin','Fény színe',k.szin):'')+(k.t==='korben'?szam('z','Magasság a padlótól (cm)',k.z,'min="5" max="261"')+szam('be','Távolság a faltól (cm)',k.be||4,'min="1" max="80"'):'')+(k.t==='panel'?szam('pm','Panel mérete (cm)',k.m||40,'min="10" max="120"'):'')+(k.t==='fuggo'?szam('le','Belógás (cm)',k.le||60,'min="15" max="180"'):'')+(['spot','panel','fali','fuggo'].includes(k.t)?szam('x','Hely jobbra (cm)',k.x)+szam('y','Hely lefelé az alaprajzon (cm)',k.y):'')+(k.t==='fali'?szam('z','Magasság (cm)',k.z,'min="10" max="250"'):'')+'</div><button data-a="ltor" class="dang">Törlés</button> <button data-a="lmas">Másolat 60 cm-rel arrébb</button>'}
 if(l.length){const m=l.reduce((s,e)=>s+hossz(e[1]),0),W=l.reduce((s,e)=>s+osszLm(e[1]),0)/100;o+='<p class="small">'+l.length+' LED-elem, ebből '+m.toFixed(1).replace('.',',')+' m szalag; becsült fogyasztás kb. '+Math.round(W)+' W (100 lm/W-tal számolva).</p><ul class="ll">'+l.map(e=>'<li><button data-lk="'+esc(e[0])+'" class="'+(e[0]===kivLed?'on':'')+'">'+esc(ROOMS[e[1].szoba].n)+': '+LTIP[e[1].t]+'</button></li>').join('')+'</ul>'}
 return o+'<p class="small" id="v3lux"></p>'}
function luxIr(){const e=$('v3lux');if(e)e.textContent='Becsült átlagos fény a padlón, a mostani módban: '+ROOMS.map((r,i)=>r.n+' '+Math.round(lux[i])+' lx').join(', ')+'. Tájékoztató szám, a bútorok árnyékát nem számolja.'}
function panel(eroltet){if(!nyitva)return;const p=$('v3b');if(!eroltet&&p.contains(document.activeElement)&&/INPUT|SELECT/.test(document.activeElement.tagName))return;
 p.innerHTML=(uzenet?'<p class="uz">'+esc(uzenet)+'</p>':'')+(ful==='bejar'?pBejar():ful==='dekor'?pDekor():ful==='felulet'?pFelulet():pLed()+'<br><button data-a="ledki">Kész a világítás</button>');const bl=p.querySelector('.butl'),bo=bl&&bl.querySelector('.on');if(bo)bl.scrollLeft=bo.offsetLeft-bl.offsetLeft-40;document.querySelectorAll('#v3t button').forEach(b=>b.classList.toggle('on',b.dataset.f===ful));$('v3fe').value=ful==='led'?'lampak':mod;$('v3').classList.toggle('szinez',ful==='felulet');$('v3fel').classList.toggle('on',kam.felul);$('v3und').disabled=!undo.length;$('v3bot').style.display=$('v3gug').style.display=kam.felul?'none':'';if(ful==='led')luxIr()}
const CSS=`#v3{position:fixed;inset:0;z-index:20;background:var(--bg);display:none;grid-template-columns:minmax(0,1fr) 350px;grid-template-rows:auto minmax(0,1fr)}#v3.nyit{display:grid}
#v3m{grid-column:1/-1;display:flex;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--line);overflow-x:auto}#v3m button,#v3m select{flex:none;width:auto}#v3m .sp{flex:1}
#v3s{position:relative;min-height:0;overflow:hidden}#v3c{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;display:block}#v3bot{position:absolute;left:16px;bottom:16px;width:112px;height:112px;border-radius:50%;background:rgba(255,255,255,.4);border:2px solid rgba(20,30,45,.35);touch-action:none}#v3bot i{position:absolute;left:34px;top:34px;width:40px;height:40px;border-radius:50%;background:rgba(20,40,80,.65)}
#v3gug{position:absolute;right:16px;bottom:16px;min-height:48px}#v3gug.on{background:var(--dim);color:var(--bg);border-color:var(--dim)}
#v3fog{position:absolute;pointer-events:none;display:grid;justify-items:center;gap:6px;max-width:calc(100% - 16px)}#v3fl{background:#1c2127;color:#fff;border-radius:10px;padding:6px 12px;font-size:14px;line-height:1.3;text-align:center;max-width:290px}#v3fl b,#v3fl span{display:block}#v3fs.o{color:#8fe0ab}#v3fs.w{color:#ffd27a}#v3fs.b{color:#ffab93}#v3fg{display:flex;gap:4px;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:4px;box-shadow:0 2px 10px rgba(0,0,0,.25)}#v3fg button{pointer-events:auto;min-height:44px;min-width:44px;font-size:20px;padding:0 8px;margin:0}#v3fg .pri{font-size:15px;padding:0 12px}#v3fe1{touch-action:none;cursor:ns-resize}#v3fog.huz #v3fg{opacity:.35}
#v3b .emel>div{display:flex;gap:6px;margin:4px 0 8px}#v3b .emel input{width:76px;text-align:center}#v3b .emel button{min-width:44px;margin:0}
#v3u{position:absolute;left:50%;top:12px;transform:translateX(-50%);max-width:calc(100% - 24px);font-size:15px;background:#1c2127;color:#fff;padding:9px 14px;border-radius:10px;pointer-events:none;opacity:0;transition:opacity .2s}#v3u.on{opacity:.94}#v3.szinez #v3c{cursor:crosshair}
#v3b .res{border-top:1px solid var(--line);padding:2px 0}#v3b .res:last-of-type{border-bottom:1px solid var(--line);margin-bottom:12px}#v3b .res summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:500}#v3b .res summary::before{content:'▸';margin-right:8px;color:var(--mute)}#v3b .res[open] summary::before{content:'▾'}#v3b .cim{font-size:18px;display:block}#v3b .nagyszoveg{font-size:18px;font-weight:600;margin:4px 0}#v3b .ket button{flex:1}
#v3b .lep2,#v3b .skv,#v3b .skl{display:grid;gap:6px;margin:8px 0}#v3b .lep2{grid-template-columns:1fr 1fr}#v3b .skv{grid-template-columns:repeat(3,minmax(0,1fr))}#v3b .skl{grid-template-columns:repeat(5,minmax(0,1fr))}#v3b .lep2 button,#v3b .skv button,#v3b .skl button{margin:0;padding:5px;height:auto;min-width:0}
#v3b .lep2 i,#v3b .skv i,#v3b .skl i{display:block;border-radius:5px;height:22px;margin-bottom:4px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}#v3b .lep2 button{font-weight:600;min-height:58px}#v3b .skv i{height:12px}#v3b .skv button{font-size:14px;min-height:44px}#v3b .skl i{height:40px}#v3b .skl button{font-size:12px;line-height:1.25;white-space:normal;display:flex;flex-direction:column}#v3b .skl i{width:100%}#v3b .skl span{overflow-wrap:anywhere;width:100%}#v3b .lep2 .on,#v3b .skl .on{outline:2px solid var(--dim)}#v3b .mi{margin:6px 0}
#v3b .butl{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#v3b .butl button{display:flex;align-items:center;gap:8px;margin:0;min-height:44px;height:auto;padding:4px 10px 4px 6px;white-space:normal;text-align:left;font-size:14px;line-height:1.2}#v3b .butl i{flex:none;width:26px;height:26px;border-radius:5px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}#v3b .butl .on{outline:2px solid var(--dim);outline-offset:-1px}
@media(max-width:900px){#v3b .butl{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}#v3b .butl button{flex:none;max-width:210px}}
#v3b .mrk{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}#v3b .mrk .emel>div{gap:3px}#v3b .mrk .emel input{width:100%;min-width:0;padding:0 2px}#v3b .mrk .emel button{min-width:40px;padding:0}@media(max-width:900px){#v3t button{font-size:15px;padding:0 3px}}
#v3b .parok{border-top:1px solid var(--line);margin-top:10px;padding-top:4px}#v3b .parok>div{display:inline-flex;margin:0 8px 8px 0}#v3b .parok>div button{margin:0;min-height:44px}#v3b .parok>div button:first-child{display:flex;gap:4px;padding:4px;border-radius:8px 0 0 8px}#v3b .parok>div button:last-child{border-radius:0 8px 8px 0;border-left:0;min-width:40px;padding:0}#v3b .parok i{width:36px;height:34px}#v3b .parok i{border-radius:5px}
#v3p{border-left:1px solid var(--line);background:var(--panel);display:flex;flex-direction:column;min-height:0}#v3t{display:flex;border-bottom:1px solid var(--line)}#v3t button{flex:1;border:0;border-radius:0;background:transparent;min-height:44px;padding:0 6px;border-bottom:2px solid transparent}
#v3t button{font-weight:600;font-size:16px;min-height:50px}#v3t button.on{background:var(--dim);color:var(--bg)}#v3t #v3z{display:none}
#v3b{padding:12px;overflow:auto;flex:1}#v3b .seg{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#v3b .seg.w button{flex:1 1 46%;white-space:normal;font-size:14px}#v3b .fg{margin:8px 0 12px}#v3b input[type=color],#v3k input[type=color]{padding:3px 5px}#v3b button{margin-bottom:6px}
#v3b .pal{display:flex;flex-wrap:wrap;gap:6px}#v3b .pal button{width:40px;padding:0}#v3b .pal button.on{outline:3px solid var(--dim);outline-offset:1px}.szn{display:inline-block;width:16px;height:16px;border-radius:4px;border:1px solid var(--line);vertical-align:-3px}
.mt{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}.mt>div{position:relative}.mt>div>button:first-child{width:100%;height:auto;padding:5px;white-space:normal;font-size:13px;line-height:1.3}.mt img{width:100%;height:70px;object-fit:cover;border-radius:5px;display:block;margin-bottom:4px}.mt [data-mx]{position:absolute;right:8px;top:8px;min-height:32px;width:32px;padding:0}.mt .up{display:flex;align-items:center;justify-content:center;text-align:center;min-height:90px;border:1.5px dashed var(--dim);border-radius:8px;color:var(--dim);cursor:pointer;position:relative}.mt .up input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}
.nyil{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}.uz{background:color-mix(in srgb,var(--dim) 12%,var(--bg));padding:8px 10px;border-radius:8px;margin:0 0 10px}.ll{list-style:none;margin:0;padding:0}.ll button{width:100%;text-align:left;white-space:normal}#v3k canvas{display:block;margin:8px auto;touch-action:none;max-width:100%}
@media(max-width:900px){#v3{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}#v3p{border-left:0;border-top:1px solid var(--line);height:42vh}#v3p.zart{height:51px;overflow:hidden}#v3t #v3z{display:block;flex:0 0 48px}#v3bot{width:96px;height:96px}#v3bot i{left:26px;top:26px}}`;
function felepit(){const st=document.createElement('style');st.textContent=CSS+SZ.CSS+DEK.CSS;document.head.appendChild(st);const d=document.createElement('div');d.id='v3';d.innerHTML='<div id="v3m"><button id="v3x" class="pri">← Felülnézet</button><select id="v3r" aria-label="Ugrás helyiségbe"><option value="">Ugrás ide…</option>'+ROOMS.map(r=>'<option value="'+r.i+'">'+r.n+'</option>').join('')+'</select><button id="v3fel">Makett felülről</button><select id="v3fe" aria-label="Világítás"><option value="nappal">Nappal</option><option value="este">Este</option><option value="led">Csak LED-fény</option><option value="lampak">LED-ek elhelyezése…</option></select><button id="v3und" title="A 3D-ben tett utolsó módosítás visszavonása">↶ Vissza</button></div><div id="v3s"><canvas id="v3c"></canvas><div id="v3bot" aria-label="Séta"><i></i></div><button id="v3gug" aria-pressed="false" title="Shift vagy C">Guggolás</button><div id="v3fog" style="display:none"><div id="v3fl"><b id="v3fn"></b><span id="v3fs"></span></div><div id="v3fg"><button id="v3fe1" aria-label="Emelés: húzd fel vagy le" title="Húzd fel vagy le">↕</button><button data-b="fb" aria-label="Forgatás balra" title="Forgatás balra">⟲</button><button data-b="fj" aria-label="Forgatás jobbra" title="Forgatás jobbra (R)">⟳</button><button data-a="kesz" class="pri">Kész</button></div></div><div id="v3u" role="status"></div></div><div id="v3p"><div id="v3t"><button data-f="bejar">Bejárás</button><button data-f="felulet">Színezés</button><button data-f="dekor">Dekoráció</button><button id="v3z" aria-label="Panel összecsukása">▾</button></div><div id="v3b"></div></div>';document.body.appendChild(d);const k=document.createElement('dialog');k.id='v3k';document.body.appendChild(k);vaszon=$('v3c');
 $('v3x').onclick=zar;$('v3gug').onclick=e=>{gugg(!guggol);e.currentTarget.blur()};$('v3und').onclick=vissza;$('v3fel').onclick=()=>{kam.felul=!kam.felul;panel(true);kerj()};$('v3z').onclick=()=>{$('v3p').classList.toggle('zart');$('v3z').textContent=$('v3p').classList.contains('zart')?'▴':'▾';kerj()};
 $('v3r').onchange=e=>{const v=e.target.value;if(v!=='')ugras(+v);e.target.value='';e.target.blur()};
 $('v3fe').onchange=e=>{const v=e.target.value;if(v==='lampak'){ful='led';if(mod==='nappal')mod='este';$('v3p').classList.remove('zart');zNyil()}else{mod=v;if(ful==='led')ful='bejar'}e.target.blur();piszkos();panel(true)};$('v3t').addEventListener('click',e=>{const f=e.target.dataset.f;if(f){ful=f;kivB='';kivalasztott='';kivE='';szinR=csop(kamR())[0];rak=null;elso=null;uzenet='';if(f!=='bejar'||window.innerWidth>900)$('v3p').classList.remove('zart');zNyil();panel(true)}});
 const b=$('v3b');b.addEventListener('toggle',e=>{const d=e.target.dataset.d;if(d)e.target.open?nyitottak.add(d):nyitottak.delete(d)},true);b.addEventListener('click',kattint);b.addEventListener('change',valtozas);
 const uj=new Map();let moz=0,tav=0;
 vaszon.addEventListener('pointerdown',e=>{vaszon.setPointerCapture(e.pointerId);uj.set(e.pointerId,[e.clientX,e.clientY]);if(uj.size>1&&huz)huzVege(false);else if(uj.size===1&&mozgat()&&kivB&&!rak&&!epitKell&&!e.button){const s=sugar(e.clientX,e.clientY),it=B.S.items.get(kivB),t=talalat(s,q=>q.butor===kivB)||it&&B.lat(it)&&dobozon(s,it);if(t)huzKezd(t,e.clientX,e.clientY)}if(uj.size===1)moz=0;else moz=99;tav=0;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()});
 vaszon.addEventListener('pointermove',e=>{const p=uj.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moz+=Math.abs(dx)+Math.abs(dy);uj.set(e.pointerId,[e.clientX,e.clientY]);if(uj.size===2){const a=[...uj.values()],t=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(tav&&kam.felul)kam.od=Math.max(350,Math.min(2200,kam.od*tav/t));tav=t;kerj();return}if(moz<7)return;if(huz){vaszon.style.cursor='grabbing';huzMegy(e.clientX,e.clientY);return}
  if(kam.felul){kam.oy-=dx*.35;kam.op=Math.max(12,Math.min(89,kam.op+dy*.3))}else{kam.yaw-=dx*.22;kam.pitch=Math.max(-80,Math.min(80,kam.pitch+dy*.2))}kerj()});
 const fel=e=>{if(!uj.has(e.pointerId))return;uj.delete(e.pointerId);if(huz){const el=huz.el;huzVege(e.type==='pointerup');if(el)return}if(e.type==='pointerup'&&moz<7&&!uj.size)koppint(e.clientX,e.clientY)};vaszon.addEventListener('pointerup',fel);vaszon.addEventListener('pointercancel',fel);
 vaszon.addEventListener('wheel',e=>{e.preventDefault();if(kam.felul)kam.od=Math.max(350,Math.min(2200,kam.od*Math.exp(e.deltaY*.001)));else{const y=kam.yaw*Math.PI/180,v=-Math.sign(e.deltaY)*18;if(szabad(kam.x+Math.sin(y)*v,kam.y))kam.x+=Math.sin(y)*v;if(szabad(kam.x,kam.y-Math.cos(y)*v))kam.y-=Math.cos(y)*v}kerj()},{passive:false});
 vaszon.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;texek.clear();regiek=[];halok=[]});vaszon.addEventListener('webglcontextrestored',()=>{if(glIndit())piszkos()});
 const E=$('v3fe1');E.addEventListener('pointerdown',e=>{if(epitKell)return;E.setPointerCapture(e.pointerId);huzKezd(null,e.clientX,e.clientY,'emel')});E.addEventListener('pointermove',e=>{if(huz&&huz.mod==='emel'&&(huz.el||Math.abs(e.clientY-huz.cy)>3))huzMegy(e.clientX,e.clientY)});
 const eF=e=>{if(!huz)return;const el=huz.el;huzVege(e.type==='pointerup');if(!el)uzen('Fogd meg a ↕ gombot, és húzd fel vagy le.')};E.addEventListener('pointerup',eF);E.addEventListener('pointercancel',eF);$('v3fog').addEventListener('click',kattint);
 const J=$('v3bot'),g=J.firstElementChild,be=e=>{const r=J.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/R,y=(e.clientY-r.top-R)/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}bot.x=x;bot.y=y;g.style.transform='translate('+x*30+'px,'+y*30+'px)';kerj()},ki=()=>{bot.x=bot.y=0;g.style.transform=''};let bf=false;J.addEventListener('pointerdown',e=>{bf=true;J.setPointerCapture(e.pointerId);be(e)});J.addEventListener('pointermove',e=>{if(bf)be(e)});J.addEventListener('pointerup',()=>{bf=false;ki()});J.addEventListener('pointercancel',()=>{bf=false;ki()});
 const KEY={w:'w',arrowup:'w',s:'s',arrowdown:'s',a:'a',arrowleft:'q',d:'d',arrowright:'e',q:'q',e:'e'};
 window.addEventListener('keydown',e=>{if(!nyitva)return;if(e.target.closest&&e.target.closest('input,select,textarea,dialog'))return;e.stopPropagation();const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();vissza();return}if(k==='shift'||k==='c'&&!e.ctrlKey&&!e.metaKey){if(!e.repeat)gugLe();return}if(k==='r'&&kivB&&mozgat()&&!huz&&!e.ctrlKey&&!e.metaKey){butorMozdit(e.shiftKey?'fb':'fj');return}if(k==='escape'){if(huz){huzVege(false);return}if(kivB&&mozgat()&&!rak){kivB='';panel(true);kerj();return}if(rak){rak=null;elso=null;uzenet='';panel(true)}return}if(KEY[k]&&!e.ctrlKey&&!e.metaKey){gomb[KEY[k]]=1;if(k.indexOf('arrow')===0)e.preventDefault();kerj()}},true);
 window.addEventListener('keyup',e=>{if(nyitva&&/^(shift|c)$/i.test(e.key))gugFel();const k=KEY[e.key.toLowerCase()];if(k)gomb[k]=0},true);window.addEventListener('blur',()=>{gugIdo=0;for(const k in gomb)gomb[k]=0});window.addEventListener('resize',kerj);if(window.ResizeObserver){const ro=new ResizeObserver(kerj);ro.observe($('v3s'))}}
function ugras(i){const h=HELY[i];kam.felul=false;allj();kam.x=h[0];kam.y=h[1];kam.yaw=h[2];kam.pitch=h[3];panel(true);szobaSzol();kerj()}
function kattint(e){const b=e.target.closest('button');if(!b)return;const s=b.dataset;if(s.sv){kivB='';SZ.kattint(s);return}if(s.k){const m=pmodVolt||KON;m.kattint(s);return}if(s.rg){const i=s.rg.indexOf(':');szonyegAllit(s.rg.slice(0,i),s.rg.slice(i+1));return}if(s.a==='szonyeg'){ujSzonyeg();return}if(s.sz){szinez(s.sz);panel(true);return}if(s.b){butorMozdit(s.b);return}
 if(s.cel){const r=selR();s.cel==='fal'?celFal(r):celButor(r);villants();panel(true);return}
 if(s.dk){DEK.kattint(s,dekR());return}if(s.mm){const q=s.mm.split(':');meretez(q[0],q[1]);return}
 if(s.bt){butorValaszt(s.bt);panel(true);return}
 if(s.sk){skala=s.sk;panel(true);return}if(s.fo){skKep=s.fo==='1';panel(true);return}
 if(s.par){parTesz(selR(),+s.par);panel(true);return}if(s.parx){parIr(selR(),parok(selR()).filter((_,i)=>i!==+s.parx));panel(true);return}
 if(s.e!==undefined){const ossz=s.e==='1';{egesz=ossz;if(/^fal-/.test(kivalasztott)&&kivFal){kivalasztott=ossz?kivFal.replace('-also',''):kivFal;kivCimke=kivNev}}villants();panel(true);return}
 if(s.t){const d=stilus(kivalasztott);if(s.t==='kep'){const m=[...B.S.mintak.entries()][0];if(!m){uzenet='Tölts fel egy fotót a burkolatról a „+ Kép feltöltése” gombbal.';panel(true);const f=$('v3f');if(f)f.scrollIntoView({block:'nearest'});return}modosit({t:'kep',kep:m[0],w:m[1].w,h:m[1].h,f:2,g:'#9a9184',e:0})}
  else modosit(s.t==='szin'?{t:'szin',c:d.c||'#e9e6df'}:s.t==='fa'?{t:'fa',c:'#c49a6c',w:15,h:120}:{t:'lap',c:d.t==='fa'||!d.c?'#e6e2dc':d.c,w:60,h:60,m:'sima',f:2,g:'#9a9184',e:0});panel(true);return}
 if(s.m){const m=B.S.mintak.get(s.m);if(!kivalasztott){uzenet='Előbb koppints arra a falra vagy padlóra, ahová ezt szeretnéd.';panel(true);return}modosit({t:'kep',kep:s.m,w:m.w,h:m.h,f:2,g:'#9a9184',e:0});panel(true);return}
 if(s.mx){const hol=[...B.S.feluletek.values()].filter(f=>f.def&&f.def.t==='kep'&&f.def.kep===s.mx).length;B.ask('Minta törlése',[{type:'msg',l:hol?'Ez a minta '+hol+' felületen használatban van; ott szürke lap marad a helyén.':'A minta törlődik a listából.'}],'Törlés').then(o=>{if(o)ment('mintak',s.mx,null);panel(true)});return}
 if(s.l){if(s.l==='korben'){const r=kam.felul?0:Math.max(0,roomAt(kam.x,kam.y));ujLed(mix({t:'korben',szoba:r},LALAP.korben));return}rak=rak===s.l?null:s.l;elso=null;uzenet=rak?(rak==='szalag'?'Koppints a képen a szalag egyik végére (fal, plafon, szekrény, bútor).':rak==='fali'?'Koppints a falra, ahová a lámpa kerül.':'Koppints a mennyezetre, ahová kerüljön.'):'';if(kam.felul&&rak&&rak!=='szalag'&&rak!=='fali')uzenet='Koppints a padlón arra a pontra, ami fölé kerüljön.';panel(true);return}
 if(s.lk){kivLed=s.lk;villan=.8;panel(true);kerj();return}
 const a=s.a;if(a==='parment')parMent(selR());if(a==='alap')eredeti();if(a==='kesz'){kivB='';kerj()}if(a==='ledki')ful='bejar';if(a==='ujbutor'){zar();return}
 if(a==='ki')modosit({ki:stilus(kivalasztott).ki?0:1});
 if(a==='ltor'){const id=kivLed;kivLed='';ment('ledek',id,null)}if(a==='lmas'){const l=mix(B.S.ledek.get(kivLed));if(l.t==='korben')l.z=Math.max(5,l.z-40);else{const r=ROOMS[l.szoba].p,j=B.inPoly(l.x+60,l.y,r)?[60,0]:[0,B.inPoly(l.x,l.y+60,r)?60:-60];l.x+=j[0];l.y+=j[1];if(l.x2!==undefined){l.x2+=j[0];l.y2+=j[1]}}const id='l-'+B.uid();kivLed=id;ment('ledek',id,l)}
 panel(true)}
function valtozas(e){const t=e.target;if(t.id==='v3f'){if(t.files[0])kepBe(t.files[0]);t.value='';return}const v=t.dataset.v;if(!v)return;if(v==='bz'){const z=parseFloat(t.value);t.blur();isFinite(z)?emelRe(z):panel(true);return}let x=t.value;if(t.type==='number'){x=parseFloat(String(x).replace(',','.'));if(!isFinite(x)){panel(true);return}if(t.min!=='')x=Math.max(+t.min,x);if(t.max!=='')x=Math.min(+t.max,x)}
 if(/^mr-/.test(v)){t.blur();meretez(v.slice(3),x);return}
 if(/^rg/.test(v)){szonyegAllit(v.slice(2),v==='rgszin'?x:Math.round(x));return}
 if(ful==='felulet'){if(v==='c'&&egeszFal()){szinez('sz'+x);panel(true);return}const o={};o[v]=v==='e'?+x:x;modosit(o)}
 else{const l=mix(B.S.ledek.get(kivLed));if(v==='k'){if(x==='szin')l.szin='#ff7a3c';else{delete l.szin;l.k=+x}}else if(v==='lszin')l.szin=x;else if(v==='pm')l.m=x;else l[v]=x;if((v==='x'||v==='y')){const r=roomAt(l.x,l.y);if(r<0){uzenet='Az a pont a falban vagy a lakáson kívül lenne.';panel(true);return}l.szoba=r}uzenet='';ment('ledek',kivLed,l)}
 panel(true)}
function nyit(){if(!vaszon)felepit();let jo=false;try{jo=glIndit()}catch(e){console.error(e)}if(!jo){B.setStatus('Ezen az eszközön nem indul el a 3D (WebGL hiányzik)','warn');return}nyitva=true;$('v3').classList.add('nyit');document.body.style.overflow='hidden';if(window.innerWidth<=900&&!kivalasztott){$('v3p').classList.add('zart');$('v3z').textContent='▴'}piszkos();panel(true);szobaSzol()}
function zar(){nyitva=false;$('v3').classList.remove('nyit');document.body.style.overflow='';B.render()}
window.L3={DEK,MAG,nyit,konyha:()=>{ful='bejar';kivB='';nyit();KON.odaall('be')},eloszoba:()=>{ful='bejar';kivB='';nyit();ELO.odaall('be')},KON,ELO,SZ,fix2d,valtozott:()=>{fix2=null;if(nyitva)piszkos()},_proba:{epit,halok:()=>halok,kam,kamera,latszik,talalat,festMinta,stilus,setMod:m=>{mod=m},lux:()=>lux,szabad,vetit,sugar,ROOMS,forrasok,HELY,homog,foszin,pFelulet,pLed,ujLed,felepit,kattint,valasz:k=>{kivalasztott=k;kivCimke=k},hossz,ledek}};
B.render();
})();
