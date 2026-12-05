const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:1920,height:1080}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+__dirname+'/montaje.html');await p.waitForFunction(()=>window.READY||window.__err,{timeout:60000}).catch(()=>{});
if(!(await p.evaluate(()=>window.READY))){console.log('NOT READY',errs);process.exit(1)}
const ts=process.argv.slice(2).map(Number);
for(const t of ts){// warm up by stepping from t-1
 for(let k=-10;k<=0;k++)await p.evaluate(x=>window.renderAt(x),t+k*0.1);
 const t0=Date.now();await p.screenshot({path:`st_${t}.jpg`,quality:80,type:'jpeg'});console.log(t,'shot ms',Date.now()-t0)}
console.log('ERR',errs.slice(0,5).join('\n'));await b.close()})();
