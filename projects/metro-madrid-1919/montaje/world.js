
const stage=document.getElementById('stage');{
const T=THREE,R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;stage.prepend(R.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,16/9,.1,700);
scene.fog=new T.Fog(0xf0c9a0,60,260);
{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#6f93cf');g.addColorStop(.6,'#f3c89e');g.addColorStop(1,'#f7dcb4');x.fillStyle=g;x.fillRect(0,0,4,256);scene.background=new T.CanvasTexture(c)}
const grad=new T.DataTexture(new Uint8Array([110,185,255]),3,1,T.LuminanceFormat);grad.minFilter=grad.magFilter=T.NearestFilter;
const mats={};const M=c=>mats[c]||(mats[c]=new T.MeshToonMaterial({color:c,gradientMap:grad}));
const OL=new T.MeshBasicMaterial({color:0x1a1010,side:T.BackSide}),LM=new T.LineBasicMaterial({color:0x1a1010});
function mesh(geo,col,o,par){const m=new T.Mesh(geo,typeof col==='number'?M(col):col);m.castShadow=m.receiveShadow=true;if(o&&!window.NO_EDGES){const h=new T.Mesh(geo,OL);h.scale.setScalar(o);m.add(h)}if(par)par.add(m);return m}
function edges(m,ang=30){if(window.NO_EDGES)return m;m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry,ang),LM));return m}
function box(w,h,d,col,x,y,z,par,ed=true){const m=mesh(new T.BoxGeometry(w,h,d),col,0,par);m.position.set(x,y,z);if(ed)edges(m);return m}
const L3=(a,b,k)=>a.clone().lerp(b,k);let seed=7;const rr=()=>(seed=seed*16807%2147483647)/2147483647;
scene.add(new T.HemisphereLight(0xffe6c8,0x6a5060,.8));
const sun=new T.DirectionalLight(0xffd8a8,.75);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:220});scene.add(sun,sun.target);
// ---------- textures ----------
const SIGNS=['SOMBRERERÍA','CAFÉ','FARMACIA','ULTRAMARINOS','RELOJERÍA','PAÑERÍA','CONFITERÍA','LIBRERÍA','GUANTERÍA','CAMISERÍA','BAZAR','PELUQUERÍA'];
const texCache={};
function facade(cols,floors,pal,shops,k){const key=[cols,floors,pal.w,shops,k].join();if(texCache[key])return texCache[key];
 const CW=64,FH=90,W=cols*CW,H=floors*FH+30,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 x.fillStyle=pal.w;x.fillRect(0,0,W,H);x.fillStyle=pal.t;x.fillRect(0,0,W,22);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,22,W,4);
 for(let f=1;f<floors;f++){const y0=30+(f-1)*FH;x.fillStyle=pal.t;x.fillRect(0,y0+FH-6,W,6);
  for(let i=0;i<cols;i++){const wx=i*CW+18;x.fillStyle=pal.t;x.fillRect(wx-5,y0+8,38,64);x.fillStyle='#2e3846';x.fillRect(wx,y0+14,28,54);x.fillStyle='rgba(255,230,180,.25)';x.fillRect(wx+3,y0+17,9,24);
   x.fillStyle=pal.s;x.fillRect(wx-13,y0+14,9,54);x.fillRect(wx+32,y0+14,9,54);
   if(f>=floors-3||f===floors-1){x.strokeStyle='#161414';x.lineWidth=2;const by=y0+56;x.strokeRect(wx-6,by,40,16);for(let r=0;r<6;r++){x.beginPath();x.moveTo(wx-6+r*8,by);x.lineTo(wx-6+r*8,by+16);x.stroke()}x.fillStyle='#161414';x.fillRect(wx-8,by+15,44,4)}}}
 const gy=30+(floors-1)*FH;x.fillStyle='rgba(0,0,0,.12)';x.fillRect(0,gy,W,FH);
 if(shops){for(let i=0;i<cols;i+=2){const sx=i*CW+6,sw=Math.min(2,cols-i)*CW-12;x.fillStyle='#3a2a20';x.fillRect(sx,gy+30,sw,FH-30);x.fillStyle='#55697a';x.fillRect(sx+6,gy+36,sw-30,FH-40);x.fillStyle='#2a1a12';x.fillRect(sx+sw-22,gy+36,16,FH-36);
   const n=SIGNS[(i*7+k*3+cols)%SIGNS.length];x.fillStyle=pal.sign;x.fillRect(sx,gy+4,sw,20);x.fillStyle='#f6e7c4';x.font='bold 14px Georgia, serif';x.textAlign='center';x.fillText(n,sx+sw/2,gy+19,sw-6);
   for(let s=0;s<sw;s+=12){x.fillStyle=(s/12|0)%2?'#f4efe4':pal.aw;x.fillRect(sx+s,gy+24,12,9)}}}
 else{for(let i=0;i<cols;i++){x.fillStyle='#2a2420';x.beginPath();x.roundRect(i*CW+16,gy+18,32,FH-18,[16,16,0,0]);x.fill()}}
 const t=new T.CanvasTexture(c);t.anisotropy=4;texCache[key]=t;return t}
const PALS=[{w:'#e9d3ae',t:'#f6ead2',s:'#5c7a52',sign:'#6a2a22',aw:'#a8352a'},{w:'#d9b48c',t:'#efe0c4',s:'#4f6a7a',sign:'#24384a',aw:'#2f6a52'},{w:'#c9907a',t:'#efdcc0',s:'#5c7a52',sign:'#3a2a1a',aw:'#b0412f'},{w:'#efe4cf',t:'#fbf5e8',s:'#6b5a3a',sign:'#5a1e2e',aw:'#3a5a8a'},{w:'#d8c08f',t:'#f1e3c0',s:'#4a6247',sign:'#20302a',aw:'#b07a2a'}];
// building with front on +z
function bld(par,w,h,d,pal,shops=true,k=0){const g=new T.Group();par.add(g);const floors=Math.max(2,Math.round(h/3.3)),cols=Math.max(2,Math.round(w/2.3));
 const side=M(+('0x'+pal.w.slice(1))),front=new T.MeshToonMaterial({map:facade(cols,floors,pal,shops,k),gradientMap:grad});
 const sd=new T.MeshToonMaterial({map:facade(Math.max(2,Math.round(d/2.6)),floors,pal,false,k+3),gradientMap:grad}),bk=new T.MeshToonMaterial({map:facade(cols,floors,pal,false,k+5),gradientMap:grad});const b=mesh(new T.BoxGeometry(w,h,d),[sd,sd,M(0x8d7a66),side,front,bk],0,g);b.position.y=h/2;edges(b);
 box(w+.5,.4,.8,+('0x'+pal.t.slice(1)),0,h,d/2-.2,g);
 const rf=box(w-.6,1.5,d-1.4,0x5d636b,0,h+.75,-.3,g);for(const cx of[-w/3,w/4])box(.6,1.4,.6,0x9a5a44,cx,h+1.9,-.5,g);
 return g}
// cobbles
function cobbleTex(rep){if(window.PHOTO&&PHOTO.img.cobblestone_floor_08){const t=new T.Texture(PHOTO.img.cobblestone_floor_08);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep*.5,rep*.5);t.needsUpdate=true;return t}const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#8a7562';x.fillRect(0,0,256,256);let s=5;for(let j=0;j<10;j++)for(let i=0;i<10;i++){s=s*16807%2147483647;x.fillStyle=['#b49b82','#a88f76','#bea68a','#9e8770'][s%4];x.beginPath();x.roundRect(i*25.6+(j%2)*12.8+2,j*25.6+2,22,22,6);x.fill()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);return t}
function ground(par,w,d,rep){const g=mesh(new T.PlaneGeometry(w,d),new T.MeshToonMaterial({map:cobbleTex(rep),gradientMap:grad}),0,par);g.rotation.x=-Math.PI/2;g.castShadow=false;return g}
function lamp(par,x,z){obs(par,x,z,.9);const g=new T.Group();g.position.set(x,0,z);par.add(g);mesh(new T.CylinderGeometry(.12,.2,.5,8),0x23262a,0,g).position.y=.25;mesh(new T.CylinderGeometry(.06,.08,3.6,8),0x23262a,0,g).position.y=2.2;
 const l=mesh(new T.CylinderGeometry(.28,.16,.55,6),0x23262a,0,g);l.position.y=4.2;const gl=new T.Mesh(new T.CylinderGeometry(.22,.14,.42,6),new T.MeshBasicMaterial({color:0xfff0c0}));gl.position.y=4.2;g.add(gl);mesh(new T.ConeGeometry(.34,.3,6),0x23262a,0,g).position.y=4.6;return g}
// ---------- 2D people, 1919 ----------
function faceDraw(x,s,o={}){const lx=s.look||0;x.lineCap='round';x.strokeStyle='#1a1010';
 for(const ex of[-34,34]){if(s.blink){x.lineWidth=6;x.beginPath();x.moveTo(128+ex-14,112);x.lineTo(128+ex+14,112);x.stroke()}else{x.fillStyle='#fff';x.lineWidth=5;x.beginPath();x.ellipse(128+ex,110,17,21,0,0,7);x.fill();x.stroke();x.fillStyle='#1a1010';x.beginPath();x.arc(128+ex+lx*7,112,8,0,7);x.fill()}
  if(o.bags){x.lineWidth=3;x.beginPath();x.arc(128+ex,118,16,.45,Math.PI-.45);x.stroke()}
  if(o.glasses){x.lineWidth=4;x.beginPath();x.arc(128+ex,110,24,0,7);x.stroke()}
  {const br=s.brow||0,sd=Math.sign(ex),base=80-br*6,inner=base+(br<0?-br*16:-br*5),outer=base-(br<0?-br*4:0);x.lineWidth=9;x.beginPath();x.moveTo(128+ex+sd*18,outer);x.lineTo(128+ex-sd*16,inner);x.stroke()}}
 if(o.glasses){x.lineWidth=4;x.beginPath();x.moveTo(118,108);x.lineTo(138,108);x.stroke()}
 const mo=s.mouth||0;x.lineWidth=6;if(mo>.08&&(s.brow||0)<-.45){x.fillStyle='#fff';x.beginPath();x.roundRect(100,152,56,14+mo*14,6);x.fill();x.stroke();x.lineWidth=3;for(let k=1;k<4;k++){x.beginPath();x.moveTo(100+k*14,152);x.lineTo(100+k*14,166+mo*14);x.stroke()}x.beginPath();x.moveTo(100,159+mo*7);x.lineTo(156,159+mo*7);x.stroke()}else if(mo>.08){x.fillStyle='#7a2a24';x.beginPath();x.ellipse(128,165,18,4+mo*20,0,0,7);x.fill();x.stroke()}else{x.beginPath();x.arc(128,152,20,.35,Math.PI-.35);x.stroke()}}
function hat(x,o,v){x.lineWidth=10;x.strokeStyle='#141010';
 if(o.hat==='bombin'){x.fillStyle=o.hatc||'#1c1a1c';x.beginPath();x.ellipse(0,-112,170,24,0,0,7);x.fill();x.stroke();x.beginPath();x.arc(0,-118,108,Math.PI,0);x.fill();x.stroke()}
 if(o.hat==='canotier'){x.fillStyle='#e8cf86';x.beginPath();x.ellipse(0,-112,182,26,0,0,7);x.fill();x.stroke();x.beginPath();x.rect(-104,-196,208,80);x.fill();x.stroke();x.fillStyle='#22263a';x.fillRect(-100,-142,200,24)}
 if(o.hat==='gorra'){x.fillStyle=o.cap;x.beginPath();x.ellipse(v==='side'?-6:0,-108,160,58,0,Math.PI,0);x.fill();if(o.stripes){x.save();x.clip();x.strokeStyle='rgba(240,236,220,.55)';x.lineWidth=9;for(let k=-150;k<=150;k+=26){x.beginPath();x.moveTo(k,-170);x.lineTo(k*.8,-100);x.stroke()}x.restore();x.strokeStyle='#141010';x.lineWidth=10}x.stroke();if(v==='side'){x.beginPath();x.ellipse(120,-104,70,15,0,0,7);x.fill();x.stroke()}else if(v==='front'){x.beginPath();x.ellipse(0,-100,110,22,0,0,Math.PI);x.fill();x.stroke()}}
 if(o.hat==='dama'){x.fillStyle=o.hatc;x.beginPath();x.ellipse(0,-108,205,34,0,0,7);x.fill();x.stroke();x.beginPath();x.arc(0,-116,96,Math.PI,0);x.fill();x.stroke();if(v!=='back'){x.fillStyle='#c0392b';x.beginPath();x.arc(v==='side'?-60:70,-150,26,0,7);x.fill();x.stroke()}}}

// ---------- Remaster: detalles de personaje ----------
function torsoDetail(x,o){const bw=160*(o.bw||1),L=256-bw/2,top=468,hgt=o.long?310:260;x.save();
 if(o.plaid){x.save();x.beginPath();x.roundRect(L,top,bw,hgt,[40,40,22,22]);x.clip();x.lineWidth=5;x.strokeStyle='rgba(255,245,220,.28)';for(let k=L-20;k<L+bw+20;k+=26){x.beginPath();x.moveTo(k,top);x.lineTo(k,top+hgt);x.stroke()}x.strokeStyle='rgba(20,10,10,.25)';for(let k=top;k<top+hgt;k+=26){x.beginPath();x.moveTo(L,k);x.lineTo(L+bw,k);x.stroke()}x.restore()}
 if(o.vest){x.fillStyle=o.vest;x.strokeStyle='#141010';x.lineWidth=8;for(const sd of[-1,1]){x.beginPath();x.moveTo(256+sd*4,486);x.lineTo(256+sd*bw*.36,478);x.lineTo(256+sd*bw*.42,top+Math.min(hgt,230));x.lineTo(256+sd*4,top+Math.min(hgt,250));x.closePath();x.fill();x.stroke()}
  x.fillStyle='#e8c860';x.lineWidth=3;for(let k=0;k<4;k++){x.beginPath();x.arc(270,530+k*38,7,0,7);x.fill();x.stroke()}
  if(o.chain){x.strokeStyle='#e8c860';x.lineWidth=5;x.beginPath();x.moveTo(270,606);x.quadraticCurveTo(256+bw*.2,650,256+bw*.34,600);x.stroke()}}
 x.restore()}
function headDetail(x,o,s,v){x.save();x.strokeStyle='#141010';
 if(o.tufts&&o.hat){x.fillStyle=o.hairc;x.lineWidth=6;for(const sd of(v==='side'?[-1]:[-1,1])){x.beginPath();x.moveTo(sd*150,-70);x.quadraticCurveTo(sd*172,-30,sd*146,10);x.quadraticCurveTo(sd*130,-20,sd*128,-70);x.closePath();x.fill();x.stroke()}}
 if(o.beard&&v!=='back'){x.fillStyle=o.hairc;x.lineWidth=7;x.beginPath();if(v==='side'){x.moveTo(40,40);x.quadraticCurveTo(110,150,150,40);x.quadraticCurveTo(110,80,40,40)}else{x.moveTo(-128,30);x.quadraticCurveTo(-110,150,0,156);x.quadraticCurveTo(110,150,128,30);x.quadraticCurveTo(70,92,0,70);x.quadraticCurveTo(-70,92,-128,30)}x.fill();x.stroke()}
 if(v!=='back'&&(s.brow||0)<-.6&&(s.mouth||0)>.1){const g=x.createRadialGradient(0,90,10,0,90,150);g.addColorStop(0,'rgba(190,40,90,.55)');g.addColorStop(1,'rgba(190,40,90,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,146,0,7);x.fill()}
 x.restore()}
function person(x,s,o){const W=512,H=1024,v=s.view||'front';x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);if(v==='side'&&s.flip){x.translate(W,0);x.scale(-1,1)}
 x.lineCap=x.lineJoin='round';x.strokeStyle='#141010';
 const seg=(pts,lw=14)=>{x.lineWidth=lw;x.beginPath();x.moveTo(...pts[0]);for(const q of pts.slice(1))x.lineTo(...q);x.stroke()};
 const hand=(h)=>{x.fillStyle='#fff';x.lineWidth=8;x.beginPath();x.arc(h[0],h[1],17,0,7);x.fill();x.stroke()};
 const ph=s.ph,w=s.walk?1:0,bob=w?Math.abs(Math.cos(ph))*-10:0;x.translate(0,bob);
 if(v==='side'){
  // legs: thigh + shin, swinging forward/back, knee bends on the back-swing
  const leg=(a)=>{const hip=[256,720],kn=[hip[0]+Math.sin(a)*130,hip[1]+Math.cos(a)*130],bend=Math.max(0,-Math.sin(a))*.9,ft=[kn[0]+Math.sin(a-bend)*130,kn[1]+Math.cos(a-bend)*130];
   if(!o.dress)seg([hip,kn,ft]);else{ft[0]=256+Math.sin(a)*75;ft[1]=984}x.fillStyle='#1a1414';x.beginPath();x.ellipse(ft[0]+18,Math.min(ft[1],990)+4,32,12,0,0,7);x.fill()};
  const A=w?Math.sin(ph)*.5:0;leg(-A);
  const arm=(a,front)=>{const sh=[256,505],el=[sh[0]+Math.sin(a)*110,sh[1]+Math.cos(a)*110],hd=[el[0]+Math.sin(a+.35)*100,el[1]+Math.cos(a+.35)*100];seg([sh,el,hd],13);hand(hd)};
  arm(A*.9,0);
  x.fillStyle=o.cloth;x.lineWidth=10;
  if(o.dress){x.beginPath();x.moveTo(205,470);x.lineTo(305,470);x.lineTo(312,640);x.lineTo(350+Math.sin(ph)*10*w,985);x.lineTo(168+Math.sin(ph)*10*w,985);x.lineTo(200,640);x.closePath();x.fill();x.stroke();x.fillStyle=o.blouse;x.beginPath();x.roundRect(200,468,110,175,[40,40,6,6]);x.fill();x.stroke()}
  else{x.beginPath();{const bw=120*(o.bw||1);x.roundRect(256-bw/2,468,bw,o.long?300:255,[40,40,22,22])}x.fill();x.stroke()}
  leg(A);arm(-A*.9,1);
  x.save();x.translate(256,312);x.fillStyle='#fff';x.lineWidth=12;x.beginPath();x.arc(0,0,150,0,7);x.fill();x.stroke();headDetail(x,o,s,v);
  x.beginPath();x.moveTo(146,-6);x.quadraticCurveTo(178,18,146,40);x.fillStyle='#fff';x.fill();x.lineWidth=7;x.stroke();
  if(s.blink){x.lineWidth=6;x.beginPath();x.moveTo(70,-12);x.lineTo(100,-12);x.stroke()}else{x.fillStyle='#fff';x.lineWidth=5;x.beginPath();x.ellipse(86,-14,15,20,0,0,7);x.fill();x.stroke();x.fillStyle='#1a1010';x.beginPath();x.arc(93,-12,8,0,7);x.fill()}
  x.lineWidth=6;x.beginPath();x.moveTo(68,-48);x.lineTo(104,-46);x.stroke();x.beginPath();x.arc(96,62,18,.3,Math.PI-.6);x.stroke();
  if(o.moust){x.fillStyle='#2a1a12';x.beginPath();x.ellipse(110,46,28,9,-.1,0,7);x.fill()}
  hat(x,o,'side');x.restore();return}
 // front / back
 const lift=w?Math.sin(ph):0;
 if(o.dress){for(const sd of[-1,1]){x.fillStyle='#1a1414';x.beginPath();x.ellipse(256+sd*34,992-Math.max(0,lift*sd)*14,26,12,0,0,7);x.fill()}}
 else for(const sd of[-1,1]){const up=Math.max(0,lift*sd)*40;seg([[256+sd*30,720],[256+sd*34,860-up*.4],[256+sd*32,990-up]]);x.fillStyle='#1a1414';x.beginPath();x.ellipse(256+sd*36,994-up,28,12,0,0,7);x.fill()}
 const armF=(sd,sw)=>{const sh=[256+sd*62*(o.bw||1),500],el=[sh[0]+sd*22,sh[1]+105-sw*10],hd=[el[0]+sd*6,el[1]+100-sw*25];seg([sh,el,hd],13);hand(hd)};
 x.fillStyle=o.cloth;x.lineWidth=10;
 if(o.dress){x.beginPath();x.moveTo(190,470);x.lineTo(322,470);x.lineTo(330,640);x.lineTo(380,985);x.lineTo(132,985);x.lineTo(182,640);x.closePath();x.fill();x.stroke();x.fillStyle=v==='back'?o.cloth:o.blouse;x.beginPath();x.roundRect(182,468,148,175,[40,40,6,6]);x.fill();x.stroke();x.fillStyle='#2a1e18';x.fillRect(184,630,144,16)}
 else{x.beginPath();{const bw=160*(o.bw||1);x.roundRect(256-bw/2,468,bw,o.long?310:260,[40,40,22,22])}x.fill();x.stroke();if(v==='front')torsoDetail(x,o);if(!o.blouse&&v==='front'){x.fillStyle='#f4efe4';x.beginPath();x.moveTo(232,470);x.lineTo(256,540);x.lineTo(280,470);x.fill();x.stroke();x.fillStyle='#1a1414';x.beginPath();x.moveTo(248,488);x.lineTo(264,488);x.lineTo(256,560);x.fill()}}
 armF(-1,w?lift:0);
 if(s.wave){const sh=[318,500],el=[400,410],hd=[420+Math.sin(s.t*9)*30,300];seg([sh,el,hd],13);hand(hd)}else armF(1,w?-lift:0);
 x.save();x.translate(256,312);x.fillStyle='#fff';x.lineWidth=12;x.beginPath();x.arc(0,0,150,0,7);x.fill();x.stroke();headDetail(x,o,s,v);
 if(v==='front'){if(o.moust){x.fillStyle='#2a1a12';x.beginPath();x.ellipse(-24,32,26,9,.2,0,7);x.ellipse(24,32,26,9,-.2,0,7);x.fill()}x.save();x.translate(-128,-110);faceDraw(x,s,o);x.restore()}
 hat(x,o,v);x.restore()}
const TYPES=[{cloth:'#2b2a33',hat:'bombin',moust:1,long:1},{cloth:'#c9b48e',hat:'canotier'},{cloth:'#3b5f8a',hat:'gorra',cap:'#3a3a40',blouse:1},{cloth:'#3a2a3a',blouse:'#f1ead8',dress:1,hat:'dama',hatc:'#2a2430'},{cloth:'#5a4a3a',hat:'bombin',long:1},{cloth:'#24304a',blouse:'#e8d4c0',dress:1,hat:'dama',hatc:'#7a5a3a'},{cloth:'#6a6a5a',hat:'gorra',cap:'#5a4a3a',moust:1}];
const people=[];window.__pp=(view,flip,ti,ph)=>{const c=document.createElement('canvas');c.width=512;c.height=1024;person(c.getContext('2d'),{walk:1,ph,t:0,view,flip},TYPES[ti]);return c.toDataURL()};
// Remaster: cada persona recibe una variante fija (complexión, pelo, barba, chaleco, cuadros…).
// Multitud (tipos 0-6) y obreros (11) varían por persona; los personajes con nombre usan
// su tipo como semilla y se ven iguales en todos los escenarios. No consume rr().
const VSEED=(a,b)=>{let x=((a+3)*48271+(b+5)*69621)%2147483647;return()=>(x=x*16807%2147483647)/2147483647};
function varOf(base,ti,idx){const crowd=ti<7||ti===11,r=VSEED(crowd?idx:ti*101,ti),o={...base};
 const hairs=['#8c8c8c','#c9c9c9','#3a2a1e','#1c1614','#6a4a2a'];o.hairc=hairs[Math.floor(r()*hairs.length)];o.tufts=r()<.75;
 if(!o.dress){o.bw=crowd?.86+r()*.42:1+r()*.18;o.beard=crowd?r()<.22:r()<.3;if(crowd)o.moust=o.moust||r()<.35;
  o.vest=r()<.45?['#b8902a','#6a4a2a','#3a3a46','#7a2a2a'][Math.floor(r()*4)]:null;o.plaid=!o.vest&&r()<.3;o.chain=o.vest&&r()<.7}
 else o.bw=.92+r()*.2;
 o.bags=r()<.35;o.glasses=r()<.12;o.stripes=o.hat==='gorra'&&r()<.5;
 if(crowd&&o.cloth){const c=new T.Color(o.cloth);const h={};c.getHSL(h);c.setHSL((h.h+(r()-.5)*.08+1)%1,Math.min(1,h.s*(.8+r()*.5)),Math.min(.8,Math.max(.08,h.l*(.75+r()*.5))));o.cloth='#'+c.getHexString()}
 return o}
function addPerson(par,a,b,speed,ti,opt={}){const c=document.createElement('canvas');c.width=512;c.height=1024;const t=new T.CanvasTexture(c);const m=new T.Mesh(new T.PlaneGeometry(1.1,2.2),new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.05,toneMapped:false}));m.geometry.translate(0,1.1,0);par.add(m);
 const P={m,x:c.getContext('2d'),t,o:varOf(TYPES[ti%TYPES.length],ti,people.length),a:new T.Vector3(...a),b:new T.Vector3(...b),speed,ph:rr()*6,u:rr(),dir:1,blinkT:rr()*4,...opt};people.push(P);return P}
const OBS=new Map();const obs=(par,x,z,r)=>{if(!OBS.has(par))OBS.set(par,[]);OBS.get(par).push([x,z,r])};
const freeOf=(par,x,z)=>!(OBS.get(par)||[]).some(([ox,oz,r])=>Math.hypot(x-ox,z-oz)<r);
function crowd(par,n,area,seedk,ok,axis){let made=0,tries=0;while(made<n&&tries++<4000){const[x0,x1,z0,z1]=area,ax=x0+rr()*(x1-x0),az=z0+rr()*(z1-z0),ang=axis==='z'?(rr()<.5?Math.PI/2:-Math.PI/2):rr()*6.28,L=5+rr()*12,bx=ax+Math.cos(ang)*L,bz=az+Math.sin(ang)*L;
 let good=true;for(let k=0;k<=16&&good;k++){const x=ax+(bx-ax)*k/16,z=az+(bz-az)*k/16;good=x>=x0&&x<=x1&&z>=z0&&z<=z1&&ok(x,z)&&freeOf(par,x,z)}
 if(!good)continue;if(people.some(Q=>Q.m.parent===par&&Q.m.position.distanceTo(new T.Vector3(ax,0,az))<1.2))continue;const P=addPerson(par,[ax,0,az],[bx,0,bz],.9+rr()*.6,made+seedk);P.m.position.copy(L3(P.a,P.b,P.u));P.okf=ok;made++}}
window.__bad=()=>people.filter(P=>!P.fixed&&(!freeOf(P.m.parent,P.m.position.x,P.m.position.z)||!P.okf(P.m.position.x,P.m.position.z))).length+'/'+people.length;
// ---------- SET 1: Puerta del Sol (origin) ----------
const SOL=new T.Group();scene.add(SOL);
ground(SOL,160,140,26).position.set(0,0,0);
{const c=new T.Mesh(new T.CircleGeometry(30,48,Math.PI,Math.PI),M(0xc4ad8e));c.rotation.x=-Math.PI/2;c.position.set(0,.02,16);c.receiveShadow=true;SOL.add(c)}
// arc of buildings (north half), centre (0,16), radius 40
{const gaps=[[188,198],[226,236],[262,270],[296,304],[332,342]];let k=0;
 for(let a=181;a<359;){const w=9+rr()*5,da=w/40*57.3;if(gaps.some(([g0,g1])=>a+da>g0&&a<g1)){a+=3;continue}
  const am=(a+da/2)*Math.PI/180,px=Math.cos(am)*44,pz=16+Math.sin(am)*44,g=bld(SOL,w,15+rr()*4,12,PALS[k%5],true,k++);g.position.set(px,0,pz);g.lookAt(0,0,16);a+=da+.4}}
// side wings south
for(const sx of[-1,1]){const g=bld(SOL,14,16,12,PALS[sx>0?3:1],true,9+sx);g.position.set(sx*36,0,30);g.rotation.y=-sx*Math.PI/2*.6}
// Casa de Correos
{const g=new T.Group();g.position.set(0,0,24);g.rotation.y=Math.PI;SOL.add(g);
 const c=document.createElement('canvas');c.width=1536;c.height=420;const x=c.getContext('2d');x.fillStyle='#b5583f';x.fillRect(0,0,1536,420);
 for(let yy=0;yy<420;yy+=8){x.fillStyle='rgba(0,0,0,.05)';x.fillRect(0,yy,1536,1)}
 x.fillStyle='#ead9b8';x.fillRect(0,0,1536,30);x.fillRect(0,120,1536,12);x.fillRect(0,250,1536,12);x.fillRect(0,300,1536,120);for(const px of[0,560,976,1496])x.fillRect(px,0,40,420);
 for(let i=0;i<22;i++){const wx=30+i*68;if(wx>540&&wx<990)continue;for(const wy of[50,165]){x.fillStyle='#ead9b8';x.fillRect(wx-6,wy-6,40,70);x.fillStyle='#2e3846';x.fillRect(wx,wy,28,58);x.fillStyle='#161414';x.fillRect(wx-8,wy+52,44,5)}x.fillStyle='#2e3846';x.fillRect(wx,320,28,60)}
 x.fillStyle='#ead9b8';x.fillRect(600,0,336,420);for(let i=0;i<3;i++){x.fillStyle='#2a2420';x.beginPath();x.roundRect(630+i*104,300,70,120,[35,35,0,0]);x.fill();x.fillStyle='#2e3846';x.fillRect(640+i*104,60,50,74);x.fillRect(640+i*104,170,50,70);x.fillStyle='#161414';x.fillRect(630+i*104,236,70,6)}
 x.fillStyle='#d6c39c';x.beginPath();x.moveTo(600,30);x.lineTo(768,-10);x.lineTo(936,30);x.fill();
 const ft=new T.CanvasTexture(c);ft.anisotropy=4;const side=M(0xb5583f);
 const b=mesh(new T.BoxGeometry(46,13,14),[side,side,M(0x8d7a66),side,new T.MeshToonMaterial({map:ft,gradientMap:grad}),side],0,g);b.position.y=6.5;edges(b);
 box(47,.6,15,0xead9b8,0,13.2,0,g);box(44,1.4,11,0x5d636b,0,14.2,-.5,g);
 // clock tower
 box(6,5,5,0xead9b8,0,15.5,4.2,g);box(6.8,.5,5.8,0xf3e7cc,0,18.2,4.2,g);
 const cc=document.createElement('canvas');cc.width=cc.height=256;const y=cc.getContext('2d');y.fillStyle='#fbf6ea';y.beginPath();y.arc(128,128,120,0,7);y.fill();y.lineWidth=10;y.strokeStyle='#1a1414';y.stroke();for(let i=0;i<12;i++){const a=i*Math.PI/6;y.lineWidth=i%3?5:10;y.beginPath();y.moveTo(128+Math.sin(a)*96,128-Math.cos(a)*96);y.lineTo(128+Math.sin(a)*112,128-Math.cos(a)*112);y.stroke()}
 const clockT=new T.CanvasTexture(cc);const clock=new T.Mesh(new T.CircleGeometry(1.8,40),new T.MeshBasicMaterial({map:clockT}));clock.position.set(0,15.6,6.75);g.add(clock);
 const hands=new T.Group();hands.position.set(0,15.6,6.8);g.add(hands);const hh=new T.Mesh(new T.PlaneGeometry(.18,1),new T.MeshBasicMaterial({color:0x1a1414}));hh.geometry.translate(0,.45,0);const mh=new T.Mesh(new T.PlaneGeometry(.12,1.45),new T.MeshBasicMaterial({color:0x1a1414}));mh.geometry.translate(0,.65,0);hands.add(hh,mh);SOL.userData.hands=[hh,mh];
 // iron lantern + ball
 for(let i=0;i<8;i++){const a=i/8*6.28;mesh(new T.CylinderGeometry(.06,.06,3,6),0x1e2226,0,g).position.set(Math.cos(a)*1.4,20,4.2+Math.sin(a)*1.4)}
 mesh(new T.ConeGeometry(1.8,1.6,8),0x1e2226,0,g).position.set(0,22.2,4.2);mesh(new T.SphereGeometry(.55,16,12),0xc9a64a,1.06,g).position.set(0,23.4,4.2);mesh(new T.CylinderGeometry(.05,.05,2,6),0x1e2226,0,g).position.set(0,24.6,4.2)}
// metro entrance (approx.)
{const g=new T.Group();g.position.set(-6,0,4);SOL.add(g);SOL.userData.metro=g;
 box(8,.5,5,0xa9a6a0,0,.25,0,g);for(const[px,pz]of[[-3.7,-2.2],[3.7,-2.2],[-3.7,2.2],[3.7,2.2]])box(.4,3.2,.4,0x2a2e30,px,2,pz,g);
 for(const pz of[-2.2,2.2])box(7.8,.9,.1,0x2a2e30,0,1,pz,g);box(.1,.9,4.4,0x2a2e30,3.7,1,0,g);
 const glass=new T.MeshToonMaterial({color:0x9cc4d8,gradientMap:grad,transparent:true,opacity:.75});box(8.2,.35,4.8,0x2a2e30,0,3.75,0,g);const rg=new T.ConeGeometry(1,1,4,1);rg.rotateY(Math.PI/4);rg.translate(0,.5,0);const rf=new T.Mesh(rg,glass);rf.scale.set(4.2/.7071,1.7,2.5/.7071);rf.position.y=3.92;g.add(rf);edges(rf,1);for(const sx of[-1.6,1.6])box(.12,1.3,.12,0x2a2e30,sx,6.1,0,g,false);
 const sc=document.createElement('canvas');sc.width=512;sc.height=128;const sx=sc.getContext('2d');sx.fillStyle='#1d3a6a';sx.fillRect(0,0,512,128);sx.strokeStyle='#e9d28a';sx.lineWidth=8;sx.strokeRect(6,6,500,116);sx.fillStyle='#f4e6b0';sx.font='bold 84px Georgia, serif';sx.textAlign='center';sx.fillText('METRO',256,96);
 {const sm=new T.MeshBasicMaterial({map:new T.CanvasTexture(sc)}),ed=new T.MeshBasicMaterial({color:0x1d3a6a});const sg=mesh(new T.BoxGeometry(4,1,.16),[ed,ed,ed,ed,sm,sm],0,g);sg.position.set(0,7.1,0);edges(sg)}
 const st=new T.Mesh(new T.PlaneGeometry(2.6,3.8),new T.MeshBasicMaterial({color:0x14100e}));st.rotation.x=-Math.PI/2;st.position.set(-1.6,.52,0);g.add(st);lamp(g,4.6,2.8);lamp(g,-4.6,2.8)}
// tram tracks + wires + tram
{const rail=M(0x5a5652);for(const z of[-5.2,-3.8,1.8,3.2]){const r=mesh(new T.BoxGeometry(170,.06,.12),rail,0,SOL);r.position.set(0,.04,z+14)}
 const wm=new T.LineBasicMaterial({color:0x222222});for(const z of[-4.5,2.5]){const p=[];p.push(new T.Vector3(-85,6.2,z+14),new T.Vector3(85,6.2,z+14));SOL.add(new T.Line(new T.BufferGeometry().setFromPoints(p),wm))}
 for(let xx=-60;xx<=60;xx+=20){box(.25,6.6,.25,0x2a2e30,xx,3.3,9,SOL,false);box(.12,.12,8,0x2a2e30,xx,6.4,13,SOL,false)}
 function tram(){const g=new T.Group();box(8,1.3,2.3,0x6a3a2a,0,1.2,0,g);
  const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='#e8dcb6';x.fillRect(0,0,512,96);for(let i=0;i<7;i++){x.fillStyle='#2e3846';x.fillRect(16+i*70,14,52,60);x.fillStyle='rgba(255,230,180,.3)';x.fillRect(20+i*70,18,14,24)}
  const tm=new T.MeshToonMaterial({map:new T.CanvasTexture(c),gradientMap:grad}),cr=M(0xe8dcb6);const up=mesh(new T.BoxGeometry(8,1.3,2.3),[cr,cr,cr,cr,tm,tm],0,g);up.position.y=2.5;edges(up);
  box(8.4,.3,2.6,0x5a3020,0,3.3,0,g);box(1.4,.2,1.2,0x2a2e30,0,3.5,0,g);const pole=mesh(new T.CylinderGeometry(.04,.04,3.4,6),0x222222,0,g);pole.position.set(-1,4.8,0);pole.rotation.z=-.6;
  for(const wx of[-2.6,2.6])mesh(new T.CylinderGeometry(.42,.42,.25,14),0x2a2a2a,0,g).position.set(wx,.42,.9),g.children[g.children.length-1].rotation.x=Math.PI/2;
  return g}
 SOL.userData.tram=tram();SOL.add(SOL.userData.tram);SOL.userData.tram2=tram();SOL.add(SOL.userData.tram2)}
for(let a=200;a<350;a+=22){const am=a*Math.PI/180;lamp(SOL,Math.cos(am)*30,16+Math.sin(am)*30)}
obs(SOL,-6,4,7.5);obs(SOL,-4.2,-12,1.4);obs(SOL,2.4,-6,1.4);
crowd(SOL,26,[-32,32,-20,8],0,(x,z)=>Math.hypot(x,z-16)<33&&(z<8));
// two people who look at the camera in the POV shot
const greeter=addPerson(SOL,[-4.2,0,-12],[-4.2,0,-12],0,0,{fixed:1});const greeter2=addPerson(SOL,[2.4,0,-6],[2.4,0,-6],0,3,{fixed:1});
// ---------- SET 2: Gran Vía (x=300) ----------
const GV=new T.Group();GV.position.set(300,0,0);scene.add(GV);
ground(GV,120,240,40).position.set(0,0,-80);
{const pave=mesh(new T.PlaneGeometry(14,220),M(0x8f8478),0,GV);pave.rotation.x=-Math.PI/2;pave.position.set(0,.02,-90)}
{let k=20;for(const sd of[-1,1])for(let z=-14;z>-120;){const w=12+rr()*6;const g=bld(GV,w,20+rr()*7,14,PALS[(k)%5],true,k++);g.position.set(sd*15,0,z-w/2);g.rotation.y=-sd*Math.PI/2;z-=w+.3}}
// Metrópolis (1911) at the entrance, Phoenix on top
{const g=new T.Group();g.position.set(17,0,12);GV.add(g);const pal={w:'#f3ece0',t:'#ffffff',s:'#7a6a4a',sign:'#3a2a1a',aw:'#8a2a2a'};
 const body=mesh(new T.CylinderGeometry(7,7,24,32,1,false,-Math.PI*.9,Math.PI*1.8),new T.MeshToonMaterial({map:facade(14,7,pal,false,3),gradientMap:grad}),0,g);body.position.y=12;
 for(let i=0;i<10;i++){const a=-Math.PI*.9+i/9*Math.PI*1.8;mesh(new T.CylinderGeometry(.3,.3,8,8),0xffffff,0,g).position.set(Math.sin(a)*7.1,18,Math.cos(a)*7.1)}
 mesh(new T.CylinderGeometry(7.4,7.4,.8,32),0xfaf6ee,0,g).position.y=24.4;mesh(new T.CylinderGeometry(5,5.4,4,24),0xf3ece0,1.02,g).position.y=26.8;
 const dome=mesh(new T.SphereGeometry(5.2,28,16,0,Math.PI*2,0,Math.PI/2),0x283246,1.02,g);dome.position.y=28.8;
 for(let i=0;i<8;i++){const r=new T.Mesh(new T.TorusGeometry(5.22,.08,4,28,Math.PI/2),M(0xd4b04a));r.rotation.y=i/8*6.28;r.position.y=28.8;g.add(r)}
 mesh(new T.CylinderGeometry(.6,.9,1.6,10),0xd4b04a,1.06,g).position.y=34.6;
 const bird=new T.Group();bird.position.y=36;g.add(bird);mesh(new T.SphereGeometry(.7,12,10),0xd4b04a,1.08,bird).scale.set(1,1.3,.8);
 for(const sd of[-1,1]){const w=mesh(new T.BoxGeometry(2.6,1.1,.12),0xd4b04a,1.08,bird);w.position.set(sd*1.3,1.1,-.2);w.rotation.z=sd*.55;w.rotation.y=sd*.35}mesh(new T.ConeGeometry(.45,1.4,4),0xd4b04a,1.08,bird).position.set(0,-.5,-.6)
 mesh(new T.SphereGeometry(.35,10,8),0xd4b04a,1.08,bird).position.set(0,1.4,.2);GV.userData.phoenix=bird}
// Grassy (1917)
{const g=new T.Group();g.position.set(-16,0,9);GV.add(g);const pal={w:'#e8dcc6',t:'#fbf5e8',s:'#5a6a7a',sign:'#24384a',aw:'#3a5a8a'};
 mesh(new T.CylinderGeometry(4.5,4.5,22,24),new T.MeshToonMaterial({map:facade(9,6,pal,true,8),gradientMap:grad}),0,g).position.y=11;
 mesh(new T.CylinderGeometry(3.4,4,3,20),0xe8dcc6,1.02,g).position.y=23.5;mesh(new T.SphereGeometry(3.4,20,12,0,Math.PI*2,0,Math.PI/2),0x3a4252,1.02,g).position.y=25;mesh(new T.CylinderGeometry(.15,.15,3,6),0x1e2226,0,g).position.y=29.5}
// construction of 2nd stretch (1917-1921)
{const C=new T.Group();C.position.set(0,0,-125);GV.add(C);ground(C,60,40,10);
 const dirt=M(0x9a7a56);for(let i=0;i<7;i++){const r=2+rr()*2.5,m=mesh(new T.ConeGeometry(r,1.5+rr()*2,7),dirt,0,C);m.position.set(-20+rr()*40,.6,-12+rr()*24);obs(C,m.position.x,m.position.z,r+.8)}
 const wood=M(0x8a6238);for(const sd of[-1,1]){const g=new T.Group();g.position.set(sd*15,0,-6);g.rotation.y=-sd*Math.PI/2;C.add(g);
  box(14,7,12,0xd9c4a2,0,3.5,0,g);for(let i=0;i<=6;i++)for(let f=0;f<5;f++){if(f>2&&i%2)continue;box(.25,3.3,.25,0x8a6238,-7+i*2.33,7+f*3.3+1.65,6,g,false);box(14,.2,.2,0x8a6238,0,7+f*3.3,6,g,false)}}
 const der=new T.Group();der.position.set(4,0,-2);C.add(der);mesh(new T.CylinderGeometry(.25,.3,16,6),wood,0,der).position.y=8;const arm=new T.Group();arm.position.y=14;der.add(arm);const bm=mesh(new T.CylinderGeometry(.18,.18,12,6),wood,0,arm);bm.rotation.z=Math.PI/2.6;bm.position.x=4.5;GV.userData.derrick=arm;
 obs(C,4,-2,1.5);crowd(C,6,[-7,7,-10,10],2,(x,z)=>true)}
for(let z=-10;z>-115;z-=18){lamp(GV,-7.5,z);lamp(GV,7.5,z)}
crowd(GV,22,[-6.8,6.8,-108,-4],1,(x,z)=>true,'z');
// ---------- SET 3: Cibeles (x=600) ----------
const CB=new T.Group();CB.position.set(600,0,0);scene.add(CB);
ground(CB,200,200,32);
// Palacio de Comunicaciones (1919)
{const g=new T.Group();g.position.set(0,0,-34);CB.add(g);const pal={w:'#f4efe6',t:'#ffffff',s:'#7a8a96',sign:'#1d3a6a',aw:'#9a2a2a'};
 const W=bld(g,60,20,22,pal,false,4);
 const twr=(x,z,w,h,cone)=>{box(w,h,w,0xf7f2ea,x,h/2,z,g);mesh(new T.ConeGeometry(w*.72,cone,4),0x3a4252,1.03,g).position.set(x,h+cone/2,z);g.children[g.children.length-1].rotation.y=Math.PI/4};
 twr(0,6,12,34,10);for(const sx of[-1,1]){twr(sx*30,8,7,26,6);twr(sx*14,10,5,25,5)}
 const ac=document.createElement('canvas');ac.width=512;ac.height=256;const ax=ac.getContext('2d');ax.fillStyle='#f7f2ea';ax.fillRect(0,0,512,256);for(let i=0;i<5;i++){ax.fillStyle='#2a2420';ax.beginPath();ax.roundRect(20+i*100,90,70,166,[35,35,0,0]);ax.fill()}ax.fillStyle='#2e3846';for(let i=0;i<5;i++)ax.fillRect(32+i*100,20,46,50);
 const arc=new T.Mesh(new T.PlaneGeometry(14,7),new T.MeshToonMaterial({map:new T.CanvasTexture(ac),gradientMap:grad}));arc.position.set(0,3.5,12.02);g.add(arc);
 for(let i=-5;i<=5;i++)if(i)mesh(new T.ConeGeometry(.35,2.2,6),0x3a4252,0,g).position.set(i*5.4,21.6,10)}
// Cibeles fountain
{const g=new T.Group();g.position.set(0,0,6);CB.add(g);mesh(new T.CylinderGeometry(9,9.6,1.2,24),0xd8d2c4,1.02,g).position.y=.6;
 const water=new T.Mesh(new T.CylinderGeometry(8.4,8.4,.2,24),new T.MeshToonMaterial({color:0x6ea6c4,gradientMap:grad}));water.position.y=1.15;g.add(water);
 mesh(new T.CylinderGeometry(3,3.4,2.4,12),0xcfc6b2,1.03,g).position.y=1.8;const car=box(4.4,2.4,3,0xd8cfba,0,4.2,0,g);
 mesh(new T.CylinderGeometry(.9,1.3,3,12),0xd8cfba,1.04,g).position.set(0,6.9,0);mesh(new T.SphereGeometry(.7,12,10),0xd8cfba,1.05,g).position.set(0,8.8,0);mesh(new T.CylinderGeometry(.5,.7,.6,10),0xd8cfba,1.05,g).position.set(0,9.5,0);
 for(const sx of[-1,1]){const l=new T.Group();l.position.set(sx*1.2,3.2,3.6);g.add(l);mesh(new T.BoxGeometry(1.2,1.4,2.6),0xcbbf9e,1.04,l);mesh(new T.SphereGeometry(.85,12,10),0xb8a47a,1.05,l).position.set(0,1,1.3)}
 for(const sx of[-1,1]){const w=mesh(new T.CylinderGeometry(.9,.9,.6,14),0xb8ad96,1.05,g);w.position.set(sx*2.3,3.4,-1);w.rotation.z=Math.PI/2}}
for(let a=0;a<6.28;a+=.9)lamp(CB,Math.cos(a)*16,6+Math.sin(a)*16);crowd(CB,18,[-40,40,-18,34],4,(x,z)=>Math.hypot(x,z-6)>11.5);
// trees (Prado)
for(let i=0;i<14;i++){const g=new T.Group();g.position.set(-70+i*10,0,40+(i%2)*4);CB.add(g);mesh(new T.CylinderGeometry(.3,.4,3,6),0x5a3a24,0,g).position.y=1.5;mesh(new T.IcosahedronGeometry(2.6,0),0x6a8a3a,1.03,g).position.y=4.6}
// ---------- MAP scene ----------
const mapS=new T.Scene();mapS.background=new T.Color(0x1a1a24);mapS.fog=new T.Fog(0x1a1a24,70,160);
mapS.add(new T.HemisphereLight(0xfff0d8,0x2a2a3a,.9));{const d=new T.DirectionalLight(0xffe6c0,.7);d.position.set(-20,40,20);mapS.add(d)}
const LON0=-3.7035,LAT0=40.4169,pj=(lat,lon)=>[(lon-LON0)*85*10,-(lat-LAT0)*111*10];
const ST=[['Sol',40.4169,-3.7035],['Red de San Luis',40.4197,-3.7019],['Hospicio',40.4262,-3.7010],['Bilbao',40.4290,-3.7021],['Chamberí',40.4322,-3.6992],['Martínez Campos',40.4352,-3.6998],['Ríos Rosas',40.4420,-3.6988],['Cuatro Caminos',40.4467,-3.7036]];
function dens(lat,lon){let d=0;if(lat>40.404&&lat<40.4285&&lon>-3.718&&lon<-3.689)d=1;else if(lat>40.40&&lat<40.437&&lon>-3.722&&lon<-3.668)d=.55;else if(lat>40.437&&lat<40.443&&lon>-3.712&&lon<-3.69)d=.22;
 if(Math.hypot((lat-40.4475)*1.3,lon+3.7036)<.0035)d=.5;if(lat>40.408&&lat<40.4205&&lon>-3.688&&lon<-3.676)d=0;if(Math.hypot(lat-40.418,lon+3.7143)<.002)d=0;if(lon<-3.721)d=0;return d}
{const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.fillStyle='#e9dcb8';x.fillRect(0,0,1024,1024);
 for(let i=0;i<2600;i++){x.fillStyle=`rgba(${120+rr()*40|0},${110+rr()*30|0},70,.07)`;x.fillRect(rr()*1024,rr()*1024,8+rr()*30,4+rr()*14)}
 // map spans x[-30,40], z[-50,22]
 const toPx=(lat,lon)=>{const[X,Z]=pj(lat,lon);return[(X+30)/70*1024,(Z+50)/72*1024]};
 x.strokeStyle='#5f8fb0';x.lineWidth=10;x.beginPath();[[40.395,-3.716],[40.405,-3.722],[40.415,-3.7235],[40.425,-3.7245],[40.44,-3.727],[40.455,-3.73]].forEach((p,i)=>{const[a,b]=toPx(...p);i?x.lineTo(a,b):x.moveTo(a,b)});x.stroke();
 x.fillStyle='#9bb874';{const[a,b]=toPx(40.4205,-3.688),[c2,d2]=toPx(40.408,-3.676);x.fillRect(a,b,c2-a,d2-b)}
 x.fillStyle='#6a5a3a';x.font='italic bold 26px Georgia, serif';x.textAlign='center';{const[a,b]=toPx(40.414,-3.682);x.fillText('Retiro',a,b)}{const[a,b]=toPx(40.41,-3.727);x.save();x.translate(a,b);x.rotate(-1.4);x.fillText('Manzanares',0,0);x.restore()}{const[a,b]=toPx(40.452,-3.69);x.fillText('campo',a,b);const[c3,d3]=toPx(40.447,-3.715);x.fillText('campo',c3,d3)}
 x.strokeStyle='#b49a6a';x.lineWidth=5;x.beginPath();{const[a,b]=toPx(40.4193,-3.693),[c2,d2]=toPx(40.45,-3.691);x.moveTo(a,b);x.lineTo(c2,d2)}x.stroke();
 const pl=new T.Mesh(new T.PlaneGeometry(70,72),new T.MeshToonMaterial({map:new T.CanvasTexture(c),gradientMap:grad}));pl.rotation.x=-Math.PI/2;pl.position.set(5,0,-14);mapS.add(pl)}
// blocks
{const pts=[];for(let i=0;i<5200;i++){const lat=40.398+rr()*.06,lon=-3.73+rr()*.064,d=dens(lat,lon);if(rr()<d)pts.push([lat,lon,d])}
 const im=new T.InstancedMesh(new T.BoxGeometry(.8,1,.8),M(0xd8b48a),pts.length);const o=new T.Object3D();pts.forEach(([lat,lon,d],i)=>{const[X,Z]=pj(lat,lon);o.position.set(X,0,Z);const h=.3+d*1.1+rr()*.4;o.scale.set(.7+rr()*.6,h,.7+rr()*.6);o.position.y=h/2;o.updateMatrix();im.setMatrixAt(i,o.matrix)});mapS.add(im)}
function label(txt,size,col,sc=5){const c=document.createElement('canvas');c.width=1024;c.height=200;const x=c.getContext('2d');x.font='900 '+size+'px Archivo, sans-serif';x.textAlign='center';x.lineWidth=16;x.strokeStyle='#1a1010';x.strokeText(txt,512,130);x.fillStyle=col;x.fillText(txt,512,130);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(sc,sc/5,1);return s}
const curve=new T.CatmullRomCurve3(ST.map(([n,la,lo])=>{const[X,Z]=pj(la,lo);return new T.Vector3(X,1.6,Z)}),false,'centripetal');
const tubeG=new T.TubeGeometry(curve,240,.45,10,false),tube=new T.Mesh(tubeG,new T.MeshBasicMaterial({color:0xe0302a}));mapS.add(tube);const tubeN=tubeG.index.count;
const stMarks=ST.map(([n,la,lo],i)=>{const[X,Z]=pj(la,lo);const g=new T.Group();g.position.set(X,1.6,Z);mapS.add(g);mesh(new T.CylinderGeometry(.9,.9,.5,20),0xffffff,1.15,g);const l=label(n,i===0||i===7?120:100,i===4?'#ffd84a':'#ffffff',i===0||i===7?11:9);l.position.set(i===4?-3.5:i===5?3.5:0,3.2,i===4?1.6:i===5?-1.6:0);g.add(l);return g});
const ttl=label('LÍNEA 1 · 1919',120,'#ffd84a',10);ttl.position.set(12,9,-40);mapS.add(ttl);
