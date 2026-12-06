#!/usr/bin/env python3
"""Monta el Short «Frases con aura #2 — Pain» de VANTYX (fórmula Rick's Clips).

Uso: python3 montar.py   (desde cualquier carpeta)
Entradas: clips/cNN.mp4 (Higgsfield, 720x1280), planos/pNN.png (fijos y la hoja de expresiones p00),
          audio/voz.mp3 (español + las 3 frases en japonés del vídeo original), audio/words.json
Salida:   salida/vantyx-pain.mp4 (1080x1920, 30 fps)
"""
import json, os, subprocess

os.chdir(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1080, 1920, 30
os.makedirs("salida", exist_ok=True)
os.makedirs("tmp", exist_ok=True)

# Fuentes de imagen:
#   ("c", n, desde)  clip animado clips/cNN.mp4 desde el segundo «desde»
#   ("p", n)         plano fijo planos/pNN.png con acercamiento lento (y temblor si «temblor»)
#   ("e", celda)     reacción: una cara de la hoja de expresiones p00 (celda 0-7) con golpe de zoom
# Expresiones p00 (2 columnas x 4 filas): 0 furia, 1 pánico, 2 aura, 3 risa, 4 juicio, 5 asombro, 6 susurro, 7 sonrisa triste
SEG = [
    (0.00, 1.60, ("c", 1, 0.0)),    # 🇯🇵 Itami wo kanjiro
    (1.60, 3.40, ("c", 2, 0.0)),    # Este tío borró una aldea
    (3.40, 4.45, ("c", 9, 0.4)),    # entera…
    (4.45, 6.30, ("c", 2, 2.6)),    # y ni siquiera estaba allí
    (6.30, 7.20, ("c", 1, 2.4)),    # Es Pain
    (7.20, 8.65, ("e", 2)),         # de Naruto (cara de aura)
    (8.65, 10.50, ("c", 3, 0.0)),   # De pequeño yo quería ser él
    (10.50, 12.40, ("c", 4, 0.0)),  # Llega a la Aldea de la Hoja buscando a
    (12.40, 15.30, ("c", 5, 0.0)),  # Naruto… que está entrenando con sapos
    (15.30, 17.50, ("c", 4, 2.8)),  # Pregunta: ¿dónde está?
    (17.50, 18.80, ("c", 6, 0.5)),  # Nadie habla
    (18.80, 19.90, ("e", 0)),       # Error. (furia)
    (19.90, 21.90, ("p", 7, True)), # 🇯🇵 Sekai ni itami wo
    (21.90, 23.60, ("c", 8, 0.0)),  # 🇯🇵 Shinra Tensei
    (23.60, 25.30, ("c", 9, 0.0)),  # (onda) Un empuje
    (25.30, 27.80, ("c", 9, 1.6)),  # Casas, árboles, el puesto de ramen
    (27.80, 28.90, ("c", 10, 3.9)), # todo vuela (el gato grita)
    (28.90, 31.95, ("c", 11, 0.0)), # Donde había una aldea, ahora hay un cráter
    (31.95, 34.20, ("p", 12, False)),# Pero lo más loco viene ahora
    (34.20, 36.40, ("c", 13, 0.0)), # Ese Pain no estaba vivo
    (36.40, 39.40, ("c", 14, 0.0)), # Era un cuerpo manejado desde lejos por Nagato
    (39.40, 42.10, ("c", 15, 0.0)), # Seis cuerpos. Un solo jugador.
    (42.10, 43.00, ("e", 4)),       # ¿Su plan? (juicio)
    (43.00, 46.10, ("p", 16, False)),# Que el mundo sintiera dolor para entender la paz
    (46.10, 48.80, ("c", 17, 1.6)), # Naruto vuelve, le gana… (choque y salida despedido en «gana»)
    (48.80, 50.60, ("p", 18, False)),# y luego hace lo raro: hablar con él
    (50.60, 53.90, ("c", 19, 0.0)), # Y Nagato devuelve la vida… cayeron
    (53.90, 55.60, ("c", 20, 0.0)), # Aunque le cueste la suya
    (55.60, 60.30, ("c", 21, 0.0)), # Dime tú: ¿Pain tenía razón… o solo borró una aldea entera?
]
END = SEG[-1][1]

# Carteles: (inicio, fin, texto grande, texto pequeño, y). Los de japonés van bajos para no tapar caras.
CARTELES = [
    (0.00, 1.70, "ITAMI WO KANJIRO", "Siente el dolor", 1130),
    (19.90, 21.90, "SEKAI NI ITAMI WO", "Que el mundo conozca el dolor", 1130),
    (21.90, 23.70, "SHINRA TENSEI", "", 1150),
    (36.40, 39.40, "CONTROLADO A DISTANCIA", "", 600),
    (39.40, 42.10, "6 CUERPOS\\N1 SOLO JUGADOR", "", 480),
    (55.60, END, "¿PAIN TENÍA RAZÓN?", "", 1150),
]
# Clips que no llevan la segunda toma más cerrada (cortaría la cabeza de Vantyx).
SIN_ZOOM = {21}
# Golpes (s): estallido del Shinra Tensei, «un empuje», la teja del cráter, el choque final y «le gana».
IMPACTS = [23.55, 24.50, 31.30, 46.70, 47.40]


def run(cmd):
    subprocess.run(cmd, check=True)


# 1. Cada segmento a 1080x1920. Tramos de más de 2,4 s se parten en dos tomas (la segunda más cerrada),
#    para que haya un corte cada 1-2 s.
parts = []
for i, (a, b, src) in enumerate(SEG):
    dur = b - a
    halves = [(0, dur)] if dur <= 2.4 else [(0, dur / 2), (dur / 2, dur)]
    for k, (h0, h1) in enumerate(halves):
        d = h1 - h0
        out = f"tmp/s{i:02d}_{k}.mp4"
        frames = int(round(d * FPS)) + 2
        tipo = src[0]
        if tipo == "c":
            zoom = "" if k == 0 or src[1] in SIN_ZOOM else f",scale={int(W*1.15)}:{int(H*1.15)},crop={W}:{H}"
            vf = f"scale={W}:{H}:flags=lanczos,setsar=1,fps={FPS}{zoom},tpad=stop_mode=clone:stop_duration=5"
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
words = json.load(open("audio/words.json"))["words"]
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
    f"Dialogue: 0,{ts(0)},{ts(END)},B,,0,0,0,,{{\\pos({W//2},262)\\3c&H1E18CE&}}FRASES CON AURA #2",
]
# Palabras clave en amarillo.
NOMBRES = {"pain", "naruto", "nagato", "hoja"}
CLAVE = {"pain", "naruto", "nagato", "cráter", "error", "seis", "jugador", "aldea", "vida", "razón"}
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
    # «Pain Naruto» (Gemini): adelantada 0,95 s para que la caída grande coincida con el estallido del
    # Shinra Tensei (23,55 s), el golpe con el choque final (~45-46 s) y la parte cálida con la resurrección (~51 s).
    inputs += ["-ss", "0.95", "-i", MUSICA]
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
     "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "salida/vantyx-pain.mp4"])
print("ok", END, "s,", len(parts), "tomas")
