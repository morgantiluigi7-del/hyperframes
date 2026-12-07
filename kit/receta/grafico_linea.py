"""Gráfico gratis de línea de tiempo (año que cuenta + línea dorada) para Testigo del Pasado.

Uso (desde la carpeta del proyecto, que tiene fonts/Montserrat-ExtraBold.ttf):
  ffmpeg -ss 2.5 -i clips/c14.mp4 -frames:v 1 tmp/fondo.png
  python3 ../../kit/receta/grafico_linea.py tmp/fondo.png clips/g01.mp4 1937 1939 "búnker" "fin de la guerra" "Posición Jaca en uso"
El último argumento es el texto sobre la línea ("-" para ninguno). Sale un clip de 3 s a 1080x1920;
en plan.json se usa como fuente "g01" (el motor coge cualquier clips/<fuente>.mp4).
"""
import subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
W, H, FPS, DUR = 1080, 1920, 30, 3.0
fondo_png, salida, a, b, etiq_a, etiq_b, medio = sys.argv[1:8]
a, b = int(a), int(b)
FONT = "fonts/Montserrat-ExtraBold.ttf"
GOLD, NAVY, RED, WHITE = (214, 178, 110), (10, 22, 58), (206, 24, 30), (255, 255, 255)
bg = Image.open(fondo_png).convert("RGB").resize((W, H))
bg = bg.filter(ImageFilter.GaussianBlur(22))
bg = ImageEnhance.Brightness(bg).enhance(0.45)
bg = Image.blend(bg, Image.new("RGB", (W, H), NAVY), 0.45)
f_big, f_mid, f_small = (ImageFont.truetype(FONT, s) for s in (210, 64, 46))
X0, X1, Y = 150, 930, 1000
def ease(t): return 1 - (1 - min(max(t, 0), 1)) ** 3
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                      "-i", "-", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", salida], stdin=subprocess.PIPE)
for i in range(int(DUR * FPS)):
    t = i / FPS
    k = ease((t - 0.08) / 0.95)
    img = bg.copy(); d = ImageDraw.Draw(img)
    # línea base gris y línea dorada que crece
    d.rounded_rectangle([X0, Y - 6, X1, Y + 6], 6, fill=(255, 255, 255, 60) and (70, 78, 110))
    xe = X0 + (X1 - X0) * k
    d.rounded_rectangle([X0, Y - 9, xe, Y + 9], 9, fill=GOLD)
    # puntos
    d.ellipse([X0 - 26, Y - 26, X0 + 26, Y + 26], fill=GOLD, outline=WHITE, width=6)
    pop = ease((t - 0.95) / 0.25)
    if pop > 0:
        r = 30 * (1 + 0.35 * (1 - pop)) * pop
        d.ellipse([X1 - r, Y - r, X1 + r, Y + r], fill=RED, outline=WHITE, width=6)
    # año que cuenta
    year = round(a + (b - a) * k)
    s = str(year); tw = d.textlength(s, font=f_big)
    d.text(((W - tw) / 2, Y - 380), s, font=f_big, fill=WHITE, stroke_width=10, stroke_fill=(0, 0, 0))
    # etiquetas
    d.text((X0 - 26, Y + 60), str(a), font=f_mid, fill=GOLD, anchor="la", stroke_width=6, stroke_fill=(0, 0, 0))
    d.text((X0 - 26, Y + 140), etiq_a, font=f_small, fill=WHITE, anchor="la", stroke_width=5, stroke_fill=(0, 0, 0))
    if pop > 0.5:
        d.text((X1 + 26, Y + 60), str(b), font=f_mid, fill=GOLD, anchor="ra", stroke_width=6, stroke_fill=(0, 0, 0))
        d.text((X1 + 26, Y + 140), etiq_b, font=f_small, fill=WHITE, anchor="ra", stroke_width=5, stroke_fill=(0, 0, 0))
    if medio != "-" and k > 0.5:
        d.text(((X0 + X1) / 2, Y - 90), medio, font=f_small, fill=(200, 205, 220), anchor="ma", stroke_width=5, stroke_fill=(0, 0, 0))
    p.stdin.write(img.tobytes())
p.stdin.close(); p.wait()
