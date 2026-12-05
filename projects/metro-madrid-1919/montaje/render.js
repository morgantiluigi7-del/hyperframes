// Uso: node render.js <inicio_s> <fin_s> <carpeta>
// Renderiza los fotogramas [inicio, fin) a 30 fps. renderAt es determinista: cualquier
// tramo sale idéntico al mismo tramo de un render seguido desde 0, así que se puede
// repartir en varios procesos sin saltos en los cortes.
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [a,bnd,dir]=[+process.argv[2],+process.argv[3],process.argv[4]];fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:1920,height:1080}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+__dirname+'/montaje.html');await p.waitForFunction(()=>window.READY||window.__err,{timeout:120000});
const err=await p.evaluate(()=>window.__err);if(err){console.error('ERROR al cargar:',err);process.exit(1)}
for(let f=Math.round(a*30);f<Math.round(bnd*30);f++){await p.evaluate(x=>window.renderAt(x),f/30);await p.screenshot({path:`${dir}/f${String(f).padStart(5,'0')}.jpg`,quality:92,type:'jpeg'});}
console.log('done',a,bnd,errs.slice(0,3));await b.close();if(errs.length)process.exit(2)})();
