
// ================= SCENES 2: planos 8a-42 =================
TYPES.push({cloth:'#1f2a4a',hat:'gorra',cap:'#a83030',moust:1,long:1,prop:'faja'}); // 12 rey
TYPES.push({cloth:'#55555e',hat:'canotier',long:1,prop:'gafas'});                     // 13 oficinista
TYPES.push({cloth:'#4a2a4a',blouse:'#e8d8c8',dress:1,hat:'dama',hatc:'#2a2a2a'});      // 14 señora
TYPES.push({cloth:'#2a3a4a',blouse:'#f4efe4',dress:1,prop:'mono'});                    // 15 taquillera
TYPES.push({cloth:'#24344e',hat:'gorra',cap:'#1a2438',moust:1});                       // 16 conductor
TYPES.push({cloth:'#6a1a4a',long:1,prop:'mitra'});                                     // 17 obispo
TYPES.push({cloth:'#33333a',hat:'bombin',moust:1,long:1,prop:'planos'});               // 18 Palacios
TYPES.push({cloth:'#2b2a33',hat:'bombin',moust:1,long:1,prop:'papeles'});              // 19 ingeniero papeles
TYPES.push({cloth:'#6a5a46',hat:'gorra',cap:'#4a3a2a',blouse:1,moust:1,prop:'puro'});  // 20 obrero puro
TYPES.push({cloth:'#3a3a40',hat:'bombin',long:1,prop:'camara'});                       // 21 fotógrafo
const _p2=person;
person=function(x,s,o){_p2(x,s,o);const v=s.view||'front';x.setTransform(1,0,0,1,0,0);x.lineCap=x.lineJoin='round';x.strokeStyle='#141010';
 if(o.prop==='faja'&&v==='front'){x.lineWidth=26;x.strokeStyle='#c0392b';x.beginPath();x.moveTo(206,486);x.lineTo(318,700);x.stroke();x.fillStyle='#e8c25a';x.strokeStyle='#141010';x.lineWidth=4;for(const[mx,my]of[[290,540],[312,560]]){x.beginPath();x.arc(mx,my,11,0,7);x.fill();x.stroke()}}
 if(o.prop==='gafas'&&v==='front'){x.lineWidth=5;x.beginPath();x.arc(222,312,27,0,7);x.stroke();x.beginPath();x.arc(290,312,27,0,7);x.stroke();x.beginPath();x.moveTo(249,310);x.lineTo(263,310);x.stroke()}
 if(o.prop==='mono'){x.fillStyle='#3a2418';x.lineWidth=10;x.beginPath();x.arc(256,312,152,Math.PI*1.16,Math.PI*1.84);x.closePath();x.fill();x.stroke();x.beginPath();x.arc(256,160,44,0,7);x.fill();x.stroke()}
 if(o.prop==='mitra'){x.fillStyle='#f4ead0';x.lineWidth=10;x.beginPath();x.moveTo(176,200);x.lineTo(336,200);x.lineTo(322,50);x.lineTo(256,8);x.lineTo(190,50);x.closePath();x.fill();x.stroke();x.fillStyle='#d4a84a';x.fillRect(248,40,16,150);x.fillRect(196,170,120,16)}
 if(o.prop==='papeles'&&v!=='back'){x.fillStyle='#f4efe0';x.lineWidth=6;for(let k=0;k<3;k++){x.beginPath();x.rect(300+k*6,560-k*8,96,120);x.fill();x.stroke()}x.strokeStyle='#5a6a8a';x.lineWidth=3;for(let k=0;k<5;k++){x.beginPath();x.moveTo(322,560+k*18);x.lineTo(392,560+k*18);x.stroke()}}
 if(o.prop==='puro'&&v==='front'){x.fillStyle='#6a3a1a';x.lineWidth=5;x.beginPath();x.roundRect(268,468,70,14,6);x.fill();x.stroke();x.fillStyle='#ff7a2a';x.beginPath();x.arc(340,475,6,0,7);x.fill();x.fillStyle='#3a5a2a';x.beginPath();x.roundRect(120,560,40,110,10);x.fill();x.stroke();x.beginPath();x.rect(130,520,20,44);x.fill();x.stroke()}
 if(o.prop==='camara'&&v!=='back'){x.fillStyle='#2a2420';x.lineWidth=6;x.beginPath();x.rect(330,540,120,90);x.fill();x.stroke();x.fillStyle='#555';x.beginPath();x.arc(390,585,26,0,7);x.fill();x.stroke()}};
// ---------- helpers ----------
const ACT=[];function act(par,ti,p,opt={}){const P=actor(par,ti,p,opt);ACT.push(P);return P}
PRE.push(()=>{window.__flashOv=null;for(const P of ACT){P.state=null;if(P.tmpHide!==undefined){P.hide=P.tmpHide}}});
const noShadow=o=>{o.traverse(m=>{if(m.isMesh){m.castShadow=false}});return o};
// Generador con semilla propio para texturas y partículas (antes Math.random sin semilla:
// cada proceso de render generaba texturas distintas). No consume la secuencia de rr().
let _ts=20251919;const srand=()=>(_ts=_ts*16807%2147483647)/2147483647;
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const TM=(t,rx=1,ry=1,side=T.FrontSide)=>{const rf=(window.PHOTO&&PHOTO.rf.get(t))||1;t=t.clone();t.needsUpdate=true;t.repeat.set(rx*rf,ry*rf);return new T.MeshToonMaterial({map:t,gradientMap:grad,side})};
const tileT=cv(256,256,(x)=>{x.fillStyle='#b9c2c6';x.fillRect(0,0,256,256);for(let j=0;j<16;j++)for(let i=0;i<8;i++){const ox=(j%2)*16;x.fillStyle='#f4f4ee';x.fillRect(i*32+ox+1,j*16+1,30,14);x.fillStyle='#ffffff';x.fillRect(i*32+ox+3,j*16+3,20,3)}});
const brickT=cv(256,256,(x)=>{x.fillStyle='#4a2a1e';x.fillRect(0,0,256,256);for(let j=0;j<16;j++)for(let i=0;i<8;i++){const ox=(j%2)*16;x.fillStyle=['#8a4a32','#7a4030','#93533a'][(i+j)%3];x.fillRect(i*32+ox+1,j*16+1,30,14)}});
const woodT=cv(256,256,(x)=>{x.fillStyle='#7a5234';x.fillRect(0,0,256,256);for(let i=0;i<8;i++){x.fillStyle=i%2?'#6e4a2e':'#86603e';x.fillRect(0,i*32,256,30)}x.strokeStyle='rgba(40,20,10,.35)';for(let i=0;i<40;i++){x.beginPath();const y=srand()*256;x.moveTo(0,y);x.bezierCurveTo(80,y+6,160,y-6,256,y);x.stroke()}});
const paperT=cv(256,256,(x)=>{x.fillStyle='#6b4a3a';x.fillRect(0,0,256,256);for(let i=0;i<16;i++){x.fillStyle=i%2?'#7a5848':'#704e3e';x.fillRect(i*16,0,8,256)}x.fillStyle='#d8b878';for(let j=0;j<8;j++)for(let i=0;i<8;i++){x.beginPath();x.arc(i*32+16,j*32+16,3,0,7);x.fill()}});
const earthT=cv(256,256,(x)=>{x.fillStyle='#5a3e2a';x.fillRect(0,0,256,256);for(let i=0;i<500;i++){x.fillStyle=`rgba(${70+srand()*60|0},${50+srand()*30|0},30,.5)`;x.fillRect(srand()*256,srand()*256,3+srand()*8,2+srand()*5)}});
// Remaster: fotos CC0 en lugar de las texturas dibujadas (ver texturas/CREDITOS.md)
if(window.PHOTO){PHOTO.swap(tileT,'long_white_tiles',.6);PHOTO.swap(brickT,'castle_brick_02_red',.5);PHOTO.swap(woodT,'dark_wooden_planks',.5);PHOTO.swap(earthT,'gravel_stones',1)}
function glow(par,x,y,z,col=0xffd890,s=1){const g=new T.Mesh(new T.SphereGeometry(.16*s,10,8),new T.MeshBasicMaterial({color:col}));g.position.set(x,y,z);par.add(g);
 const sp=new T.Sprite(new T.SpriteMaterial({map:GLOWT,color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55}));sp.scale.set(2.2*s,2.2*s,1);sp.position.set(x,y,z);par.add(sp);return g}
const GLOWT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function sign(par,txt,w,h,bg,fg,font,x,y,z,ry=0){const t=cv(1024,Math.round(1024*h/w),(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=W*.012;c.strokeRect(W*.02,W*.02,W*.96,H-W*.04);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';let fs=H*.55;c.font=`${font} ${fs}px Georgia, serif`;while(c.measureText(txt).width>W*.88)c.font=`${font} ${fs*=.92}px Georgia, serif`;c.fillText(txt,W/2,H/2+fs*.04)});
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=ry;par.add(m);return m}
function dynSign(par,w,h,x,y,z,ry,draw){const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const t=new T.CanvasTexture(c);const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=ry;par.add(m);let last=null;m.set=v=>{if(v===last)return;last=v;draw(c.getContext('2d'),c.width,c.height,v);t.needsUpdate=true};return m}
const nameDraw=(c,W,H,v)=>{c.fillStyle='#f4f4ee';c.fillRect(0,0,W,H);c.strokeStyle='#1d4a8a';c.lineWidth=H*.14;c.strokeRect(0,0,W,H);c.fillStyle='#1d3a6a';c.textAlign='center';c.textBaseline='middle';let fs=H*.5;c.font=`bold ${fs}px Georgia, serif`;while(c.measureText(v).width>W*.86)c.font=`bold ${fs*=.92}px Georgia, serif`;c.fillText(v,W/2,H/2+4)};
function room(par,w,d,h,wallMat,floorMat){const g=new T.Group();par.add(g);const fl=new T.Mesh(new T.PlaneGeometry(w,d),floorMat);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;g.add(fl);
 const wl=(W,x,z,ry)=>{const m=new T.Mesh(new T.PlaneGeometry(W,h),wallMat);m.position.set(x,h/2,z);m.rotation.y=ry;m.receiveShadow=true;g.add(m)};wl(w,0,-d/2,0);wl(w,0,d/2,Math.PI);wl(d,-w/2,0,Math.PI/2);wl(d,w/2,0,-Math.PI/2);
 const ce=new T.Mesh(new T.PlaneGeometry(w,d),M(0xe8dcc4));ce.rotation.x=Math.PI/2;ce.position.y=h;g.add(ce);
 for(const sd of[-1,1]){box(w,.3,.12,0x5a3a22,0,.15,sd*(d/2-.06),g,false);box(.12,.3,d,0x5a3a22,sd*(w/2-.06),.15,0,g,false)}return g}
function desk(par,x,z,w=3,d=1.4,ry=0){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;par.add(g);box(w,.12,d,0x5a3a22,0,1,0,g);for(const sx of[-1,1])for(const sz of[-1,1])box(.12,1,.12,0x4a2e1a,sx*(w/2-.15),.5,sz*(d/2-.15),g,false);return g}
function chair(par,x,z,ry=0){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;par.add(g);box(.6,.08,.6,0x6a4428,0,.6,0,g,false);box(.6,.8,.08,0x6a4428,0,1,-.28,g,false);for(const sx of[-1,1])for(const sz of[-1,1])box(.06,.6,.06,0x4a2e1a,sx*.25,.3,sz*.25,g,false);return g}
function stack(par,x,y,z,n,col=0xf1e9d4){const g=new T.Group();g.position.set(x,y,z);par.add(g);for(let i=0;i<n;i++){const m=box(.42,.05,.3,col,(rr()-.5)*.04,.03+i*.055,(rr()-.5)*.04,g,false);m.rotation.y=(rr()-.5)*.2}return g}
function coins(par,x,y,z){const g=new T.Group();g.position.set(x,y,z);par.add(g);const cs=[];for(let i=0;i<12;i++){const n=3+(i*7)%9,cx=(i%4)*.22-.33,cz=Math.floor(i/4)*.22-.22;const col=new T.Group();col.position.set(cx,0,cz);g.add(col);for(let k=0;k<n;k++){const c=mesh(new T.CylinderGeometry(.09,.09,.035,14),0xd8b048,0,col);c.position.y=.02+k*.04}cs.push(col)}g.userData.cols=cs;return g}
function crown(par,x,y,z,s=1){const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(s);par.add(g);mesh(new T.CylinderGeometry(.32,.3,.22,16,1,true),0xe0b040,1.06,g).position.y=.11;for(let i=0;i<8;i++){const a=i/8*6.283;const p=mesh(new T.ConeGeometry(.06,.22,6),0xe0b040,0,g);p.position.set(Math.cos(a)*.31,.32,Math.sin(a)*.31);const j=mesh(new T.SphereGeometry(.035,8,6),i%2?0xc0392b:0x2a6ab0,0,g);j.position.set(Math.cos(a)*.31,.45,Math.sin(a)*.31)}mesh(new T.SphereGeometry(.07,10,8),0xe0b040,0,g).position.y=.55;return g}
// ---------- ENV per set ----------
const HEMI=scene.children.find(o=>o.isHemisphereLight);
const BG={sun:null,under:new T.Color(0x0c0806),interior:new T.Color(0x2a1e16),dark:new T.Color(0x020202),dusk:null};
const duskTex=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#2a2a5a');g.addColorStop(.55,'#d86a4a');g.addColorStop(1,'#f0a868');x.fillStyle=g;x.fillRect(0,0,4,256);return new T.CanvasTexture(c)})();
const SETS={};const PLSET={};const PLENV={};
function shot(pl,set,env,f){SHOT[pl]=f;PLSET[pl]=set;PLENV[pl]=env}
window.__setOf=b=>PLSET[b.pl]||SOL;
const FOGC=new T.Color();
window.__env=(b,t,u)=>{const e=(typeof PLENV[b.pl]==='function'?PLENV[b.pl](b,t,u):PLENV[b.pl])||'sun';
 const P={sun:[.8,.75,0xf0c9a0,60,260,0xffe6c8],under:[.95,.12,0x0c0806,10,55,0xffd8a8],interior:[1.0,.35,0x2a1e16,30,120,0xfff0dc],dark:[.18,.0,0x020202,4,22,0x8a9ab0],dusk:[.6,.55,0xd88a5a,50,240,0xffb890],lit:[1.05,.2,0x1a1410,30,120,0xfff4e0]}[e]||[.8,.75,0xf0c9a0,60,260,0xffe6c8];
 HEMI.intensity=P[0];HEMI.color.setHex(P[5]);sun.intensity=P[1];scene.fog.color.setHex(P[2]);scene.fog.near=P[3];scene.fog.far=P[4];
 return e==='sun'?skyTex:e==='dusk'?duskTex:(BG[e]||FOGC.setHex(P[2]))};

// ================= OFFICE: Ministerio (x=900) =================
const OFF=new T.Group();OFF.position.set(900,0,0);scene.add(OFF);
{const wall=TM(paperT,6,2),floor=TM(woodT,4,4);noShadow(room(OFF,14,11,5,wall,floor));
 sign(OFF,'MINISTERIO DE FOMENTO',5,.7,'#2a2420','#e8d28a','bold',0,3.9,-5.45);
 // window with light
 const win=new T.Mesh(new T.PlaneGeometry(2.2,2.6),new T.MeshBasicMaterial({color:0xfbe6b4}));win.position.set(-6.95,2.6,-1);win.rotation.y=Math.PI/2;OFF.add(win);box(.1,2.8,.12,0x4a2e1a,-6.9,2.6,-1,OFF,false);box(.1,.12,2.4,0x4a2e1a,-6.9,2.6,-1,OFF,false);
 const dk=desk(OFF,0,-2.2,3.6,1.6);OFF.userData.stack=[stack(OFF,-.9,1.06,-2.2,4),stack(OFF,-.3,1.06,-2.35,3),stack(OFF,.4,1.06,-2.1,5),stack(OFF,1.1,1.06,-2.3,2)];
 chair(OFF,0,-3.5,0);
 // bookshelf with hourglass #2
 const sh=new T.Group();sh.position.set(5.2,0,-5.1);OFF.add(sh);box(2.6,3.6,.6,0x5a3a22,0,1.8,0,sh,true);for(let i=0;i<4;i++){box(2.4,.06,.5,0x4a2e1a,0,.5+i*.85,.08,sh,false);for(let k=0;k<9;k++)box(.18,.6,.4,[0x7a2a2a,0x2a4a6a,0x3a5a2a,0x6a5a2a][(i+k)%4],-1.05+k*.24,.82+i*.85,.08,sh,false)}
 hourglass(sh,.9,3.02,.12,.7);
 // newspaper prop 1886 on side table
 desk(OFF,-4.2,1.5,1.6,1);const np=cv(512,640,(x,W,H)=>{x.fillStyle='#ece2c8';x.fillRect(0,0,W,H);x.fillStyle='#1a1410';x.textAlign='center';x.font='bold 64px Georgia';x.fillText('LA CRÓNICA',W/2,80);x.font='22px Georgia';x.fillText('Madrid · 1886',W/2,116);x.fillRect(20,130,W-40,4);x.font='bold 44px Georgia';x.fillText('¿UN FERROCARRIL',W/2,190);x.fillText('BAJO MADRID?',W/2,240);x.fillStyle='#4a4038';for(let i=0;i<12;i++){x.fillRect(30,280+i*26,W/2-50,10);x.fillRect(W/2+20,280+i*26,W/2-50,10)}});
 const npm=new T.Mesh(new T.PlaneGeometry(.8,1),new T.MeshBasicMaterial({map:np}));npm.rotation.x=-Math.PI/2;npm.rotation.z=.2;npm.position.set(-4.2,1.07,1.5);OFF.add(npm);OFF.userData.np=npm;
 lamp; glow(OFF,0,4.6,-1,0xfff0c8,1.4);glow(OFF,0,4.6,2.5,0xfff0c8,1.4)}
const engs=[act(OFF,19,[-.9,0,-.6],{face:V(0,0,-1)}),act(OFF,9,[.1,0,-.4],{face:V(0,0,-1)}),act(OFF,0,[1.1,0,-.6],{face:V(0,0,-1)})];
const clerk=act(OFF,13,[0,0,-3.6],{face:V(0,0,1)});
// ================= BANK: Banco de Vizcaya (x=960) =================
const BNK=new T.Group();BNK.position.set(960,0,0);scene.add(BNK);
{const wall=TM(cv(256,256,(x)=>{x.fillStyle='#3a4a3a';x.fillRect(0,0,256,256);x.fillStyle='#46584a';for(let i=0;i<8;i++)x.fillRect(i*32,0,14,256);x.fillStyle='#c8a860';x.fillRect(0,200,256,6)}),5,1.5),floor=TM(woodT,5,5);noShadow(room(BNK,16,12,5.5,wall,floor));
 BNK.userData.sign=dynSign(BNK,7,1,0,4.3,-5.95,0,(c,W,H,v)=>{c.fillStyle='#1a1410';c.fillRect(0,0,W,H);c.strokeStyle='#d8b048';c.lineWidth=12;c.strokeRect(8,8,W-16,H-16);c.fillStyle='#e8c860';c.textAlign='center';c.textBaseline='middle';let fs=H*.42;c.font=`bold ${fs}px Georgia`;while(c.measureText(v).width>W*.9)c.font=`bold ${fs*=.92}px Georgia`;c.fillText(v,W/2,H/2)});
 desk(BNK,0,0,7,2.2);for(let i=0;i<3;i++)for(const sd of[-1,1])chair(BNK,-2.4+i*2.4,sd*1.7,sd>0?Math.PI:0);chair(BNK,0,-2.2+0,0);
 BNK.userData.coins=coins(BNK,0,1.06,.2);BNK.userData.crown=crown(BNK,1.6,1.06,.2,.9);
 // plaque for 13
 BNK.userData.plaque=sign(BNK,'COMPAÑÍA DEL FERROCARRIL METROPOLITANO DE ALFONSO XIII',6.4,1.1,'#e8dcc0','#1a1410','bold',0,2.4,-5.94);
 for(let i=-1;i<=1;i++)glow(BNK,i*4,5.1,0,0xfff0c8,1.3);
 // portraits
 for(const sx of[-5.5,5.5]){box(1.4,1.8,.08,0x8a6a2a,sx,3,-5.92,BNK,false);sign(BNK,'',1.1,1.5,'#4a3a30','#4a3a30','bold',sx,3,-5.86)}}
const bankers=[];for(let i=0;i<3;i++)for(const sd of[-1,1])bankers.push(act(BNK,[0,4,0,4,0,13][bankers.length],[-2.4+i*2.4,0,sd*1.75],{face:V(0,0,-sd)}));
const ocharan=act(BNK,0,[0,0,-2.3],{face:V(0,0,1)});
const greyB=act(BNK,10,[-6.6,0,-4.6],{face:V(1,0,.6)});
const oficinista=act(OFF,13,[-4.2,0,2.4],{face:V(0,0,1)});

// ================= TUNNEL (x=1200), runs along -z =================
const TUN=new T.Group();TUN.position.set(1200,0,0);scene.add(TUN);
{const L=140;const fl=new T.Mesh(new T.PlaneGeometry(6.4,L),TM(earthT,2,40));fl.rotation.x=-Math.PI/2;fl.position.z=-L/2+10;TUN.add(fl);
 const vg=new T.CylinderGeometry(3.2,3.2,L,24,1,true,-Math.PI/2,Math.PI);vg.rotateX(-Math.PI/2);const vault=new T.Mesh(vg,TM(brickT,10,40,T.BackSide));vault.position.set(0,0,-L/2+10);TUN.add(vault);
 // rails + sleepers (works rails for carts)
 for(const sx of[-.5,.5])box(.08,.08,L,0x6a6660,sx,.05,-L/2+10,TUN,false);for(let z=8;z>-L+10;z-=1.2)box(1.5,.06,.22,0x4a3424,0,.03,z,TUN,false);
 // timber arches (only in the dig zone) and lamps
 TUN.userData.timb=new T.Group();TUN.add(TUN.userData.timb);for(let z=6;z>-60;z-=5){box(.25,2.3,.25,0x7a5a36,-2.05,1.15,z,TUN.userData.timb,false);box(.25,2.3,.25,0x7a5a36,2.05,1.15,z,TUN.userData.timb,false);box(4.4,.25,.3,0x7a5a36,0,2.35,z,TUN.userData.timb,false)}
 TUN.userData.lamps=[];for(let z=4;z>-L+12;z-=7)TUN.userData.lamps.push(glow(TUN,(z/7)%2?-1.5:1.5,2.55,z,0xffc070,1.1));
 // carts
 const cart=(z)=>{const g=new T.Group();g.position.set(0,0,z);TUN.add(g);box(1.4,.7,2,0x5a5048,0,.75,0,g,true);for(const sx of[-.55,.55])for(const sz of[-.6,.6]){const w=mesh(new T.CylinderGeometry(.22,.22,.12,10),0x2a2a2a,0,g);w.rotation.z=Math.PI/2;w.position.set(sx,.24,sz)}const e=mesh(new T.ConeGeometry(.7,.5,7),0x6a4a2e,0,g);e.position.y=1.3;return g};
 TUN.userData.cart=cart(-14);cart(-34);
 // dirt piles, crates (hourglass #3 on a crate)
 for(let i=0;i<6;i++){const m=mesh(new T.ConeGeometry(.6+rr()*.5,.8,7),0x6a4a2e,0,TUN);m.position.set((i%2?-1:1)*2.2,.4,-6-i*9)}
 box(.8,.8,.8,0x8a6a40,2.1,.4,-22,TUN,true);box(.8,.6,.8,0x8a6a40,2.1,1.1,-22,TUN,true);hourglass(TUN,2.1,1.75,-22,.6);
 // tiled zone (Palacios) from z=-60 to -80 + the dig face at -128
 {const tg=new T.CylinderGeometry(3.12,3.12,20,24,1,true,-Math.PI/2,Math.PI);tg.rotateX(-Math.PI/2);const tv=new T.Mesh(tg,TM(tileT,8,10,T.BackSide));tv.position.set(0,0,-70);TUN.add(tv)}
 // banquet table (19)
 TUN.userData.table=new T.Group();TUN.add(TUN.userData.table);TUN.userData.table.position.set(0,0,-90);{const g=TUN.userData.table;box(1.6,.1,8,0xe8e0cc,0,.95,0,g,false);for(let z=-3.5;z<=3.5;z+=1.75)for(const sx of[-.6,.6]){const b=mesh(new T.CylinderGeometry(.06,.07,.38,8),0x2a5a2a,0,g);b.position.set(sx*.6,1.18,z);mesh(new T.CylinderGeometry(.14,.14,.04,12),0xf4f4f4,0,g).position.set(sx,1.02,z+.4)}}
 // light at the end (breakthrough)
 TUN.userData.end=glow(TUN,0,1.6,-L+12,0xfff4d0,5)}
const diggers=[];for(let i=0;i<10;i++)diggers.push(act(TUN,11,[(i%2?-1:1)*(1.5+rr()*.4),0,-3-i*5.5],{face:V(i%2?1:-1,0,0),work:1}));
const obrero=act(TUN,11,[0,0,-6],{face:V(0,0,1)});
const palacios=act(TUN,18,[0,0,-68],{face:V(0,0,1)});
const greyT=act(TUN,10,[-2.1,0,-26],{face:V(1,0,.4)});
const feast=[];for(let z=-3.5;z<=3.5;z+=1.75)for(const sx of[-1.2,1.2])feast.push(act(TUN,[11,20,6,11][feast.length%4],[sx,0,-90+z],{face:V(-Math.sign(sx),0,0)}));
const obreroPuro=act(TUN,20,[.2,0,-95.4],{face:V(0,0,1)});

// ================= STATION platform (Cuatro Caminos / Sol / Ríos Rosas) x=1500 =================
function station(par,dim){const L=70;const g=par;
 const bed=box(4.4,.2,L,0x2a2622,-2.6,-.1,0,g,false);for(const sx of[-3.3,-1.9])box(.1,.12,L,0x8a8680,sx,.06,0,g,false);for(let z=-L/2;z<L/2;z+=1.1)box(2.2,.06,.24,0x4a3424,-2.6,.03,z,g,false);
 const pl=box(6,1,L,0xb8b0a0,3,.5,0,g,false);box(.4,.04,L,0xe8d060,.3,1.01,0,g,false);
 const tm=TM(tileT,18,3);for(const[sx,ry]of[[6,-Math.PI/2],[-4.9,Math.PI/2]]){const m=new T.Mesh(new T.PlaneGeometry(L,5),tm);m.position.set(sx,sx>0?3.5:2.5,0);m.rotation.y=ry;g.add(m);box(.08,.25,L,0x1d4a8a,sx>0?5.95:-4.85,sx>0?2.4:1.4,0,g,false)}
 const vg=new T.CylinderGeometry(5.6,5.6,L,28,1,true,-Math.PI/2,Math.PI);vg.rotateX(-Math.PI/2);const v=new T.Mesh(vg,tm);v.material=TM(tileT,22,18,T.BackSide);v.position.set(.55,5,0);g.add(v);
 const names=[];for(const z of[-20,0,20]){names.push(dynSign(g,4.6,.9,-4.84,3.2,z,Math.PI/2,nameDraw));names.push(dynSign(g,3.2,.65,5.94,4.2,z+7,-Math.PI/2,nameDraw))}
 g.userData.setName=n=>names.forEach(m=>m.set(n));
 g.userData.lamps=[];for(let z=-L/2+4;z<L/2;z+=7)g.userData.lamps.push(glow(g,1.2,9.6,z,0xfff0c8,1.6));
 for(const z of[-14,6,24]){box(2,.1,.5,0x6a4428,5.2,1.55,z,g,false);box(2,.5,.1,0x6a4428,5.2,1.85,z+.22,g,false);for(const sx of[4.4,6])box(.1,.55,.4,0x3a2a1a,sx-.1,1.28,z,g,false)}
 // ads (period style, generic)
 const ads=[['CHOCOLATES','#7a2a1a','#f4e2b0'],['JABÓN DE TOCADOR','#1d4a3a','#f4ead0'],['AGUA DE COLONIA','#2a3a6a','#f0e6c8'],['CAFÉ TOSTADO','#4a2a1a','#f2d8a0'],['PAÑERÍA','#5a1a2a','#f4e8d0']];
 ads.forEach((a,i)=>{const z=-30+i*13;box(3.2,2.1,.06,0x5a3a20,-4.86,3.6,z,g,false).rotation.y=Math.PI/2;const t=cv(512,336,(x,W,H)=>{x.fillStyle=a[1];x.fillRect(0,0,W,H);x.fillStyle=a[2];x.fillRect(18,18,W-36,H-36);x.fillStyle=a[1];x.textAlign='center';x.font='bold 54px Georgia';x.fillText(a[0].split(' ')[0],W/2,H/2-10);x.font='34px Georgia';x.fillText(a[0].split(' ').slice(1).join(' ')||'· MADRID ·',W/2,H/2+46)});const m=new T.Mesh(new T.PlaneGeometry(3,1.9),new T.MeshBasicMaterial({map:t}));m.position.set(-4.82,3.6,z);m.rotation.y=Math.PI/2;g.add(m)});
 // clock on platform
 const ck=new T.Group();ck.position.set(3,4.6,-4);g.add(ck);box(.12,2.6,.12,0x23262a,0,-1.3+.0,0,ck,false);const face=mesh(new T.CylinderGeometry(.55,.55,.12,24),0xf4f0e4,1.08,ck);face.rotation.x=Math.PI/2;face.position.y=1;
 const hh=new T.Mesh(new T.PlaneGeometry(.06,.34),new T.MeshBasicMaterial({color:0x111111}));hh.geometry.translate(0,.15,0);hh.position.set(0,1,.07);ck.add(hh);const mh=new T.Mesh(new T.PlaneGeometry(.04,.48),new T.MeshBasicMaterial({color:0x111111}));mh.geometry.translate(0,.22,0);mh.position.set(0,1,.075);ck.add(mh);g.userData.clock=(h,m)=>{hh.rotation.z=-(h%12+m/60)/12*6.283;mh.rotation.z=-m/60*6.283};
 return g}
function train(par,cars=4){const g=new T.Group();par.add(g);const CL=11;
 const wt=cv(1024,256,(x,W,H)=>{x.fillStyle='#5a2a20';x.fillRect(0,0,W,H);x.fillStyle='#e8d8b0';x.fillRect(0,32,W,16);for(let i=0;i<8;i++){x.fillStyle='#1a1e24';x.fillRect(40+i*124,70,90,110);x.fillStyle='rgba(255,230,170,.7)';x.fillRect(46+i*124,76,26,40)}x.fillStyle='#d8b048';x.font='bold 22px Georgia';x.fillText('METROPOLITANO',W/2-90,232)});
 const wm=new T.MeshToonMaterial({map:wt,gradientMap:grad}),body=M(0x5a2a20),roof=M(0x3a3836);
 for(let i=0;i<cars;i++){const c=new T.Group();c.position.z=-i*(CL+.5);g.add(c);const b=mesh(new T.BoxGeometry(2.6,2.7,CL),[wm,wm,roof,body,body,body],0,c);b.position.y=1.95;edges(b);box(2.4,.3,CL-.4,0x3a3836,0,3.45,0,c,false);
  for(const sz of[-3.6,3.6])for(const sx of[-.9,.9]){const w=mesh(new T.CylinderGeometry(.36,.36,.2,12),0x1a1a1a,0,c);w.rotation.z=Math.PI/2;w.position.set(sx,.42,sz)}
  if(i===0){const ft=cv(512,512,(x,W,H)=>{x.fillStyle='#5a2a20';x.fillRect(0,0,W,H);x.fillStyle='#14181e';x.fillRect(60,90,170,170);x.fillRect(282,90,170,170);x.fillStyle='#ffe8a0';x.beginPath();x.arc(140,410,34,0,7);x.arc(372,410,34,0,7);x.fill()});const fm=new T.Mesh(new T.PlaneGeometry(2.58,2.68),new T.MeshBasicMaterial({map:ft}));fm.position.set(0,1.95,CL/2+.01);c.add(fm);c.userData.front=fm}
 }
 g.position.set(-2.6,0,0);return g}
const STA=new T.Group();STA.position.set(1500,0,0);scene.add(STA);station(STA);STA.userData.train=train(STA,4);STA.userData.setName('CUATRO CAMINOS');
hourglass(STA,5.6,1.95,6,.55); // #4 on a bench back
const rey=act(STA,12,[2,1,8],{face:V(-1,0,0)});
const obispo=act(STA,17,[3.4,1,2],{face:V(-1,0,0)});
const greyS=act(STA,10,[5.2,1,-6],{face:V(-1,0,.3)});
const fotografo=act(STA,21,[3.2,1,14],{face:V(0,0,-1)});
const vips=[];for(let i=0;i<14;i++)vips.push(act(STA,[0,4,0,3,4,5][i%6],[1.6+(i%3)*1.4,1,-2+Math.floor(i/3)*2.2+((i%3)*.5)],{face:V(-1,0,(i%3-1)*.3)}));
const banquet=new T.Group();STA.add(banquet);banquet.position.set(3.4,1,-18);box(1.6,.1,9,0xf2ecdc,0,.95,0,banquet,false);for(let z=-4;z<=4;z+=1.6){mesh(new T.CylinderGeometry(.06,.07,.36,8),0x5a1a2a,0,banquet).position.set(0,1.18,z);for(const sx of[-.5,.5])mesh(new T.CylinderGeometry(.15,.15,.03,12),0xffffff,0,banquet).position.set(sx,1.02,z)}
const diners=[];for(let z=-4;z<=4;z+=2)for(const sx of[-1.15,1.15])diners.push(act(STA,[0,4,13,0][diners.length%4],[3.4+sx,1,-18+z],{face:V(-Math.sign(sx),0,0)}));
const refugio=[];for(let i=0;i<22;i++)refugio.push(act(STA,[3,5,2,6,0,14][i%6],[1.4+rr()*4.2,1,-30+i*2.7],{face:V(-1,0,rr()-.5)}));
const flag=new T.Mesh(new T.PlaneGeometry(2.4,1.6),new T.MeshToonMaterial({map:cv(256,170,(x,W,H)=>{x.fillStyle='#c0392b';x.fillRect(0,0,W,H);x.fillStyle='#f1c40f';x.fillRect(0,H/4,W,H/2)}),gradientMap:grad,side:T.DoubleSide}));flag.position.set(5.93,3.2,10);flag.rotation.y=-Math.PI/2;STA.add(flag);
const placa=sign(STA,'17 · X · 1919',2.2,1.4,'#e8dcc0','#1a1410','bold',5.95,3.2,10,-Math.PI/2);
// ================= VESTÍBULO (x=1800) =================
const VES=new T.Group();VES.position.set(1800,0,0);scene.add(VES);
{noShadow(room(VES,14,16,5,TM(tileT,10,3),TM(cv(128,128,(x)=>{x.fillStyle='#b8a888';x.fillRect(0,0,128,128);x.fillStyle='#9a8a6a';x.fillRect(0,0,64,64);x.fillRect(64,64,64,64)}),8,8)));
 for(const sd of[-1,1])box(14,.22,.08,0x1d4a8a,0,2.2,sd*7.95,VES,false);
 // stairs from the street at z=+8 going up
 for(let i=0;i<10;i++)box(4,.25*(i+1),.5,0xc8c0b0,-4,.125*(i+1),5.2+i*.3,VES,false);
 // rombo sign
 const rb=new T.Group();rb.position.set(-4,4,7.9);VES.add(rb);const rt=cv(512,512,(x,W,H)=>{x.translate(W/2,H/2);x.rotate(Math.PI/4);x.fillStyle='#c0302a';x.fillRect(-170,-170,340,340);x.strokeStyle='#f4f0e4';x.lineWidth=22;x.strokeRect(-150,-150,300,300);x.rotate(-Math.PI/4);x.fillStyle='#1d3a8a';x.fillRect(-250,-46,500,92);x.fillStyle='#fff';x.font='bold 74px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText('METRO',0,4)});
 const rbm=new T.Mesh(new T.PlaneGeometry(1.9,1.9),new T.MeshBasicMaterial({map:rt,transparent:true}));rbm.rotation.y=Math.PI;rb.add(rbm);VES.userData.rombo=rb;
 // ticket booth
 const tq=new T.Group();tq.position.set(3,0,-3);VES.add(tq);box(3.4,1.2,1.6,0x6a4428,0,.6,0,tq,true);box(3.4,.12,1.8,0x4a2e1a,0,1.22,0,tq,false);for(const sx of[-1.65,1.65])box(.1,2.2,.1,0x4a2e1a,sx,2.3,.75,tq,false);box(3.4,.4,.2,0x4a2e1a,0,3.4,.75,tq,false);sign(tq,'BILLETES',2.2,.36,'#1d3a6a','#f4e6b0','bold',0,3.4,.86);
 const tk=cv(256,128,(x,W,H)=>{x.fillStyle='#e8d8a0';x.fillRect(0,0,W,H);x.fillStyle='#1a1410';x.font='bold 30px Georgia';x.textAlign='center';x.fillText('METRO · 2.ª',W/2,48);x.font='bold 40px Georgia';x.fillText('15 cts',W/2,100)});VES.userData.ticket=new T.Mesh(new T.PlaneGeometry(.5,.25),new T.MeshBasicMaterial({map:tk}));VES.userData.ticket.position.set(3,1.3,-2.1);VES.userData.ticket.rotation.x=-1.2;VES.add(VES.userData.ticket);
 // turnstiles
 for(let i=0;i<3;i++){const g=new T.Group();g.position.set(-1+i*1.4,0,-5.5);VES.add(g);box(.4,1,.8,0x6a6a6a,0,.5,0,g,true);const arm=box(.06,.06,.7,0x9a9a9a,.45,.9,0,g,false);g.userData.arm=arm}
 for(let i=-1;i<=1;i++)glow(VES,i*4,4.6,0,0xfff0c8,1.4)}
const taquillera=act(VES,15,[3,0,-3.9],{face:V(0,0,1)});
const viajeros=[];for(let i=0;i<8;i++)viajeros.push(act(VES,[0,1,3,5,2,4][i%6],[-2.4+(i%4)*1.2,0,-1.6+Math.floor(i/4)*1.3],{face:V(0,0,-1)}));
// ================= COACH interior (x=2100) =================
const CAR=new T.Group();CAR.position.set(2100,0,0);scene.add(CAR);
{const L=11;const fl=new T.Mesh(new T.PlaneGeometry(2.6,L),TM(woodT,1,4));fl.rotation.x=-Math.PI/2;CAR.add(fl);
 const ins=M(0x8a5a36),cl=M(0xe8dcc0);for(const sx of[-1.3,1.3]){const w=new T.Mesh(new T.PlaneGeometry(L,2.6),ins);w.position.set(sx,1.3,0);w.rotation.y=sx>0?-Math.PI/2:Math.PI/2;CAR.add(w)}
 const ce=new T.Mesh(new T.PlaneGeometry(2.6,L),cl);ce.rotation.x=Math.PI/2;ce.position.y=2.6;CAR.add(ce);for(const sz of[-L/2,L/2]){const w=new T.Mesh(new T.PlaneGeometry(2.6,2.6),ins);w.position.set(0,1.3,sz);w.rotation.y=sz>0?Math.PI:0;CAR.add(w)}
 // windows (dark tunnel, streak lights)
 CAR.userData.streaks=[];for(const sx of[-1.29,1.29])for(let i=0;i<5;i++){const z=-4+i*2;const wdw=new T.Mesh(new T.PlaneGeometry(1.2,.8),new T.MeshBasicMaterial({color:0x0c0a08}));wdw.position.set(sx,1.75,z);wdw.rotation.y=sx>0?-Math.PI/2:Math.PI/2;CAR.add(wdw)}
 for(const sx of[-1.27,1.27])for(let i=0;i<6;i++){const s=new T.Mesh(new T.PlaneGeometry(.5,.08),new T.MeshBasicMaterial({color:0xffd890}));s.rotation.y=sx>0?-Math.PI/2:Math.PI/2;s.position.set(sx,1.75+(i%3-1)*.2,0);CAR.add(s);CAR.userData.streaks.push(s)}
 CAR.userData.station=dynSign(CAR,4,.8,1.24,1.75,0,-Math.PI/2,nameDraw);CAR.userData.station.visible=false;
 for(const sx of[-1,1])box(.5,.45,L-1,0x6a3a22,sx*1.02,.42,0,CAR,false);for(const sx of[-1,1])box(.1,.5,L-1,0x6a3a22,sx*1.24,.9,0,CAR,false);
 // luggage racks, hourglass #5
 for(const sx of[-1,1])box(.4,.04,L-1,0x9a9a9a,sx*1.05,2.25,0,CAR,false);hourglass(CAR,-1.05,2.42,1.6,.45);
 // mampara (1st/2nd class partition) at z=-2.4
 const gl=new T.Mesh(new T.PlaneGeometry(2.6,2.3),new T.MeshToonMaterial({color:0xa8c8d8,gradientMap:grad,transparent:true,opacity:.45,side:T.DoubleSide}));gl.position.set(0,1.3,-2.4);CAR.add(gl);box(2.6,.12,.12,0x4a2e1a,0,2.4,-2.4,CAR,false);box(.12,2.4,.12,0x4a2e1a,-.5,1.2,-2.4,CAR,false);sign(CAR,'1.ª',.5,.3,'#1d3a6a','#f4e6b0','bold',0,2.15,-2.45,0);
 for(let i=-1;i<=1;i++)glow(CAR,0,2.45,i*3.5,0xfff0c8,.8)}
function streakUpd(t){CAR.userData.streaks.forEach((s,i)=>{s.position.z=-5+((i*1.9+t*9)%10);const n=Math.round(s.position.z/2)*2;s.visible=Math.abs(n)<=4&&Math.abs(s.position.z-n)<.45})}
const pasaj=[];for(let i=0;i<8;i++)pasaj.push(act(CAR,[0,1,3,5,2,4,6,13][i],[(i%2?.9:-.9),0,-1.4+Math.floor(i/2)*1.4],{face:V(i%2?-1:1,0,0)}));
const senora=act(CAR,14,[.5,0,1.2],{face:V(0,0,1)});
const greyC=act(CAR,10,[-.9,0,4.2],{face:V(1,0,0)});
const jefe=act(CAR,16,[0,0,-4.4],{face:V(0,0,1)});
// ================= CAB (x=2200) =================
const CAB=new T.Group();CAB.position.set(2200,0,0);scene.add(CAB);
{const fl=new T.Mesh(new T.PlaneGeometry(2.6,2.8),M(0x3a2a1e));fl.rotation.x=-Math.PI/2;CAB.add(fl);const wm=M(0x6a3424);
 for(const sx of[-1.3,1.3]){const w=new T.Mesh(new T.PlaneGeometry(2.8,2.6),wm);w.position.set(sx,1.3,0);w.rotation.y=sx>0?-Math.PI/2:Math.PI/2;CAB.add(w)}
 const ce=new T.Mesh(new T.PlaneGeometry(2.6,2.8),M(0x4a3a2e));ce.rotation.x=Math.PI/2;ce.position.y=2.6;CAB.add(ce);
 // front wall with window at z=-1.4
 for(const[w,h,x,y]of[[2.6,1.2,0,.6],[2.6,.5,0,2.35],[.4,.9,-1.1,1.65],[.4,.9,1.1,1.65],[.25,.9,0,1.65]])box(w,h,.1,0x6a3424,x,y,-1.4,CAB,false);
 const tw=new T.Mesh(new T.PlaneGeometry(2,.9),new T.MeshBasicMaterial({color:0x0a0806}));tw.position.set(0,1.65,-1.5);CAB.add(tw);
 CAB.userData.ls=[];for(let i=0;i<8;i++){const s=glow(CAB,(i%2?-1:1)*.7,1.85,-3-i*3,0xffc070,.5);CAB.userData.ls.push(s)}
 box(.9,1,.5,0x3a3a3a,-.6,.5,-1.05,CAB,true);const lever=box(.06,.5,.06,0xb0a060,-.6,1.2,-1.05,CAB,false);CAB.userData.lever=lever;box(.4,.3,.3,0x8a6a2a,.7,1.1,-1.15,CAB,true);
 glow(CAB,0,2.45,0,0xfff0c8,.7)}
const reyC=act(CAB,12,[.55,0,.1],{face:V(0,0,1)});const conductor=act(CAB,16,[-.55,0,.1],{face:V(0,0,1)});
// ================= CHAMBERÍ (x=2400) =================
const CHA=new T.Group();CHA.position.set(2400,0,0);scene.add(CHA);station(CHA);CHA.userData.setName('CHAMBERÍ');CHA.userData.train=train(CHA,6);
hourglass(CHA,-4.78,4.4,-17,.5); // #6 on an ad frame
CHA.userData.wall=box(.4,4,6,0x7a6a5a,4.5,3,26,CHA,true);
const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:900},(_,i)=>i%3===0?-3+srand()*9:i%3===1?1+srand()*7:-30+srand()*60),3)),new T.PointsMaterial({color:0xd8d0c0,size:.04,transparent:true,opacity:.6}));CHA.add(dust);
const torch=new T.SpotLight(0xfff0d0,0,30,.35,.5);torch.position.set(3,2.5,14);CHA.add(torch,torch.target);
const visitas=[];for(let i=0;i<9;i++)visitas.push(act(CHA,[1,3,2,5,0,14][i%6],[1.5+(i%3)*1.4,1,-12+i*2.6],{face:V(-1,0,rr()-.5)}));
const greyX=act(CHA,10,[4.6,1,-4],{face:V(-1,0,.4)});
// SOL extras for the end
const greyEnd=act(SOL,10,[-1.6,0,-2.2],{face:V(0,0,-1)});

// ---------- visibility per set: actors only where used ----------
function only(list,on){list.forEach(P=>P.hide=on?0:1)}
// ---------- camera helpers ----------
const LP=(a,b,k)=>V(lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k));
const dolly=(u,p0,p1,l0,l1)=>{const k=ease(u);look(LP(p0,p1,k),LP(l0,l1,k))};
const sp=(t,b,w)=>speaking(t,b,w);
// ---------- shots ----------
// OFFICE / BANK
shot('8a',OFF,'interior',(u,t,b)=>{const n=Math.floor(u*16);OFF.userData.stack.forEach((s,i)=>s.children.forEach((c,k)=>c.visible=k<2+Math.floor(n*(i+2)/5)));
 engs.forEach((P,i)=>P.state={view:u<.35?'front':'back',brow:.2});clerk.state={view:'front',brow:-.3,mouth:0};
 if(u<.35)dolly(u/.35,[-4,1.3,1.2],[-4.2,1.25,1.6],[-4.2,1,1.4],[-4.2,1,1.5]);else dolly((u-.35)/.65,[3.5,2.4,3.5],[1.2,1.8,1.4],[0,1.4,-2.4],[0,1.3,-2.6])});
shot('9',OFF,'interior',(u,t)=>{clerk.state={view:'front',brow:.6};engs.forEach(P=>P.state={view:'back'});dolly(u,[0,1.7,2.4],[0,1.55,-.9],[0,1.6,-3.6],[0,1.6,-3.6])});
shot('12',OFF,'interior',(u,t,b)=>{oficinista.state={view:'front',mouth:sp(t,b,'OFICINISTA'),brow:.8,wave:u>.4&&u<.8};const a=-.4+u*.8;look(V(-4.2+Math.sin(a)*2.6,1.75,2.4+Math.cos(a)*2.6),V(-4.2,1.5,2.4))});
shot('9a',BNK,'interior',(u,t)=>{ocharan.hide=0;BNK.userData.sign.set('BANCO DE VIZCAYA');BNK.userData.coins.visible=false;BNK.userData.crown.visible=false;BNK.userData.plaque.visible=false;
 bankers.forEach((P,i)=>P.state={view:'side',brow:-.4});ocharan.state={view:'front',brow:-.5};const a=u*1.2;look(V(Math.cos(a+1.2)*7,4.2,Math.sin(a+1.2)*5.2),V(0,1,0))});
shot('10',BNK,'interior',(u,t)=>{BNK.userData.sign.set('BANCO DE VIZCAYA');BNK.userData.crown.visible=false;BNK.userData.plaque.visible=false;BNK.userData.coins.visible=true;BNK.userData.coins.userData.cols.forEach((c,i)=>{const v=ease(u*2.2-i*.1);c.scale.set(1,Math.max(.001,v),1)});
 dolly(u,[2.6,2.2,2.6],[1,1.6,1.2],[0,1.1,.2],[0,1.1,.2])});
shot('10a',BNK,'interior',(u,t,b)=>{ocharan.hide=0;BNK.userData.sign.set('BANCO DE VIZCAYA');BNK.userData.crown.visible=false;BNK.userData.plaque.visible=false;BNK.userData.coins.visible=true;BNK.userData.coins.userData.cols.forEach(c=>c.scale.set(1,1,1));
 ocharan.state={view:'front',brow:.5,wave:u>.25&&u<.6,mouth:0};bankers.forEach(P=>P.state={view:'side',brow:.3});dolly(u,[0,2.1,4.4],[0,1.9,1.6],[0,1.6,-2.3],[0,1.6,-2.3])});
shot('11',BNK,'interior',(u,t)=>{BNK.userData.sign.set('BANCO DE VIZCAYA');BNK.userData.plaque.visible=false;BNK.userData.coins.visible=true;const cr=BNK.userData.crown;cr.visible=true;cr.position.y=1.06+Math.max(0,1-u*2)*2.4;cr.rotation.y=t*1.5;
 bankers.forEach(P=>P.state={view:'front',brow:1,mouth:.5});dolly(u,[1.6,3.2,3.6],[1.6,2.4,1.9],[1.6,1.3,.2],[1.6,1.2,.2])});
shot('13',BNK,'interior',(u,t)=>{BNK.userData.sign.set('BANCO DE VIZCAYA');BNK.userData.crown.visible=true;BNK.userData.crown.position.y=1.06;BNK.userData.coins.visible=true;const pq=BNK.userData.plaque;pq.visible=true;pq.position.y=2.4+Math.max(0,1-u*3)*3;
 ocharan.hide=1;dolly(u,[0,2.6,5],[0,2.6,1.2],[0,2.4,-6],[0,2.4,-6])});
// TUNNEL
const tunWork=(t)=>{diggers.forEach(P=>P.work=1);TUN.userData.table.visible=false;TUN.userData.timb.visible=true;TUN.userData.cart.visible=true;only(diggers,1);greyT.hide=0;TUN.userData.cart.position.z=-14-Math.sin(t*.4)*4;only(feast,0);obreroPuro.hide=1};
shot('14',TUN,'under',(u,t)=>{tunWork(t);palacios.hide=1;obrero.hide=1;const bob=Math.abs(Math.sin(t*7))*.08;look(V(Math.sin(t*3)*.12,1.6+bob,8-u*14),V(0,1.4,-12-u*14))});
shot('15',TUN,'under',(u,t)=>{tunWork(t);palacios.hide=1;obrero.hide=1;dolly(u,[2.2,2.6,-10],[-1.6,2.4,-24],[0,.9,-18],[0,.9,-30])});
shot('16',TUN,'under',(u,t,b)=>{tunWork(t);palacios.hide=1;obrero.hide=0;obrero.state={view:'front',mouth:sp(t,b,'OBRERO'),brow:-.3,wave:u>.5};look(V(Math.sin(u*.6)*.6,1.65,-2.2-u*.5),V(0,1.45,-6))});
shot('16a',TUN,'under',(u,t)=>{tunWork(t);obrero.hide=1;palacios.hide=0;palacios.state={view:u<.5?'side':'front',walk:u<.5,brow:.2};palacios.a.set(0,0,-60-Math.min(u,.5)*16);
 if(u<.5)dolly(u/.5,[1.6,1.8,-52],[1.4,1.8,-66],[0,1.4,-60],[0,1.4,-76]);else{const a=(u-.5)*2*1.6;look(V(Math.sin(a)*3.2,1.9,-68+Math.cos(a)*3.2),V(0,1.5,-68))}});
shot('17',TUN,'under',(u,t)=>{tunWork(t);obrero.hide=1;palacios.hide=1;diggers.forEach((P,i)=>{P.work=0;P.state={view:'front',wave:1,mouth:.4+.3*Math.abs(Math.sin(t*5+i)),brow:-.6}});dolly(u,[0,1.8,2.6],[0,1.75,-7.4],[0,1.4,-20],[0,1.4,-26])});
shot('18',TUN,'under',(u,t)=>{tunWork(t);obrero.hide=1;palacios.hide=1;diggers.forEach(P=>P.work=1);TUN.userData.end.scale.setScalar(1+u*2);const k=ease(u);look(V(0,1.8,4-k*118),V(0,1.6,-10-k*118))});
shot('19',TUN,'under',(u,t,b)=>{tunWork(t);TUN.userData.table.visible=true;TUN.userData.cart.position.z=-14;obrero.hide=1;palacios.hide=1;only(feast,1);obreroPuro.hide=0;obreroPuro.state={view:'front',mouth:sp(t,b,'OBRERO'),brow:.7,wave:u>.3};feast.forEach((P,i)=>P.state={view:'side',mouth:Math.abs(Math.sin(t*4+i))>.6?.4:0});
 dolly(u,[0,1.9,-99.5],[0,1.7,-97.6],[0,1.5,-93],[0,1.5,-93])});
shot('20',TUN,'under',(u,t)=>{tunWork(t);obrero.hide=1;palacios.hide=1;TUN.userData.lamps.forEach((l,i)=>l.visible=true);dolly(u,[0,1.5,-100],[0,1.5,-112],[0,1.4,-130],[0,1.4,-140])});
// STATION inauguration
const staState=(name,o={})=>{STA.userData.setName(name);only(vips,o.vips??1);only(diners,o.diners??0);only(refugio,o.ref??0);banquet.visible=!!o.banquet;rey.hide=o.rey??0;obispo.hide=o.obispo??1;fotografo.hide=o.foto??1;greyS.hide=o.grey??0;STA.userData.clock(...(o.clock||[17,30]));flag.visible=!!o.flag;placa.visible=!!o.flag;STA.userData.train.position.z=o.trainZ??0};
shot('21',STA,'lit',(u,t)=>{staState('CUATRO CAMINOS',{trainZ:-40});rey.state={view:'side',walk:1};rey.a.set(2,1,20-u*12);vips.forEach(P=>P.state={view:'front'});dolly(u,[4.5,2.6,-6],[3.6,2.4,0],[2,2,14],[2,2,8])});
shot('22',STA,'lit',(u,t)=>{staState('CUATRO CAMINOS',{trainZ:6,obispo:0});obispo.state={view:'side',wave:1,flip:0};rey.state={view:'front'};const a=u*.9;look(V(4.6-Math.sin(a)*1.2,2.5,8+Math.cos(a)*2),V(-1.2,2.2,2))});
shot('23',STA,'lit',(u,t)=>{staState('CUATRO CAMINOS',{trainZ:6});rey.state={view:u<.6?'side':'back',walk:u<.85};rey.a.set(lerp(2,1.4,ease(u)),1,lerp(8,11.2,ease(u)));dolly(u,[2.2,2.2,22],[1.6,2.1,17],[-1.4,2,11],[-1.6,2.1,11])});
shot('24',CAB,'under',(u,t,b)=>{conductor.state={view:'front',mouth:sp(t,b,'CONDUCTOR'),brow:-.7};reyC.state={view:'front',brow:.3};CAB.userData.ls.forEach((s,i)=>{s.position.z=-3-((i*3+t*14)%24)});CAB.userData.lever.rotation.x=Math.sin(t*.8)*.4;look(V(Math.sin(u)*.2,1.55,1.25),V(0,1.45,0))});
shot('25',STA,'lit',(u,t)=>{staState('SOL',{trainZ:2,flag:1,vips:0});flag.position.y=3.2-ease(clamp((u-.4)*3,0,1))*3.4;flag.visible=flag.position.y>-.2;rey.a.set(4.6,1,10.8);rey.state={view:'front',wave:u<.4};dolly(u,[2.6,2.4,4],[3.4,2.6,8],[5.9,2.8,10],[5.9,3,10])});
const trainRun=(u,t)=>{tunWork(t);TUN.userData.timb.visible=false;TUN.userData.cart.visible=false;only(diggers,0);greyT.hide=1;obrero.hide=1;palacios.hide=1;const z=4-((t*17)%120);look(V(0,1.8+Math.sin(t*20)*.02,z),V(0,1.7,z-20))};
shot('26',TUN,'under',trainRun);shot('32',TUN,'under',trainRun);
shot('26a',STA,'lit',(u,t)=>{staState('CUATRO CAMINOS',{vips:0,diners:1,banquet:1,rey:0,grey:1,trainZ:-30});rey.a.set(2.2,1,-18);rey.state={view:'front',mouth:Math.abs(Math.sin(t*3))>.7?.4:0};diners.forEach((P,i)=>P.state={view:'side',mouth:Math.abs(Math.sin(t*4+i))>.7?.35:0});dolly(u,[1.4,3.6,-8],[1.2,2.6,-12],[3.4,1.6,-18],[3.4,1.6,-19])});
shot('26b',STA,'lit',(u,t)=>{staState('CUATRO CAMINOS',{foto:0,trainZ:6});rey.a.set(2.2,1,9);rey.state={view:'front',closed:u>.2&&u<.55,brow:-.3};fotografo.a.set(2.6,1,14.5);fotografo.state={view:'back'};window.__flashOv=(u>.22&&u<.28)?1:0;vips.forEach(P=>P.state={view:'front'});
 if(u<.6)dolly(u/.6,[4.6,2.5,17],[4.3,2.4,15.8],[2.2,1.9,9],[2.2,2,9]);else dolly((u-.6)/.4,[2.4,2.6,11.4],[2.3,2.5,10.6],[2.2,2.4,9],[2.2,2.4,9])});
shot('26c',STA,'lit',(u,t)=>{staState('CUATRO CAMINOS',{vips:0,rey:1,grey:1,diners:0,banquet:1,trainZ:-30});dolly(u,[2,2.4,-11],[2.6,2,-14.5],[3.4,1.4,-18],[3.4,1.3,-18])});
// SOL return + start
shot('27',SOL,'sun',(u,t)=>{greyEnd.hide=1;const k=ease(u);look(V(-6+k*1,1.7+k*.2,-6+k*6),V(-6,1+k*-.6,4))});
shot('28',SOL,'sun',(u,t,b)=>{greyEnd.hide=1;if(b.who==='MUJER'){mujer.hide=0;mujer.a.set(-6.4,0,-2.4);mujer.state={view:'front',wave:1,mouth:sp(t,b,'MUJER'),brow:.7};look(V(-5.6,1.65,-6.6+u*.6),V(-6.3,1.5,-2.4))}else{const k=ease(u);look(V(-24+k*12,46-k*20,-40+k*14),V(-6,0,0))}});
// VESTÍBULO
shot('29',VES,'interior',(u,t)=>{const k=ease(u);if(u<.35)look(V(-4,4.4-k*.4,10.5),V(-4,4,7.9));else{const v=ease((u-.35)/.65);look(V(-4,4-v*2.1,8.6-v*4.2),V(-3+v*4,1.4,-2))}});
shot('30',VES,'interior',(u,t,b)=>{taquillera.state={view:'front',mouth:sp(t,b,'TAQUILLERA'),brow:u>.5?-.5:.2};VES.userData.ticket.visible=u>.25;dolly(u,[3,1.75,.6],[3,1.7,-.9],[3,1.6,-4],[3,1.55,-4])});
shot('30a',CAR,'interior',(u,t)=>{only(pasaj,1);senora.hide=1;greyC.hide=0;jefe.hide=1;CAR.userData.station.visible=false;streakUpd(t);
 if(u<.5)dolly(u/.5,[0,1.7,4.6],[0,1.7,1],[0,1.5,-2.4],[0,1.5,-3]);else dolly((u-.5)/.5,[.4,1.9,-3.8],[.4,1.9,-4.6],[0,1.4,0],[0,1.4,2])});
shot('31',STA,'lit',(u,t)=>{staState('SOL',{vips:0,rey:1,grey:1,trainZ:-ease(u)*30});dolly(u,[4.2,2.2,22],[4,2.2,18],[-2.6,1.8,0],[-2.6,1.8,-14])});
shot('31a',CAR,'interior',(u,t)=>{only(pasaj,1);senora.hide=1;greyC.hide=0;jefe.hide=0;jefe.state={view:'front',brow:.2};CAR.userData.station.visible=false;streakUpd(t);
 const a=u*1.2-.6;look(V(Math.sin(a)*.8,1.7,3.8-u*1.6),V(0,1.5,-4.4))});
shot('32a',STA,'lit',(u,t)=>{const h=6+20/60+u*(20*60-20)/60;staState('SOL',{vips:0,rey:1,grey:1,trainZ:-30,clock:[Math.floor(h),(h%1)*60]});look(V(3.4,4.5,-1.6),V(3,5.6,-4))});
shot('33',CAR,'interior',(u,t,b)=>{only(pasaj,1);senora.hide=0;greyC.hide=0;jefe.hide=1;senora.state={view:'front',mouth:sp(t,b,'SEÑORA'),brow:.9,wave:u>.5};const st=CAR.userData.station;st.visible=true;st.set('RÍOS ROSAS');st.position.z=5-u*10;CAR.userData.streaks.forEach(s=>s.visible=false);
 look(V(-.4,1.7,3.6),V(.5,1.5,1.2))});
PRE.push(()=>{CAR.userData.streaks.forEach(s=>s.visible=true)});
shot('34',SOL,'sun',(u,t)=>{greyEnd.hide=1;const a=u*1.4;look(V(Math.cos(a)*30,52,16+Math.sin(a)*30),V(-4,0,6))});
shot('34a',STA,'lit',(u,t)=>{staState('SOL',{vips:0,rey:1,grey:1,ref:1,trainZ:4});refugio.forEach(P=>P.state={view:'front'});dolly(u,[4.8,2.6,-34],[4.2,2.4,-6],[1,1.6,-10],[1,1.6,20])});
shot('34b',SOL,'sun',(u,t)=>{greyEnd.hide=1;dolly(u,[-20,4,26],[16,4,26],[-10,1.5,13],[24,1.5,13])});
shot('34c',STA,'dark',(u,t)=>{staState('SOL',{vips:0,rey:1,grey:1,ref:1,trainZ:-60});STA.userData.lamps.forEach(l=>l.visible=false);refugio.forEach((P,i)=>P.state={view:i%3?'front':'side'});dolly(u,[2.4,2.4,-28],[2.6,2.2,-14],[3,1.5,-10],[3,1.5,0])});
PRE.push(()=>{STA.userData.lamps.forEach(l=>l.visible=true)});
// CHAMBERÍ
const chaState=(o={})=>{only(visitas,o.vis??0);greyX.hide=o.grey??1;CHA.userData.wall.visible=!!o.wall;dust.visible=!!o.dust;CHA.userData.lamps.forEach(l=>l.visible=o.lamps??1);torch.intensity=o.torch||0;CHA.userData.train.position.z=o.trainZ??-200};
shot('35',CHA,'lit',(u,t)=>{chaState();dolly(u,[-1.6,3.2,30],[2.6,2.6,4],[-4.8,3.2,0],[-4.8,3.2,-6])});
shot('36',CHA,'lit',(u,t)=>{chaState({trainZ:60-u*150});CHA.userData.train.children.forEach(c=>c.visible=true);dolly(u,[5,2.4,-26],[5,2.4,-20],[-2.6,1.4,0],[-2.6,1.4,10])});
shot('37',CHA,u=>'lit',(u,t)=>{chaState({wall:u>.25,lamps:u<.6,trainZ:u>.65?80-(u-.65)*500:-200,dust:u>.6});look(V(3.4,2.3,18),V(-2,1.9,0))});
PLENV['37']=(b,t,u)=>u>.6?'dark':'lit';
shot('38',CHA,'dark',(u,t)=>{chaState({wall:1,lamps:0,dust:1,torch:2.2});torch.target.position.set(-4.8,3.2,-30+u*50);dust.rotation.y=t*.01;look(V(3,2.3,14),V(-4.8,3,-2+u*10))});
shot('39',CHA,'lit',(u,t)=>{chaState({vis:1,grey:0});visitas.forEach(P=>P.state={view:'side'});greyX.state={view:'front'};dolly(u,[0.9,2.9,20],[1.2,2.6,-2],[-3,2,0],[-3,2,-20])});
// END
shot('40',SOL,'dusk',(u,t)=>{greyEnd.hide=1;const k=ease(u);look(V(-6,1.7+k*30,-8-k*18),V(-6,1+k*-1,4))});
shot('41',SOL,'dusk',(u,t,b)=>{greyEnd.hide=0;greyEnd.state={view:'front',mouth:sp(t,b,'EL HOMBRE DEL SOMBRERO GRIS'),brow:.2,wave:u>.7};look(V(-.9+Math.sin(u)*.2,1.7,-4.9),V(-1.6,1.6,-2.2))});
shot('42',SOL,'dusk',(u,t)=>{greyEnd.hide=1;const a=u*1.2;look(V(Math.cos(a)*26,48+u*10,16+Math.sin(a)*26),V(-4,2,6))});
MAPSHOTS['23a']=1;SHOT['8b']=(u)=>{const k=ease(u);look(V(-14+k*2,30-k*4,18-k*40),V(2,0,-2-k*30))};SHOT['23a']=(u)=>{const k=ease(u);look(V(12-k*4,20-k*2,-46+k*12),V(0,0,-28+k*6))};delete MAPSHOTS['10'];
// default hide for actors not in the current set (keeps crowd counts low)
PRE.push((t,b)=>{if(!PLSET[b.pl]){greyEnd.hide=1}});
window.__dbg={cam,scene};window.READY=true;
}
