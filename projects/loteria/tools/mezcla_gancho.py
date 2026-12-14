#!/usr/bin/env python3
"""Mezcla del gancho de «La Lotería de Navidad»: voz + efectos propios (kit/sonidos) a -14 LUFS sobre el vídeo mudo.

Uso: python3 tools/mezcla_gancho.py <video_mudo.mp4> <salida.mp4>
Los segundos de cada efecto son los de la acción en pantalla (ver kit/motor3d/episodios/loteria_gancho.js).
"""
import os, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
PROY = os.path.dirname(AQUI)
SON = os.path.join(PROY, "..", "..", "kit", "sonidos")
VOZ = os.path.join(PROY, "audio", "gancho_voz.mp3")
DUR = 4.9

# (segundo, archivo, volumen)
EFECTOS = [
    (0.00, "rebote.wav", 0.35),        # la bola cae en la canaleta
    (1.05, "whoosh-rapido.wav", 0.35), # la cámara retrocede
    (1.40, "ding-idea.wav", 0.45),     # salta el cartel «400.000 €»
    (2.56, "monedas.wav", 0.40),       # «euros»
    (2.62, "gota-sudor.wav", 0.35),    # el Testigo se asusta
    (3.22, "pop.wav", 0.55),           # el niño coge la bola
    (3.60, "estrellitas.wav", 0.30),   # la levanta
]

entradas = ["-i", VOZ]
filtros = ["[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=1.0[v]"]
etiquetas = ["[v]"]
for i, (t, nombre, vol) in enumerate(EFECTOS, start=2):
    entradas += ["-i", os.path.join(SON, nombre)]
    ms = int(t * 1000)
    filtros.append(f"[{i}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume={vol},adelay={ms}|{ms}[e{i}]")
    etiquetas.append(f"[e{i}]")
filtros.append("".join(etiquetas) + f"amix=inputs={len(etiquetas)}:normalize=0,atrim=0:{DUR},loudnorm=I=-14:TP=-1.5:LRA=11[a]")

mudo, salida = sys.argv[1], sys.argv[2]
os.makedirs(os.path.dirname(os.path.abspath(salida)), exist_ok=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mudo, *entradas, "-filter_complex", ";".join(filtros),
                "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", f"{DUR}",
                "-movflags", "+faststart", salida], check=True)
print("listo", salida)
