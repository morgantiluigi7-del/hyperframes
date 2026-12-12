#!/usr/bin/env python3
"""Mezcla final de «Papá Noel vs Reyes Magos».

1. Compone la música (síntesis propia, sin licencias):
   escenas 1-9  -> pizzicato alegre y travieso (Do mayor, 132 bpm, cascabel en el tiempo)
   escenas 10-15 -> sintetizador grave y tenso (pedal en La, pulso de corcheas, disonancia)
   El cambio cae justo en «Luego llega enero» (cambio_musica_sec del config).
2. Ducking: la música baja 18 dB mientras suena la voz (envolvente de la voz, ataque 40 ms,
   salida 250 ms) y vuelve a su nivel en los huecos.
3. Coloca cada efecto del config (kit/sonidos, efectos propios) en su segundo exacto.
4. Une voz + música + efectos, normaliza a -14 LUFS y mete el audio en el vídeo mudo.

Uso: python3 tools/mezcla.py <video_mudo.mp4>
Sale: output/papa_noel_vs_reyes_magos.mp4
"""
import json, os, subprocess, sys, wave

import numpy as np

SR = 48000
AQUI = os.path.dirname(os.path.abspath(__file__))
PROY = os.path.dirname(AQUI)
KIT = os.path.join(PROY, "..", "..", "kit")
cfg = json.load(open(os.path.join(PROY, "render_config.json")))
DUR, CAMBIO = cfg["duracion"], cfg["cambio_musica_sec"]
N = int(DUR * SR) + SR // 10
t = np.arange(N) / SR

# Efecto del guion -> archivo de kit/sonidos
SFX = {
    "campana_cole": "campana.wav", "whoosh": "whoosh-rapido.wav", "cascabeles": "cascabeles.wav",
    "papel_rasgado": "papel-rasgar.wav", "pop": "pop.wav", "jojo": "trompeta-comica.wav",
    "tada": "fanfarria-corta.wav", "brillo": "estrellitas.wav", "golpe_grave": "impacto-cine.wav",
    "pasos_pesados": "pasos.wav", "lupa": "ding-idea.wav", "golpe_suspense": "swoosh-grave.wav",
    "asomar": "ojos-parpadeo.wav", "golpe_comico": "tambor-comico.wav",
}


def lee_wav(ruta):
    """WAV -> mono float a 48 kHz (ffmpeg remuestrea)."""
    crudo = subprocess.run(["ffmpeg", "-v", "error", "-i", ruta, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                           capture_output=True, check=True).stdout
    return np.frombuffer(crudo, dtype=np.float32).astype(np.float64)


def escribe_wav(ruta, x):
    x = np.clip(x, -1, 1)
    with wave.open(ruta, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def nota(f, dur, tipo="pizz"):
    n = int(dur * SR); tt = np.arange(n) / SR
    if tipo == "pizz":   # cuerda pulsada: armónicos que se apagan rápido
        s = sum(np.sin(2 * np.pi * f * k * tt) / k ** 1.6 for k in range(1, 6))
        env = np.exp(-tt * 9) * (1 - np.exp(-tt * 900))
    elif tipo == "campanita":
        s = np.sin(2 * np.pi * f * tt) + .4 * np.sin(2 * np.pi * f * 2.76 * tt)
        env = np.exp(-tt * 14) * (1 - np.exp(-tt * 2000))
    else:                # bajo de sintetizador
        s = np.sign(np.sin(2 * np.pi * f * tt)) * .5 + np.sin(2 * np.pi * f * tt)
        env = np.exp(-tt * 3) * (1 - np.exp(-tt * 300))
    return s * env


def pon(pista, ini, x, g=1.0):
    a = int(ini * SR)
    if a >= len(pista): return
    b = min(len(pista), a + len(x))
    pista[a:b] += g * x[:b - a]


hz = lambda m: 440 * 2 ** ((m - 69) / 12)
musica = np.zeros(N)

# --- parte alegre (0 .. CAMBIO): Do-La m-Fa-Sol, bajo en negras, melodía saltarina en corcheas
negra = 60 / 132
acordes = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]
melodia = [72, 76, 79, 76, 74, 77, 81, 77, 72, 74, 76, 79, 79, 77, 74, 71]
k = 0
tt0 = 0.0
while tt0 < CAMBIO:
    compas = int(tt0 / (4 * negra)); ac = acordes[compas % 4]
    tiempo = k % 4
    pon(musica, tt0, nota(hz(ac[0] - 12 if tiempo % 2 == 0 else ac[2] - 12), .5), .32)
    if tiempo in (1, 3):
        for m in ac: pon(musica, tt0, nota(hz(m + 12), .3), .07)
        pon(musica, tt0, nota(hz(96), .2, "campanita"), .05)
    for c in range(2):
        m = melodia[(k * 2 + c) % len(melodia)]
        if (k * 2 + c) % 8 != 7: pon(musica, tt0 + c * negra / 2, nota(hz(m), .25), .11)
    tt0 += negra; k += 1
corte = int(CAMBIO * SR)
musica[corte:] = 0  # la parte alegre se corta en seco al llegar enero

# --- parte tensa (CAMBIO .. fin): pedal grave en La, pulso de corcheas y un Si bemol que roza
pulso = 60 / 100 / 2
tt0 = CAMBIO
i = 0
while tt0 < DUR + .1:
    pon(musica, tt0, nota(hz(33), .28, "bajo"), .16 if i % 4 == 0 else .09)
    if i % 8 == 4: pon(musica, tt0, nota(hz(46), .6, "bajo"), .05)
    tt0 += pulso; i += 1
seg = t[corte:] - CAMBIO
drone = (np.sin(2 * np.pi * hz(45) * seg) + .5 * np.sin(2 * np.pi * hz(46) * seg + .3)) * .05
drone *= np.minimum(1, seg / .6) * (1 + .3 * np.sin(2 * np.pi * .5 * seg))
musica[corte:] += drone

# --- voz y ducking de 18 dB bajo la voz
voz = lee_wav(os.path.join(PROY, "audio", "voz.wav"))[:N]
voz = np.pad(voz, (0, N - len(voz)))
ven = int(.02 * SR)
rms = np.sqrt(np.convolve(voz ** 2, np.ones(ven) / ven, mode="same"))
habla = (rms > .02).astype(np.float64)
gan = np.empty(N); g = 1.0
ataque, salida = np.exp(-1 / (.04 * SR)), np.exp(-1 / (.25 * SR))
DUCK = 10 ** (-18 / 20)
for j in range(N):  # seguidor de envolvente sencillo
    obj = DUCK if habla[j] else 1.0
    c = ataque if obj < g else salida
    g = obj + (g - obj) * c
    gan[j] = g
musica *= gan * .55

# --- efectos
efectos = np.zeros(N)
for s in cfg["sfx"]:
    x = lee_wav(os.path.join(KIT, "sonidos", SFX[s["sonido"]]))
    pon(efectos, s["t"], x, s["volumen"] * .45)

mezcla = voz + musica + efectos
fin = int(DUR * SR)
mezcla = mezcla[:fin]
mezcla[-int(.01 * SR):] *= np.linspace(1, 0, int(.01 * SR))  # sin clic en el bucle
os.makedirs(os.path.join(PROY, "tmp"), exist_ok=True)
crudo = os.path.join(PROY, "tmp", "mezcla.wav")
escribe_wav(crudo, mezcla / max(1e-9, np.abs(mezcla).max()) * .9)
escribe_wav(os.path.join(PROY, "tmp", "musica.wav"), musica)

mudo = sys.argv[1]
salida_mp4 = os.path.join(PROY, "output", "papa_noel_vs_reyes_magos.mp4")
os.makedirs(os.path.dirname(salida_mp4), exist_ok=True)
# loudnorm en dos pasadas: la primera mide, la segunda aplica una ganancia lineal exacta
med = subprocess.run(["ffmpeg", "-v", "info", "-i", crudo, "-af", "pan=stereo|c0=c0|c1=c0,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                      "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(med[med.rindex("{"):med.rindex("}") + 1])
ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
      f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mudo, "-i", crudo,
                "-filter_complex", f"[1:a]pan=stereo|c0=c0|c1=c0,{ln},aresample=48000[a]",
                "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-t", f"{DUR:.3f}", "-movflags", "+faststart", salida_mp4], check=True)
print("listo", salida_mp4)
