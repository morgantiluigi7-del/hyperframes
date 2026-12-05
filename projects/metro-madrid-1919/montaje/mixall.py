import json,os,subprocess
# Rutas relativas al propio script: se puede ejecutar desde cualquier carpeta.
os.chdir(os.path.dirname(os.path.abspath(__file__)))
V='../voces/';M='../musica/'
t=json.load(open('timeline.json'));END=478.0
bs=t['beats'];ins=[];fl=[]
for i,b in enumerate(bs):
    f=b['file'] if b['file'].endswith('.mp3') else b['file']+'.mp3'
    ins+=['-i',V+f];d=b['t1']-b['t0'];ms=int(b['t0']*1000)
    fl.append(f"[{i}:a]atrim={b['a']:.3f}:{b['a']+d+0.05:.3f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{i}]")
n=len(bs)
fl.append(''.join(f'[v{i}]' for i in range(n))+f"amix=inputs={n}:normalize=0:dropout_transition=0,apad,atrim=0:{END},asplit[voz][sc]")
segs=[('01-persecucion',0,28.6),('02-ciudad',28.1,98.9),('03-dinero-rey',98.4,155.2),('04-bajo-tierra',154.7,234.5),('05-viaje-rey',234.0,310.3),('06-primer-viaje',309.8,415.3),('07-estacion-fantasma',414.8,456.6),('08-cierre',456.1,END)]
labs=[]
for k,(fn,a,e) in enumerate(segs):
    j=n+k;ins+=['-i',M+fn+'.mp3'];L=e-a+1.0
    fi='' if k==0 else 'afade=t=in:st=0:d=1.5,'
    fo=f'afade=t=out:st={L-1.5:.2f}:d=1.5,' if k<len(segs)-1 else f'afade=t=out:st={L-4:.2f}:d=3,'
    fl.append(f"[{j}:a]atrim=0:{L:.2f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,{fi}{fo}adelay={int(a*1000)}|{int(a*1000)}[m{k}]");labs.append(f'[m{k}]')
fl.append(''.join(labs)+f"amix=inputs={len(labs)}:normalize=0,atrim=0:{END},volume=0.55[mus]")
fl.append("[mus][sc]sidechaincompress=threshold=0.03:ratio=8:attack=30:release=400[duck]")
fl.append("[voz][duck]amix=inputs=2:normalize=0,alimiter=limit=0.95[out]")
r=subprocess.run(['ffmpeg','-loglevel','error','-y',*ins,'-filter_complex',';'.join(fl),'-map','[out]','-c:a','pcm_s16le','../salida/audio.wav'],capture_output=True,text=True);print(r.returncode,r.stderr[-600:])
