cd "$(dirname "$0")" && python3 - <<'PY'
w=open('world.js').read();d=open('director.js').read();tl=open('timeline.json').read()
h=open('montaje.html').read()
# Las texturas de texto se dibujan al cargar: hay que esperar a las fuentes incrustadas.
LOAD="(async()=>{await Promise.all(['64px MX','400 40px Georgia','700 40px Georgia','italic 700 40px Georgia','900 40px Archivo'].map(f=>document.fonts.load(f)));\n"
END="})().catch(e=>{window.__err=String(e&&e.stack||e);console.error(e)});";head=h[:h.index('<script>window.TL=')]
open('montaje.html','w').write(head+'<script>window.TL='+tl+';</script>\n<script>\n'+LOAD+w+'\n'+d+'\n'+open('scenes.js').read()+'\n'+END+'\n</script></body></html>')
PY
