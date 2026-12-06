#!/usr/bin/env python3
"""Monta el Short de Chamberí: clips animados + voz + subtítulo palabra a palabra + efectos.

Uso: python3 montar.py   (desde cualquier carpeta)
Entradas: clips/cNN.mp4 (720x1280, de Higgsfield), audio/voz.mp3, audio/words.json
Salida:   salida/short-chamberi.mp4 (1080x1920, 30 fps)
"""
import json, os, subprocess

os.chdir(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1080, 1920, 30
os.makedirs("salida", exist_ok=True)
os.makedirs("tmp", exist_ok=True)

# (inicio, fin, clip, desde, invertido) — inicio/fin en segundos de la voz; los cortes caen en palabras.
SEG = [
    (0.00, 4.40, 1, 0.0, False),   # En 1966 Madrid hizo algo rarísimo
    (4.40, 6.40, 12, 1.5, False),  # tapió una estación de metro
    (6.40, 7.95, 14, 3.4, False),  # con todo dentro
    (7.95, 9.60, 1, 0.0, True),    # pero rebobinemos (clip 1 al revés)
    (9.60, 11.30, 2, 0.0, False),  # 1919
    (11.30, 12.00, 3, 0.0, False), # el rey estrena… (antes del soplo de vapor)
    (12.00, 14.60, 3, 1.4, False), # …el primer metro (sin vapor: era eléctrico)
    (14.60, 17.45, 4, 0.0, False), # ocho estaciones… Chamberí
    (17.45, 21.85, 5, 0.0, False), # azulejos, cerámica, anuncios
    (21.85, 23.22, 16, 0.0, False),# todo perfecto
    (23.22, 26.90, 6, 0.4, False), # hasta que Madrid… llenarse
    (26.90, 29.30, 7, 0.0, False), # más gente, trenes más largos
    (29.30, 32.60, 8, 0.0, False), # de sesenta a noventa metros
    (32.60, 36.66, 9, 0.0, False), # todas se estiran… menos una
    (36.66, 41.66, 10, 0.0, False),# Chamberí está tan pegada… ¿solución?
    (41.66, 46.22, 11, 0.3, False),# ninguna. 22 de mayo de 1966, la cierran
    (46.22, 47.42, 1, 2.9, False), # tapian la entrada
    (47.42, 48.45, 12, 0.2, False),# y adiós
    (48.45, 53.25, 13, 0.0, False),# durante más de cuarenta años… sin parar
    (53.25, 57.95, 14, 0.0, False),# ahí abajo… a oscuras
    (57.95, 61.45, 15, 0.0, False),# en 2008 la despiertan… museo
    (61.45, 64.70, 16, 1.6, False),# hoy puedes verla casi como en 1919
    (64.70, 69.00, 17, 0.0, False),# eso sí… es lo normal
]
END = SEG[-1][1]


def run(cmd):
    subprocess.run(cmd, check=True)


# 1. Cada segmento a 1080x1920. Si dura más de 2,6 s se parte en dos tomas: la segunda con
#    acercamiento (1.14x), para que haya un corte cada 1-2 s como pide la biblia.
parts = []
for i, (a, b, c, ss, rev) in enumerate(SEG):
    dur = b - a
    src = f"clips/c{c:02d}.mp4"
    base = f"scale={W}:{H}:flags=lanczos,setsar=1,fps={FPS}"
    halves = [(0, dur)] if dur <= 2.6 else [(0, dur / 2), (dur / 2, dur)]
    for k, (h0, h1) in enumerate(halves):
        out = f"tmp/s{i:02d}_{k}.mp4"
        zoom = "" if k == 0 else f",scale={int(W*1.14)}:{int(H*1.14)},crop={W}:{H}"
        rv = ",reverse" if rev else ""
        # Ritmo lento-rápido del clip: si el tramo pedido pasa del final, se congela el último fotograma.
        vf = f"{base}{rv}{zoom},tpad=stop_mode=clone:stop_duration=5"
        run(["ffmpeg", "-v", "error", "-y", "-ss", f"{ss + h0:.3f}", "-i", src, "-t", f"{h1 - h0:.3f}",
             "-vf", vf, "-an", "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-pix_fmt", "yuv420p", out])
        parts.append((a + h0, out))

with open("tmp/lista.txt", "w") as f:
    for _, p in parts:
        f.write(f"file '{os.path.abspath(p)}'\n")
run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "tmp/lista.txt", "-c", "copy", "tmp/video.mp4"])

# 2. Subtítulos ASS: una palabra cada vez, minúsculas con puntuación, golpe de escala al entrar.
words = [w for w in json.load(open("audio/words.json"))["words"] if w["type"] == "word" and not w["text"].startswith("[")]
def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"
ass = [
    "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: W,Montserrat ExtraBold,124,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,9,4,5,60,60,0,1",
    "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
]
for i, w in enumerate(words):
    s = w["start"]
    e = words[i + 1]["start"] if i + 1 < len(words) else w["end"] + 0.5
    e = min(e, w["end"] + 0.45)
    txt = w["text"] if w["text"] == "XIII" else w["text"].lower()
    ass.append(f"Dialogue: 0,{ts(s)},{ts(e)},W,,0,0,0,,{{\\pos({W//2},{int(H*0.70)})\\fscx118\\fscy118\\t(0,90,\\fscx100\\fscy100)}}{txt}")
open("tmp/subs.ass", "w").write("\n".join(ass) + "\n")

# 3. Efecto de golpe sintetizado (sin licencias) para los impactos.
IMPACTS = [float(x) for x in json.load(open("impactos.json"))] if os.path.exists("impactos.json") else []
run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=f=55:d=0.5,volume=3,afade=t=out:st=0.02:d=0.48[a];anoisesrc=d=0.25:c=brown:a=0.8,afade=t=out:d=0.25[b];[a][b]amix=2", "tmp/golpe.wav"])
# Entradas del paso final: 0 = vídeo, 1 = voz, 2 = golpe, 3 = música (opcional).
# Sin «whoosh» en los cortes: a Luis no le gusta. Golpes solo en los impactos de impactos.json.
MUSICA = next((f"audio/{f}" for f in sorted(os.listdir("audio")) if f.startswith("musica.")), None)
inputs = ["-i", "audio/voz.mp3", "-i", "tmp/golpe.wav"]
if MUSICA:
    # «Domingo de verbena» (Gemini): adelantada 1,8 s, el chotis entra en «1919», el golpe fuerte cae
    # en el rebote contra la pared (38,3 s), la caja de música en los años a oscuras y la vuelta del tema en «2008».
    inputs += ["-ss", "1.8", "-i", MUSICA]
fx = []
if IMPACTS:
    fx.append(f"[2]asplit={len(IMPACTS)}" + "".join(f"[gs{j}]" for j in range(len(IMPACTS))))
for j, t in enumerate(IMPACTS):
    d = int(t * 1000)
    fx.append(f"[gs{j}]adelay={d}|{d},volume=0.9[g{j}]")
fx.append("[1]aresample=48000,asplit=2[v][vkey]")
mezcla = "[v]" + "".join(f"[g{j}]" for j in range(len(IMPACTS)))
n = 1 + len(IMPACTS)
if MUSICA:
    # La música baja sola cuando habla la voz (sidechain) y se funde al final.
    fx.append(f"[3]aresample=48000,atrim=0:{END},volume=0.22,afade=t=in:d=0.6,afade=t=out:st={END-1.2}:d=1.2[mus]")
    fx.append("[mus][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[mduck]")
    mezcla += "[mduck]"
    n += 1
else:
    fx.append("[vkey]anullsink")
fc = ";".join(fx) + f";{mezcla}amix=inputs={n}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,volume=1.5dB,alimiter=limit=0.84:level=false[aout]"

# 4. Final: vídeo + subtítulos + audio.
run(["ffmpeg", "-v", "error", "-y", "-i", "tmp/video.mp4", *inputs, "-filter_complex",
     f"[0]subtitles=tmp/subs.ass:fontsdir=fonts,trim=0:{END},setpts=PTS-STARTPTS[vout];{fc}",
     "-map", "[vout]", "-map", "[aout]", "-t", f"{END}", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
     "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
     "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "salida/short-chamberi.mp4"])
print("ok", END, "s,", len(parts), "tomas")
