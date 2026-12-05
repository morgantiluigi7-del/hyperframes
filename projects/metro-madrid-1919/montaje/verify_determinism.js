// Prueba de determinismo: renderiza los mismos fotogramas desde dos puntos de arranque
// distintos (un proceso que viene renderizando desde antes y otro que arranca en frío)
// y compara los píxeles. Uso: node verify_determinism.js <t_corte> [segundos_previos]
const {chromium}=require('playwright');const crypto=require('crypto');
async function run(from,to){const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1920,height:1080}});await p.goto('file://'+__dirname+'/montaje.html');
 await p.waitForFunction(()=>window.READY||window.__err,{timeout:120000});const out={};
 for(let f=Math.round(from*30);f<Math.round(to*30);f++){await p.evaluate(x=>window.renderAt(x),f/30);out[f]=crypto.createHash('md5').update(await p.screenshot({type:'png'})).digest('hex')}
 await b.close();return out}
(async()=>{const cut=+process.argv[2],pre=+(process.argv[3]||5),win=1;
 const [warm,cold]=await Promise.all([run(cut-pre,cut+win),run(cut,cut+win)]);
 let same=0,diff=[];for(const f in cold){if(cold[f]===warm[f])same++;else diff.push(f)}
 console.log(`corte ${cut}s: ${same}/${Object.keys(cold).length} fotogramas idénticos`+(diff.length?' DIFERENTES: '+diff.join(','):''));process.exit(diff.length?1:0)})();
