#!/usr/bin/env python3
"""Motor de montaje único de Testigo del Pasado (receta fija, 7-dic-2026).

Todos los Shorts se montan con ESTE archivo; lo único que cambia entre vídeos es el plan.json
del proyecto. Así cada vídeo sale con el mismo acabado y no se reescribe código por vídeo.

Uso:   python3 kit/receta/montar.py projects/<proyecto>
Lee:   <proyecto>/plan.json, clips/cNN.mp4, planos/pNN.png, audio/voz.mp3, audio/words.json,
       audio/musica.* (opcional), fonts/Montserrat-ExtraBold.ttf
Sale:  <proyecto>/<plan.salida> a 1080x1920, 30 fps, -14 LUFS aprox.

plan.json (ver kit/receta/plan_plantilla.json):
  planos: lista de cortes EXPLÍCITOS, uno por frase/idea. Cada corte:
    desde, hasta   segundos en la voz
    fuente         "c03" o cualquier clips/<fuente>.mp4 (p. ej. gráfico "g01"); si no hay clip, la imagen planos/p03.png
    inicio         segundo del clip desde el que se usa (para sacar 2-3 encuadres de un clip)
    encuadre       1.0 normal · 1.2 cerrado · 1.4 muy cerrado (centrado en «foco_y», 0-1)
    entrada        "corte" seco · "barrido" lateral con desenfoque · "golpe" de zoom · "temblor"
    continuo       true solo para un movimiento de cámara que debe verse entero (dron inicial), hasta 5 s
    texto          la frase (solo documentación)
  grado: "rick" para el color medido de Rick's Clips (más luz, sombras violeta); sin él, color original.
  sonidos: efectos fijos [segundo, "audio/sfx/x.mp3", volumen, duración_máx (opcional)].
  whoosh: {"archivo": "audio/sfx/whoosh.mp3", "volumen": 0.5}: suena solo en cada corte con
    «barrido» (0,12 s antes del corte) y en los cortes que lleven "sfx_whoosh": true.
  Regla: nunca dos cortes seguidos con la misma fuente Y el mismo encuadre; «golpe» como mucho
  3 veces por vídeo; «barrido» solo en el bloque de exploración.
"""
import json, os, subprocess, sys

W, H, FPS = 1080, 1920, 30
PROY = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
os.chdir(PROY)
plan = json.load(open("plan.json"))
os.makedirs("tmp", exist_ok=True)
os.makedirs(os.path.dirname(plan["salida"]) or ".", exist_ok=True)
CORTES = plan["planos"]
END = CORTES[-1]["hasta"]
IMPACTS = plan.get("impactos", [])


def run(cmd):
    subprocess.run(cmd, check=True)


def comprobar():
    """Para antes de gastar tiempo si el plan rompe la receta."""
    errores = []
    for i, c in enumerate(CORTES):
        if i and abs(c["desde"] - CORTES[i - 1]["hasta"]) > 0.01:
            errores.append(f"corte {i}: hueco o solape con el anterior")
        if i and c["fuente"] == CORTES[i - 1]["fuente"] and c.get("encuadre", 1.0) == CORTES[i - 1].get("encuadre", 1.0):
            errores.append(f"corte {i}: mismo plano y encuadre que el anterior ({c['fuente']})")
        maximo = 5.0 if c.get("continuo") else 3.2
        if c["hasta"] - c["desde"] > maximo:
            errores.append(f"corte {i}: dura {c['hasta'] - c['desde']:.1f} s (máximo {maximo}; 5 s solo con «continuo»)")
    if sum(c.get("entrada") == "golpe" for c in CORTES) > 3:
        errores.append("más de 3 golpes de zoom: queda repetitivo")
    if errores:
        sys.exit("El plan no cumple la receta:\n- " + "\n- ".join(errores))


comprobar()

# 1. Cada corte a 1080x1920 con su entrada.
parts = []
for i, c in enumerate(CORTES):
    d = c["hasta"] - c["desde"]
    out = f"tmp/r{i:02d}.mp4"
    enc = float(c.get("encuadre", 1.0))
    fy = float(c.get("foco_y", 0.45))
    entrada = c.get("entrada", "corte")
    z = max(enc, 1.16) if entrada == "barrido" else enc
    zexpr = f"({z}+0.12*max(0\\,1-t/0.2))" if entrada == "golpe" else f"{z}"
    x = f"(iw-{W})/2"
    y = f"min(max(ih*{fy}-{H}/2\\,0)\\,ih-{H})"
    if entrada == "barrido":
        x += f"+(iw-{W})/2*max(0\\,1-t/0.2)"
    if entrada == "temblor" or any(c["desde"] <= t < c["hasta"] for t in IMPACTS):
        t0 = next((t - c["desde"] for t in IMPACTS if c["desde"] <= t < c["hasta"]), 0.0)
        # temblor medido en Rick's Clips: cambia de lado cada fotograma y se apaga en 6-8 fotogramas
        sh = f"+7*cos(t*{FPS}*PI)*max(0\\,1-abs(t-{t0:.3f})/0.26)"
        if z < 1.04:
            z, zexpr = 1.04, ("(1.04+0.12*max(0\\,1-t/0.2))" if entrada == "golpe" else "1.04")
        x += sh
        y += sh
    vf = (f"scale={W}:{H}:flags=lanczos,setsar=1,fps={FPS},tpad=stop_mode=clone:stop_duration=5,"
          f"scale=w='trunc({W}*{zexpr}/2)*2':h='trunc({H}*{zexpr}/2)*2':eval=frame:flags=bicubic,"
          f"crop={W}:{H}:x='{x}':y='{y}'")
    if entrada == "barrido":
        vf += ",gblur=sigma=28:sigmaV=0.01:enable='lt(t,0.17)'"
    f = c["fuente"]
    if os.path.exists(f"clips/{f}.mp4"):
        src = ["-ss", f"{c.get('inicio', 0.0):.3f}", "-i", f"clips/{f}.mp4"]
    else:
        img = f"planos/p{f[1:]}.png"
        src = ["-loop", "1", "-i", img]
        vf = vf.replace("tpad=stop_mode=clone:stop_duration=5,", "")
        vf = vf.replace(f"scale={W}:{H}:flags=lanczos", f"scale={W}:{H}:flags=lanczos,zoompan=z='1+0.0008*on':d=1:s={W}x{H}:fps={FPS}", 1)
    run(["ffmpeg", "-v", "error", "-y", *src, "-t", f"{d:.3f}", "-vf", vf, "-an", "-c:v", "libx264",
         "-crf", "16", "-preset", "fast", "-pix_fmt", "yuv420p", out])
    parts.append(out)

with open("tmp/lista.txt", "w") as fh:
    fh.writelines(f"file '{os.path.abspath(p)}'\n" for p in parts)
run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "tmp/lista.txt", "-c", "copy", "tmp/video.mp4"])

# 2. Subtítulos: una palabra cada vez, claves en amarillo, carteles de cifras e insignia de la serie.
words = json.load(open("audio/words.json"))
if isinstance(words, dict):
    words = words["words"]


def ts(t):
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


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
]
if plan.get("insignia"):
    ass.append(f"Dialogue: 0,{ts(0)},{ts(END)},B,,0,0,0,,{{\\pos({W//2},262)\\3c&H1E18CE&}}{plan['insignia']}")
NOMBRES = {n.lower() for n in plan.get("nombres", [])}
CLAVE = {n.lower() for n in plan.get("clave", [])}
for i, w in enumerate(words):
    if w["text"].startswith("["):
        continue
    s = w["start"]
    e = min(words[i + 1]["start"] if i + 1 < len(words) else w["end"] + 0.5, w["end"] + 0.45)
    base = w["text"].strip("¿?¡!.,:;…").lower()
    txt = w["text"] if base in NOMBRES else w["text"].lower()
    st = "K" if base in CLAVE else "W"
    ass.append(f"Dialogue: 1,{ts(s)},{ts(e)},{st},,0,0,0,,{{\\pos({W//2},{int(H*0.70)})\\fscx118\\fscy118\\t(0,90,\\fscx100\\fscy100)}}{txt}")
for a, b, big, small, y in plan.get("carteles", []):
    ass.append(f"Dialogue: 2,{ts(a)},{ts(b)},J,,0,0,0,,{{\\pos({W//2},{y})\\fscx135\\fscy135\\t(0,120,\\fscx100\\fscy100)}}{big}")
    if small:
        ass.append(f"Dialogue: 2,{ts(a)},{ts(b)},S,,0,0,0,,{{\\pos({W//2},{y+125})}}{small}")
open("tmp/subs.ass", "w").write("\n".join(ass) + "\n")

# 3. Audio: voz + golpe sintetizado en los impactos + música con ducking bajo la voz.
run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i",
     "sine=f=55:d=0.5,volume=3,afade=t=out:st=0.02:d=0.48[a];anoisesrc=d=0.25:c=brown:a=0.8,afade=t=out:d=0.25[b];[a][b]amix=2",
     "tmp/golpe.wav"])
mus = plan.get("musica") or {}
MUSICA = mus.get("archivo") if mus.get("archivo") and os.path.exists(mus["archivo"]) else None
inputs = ["-i", "audio/voz.mp3", "-i", "tmp/golpe.wav"]
if MUSICA:
    inputs += ["-ss", str(mus.get("desde", 0)), "-i", MUSICA]
fx, n = [], 1
if IMPACTS:
    fx.append(f"[2]asplit={len(IMPACTS)}" + "".join(f"[gs{j}]" for j in range(len(IMPACTS))))
    for j, t in enumerate(IMPACTS):
        fx.append(f"[gs{j}]adelay={int(t*1000)}|{int(t*1000)},volume=0.9[g{j}]")
    n += len(IMPACTS)
else:
    fx.append("[2]anullsink")
fx.append("[1]aresample=48000,asplit=2[v][vkey]")
mezcla = "[v]" + "".join(f"[g{j}]" for j in range(len(IMPACTS)))
if MUSICA:
    fx.append(f"[3]aresample=48000,atrim=0:{END},volume={mus.get('volumen', 0.22)},afade=t=in:d=0.4,afade=t=out:st={END-1.2}:d=1.2[mus]")
    fx.append("[mus][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[mduck]")
    mezcla += "[mduck]"
    n += 1
else:
    fx.append("[vkey]anullsink")
# Efectos de sonido: los del plan + whoosh automático en cada barrido.
SFX = [list(x) for x in plan.get("sonidos", [])]
wh = plan.get("whoosh") or {}
if wh.get("archivo"):
    for c in CORTES:
        if c.get("entrada") == "barrido" or c.get("sfx_whoosh"):
            SFX.append([max(0.0, c["desde"] - 0.12), wh["archivo"], wh.get("volumen", 0.5), 1.2])
k = 2 + (1 if MUSICA else 0)
for j, efecto in enumerate(SFX):
    t, archivo, vol = efecto[0], efecto[1], efecto[2]
    dur = min(efecto[3] if len(efecto) > 3 else 6.0, END - t)
    if not os.path.exists(archivo) or dur <= 0.05:
        sys.exit(f"efecto de sonido que falta o fuera del vídeo: {archivo} en {t}")
    k += 1
    inputs += ["-i", archivo]
    ms = int(t * 1000)
    fx.append(f"[{k}]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{dur:.3f},"
              f"afade=t=out:st={max(0, dur-0.4):.3f}:d=0.4,volume={vol},adelay={ms}|{ms}[s{j}]")
    mezcla += f"[s{j}]"
    n += 1
fc = ";".join(fx) + (f";{mezcla}amix=inputs={n}:normalize=0:duration=first,apad,atrim=0:{END},"
                     "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,volume=4.6dB,alimiter=limit=0.84:level=false[aout]")

# Grado de color opcional ("grado": "rick"): sube los medios (luz mediana 0,31 -> 0,43) y enfría las
# sombras de marrón a violeta, como los vídeos medidos de Rick's Clips. Va antes de los subtítulos.
GRADOS = {"rick": "curves=all='0/0 0.25/0.35 0.5/0.62 0.8/0.87 1/1',"
                  "colorbalance=rs=-0.18:gs=-0.06:bs=0.28:rm=-0.04:bm=0.05,eq=saturation=0.92,"}
GRADO = GRADOS.get(plan.get("grado", ""), "")
run(["ffmpeg", "-v", "error", "-y", "-i", "tmp/video.mp4", *inputs, "-filter_complex",
     f"[0]{GRADO}subtitles=tmp/subs.ass:fontsdir=fonts,trim=0:{END},setpts=PTS-STARTPTS[vout];{fc}",
     "-map", "[vout]", "-map", "[aout]", "-t", f"{END}", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
     "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
     "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", plan["salida"]])
print("ok", END, "s,", len(parts), "cortes")
