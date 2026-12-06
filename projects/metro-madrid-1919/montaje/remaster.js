// ================= REMASTER · montaje, cámara, subtítulos y luz =================
// Se inserta dentro del bloque del mundo (ver build.sh), así que ve cam, R, T, subtitles…
// Todo es función del tiempo y del índice de plano: sigue siendo determinista.

// ---- Render: tono fílmico y sombras suaves ----
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.type=T.PCFSoftShadowMap;

// ---- Cielos fotográficos (CC0) en lugar del degradado ----
for(const [tex,k] of [[skyTex,'cielo_kloofendal_48d_partly_cloudy_puresky'],[duskTex,'cielo_belfast_sunset_puresky']]){
 const img=window.PHOTO&&PHOTO.img[k];if(tex&&img){tex.image=img;tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true}}

// ---- Cortes internos al estilo «short»: cada plano se parte en tomas de ~1-2 s ----
// Los cortes caen al inicio de una palabra. Cada toma elige un ángulo con un hash fijo
// del plano y la toma (nada aleatorio en tiempo de render).
const hsh=(a,b)=>{let x=((a+1)*7919+(b+1)*104729)%2147483647;for(let i=0;i<3;i++)x=x*16807%2147483647;return x/2147483647};
const CUTS=new Map();
function cutsFor(bi,b){if(CUTS.has(bi))return CUTS.get(bi);const L=[{t:-1e9,v:0}];let k=0,prev=0,next=b.t0+1.2+hsh(bi,0)*.8;
 for(const w of b.words){if(w.s>=next&&b.t1+.45-w.s>.75){k++;let v=1+Math.floor(hsh(bi,k)*5);if(v===prev)v=1+(v%5);prev=v;L.push({t:w.s-.04,v});next=w.s+1.1+hsh(bi,k+50)*.9}}
 CUTS.set(bi,L);return L}
const NOCUT={'4':1,'26b':1};
const FLOOR=b=>{const s=window.__setOf?window.__setOf(b):null;return(s===STA||s===CHA)?1:0};
POST.push((t,b,u,bi)=>{cam.fov=55;cam.up.set(0,1,0);
 if(MAPSHOTS[b.pl]||NOCUT[b.pl]){cam.updateProjectionMatrix();return}
 const L=cutsFor(bi,b);let c=L[0];for(const x of L)if(t>=x.t)c=x;
 const s=clamp(t-Math.max(c.t,b.t0),0,3),pos=cam.position.clone(),tg=LASTTG.clone(),aerial=pos.y-tg.y>10;
 let v=c.v;if(aerial&&(v===2||v===5))v=1;
 let p=pos,look=tg,roll=0,fov=55;
 const push=.02*s; // empuje lento dentro de la toma
 if(v===1){p=pos.clone().lerp(tg,.42+push);fov=46}
 else if(v===2||v===5){p=pos.clone().lerp(tg,.32+push);p.y=Math.max(FLOOR(b)+.32,Math.min(p.y*.45,tg.y-.85));look=tg.clone().add(V(0,.3,0));fov=64;if(v===5)roll=(hsh(bi,7)<.5?-1:1)*.13}
 else if(v===3){p=pos.clone().lerp(tg,.18+push);roll=(hsh(bi,9)<.5?-1:1)*.16;fov=52}
 else if(v===4){p=pos.clone().lerp(tg,.6+push);fov=74;roll=(hsh(bi,11)<.5?-1:1)*.05}
 else{p=pos.clone().lerp(tg,push*.5)}
 cam.position.copy(p);cam.lookAt(look);if(roll)cam.rotateZ(roll);cam.fov=fov;cam.updateProjectionMatrix()});

// ---- Subtítulo de una sola palabra, grande y con golpe de entrada ----
subEl.style.cssText+=';bottom:auto;top:80%;transform:translate(-50%,-50%);font:800 112px/1 MX,sans-serif;-webkit-text-stroke:16px #000;width:1800px';
let curWord='';
subtitles=function(t,b){if(!b||t<b.t0-.05||t>b.t1+.3){subEl.innerHTML='';curWord='';return}
 const ws=b.words;let i=-1;for(let k=0;k<ws.length;k++)if(t>=ws[k].s-.03)i=k;
 if(i<0||t>ws[i].e+.45&&!(ws[i+1]&&t>=ws[i+1].s)){subEl.innerHTML='';curWord='';return}
 const key=b.t0+':'+i;
 if(key!==curWord){curWord=key;subEl.innerHTML='';
  if(b.who!=='NARRADOR'){const tg=document.createElement('div');tg.className='who';tg.textContent=b.who;tg.style.cssText='font-size:34px;margin-bottom:14px';subEl.append(tg)}
  const sp=document.createElement('div');sp.textContent=ws[i].w.replace(/[,.;:…]+$/,'');sp.className='w';subEl.append(sp)}
 const k=clamp((t-ws[i].s+.03)/.09,0,1),sp=subEl.querySelector('.w');if(sp)sp.style.transform=`scale(${lerp(1.28,1,k)})`};
