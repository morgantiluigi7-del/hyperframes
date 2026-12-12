"""Corta una hoja de sprites 8 columnas x 6 filas en PNG transparentes.
Transparencia por relleno desde los bordes (flood fill), NO por color: el blanco interior
(cabeza y torso blancos) se conserva porque no está conectado con el fondo exterior.
Uso: python3 extraer_sprites.py hoja.png carpeta_salida [tolerancia=12]
Filas 0-2 = cabezas (ancla en el cuello: centro abajo del recorte); filas 3-5 = cuerpo entero (ancla abajo-centro).
Escribe anclas.json con el punto de anclaje de cada recorte."""
import sys, json, os
from collections import deque
from PIL import Image

def mascara_exterior(img, tol):
    w, h = img.size; px = img.load(); fondo = [[False] * w for _ in range(h)]
    def es_fondo(c):  # blanco casi puro y sin transparencia previa
        return c[3] < 10 or (c[0] >= 255 - tol and c[1] >= 255 - tol and c[2] >= 255 - tol)
    q = deque()
    for x in range(w): q.extend([(x, 0), (x, h - 1)])
    for y in range(h): q.extend([(0, y), (w - 1, y)])
    while q:
        x, y = q.popleft()
        if fondo[y][x] or not es_fondo(px[x, y]): continue
        fondo[y][x] = True
        for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
            if 0 <= nx < w and 0 <= ny < h and not fondo[ny][nx]: q.append((nx, ny))
    return fondo

def extraer(hoja, salida, tol=12, cols=8, filas=6):
    src = Image.open(hoja).convert('RGBA'); W, H = src.size; cw, ch = W // cols, H // filas
    os.makedirs(salida, exist_ok=True); anclas = {}
    for r in range(filas):
        for c in range(cols):
            celda = src.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
            fondo = mascara_exterior(celda, tol); px = celda.load()
            for y in range(ch):
                for x in range(cw):
                    if fondo[y][x]: px[x, y] = (255, 255, 255, 0)
            caja = celda.getbbox()
            if not caja: continue
            rec = celda.crop(caja); n = f'protagonist_r{r}_c{c}.png'; rec.save(os.path.join(salida, n))
            anclas[n] = {'tipo': 'cabeza' if r <= 2 else 'cuerpo', 'ancla': [rec.width / 2, rec.height], 'tam': [rec.width, rec.height]}
    json.dump(anclas, open(os.path.join(salida, 'anclas.json'), 'w'), indent=1)
    return anclas

if __name__ == '__main__':
    a = extraer(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 12); print(len(a), 'recortes')
