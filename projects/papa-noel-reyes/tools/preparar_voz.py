"""Acorta pausas largas (> 0.15 s -> 0.10 s), recorta inicio y final (<= 0.05 s tras la última palabra),
aplica atempo 1.1 (tope de la receta) y recalcula los tiempos de cada palabra -> audio/voz.wav + audio/words.json"""
import json, re, subprocess, sys
A = 'audio/'; TEMPO = 1.1; KEEP = 0.10
sil = [(float(a), float(b)) for a, b in re.findall(r'silence_start: ([\d.]+)\n.*?silence_end: ([\d.]+)',
       subprocess.run(['ffmpeg','-hide_banner','-i',A+'voz_original.mp3','-af','silencedetect=noise=-35dB:d=0.15','-f','null','-'],capture_output=True,text=True).stderr, re.S)]
W, dentro = [], False
for w in json.load(open(A+'words_raw.json'))['words']:
    if w['type'] != 'word': continue
    if w['text'].startswith('['): dentro = True
    if not dentro: W.append(w)
    if w['text'].endswith(']'): dentro = False
t0 = max(0.0, W[0]['start'] - 0.03); t1 = W[-1]['end'] + 0.05
cuts = []  # tramos a quitar
for a, b in sil:
    a2, b2 = max(a, t0), min(b, t1)
    if b2 - a2 > KEEP + 0.01: cuts.append((a2 + KEEP / 2, b2 - KEEP / 2))
keep, cur = [], t0
for a, b in cuts: keep.append((cur, a)); cur = b
keep.append((cur, t1))
def mapa(t):
    acc = 0.0
    for a, b in keep:
        if t <= b: return (acc + max(0.0, t - a)) / TEMPO
        acc += b - a
    return acc / TEMPO
f = ''.join(f'[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS[s{i}];' for i, (a, b) in enumerate(keep))
f += ''.join(f'[s{i}]' for i in range(len(keep))) + f'concat=n={len(keep)}:v=0:a=1,atempo={TEMPO}[o]'
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',A+'voz_original.mp3','-filter_complex',f,'-map','[o]','-ar','48000','-ac','2',A+'voz.wav'],check=True)
out = [{'text': re.sub(r'[.,:;]$', '', w['text']), 'raw': w['text'], 'start': round(mapa(w['start']), 3), 'end': round(mapa(w['end']), 3)} for w in W]
json.dump({'duracion': round(mapa(t1), 3), 'palabras': out}, open(A+'words.json','w'), ensure_ascii=False, indent=0)
print('palabras', len(out), 'duracion', round(mapa(t1),3), 'pausas recortadas', len(cuts))
