cd "$(dirname "$0")" && python3 - <<'PY'
w=open('world.js').read();d=open('director.js').read();tl=open('timeline.json').read()
h=open('montaje.html').read()
# Las texturas de texto se dibujan al cargar: hay que esperar a las fuentes incrustadas.
import base64,glob,os
PH={os.path.basename(f)[:-4]:'data:image/jpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob('texturas/*.jpg'))}
import json as _j
LOAD="window.PHOTOSRC="+_j.dumps(PH)+";\n(async()=>{await Promise.all(['64px MX','400 40px Georgia','700 40px Georgia','italic 700 40px Georgia','900 40px Archivo'].map(f=>document.fonts.load(f)));\n"
END="})().catch(e=>{window.__err=String(e&&e.stack||e);console.error(e)});";head=h[:h.index('<script>window.TL=')]
# remaster.js va dentro del bloque del mundo, justo antes de marcar la página como lista
SC=open('scenes.js').read();K='window.READY=true;';assert SC.count(K)==1
SC=SC.replace(K,open('remaster.js').read()+'\n'+K)
open('montaje.html','w').write(head+'<script>window.TL='+tl+';</script>\n<script>\n'+LOAD+open('prelude.js').read()+'\n'+w+'\n'+d+'\n'+SC+'\n'+END+'\n</script></body></html>')
PY
