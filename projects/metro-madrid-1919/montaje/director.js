
// ================= DIRECTOR =================
const TL=window.TL,BEATS=TL.beats;
const W0=1920,H0=1080;R.setPixelRatio(1);R.setSize(W0,H0,false);cam.aspect=16/9;cam.fov=55;cam.updateProjectionMatrix();
const V=(x,y,z)=>new T.Vector3(x,y,z),ease=v=>v<0?0:v>1?1:v*v*(3-2*v),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
// ---- extra types ----
TYPES.push({cloth:'#8a2a3a',blouse:'#f6e7c8',dress:1,hat:'dama',hatc:'#3a2a40'}); // 7 mujer
TYPES.push({cloth:'#2c3e5c',hat:'gorra',cap:'#1c2a44',moust:1,long:1});         // 8 cobrador
TYPES.push({cloth:'#4a3a2e',hat:'bombin',moust:1,long:1,prop:'planos'});          // 9 ingeniero
TYPES.push({cloth:'#5c5c62',hat:'bombin',hatc:'#8a8a90',long:1});                  // 10 sombrero gris
TYPES.push({cloth:'#6a5a46',hat:'gorra',cap:'#4a3a2a',blouse:1,moust:1});          // 11 obrero
// planos prop drawn in front view
const _person=person;
person=function(x,s,o){_person(x,s,o);if(o.prop==='planos'&&(s.view||'front')!=='back'){x.setTransform(1,0,0,1,0,0);x.save();x.translate(300,600);x.rotate(-.5);x.fillStyle='#efe6cf';x.strokeStyle='#141010';x.lineWidth=8;x.beginPath();x.roundRect(-26,-120,52,240,20);x.fill();x.stroke();x.strokeStyle='#3a5a8a';x.lineWidth=4;for(let k=-80;k<100;k+=40){x.beginPath();x.moveTo(-20,k);x.lineTo(20,k);x.stroke()}x.restore()}};
function actor(par,ti,pos,opt={}){const P=addPerson(par,pos,pos,0,ti,{fixed:1,...opt});return P}
// ---- SOL additions: queue to the metro, actors ----
const queue=[];for(let i=0;i<26;i++){const z=-1-i*1.05,x=-7.5+Math.sin(i*.7)*.5;const P=actor(SOL,[0,1,2,3,4,5,6][i%7],[x,0,z],{face:V(0,0,1)});queue.push(P)}
const grey=actor(SOL,10,[-12,0,-14],{face:V(.5,0,1)});
const mujer=actor(SOL,7,[0,0,0]);mujer.hide=1;
const cobrador=actor(SOL,8,[0,0,0]);cobrador.hide=1;
const ingeniero=actor(SOL,9,[10,0,4]);
// filler city blocks around Sol so aerial shots never show empty ground
{const mats=PALS.map((p,i)=>new T.MeshToonMaterial({map:facade(5,5,p,false,20+i),gradientMap:grad})),roof=new T.MeshToonMaterial({color:0x6b6158,gradientMap:grad});let s=77;const r=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<260;i++){const a=r()*6.283,R=60+r()*150,x=Math.cos(a)*R,z=16+Math.sin(a)*R;if(Math.abs(Math.sin(a*2.0))<.06)continue;const w=10+r()*10,dd=10+r()*10,h=12+r()*8,m=mats[i%5];const b=new T.Mesh(new T.BoxGeometry(w,h,dd),[m,m,roof,roof,m,m]);b.position.set(x,h/2,z);b.rotation.y=Math.round(r()*3)*Math.PI/2+(r()-.5)*.3;SOL.add(b)}}
// hourglass easter egg on a lamp near the tram stop
function hourglass(par,x,y,z,s=1){const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(s);par.add(g);const gold=0xd4a84a;mesh(new T.ConeGeometry(.22,.34,10),gold,1.08,g).position.y=.17;const c2=mesh(new T.ConeGeometry(.22,.34,10),gold,1.08,g);c2.position.y=-.17;c2.rotation.x=Math.PI;box(.5,.06,.5,0x5a3a20,0,.36,0,g);box(.5,.06,.5,0x5a3a20,0,-.36,0,g);return g}
box(.14,2.4,.14,0x23262a,4.2,1.2,14.6,SOL,false);box(1.1,.7,.08,0xf1e6c8,4.2,2.6,14.66,SOL);hourglass(SOL,4.2,2.6,14.75,.9);
// tram crowd faces
{const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');for(let i=0;i<7;i++)for(let k=0;k<3;k++){const cx=40+i*70+k*14-14,cy=46+(k%2)*10;x.fillStyle='#fff';x.strokeStyle='#141010';x.lineWidth=3;x.beginPath();x.arc(cx,cy,13,0,7);x.fill();x.stroke();x.fillStyle='#141010';x.fillRect(cx-5,cy-2,3,3);x.fillRect(cx+3,cy-2,3,3);x.fillStyle=k%2?'#1c1a1c':'#e8cf86';x.fillRect(cx-15,cy-16,30,6)}
 const m=new T.Mesh(new T.PlaneGeometry(7.6,1.2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true}));m.position.set(0,2.55,1.17);SOL.userData.tram.add(m)}
// ---- STREET set with the first trench (x=-300) ----
const ST2=new T.Group();ST2.position.set(-300,0,0);scene.add(ST2);ground(ST2,90,200,30).position.set(0,0,-40);
{let k=40;for(const sd of[-1,1])for(let z=20;z>-110;){const w=10+rr()*5;const g=bld(ST2,w,15+rr()*5,12,PALS[k%5],true,k++);g.position.set(sd*13,0,z-w/2);g.rotation.y=-sd*Math.PI/2;z-=w+.3}
 const pit=new T.Mesh(new T.BoxGeometry(5,4,40),M(0x6a4a30));pit.position.set(0,-1.98,-20);ST2.add(pit);
 const hole=new T.Mesh(new T.PlaneGeometry(5,40),new T.MeshBasicMaterial({color:0x2a1a10}));hole.rotation.x=-Math.PI/2;hole.position.set(0,.03,-20);ST2.add(hole);
 for(let z=-38;z<=-2;z+=4){box(5.4,.25,.25,0x8a6238,0,.3,z,ST2,false);for(const sx of[-2.6,2.6])box(.25,1.2,.25,0x8a6238,sx,.6,z,ST2,false)}
 for(let i=0;i<8;i++){const r=1+rr()*1.4,m=mesh(new T.ConeGeometry(r,1+rr(),7),0x9a7a56,0,ST2);m.position.set((i%2?1:-1)*(4.3+rr()),.5,-38+i*5);obs(ST2,m.position.x,m.position.z,r+.6)}
 for(let i=0;i<7;i++)actor(ST2,11,[(i%2?1:-1)*(3.4+rr()*.6),0,-36+i*5.5],{face:V(i%2?-1:1,0,0),work:1});
 obs(ST2,0,-20,0);}
crowd(ST2,10,[-7,7,-60,10],5,(x,z)=>Math.abs(x)>3.4||z>2||z<-42,'z');
// ---- overlays ----
const subEl=document.getElementById('sub'),cardEl=document.getElementById('card'),flashEl=document.getElementById('flash');
let curBeat=-1,curChunk='';
function subtitles(t,b){if(!b||t<b.t0-.05||t>b.t1+.3){subEl.innerHTML='';curChunk='';return}
 const ws=b.words;let i=ws.findIndex(w=>t<w.e+.05);if(i<0)i=ws.length-1;
 // chunks of up to 7 words, breaking after punctuation
 const ch=[];let cur=[];ws.forEach((w,k)=>{cur.push(k);if(cur.length>=7||/[.!?…:]$/.test(w.w)||(cur.length>=4&&/,$/.test(w.w))){ch.push(cur);cur=[]}});if(cur.length)ch.push(cur);
 const c=ch.find(c=>c.includes(i))||ch[ch.length-1];const key=b.t0+':'+c[0];
 if(key!==curChunk){curChunk=key;subEl.innerHTML='';if(b.who!=='NARRADOR'){const tg=document.createElement('div');tg.className='who';tg.textContent=b.who;subEl.append(tg)}
  const line=document.createElement('div');c.forEach(k=>{const sp=document.createElement('span');sp.textContent=ws[k].w+' ';sp.dataset.k=k;line.append(sp)});subEl.append(line)}
 subEl.querySelectorAll('span[data-k]').forEach(sp=>{const k=+sp.dataset.k;sp.className=(t>=ws[k].s-.02&&k<=i)?'on':''})}
function card(t,b){if(!b||!b.txt){cardEl.style.opacity=0;return}const tok=b.txt.split(/\s/)[0];const mw=b.words.find(w=>w.w.replace(/[¿¡,.!?:…]/g,'')===tok);const c0=mw?mw.s-.15:b.t0;if(t<c0||t>b.t1+.2){cardEl.style.opacity=0;return}const u=(t-c0)/.35;cardEl.textContent=b.txt;cardEl.style.opacity=clamp(Math.min(u,(b.t1+.2-t)/.3),0,1);cardEl.style.transform=`translateX(-50%) scale(${lerp(1.35,1,ease(u))})`}
function speaking(t,b,who){if(!b||b.who!==who)return 0;const w=b.words.find(w=>t>=w.s&&t<=w.e);return w?.35+.45*Math.abs(Math.sin(t*22)):0}
// ---- shots ----
const camF=V(0,0,0);const PRE=[];
const LOFF=V(0,0,0),LASTTG=V(0,0,0);function look(p,tg){cam.position.copy(p).add(LOFF);LASTTG.copy(tg).add(LOFF);cam.lookAt(LASTTG)}
const POST=[]; // ganchos tras la cámara de cada plano (remaster.js: cortes y ángulos)
const SHOT={
 '1':(u,t,b)=>{const z=-30+u*16,bob=Math.abs(Math.sin(t*9))*.12;look(V(-3+Math.sin(t*4)*.15,1.55+bob,z),V(-6,1.4,z+10));
   mujer.hide=0;mujer.a.set(-3.6+Math.sin(t*3)*.2,0,z+2.4);mujer.state={walk:1,view:'front',wave:1,mouth:speaking(t,b,'MUJER'),brow:.6}},
 '2':(u,t)=>{const k=ease(u);look(V(-20+k*16,70-k*44,-44+k*24),V(-5,0,-8+k*2))},
 '3':(u)=>{const k=ease(u);look(V(-16+k*4,26+k*2,14-k*30),V(0,0,-4-k*22))},
 '4':(u,t)=>{const a=u*7.5;look(V(Math.cos(a)*6,2+u*4,16+Math.sin(a)*6),V(Math.cos(a+1.4)*30,4,16+Math.sin(a+1.4)*30))},
 '5':(u)=>{const k=ease(u);look(V(-40+k*80,13-k*3,-14+Math.sin(k*3)*3),V(-20+k*80,3,16))},
 '6':(u,t,b)=>{const tr=SOL.userData.tram;tr.position.set(-2,0,11.5);cobrador.hide=0;cobrador.a.set(1.6,0,12.9);cobrador.state={view:'front',mouth:speaking(t,b,'COBRADOR'),brow:.7,wave:u>.5};look(V(3+u*.4,1.65,18.5-u*1.2),V(0.8,2,12))},
 '7':(u,t,b)=>{const a=-1.2+u*Math.PI*2;ingeniero.state={view:'front',mouth:speaking(t,b,'INGENIERO'),brow:.3};look(V(10+Math.cos(a)*3.6,1.8,4+Math.sin(a)*3.6),V(10,1.45,4))},
 '8':(u)=>{const k=ease(u);look(V(-300+k*2,1.6+k*26,6+k*8),V(-300,0,-20-k*6))},
};
const MAPSHOTS={'3':1,'8b':1,'10':1};
let lastT=0,wallT=0;
// Un paso de la simulación en el instante t. Con draw=false solo avanza la lógica
// (cámara, visibilidad, gente, parpadeos) sin dibujar: así renderAt(t) puede
// reproducir exactamente el estado de un render seguido desde 0.
function frameAt(t,draw){const dt=clamp(t-lastT,0,.1);lastT=t;
 let bi=BEATS.findIndex(b=>t<b.t1+.45);if(bi<0)bi=BEATS.length-1;const b=BEATS[bi];
 const u=clamp((t-b.t0)/(b.t1+.45-b.t0),0,1);
 // world animation
 const tr=SOL.userData.tram,tr2=SOL.userData.tram2;tr.position.set(((t*5)%120)-60,0,11.5);tr2.position.set(60-((t*4+50)%120),0,17.5);tr2.rotation.y=Math.PI;
 const[hh,mh]=SOL.userData.hands;hh.rotation.z=-(10+t/600)/12*6.28;mh.rotation.z=-t/60*6.28-1;GV.userData.derrick.rotation.y=Math.sin(t*.4)*.8;
 mujer.hide=1;cobrador.hide=1;mujer.state=cobrador.state=ingeniero.state=null;PRE.forEach(f=>f(t,b,u));
 LOFF.set(0,0,0);if(window.__setOf&&window.__setOf(b)!==SOL)LOFF.copy(window.__setOf(b).position);const f=SHOT[b.pl]||SHOT['5'];f(u,t,b);POST.forEach(g=>g(t,b,u,bi));cam.updateMatrixWorld();
 const isMap=!!MAPSHOTS[b.pl];
 // latigazo: flash + sky cycling
 // Remaster: sin destello blanco en cada corte ni cielo parpadeante en el plano 4 (fotosensibilidad);
 // solo queda el flash de la foto oficial del plano 26b.
 flashEl.style.opacity=window.__flashOv||0;
 scene.background=window.__env?window.__env(b,t,u):skyTex;
 const camR=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0).setY(0).normalize();
 for(const P of people){P.m.visible=!P.hide;if(P.hide)continue;
  let walk=0;
  if(!P.fixed){const nu=P.u+dt*P.speed/P.a.distanceTo(P.b)*P.dir,np=L3(P.a,P.b,clamp(nu,0,1));if(people.some(Q=>Q!==P&&Q.m.parent===P.m.parent&&!Q.hide&&Q.m.position.distanceTo(np)<.9&&Q.m.position.distanceTo(np)<Q.m.position.distanceTo(P.m.position)))P.dir*=-1;P.u+=dt*P.speed/P.a.distanceTo(P.b)*P.dir;if(P.u>1){P.u=1;P.dir=-1}if(P.u<0){P.u=0;P.dir=1}P.m.position.copy(L3(P.a,P.b,P.u));walk=1;P.ph+=dt*7}
  else P.m.position.copy(P.a);
  const wp=P.m.getWorldPosition(new T.Vector3());if(wp.distanceTo(cam.position)>80||isMap)continue;
  P.m.lookAt(cam.position.x,wp.y,cam.position.z);
  P.blinkT-=dt;const blink=P.blinkT<0;if(P.blinkT<-.12)P.blinkT=2+rr()*3;
  let view='front',flip=0;const st=P.state||{};
  let dir=null;if(walk)dir=P.b.clone().sub(P.a).multiplyScalar(P.dir);else if(P.face)dir=P.face.clone();
  if(st.view)view=st.view;else if(dir){dir.setY(0).normalize();const c=cam.position.clone().sub(wp).setY(0).normalize(),fd=dir.dot(c);if(fd>.6)view='front';else if(fd<-.6)view='back';else{view='side';flip=dir.dot(camR)<0}}
  if(st.walk){walk=1;P.ph+=dt*9}
  const workArm=P.work?{wave:Math.sin(t*3+P.ph)>.3}:{};
  if(draw){person(P.x,{walk,ph:P.ph,t,blink:blink||st.closed,view,flip,mouth:st.mouth||0,brow:st.brow||0,wave:st.wave||workArm.wave,look:0},P.o);P.t.needsUpdate=true}}
 if(isMap){const k=clamp(u*1.4,0,1);tube.geometry.setDrawRange(0,Math.floor(tubeN*k));stMarks.forEach((g,j)=>{const v=ease((k-j/7*.9)*6);let s=.001+v;if(j===4&&u>.7)s*=1+.35*Math.abs(Math.sin(t*8));g.scale.setScalar(s)})}
 else{const c=(window.__setOf?window.__setOf(b):SOL).position;sun.position.set(c.x-40,70,c.z+30);sun.target.position.set(c.x,0,c.z-20)}
 if(!draw)return bi;
 R.render(isMap?mapS:scene,cam);
 subtitles(t,b);card(t,b);return bi}
// renderAt(t) es determinista: avanza la lógica fotograma a fotograma (1/FPS) desde 0
// hasta t y solo entonces dibuja. El resultado no depende de dónde empiece el proceso.
// Solo admite tiempos crecientes; para volver atrás hay que recargar la página.
const FPS=30;let simF=-1;
window.renderAt=function(t){t=Math.max(0,t);const f=Math.floor(t*FPS+1e-6),exact=Math.abs(t*FPS-Math.round(t*FPS))<1e-6;
 if(t<lastT-1e-9)throw new Error('renderAt: no se puede retroceder de '+lastT+' a '+t+'; recarga la página');
 const upto=exact?f-1:f;for(let k=simF+1;k<=upto;k++)frameAt(k/FPS,false);if(upto>simF)simF=upto;
 const bi=frameAt(t,true);if(exact)simF=Math.max(simF,f);return bi};
const skyTex=scene.background;
