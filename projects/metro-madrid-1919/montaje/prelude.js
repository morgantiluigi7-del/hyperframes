// ================= REMASTER · PRELUDE (se carga antes de world.js) =================
// 1) Materiales: el mundo se construyó con MeshToonMaterial (3 tonos planos). Para un fondo
//    más realista, estilo «personajes 2D sobre escenario casi fotográfico», se sirve
//    MeshStandardMaterial con la misma textura y color. Los personajes (sprites) no cambian.
// 2) Sin contornos negros en el decorado (NO_EDGES): el trazo queda solo en los personajes.
// 3) Texturas envejecidas: suciedad, manchas y ruido con semilla en las texturas opacas.
window.NO_EDGES=true;
(()=>{const T=THREE,Std=T.MeshStandardMaterial;
 T.MeshToonMaterial=function(p={}){const q={...p};delete q.gradientMap;return new Std({roughness:.86,metalness:0,...q})};
 let gs=7919;const gr=()=>(gs=gs*16807%2147483647)/2147483647;
 function grime(c){const w=c.width,h=c.height,x=c.getContext('2d');
  // manchas grandes y suaves
  for(let i=0;i<14;i++){const cx=gr()*w,cy=gr()*h,r=(.08+gr()*.25)*w,g=x.createRadialGradient(cx,cy,0,cx,cy,r),dk=gr()<.7;
   g.addColorStop(0,dk?'rgba(20,12,6,.16)':'rgba(255,240,210,.10)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}
  // churretes verticales
  for(let i=0;i<10;i++){const sx=gr()*w,len=(.2+gr()*.6)*h,g=x.createLinearGradient(0,0,0,len);g.addColorStop(0,'rgba(30,20,10,.12)');g.addColorStop(1,'rgba(30,20,10,0)');x.fillStyle=g;x.fillRect(sx,gr()*h*.3,1+gr()*3,len)}
  // ruido fino por píxel
  const d=x.getImageData(0,0,w,h),a=d.data;for(let i=0;i<a.length;i+=4){const n=(gr()-.5)*30;a[i]+=n;a[i+1]+=n;a[i+2]+=n*.9}x.putImageData(d,0,0)}
 const Base=T.CanvasTexture;
 T.CanvasTexture=function(c,...r){try{if(c&&c.width>=128&&c.width===c.height){const x=c.getContext('2d'),p=x.getImageData(0,0,1,1).data,q=x.getImageData(c.width-1,c.height-1,1,1).data;if(p[3]===255&&q[3]===255)grime(c)}}catch(e){}
  return new Base(c,...r)};
 T.CanvasTexture.prototype=Base.prototype;
})();

// 4) Texturas fotográficas CC0 (texturas/, incrustadas por build.sh como data: para no
//    «contaminar» el canvas). PHOTO.swap(tex,nombre,factor) cambia la imagen de una textura
//    procedimental por la foto; factor escala la repetición (fotos con piezas más grandes).
window.PHOTO={img:{},rf:new Map()};
await Promise.all(Object.entries(window.PHOTOSRC||{}).map(([k,src])=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>{PHOTO.img[k]=i;ok()};i.onerror=ko;i.src=src})));
PHOTO.canvas=k=>{const i=PHOTO.img[k];if(!i)return null;const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c};
PHOTO.swap=(t,k,rf=1)=>{const i=PHOTO.img[k];if(!i||!t)return t;t.image=i;t.needsUpdate=true;PHOTO.rf.set(t,rf);return t};
