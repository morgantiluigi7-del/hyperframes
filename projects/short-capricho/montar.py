#!/usr/bin/env python3
"""Monta el Short «Madrid oculto · parte 2 — El búnker de El Capricho» de Testigo del Pasado.

Uso: python3 montar.py   (desde cualquier carpeta)
Entradas: clips/cNN.mp4 (Higgsfield, 720x1280), planos/pNN.png (fijos de reserva),
          audio/voz.mp3 (Enzo, acelerada x1,1), audio/words.json, audio/musica.* (opcional)
Salida:   salida/capricho-bunker.mp4 (1080x1920, 30 fps)
"""
import json, os, subprocess

os.chdir(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1080, 1920, 30
os.makedirs("salida", exist_ok=True)
os.makedirs("tmp", exist_ok=True)

# Fuentes: ("c", n, desde) clip clips/cNN.mp4 desde «desde» s; ("p", n, temblor) plano fijo con acercamiento.
# Si falta un clip se usa su plano fijo, para poder montar mientras se generan.
SEG = [
    (0.00, 4.90, ("c", 1, 0.0)),    # ¿Ves este jardín tan bonito? Debajo hay un búnker de guerra (bajada cenital)
    (4.90, 9.70, ("c", 2, 0.0)),    # Madrid oculto, parte dos. Después de Chamberí… bajamos todavía más
    (9.70, 14.65, ("c", 3, 0.0)),   # 1937. Guerra Civil. Madrid está cercada y la bombardean
    (14.65, 19.00, ("c", 4, 0.0)),  # El mando… sótanos de Hacienda. Demasiado expuesto
    (19.00, 22.85, ("c", 5, 0.0)),  # ¿Solución? Esconderse… debajo de un jardín
    (22.85, 29.40, ("c", 6, 0.0)),  # El Capricho: jardín romántico de la duquesa de Osuna… Palacio, lago y estatuas
    (29.40, 31.40, ("c", 7, 0.0)),  # Arriba, patos y paseos
    (31.40, 33.95, ("c", 8, 0.0)),  # Abajo… excavan a unos quince metros
    (33.95, 36.40, ("c", 9, 0.0)),  # Unos dos mil metros cuadrados de galerías
    (36.40, 37.60, ("c", 10, 0.0)), # Puertas estancas
    (37.60, 40.35, ("c", 11, 0.0)), # Depósitos de agua. Ventilación con bombas
    (40.35, 44.90, ("c", 12, 0.0)), # Sitio para unas doscientas personas… y aguanta bombas de hasta cien kilos
    (44.90, 47.20, ("c", 13, 0.0)), # Nombre en clave: Posición Jaca
    (47.20, 51.80, ("c", 14, 0.0)), # Desde aquí manda el general Miaja… y después el coronel Casado
    (51.80, 56.40, ("c", 15, 0.0)), # Cuando la guerra acaba… abandonado durante años
    (56.40, 61.55, ("c", 16, 0.0)), # Hasta que Madrid lo restaura… 2016… visitas guiadas. Gratis
    (61.55, 66.05, ("c", 17, 0.0)), # La próxima vez que pasees por un jardín bonito… mira bien dónde pisas
    (66.05, 69.60, ("c", 18, 0.0)), # ¿Qué sitio oculto de Madrid quieres en la parte tres? Te leo
]
END = SEG[-1][1]

# Carteles: (inicio, fin, texto grande, texto pequeño, y)
CARTELES = [
    (9.80, 12.60, "1937", "Guerra Civil · Madrid cercada", 520),
    (31.45, 33.95, "−15 METROS", "", 520),
    (33.95, 36.40, "2.000 m²", "de galerías", 520),
    (44.95, 47.20, "POSICIÓN JACA", "nombre en clave", 1150),
    (57.90, 61.55, "2016", "visitas guiadas gratis", 520),
]
# Tramos que no se parten en dos tomas (la bajada inicial debe verse entera).
SIN_CORTE = {1}
SIN_ZOOM = {13, 18}  # primeros planos: la toma más cerrada cortaría el sombrero
# Golpes (s): «bombardean», la puerta estanca, la bomba sobre el jardín.
IMPACTS = [13.85, 36.45, 42.60]


def run(cmd):
    subprocess.run(cmd, check=True)


# 1. Cada segmento a 1080x1920. Tramos de más de 2,4 s se parten en dos tomas (la segunda más cerrada),
#    para que haya un corte cada 1-2 s.
parts = []
for i, (a, b, src) in enumerate(SEG):
    dur = b - a
    halves = [(0, dur)] if dur <= 2.4 or src[1] in SIN_CORTE else [(0, dur / 2), (dur / 2, dur)]
    for k, (h0, h1) in enumerate(halves):
        d = h1 - h0
        out = f"tmp/s{i:02d}_{k}.mp4"
        frames = int(round(d * FPS)) + 2
        tipo = src[0]
        if tipo == "c" and not os.path.exists(f"clips/c{src[1]:02d}.mp4"):
            tipo, src = "p", ("p", src[1], False)
        if tipo == "c":
            # Cámara de cine en cada toma: golpe de zoom al entrar en el corte (1,14 → 1 en 0,2 s), empuje
            # lento continuo (+4 %) y, en la segunda toma, encuadre más cerrado. Temblor en los impactos.
            base = 1.0 if k == 0 or src[1] in SIN_ZOOM else 1.15
            t_abs = a + h0
            sacude = any(t_abs <= t < t_abs + d for t in IMPACTS)
            z = f"({base}+0.14*max(0\\,1-t/0.2)+0.04*t/{d:.3f})"
            dx = "+14*sin(t*47)*max(0\\,1-abs(t-{0:.3f})/0.5)".format(next((t - t_abs for t in IMPACTS if t_abs <= t < t_abs + d), 0)) if sacude else ""
            vf = (f"scale={W}:{H}:flags=lanczos,setsar=1,fps={FPS},tpad=stop_mode=clone:stop_duration=5,"
                  f"scale=w='trunc({W}*{z}/2)*2':h='trunc({H}*{z}/2)*2':eval=frame:flags=bicubic,"
                  f"crop={W}:{H}:x='(iw-{W})/2{dx}':y='(ih-{H})/2{dx}'")
            run(["ffmpeg", "-v", "error", "-y", "-ss", f"{src[2] + h0:.3f}", "-i", f"clips/c{src[1]:02d}.mp4",
                 "-t", f"{d:.3f}", "-vf", vf, "-an", "-c:v", "libx264", "-crf", "16", "-preset", "fast",
                 "-pix_fmt", "yuv420p", out])
        elif tipo == "p":
            # Acercamiento lento (Ken Burns); con temblor para las frases en japonés.
            z0 = 1.0 + 0.08 * k
            shake = "+8*sin(on*2.1)" if src[2] else ""
            vf = (f"scale={W*2}:{H*2}:flags=lanczos,zoompan=z='{z0}+0.0012*on':d={frames}:s={W}x{H}:fps={FPS}"
                  f":x='iw/2-(iw/zoom/2){shake}':y='ih/2-(ih/zoom/2){shake}',setsar=1")
            run(["ffmpeg", "-v", "error", "-y", "-loop", "1", "-i", f"planos/p{src[1]:02d}.png", "-t", f"{d:.3f}",
                 "-vf", vf, "-an", "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-pix_fmt", "yuv420p", out])
        else:
            # Reacción: recorta una cara de la hoja p00 y la pone grande sobre fondo azul noche, con golpe de zoom.
            c = src[1]
            cx, cy = (c % 2) * 376, (c // 2) * 336
            vf = (f"crop=376:336:{cx}:{cy},scale={W}:-2:flags=lanczos,"
                  f"pad={W}:{H}:0:(oh-ih)/2-120:color=0x0E1633,setsar=1,fps={FPS},"
                  f"zoompan=z='if(lt(on,4),1.25-0.0625*on,1+0.0015*(on-4))':d=1:s={W}x{H}:fps={FPS}")
            run(["ffmpeg", "-v", "error", "-y", "-loop", "1", "-i", "planos/p00.png", "-t", f"{d:.3f}",
                 "-vf", vf, "-an", "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-pix_fmt", "yuv420p", out])
        parts.append(out)

with open("tmp/lista.txt", "w") as f:
    for p in parts:
        f.write(f"file '{os.path.abspath(p)}'\n")
run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "tmp/lista.txt", "-c", "copy", "tmp/video.mp4"])

# 2. Subtítulos ASS: palabra a palabra con golpe de escala, carteles grandes y la insignia de la serie.
words = json.load(open("audio/words.json"))
def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"
ass = [
    "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: W,Montserrat ExtraBold,118,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,9,4,5,60,60,0,1",
    "Style: K,Montserrat ExtraBold,118,&H0000D7FF,&H0000D7FF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,9,4,5,60,60,0,1",
    "Style: J,Montserrat ExtraBold,136,&H00FFFFFF,&H00FFFFFF,&H00301B0E,&H96000000,0,0,0,0,100,100,2,0,1,10,6,5,80,80,0,1",
    "Style: S,Montserrat ExtraBold,54,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,0,0,1,5,3,5,80,80,0,1",
    "Style: B,Montserrat ExtraBold,40,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,3,0,3,14,0,8,60,60,0,1",
    "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    f"Dialogue: 0,{ts(0)},{ts(END)},B,,0,0,0,,{{\\pos({W//2},262)\\3c&H1E18CE&}}MADRID OCULTO · PARTE 2",
]
# Palabras clave en amarillo.
NOMBRES = {"madrid", "chamberí", "capricho", "osuna", "posición", "jaca", "miaja", "casado", "hacienda", "civil"}
CLAVE = {"búnker", "jardín", "guerra", "bombardean", "esconderse", "quince", "galerías", "estancas", "bombas", "jaca", "abandonado", "gratis", "pisas", "tres"}
for i, w in enumerate(words):
    s = w["start"]
    e = words[i + 1]["start"] if i + 1 < len(words) else w["end"] + 0.5
    e = min(e, w["end"] + 0.45)
    base = w["text"].strip("¿?¡!.,:…").lower()
    txt = w["text"] if base in NOMBRES else w["text"].lower()
    st = "K" if base in CLAVE else "W"
    ass.append(f"Dialogue: 1,{ts(s)},{ts(e)},{st},,0,0,0,,{{\\pos({W//2},{int(H*0.70)})\\fscx118\\fscy118\\t(0,90,\\fscx100\\fscy100)}}{txt}")
for a, b, big, small, y in CARTELES:
    ass.append(f"Dialogue: 2,{ts(a)},{ts(b)},J,,0,0,0,,{{\\pos({W//2},{y})\\fscx135\\fscy135\\t(0,120,\\fscx100\\fscy100)}}{big}")
    if small:
        ass.append(f"Dialogue: 2,{ts(a)},{ts(b)},S,,0,0,0,,{{\\pos({W//2},{y+125})}}{small}")
open("tmp/subs.ass", "w").write("\n".join(ass) + "\n")

# 3. Golpe sintetizado (sin licencias) en los impactos; música opcional (audio/musica.*) con ducking.
run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=f=55:d=0.5,volume=3,afade=t=out:st=0.02:d=0.48[a];anoisesrc=d=0.25:c=brown:a=0.8,afade=t=out:d=0.25[b];[a][b]amix=2", "tmp/golpe.wav"])
MUSICA = next((f"audio/{f}" for f in sorted(os.listdir("audio")) if f.startswith("musica.")), None)
inputs = ["-i", "audio/voz.mp3", "-i", "tmp/golpe.wav"]
if MUSICA:
    inputs += ["-ss", "0", "-i", MUSICA]
fx = [f"[2]asplit={len(IMPACTS)}" + "".join(f"[gs{j}]" for j in range(len(IMPACTS)))]
for j, t in enumerate(IMPACTS):
    d = int(t * 1000)
    fx.append(f"[gs{j}]adelay={d}|{d},volume=0.9[g{j}]")
fx.append("[1]aresample=48000,asplit=2[v][vkey]")
mezcla = "[v]" + "".join(f"[g{j}]" for j in range(len(IMPACTS)))
n = 1 + len(IMPACTS)
if MUSICA:
    fx.append(f"[3]aresample=48000,atrim=0:{END},volume=0.22,afade=t=in:d=0.4,afade=t=out:st={END-1.2}:d=1.2[mus]")
    fx.append("[mus][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[mduck]")
    mezcla += "[mduck]"
    n += 1
else:
    fx.append("[vkey]anullsink")
fc = ";".join(fx) + f";{mezcla}amix=inputs={n}:normalize=0:duration=first,apad,atrim=0:{END},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,volume=4.6dB,alimiter=limit=0.84:level=false[aout]"

# 4. Final: vídeo + subtítulos + audio.
run(["ffmpeg", "-v", "error", "-y", "-i", "tmp/video.mp4", *inputs, "-filter_complex",
     f"[0]subtitles=tmp/subs.ass:fontsdir=fonts,trim=0:{END},setpts=PTS-STARTPTS[vout];{fc}",
     "-map", "[vout]", "-map", "[aout]", "-t", f"{END}", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
     "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
     "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "salida/capricho-bunker.mp4"])
print("ok", END, "s,", len(parts), "tomas")
