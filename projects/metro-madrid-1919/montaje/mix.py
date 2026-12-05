import json,os,subprocess,sys
# Rutas relativas al propio script: se puede ejecutar desde cualquier carpeta.
os.chdir(os.path.dirname(os.path.abspath(__file__)))
V='../voces/';M='../musica/'
t=json.load(open('timeline.json'));END=float(sys.argv[1])
bs=[b for b in t['beats'] if b['t0']<END]
ins=[];fl=[]
for i,b in enumerate(bs):
    f=b['file'] if b['file'].endswith('.mp3') else b['file']+'.mp3'
    ins+=['-i',V+f]
    d=min(b['t1'],END)-b['t0']
    fl.append(f"[{i}:a]atrim={b['a']:.3f}:{b['a']+d+0.05:.3f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,adelay={int(b['t0']*1000)}|{int(b['t0']*1000)}[v{i}]")
n=len(bs)
ins+=['-i',M+'01-persecucion.mp3','-i',M+'02-ciudad.mp3']
fl.append(''.join(f'[v{i}]' for i in range(n))+f"amix=inputs={n}:normalize=0:dropout_transition=0,apad,atrim=0:{END},asplit[voz][sc]")
fl.append(f"[{n}:a]atrim=0:29.6,aresample=48000,aformat=channel_layouts=stereo,afade=t=out:st=28.1:d=1.5[m1]")
fl.append(f"[{n+1}:a]atrim=0:{END-28.1+1},aresample=48000,aformat=channel_layouts=stereo,afade=t=in:st=0:d=1.5,adelay=28100|28100[m2]")
fl.append(f"[m1][m2]amix=inputs=2:normalize=0,atrim=0:{END},volume=0.55,afade=t=out:st={END-1.2}:d=1.2[mus]")
fl.append("[mus][sc]sidechaincompress=threshold=0.03:ratio=8:attack=30:release=400[duck]")
fl.append("[voz][duck]amix=inputs=2:normalize=0,alimiter=limit=0.95[out]")
cmd=['ffmpeg','-loglevel','error','-y',*ins,'-filter_complex',';'.join(fl),'-map','[out]','-c:a','pcm_s16le','min1.wav']
r=subprocess.run(cmd,capture_output=True,text=True);print(r.returncode,r.stderr[-800:])
