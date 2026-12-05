cd "$(dirname "$0")" && python3 - <<'PY'
w=open('world.js').read();d=open('director.js').read();tl=open('timeline.json').read()
h=open('montaje.html').read();head=h[:h.index('<script>window.TL=')]
open('montaje.html','w').write(head+'<script>window.TL='+tl+';</script>\n<script>\n'+w+'\n'+d+'\n'+open('scenes.js').read()+'\n</script></body></html>')
PY
