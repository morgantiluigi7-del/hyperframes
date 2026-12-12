#!/usr/bin/env python3
"""Busca parpadeos en clips renderizados: un objeto quieto que aparece y desaparece fotograma a
fotograma (patrón A-B-A repetido en el MISMO sitio). Lo que se mueve (nieve, regalos que caen)
pasa por cada zona una vez y no cuenta.
Uso: python3 analizar_clips.py clip1.mp4 [clip2.mp4 …]"""
import subprocess, sys
import numpy as np
W, H, C = 216, 384, 12  # resolución de análisis y tamaño de celda
for ruta in sys.argv[1:]:
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", ruta, "-vf", f"scale={W}:{H},format=gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.int16)
    cuenta = np.zeros((H // C, W // C), int); primero = {}
    for i in range(2, len(f) - 2):
        # quieto antes y después (i-2≈i-1, i+1≈i+2, i-1≈i+1) pero distinto justo en i
        m = ((np.abs(f[i] - f[i - 1]) > 35) & (np.abs(f[i + 1] - f[i - 1]) < 10)
             & (np.abs(f[i - 2] - f[i - 1]) < 10) & (np.abs(f[i + 2] - f[i + 1]) < 10))
        celdas = m[:H // C * C, :W // C * C].reshape(H // C, C, W // C, C).sum((1, 3)) >= 3 * C
        cuenta += celdas
        for yx in zip(*np.nonzero(celdas)): primero.setdefault(yx, i)
    malas = sorted(((n, yx) for yx, n in np.ndenumerate(cuenta) if n >= 5), reverse=True)
    print(f"{ruta}: {'OK, sin parpadeos' if not malas else f'{len(malas)} zonas con parpadeo'}")
    for n, (y, x) in malas[:6]:
        print(f"  {n} parpadeos en x={(x + .5) * C / W:.0%} y={(y + .5) * C / H:.0%} (desde {primero[(y, x)] / 30:.2f} s)")
