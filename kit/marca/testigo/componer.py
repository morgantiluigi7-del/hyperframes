#!/usr/bin/env python3
"""Compone las piezas de marca de Testigo del Pasado a partir de las ilustraciones de base/.

Uso: python3 componer.py   -> escribe en entregables/
Las ilustraciones (sin texto) salen de Higgsfield; los textos se ponen aquí para que salgan nítidos.
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

os.chdir(os.path.dirname(os.path.abspath(__file__)))
F = "../fuentes/"
OUT = "entregables"
os.makedirs(OUT, exist_ok=True)

ORO = (214, 178, 110)        # #D6B26E, dorado de marca
ORO_CLARO = (245, 222, 160)
NAVY = (10, 22, 58)
BLANCO = (255, 255, 255)
NEGRO = (0, 0, 0)


def font(name, size):
    return ImageFont.truetype(F + name, size)


def cover(img, w, h, fy=0.5):
    """Escala y recorta para llenar w x h (fy = punto vertical de anclaje 0..1)."""
    s = max(w / img.width, h / img.height)
    im = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    x = (im.width - w) // 2
    y = round((im.height - h) * fy)
    return im.crop((x, y, x + w, y + h))


def texto(d, xy, txt, f, fill, stroke=0, stroke_fill=NEGRO, anchor="la", sombra=0):
    if sombra:
        d.text((xy[0] + sombra, xy[1] + sombra), txt, font=f, fill=(0, 0, 0, 170), anchor=anchor,
               stroke_width=stroke, stroke_fill=(0, 0, 0, 170))
    d.text(xy, txt, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=stroke_fill)


def ajustar(txt, fname, ancho, tam_max):
    """Mayor tamaño de fuente para que txt quepa en ancho."""
    t = tam_max
    while t > 10 and font(fname, t).getlength(txt) > ancho:
        t -= 2
    return font(fname, t)


def degradado(w, h, arriba, abajo, alfa_arriba, alfa_abajo):
    g = Image.new("RGBA", (w, h))
    px = g.load()
    for y in range(h):
        k = y / max(1, h - 1)
        a = int(alfa_arriba + (alfa_abajo - alfa_arriba) * k)
        c = tuple(int(arriba[i] + (abajo[i] - arriba[i]) * k) for i in range(3))
        for x in range(w):
            px[x, y] = (*c, a)
    return g


emblema = Image.open("base/emblema.png").convert("RGB")
mini = Image.open("base/miniatura_chamberi.png").convert("RGB")
portada = Image.open("base/portada_chamberi.png").convert("RGB")
banner = Image.open("base/banner.png").convert("RGB")
heroe = Image.open("base/heroe.png").convert("RGB")

# ---------- 1. Logo / foto de perfil (YouTube, Instagram, TikTok: se recortan en círculo) ----------
L = 1080
logo = Image.new("RGB", (L, L), NAVY)
# halo radial
halo = Image.new("L", (L, L), 0)
ImageDraw.Draw(halo).ellipse((80, 80, L - 80, L - 80), fill=255)
halo = halo.filter(ImageFilter.GaussianBlur(160))
logo.paste(Image.new("RGB", (L, L), (24, 52, 130)), (0, 0), halo)
em = emblema.resize((int(L * 0.86), int(L * 0.86)), Image.LANCZOS)
# el emblema trae su propio fondo azul: se funde con máscara circular suave
m = Image.new("L", em.size, 0)
ImageDraw.Draw(m).ellipse((10, 10, em.width - 10, em.height - 10), fill=255)
m = m.filter(ImageFilter.GaussianBlur(18))
logo.paste(em, ((L - em.width) // 2, (L - em.height) // 2 + 10), m)
logo.save(f"{OUT}/logo_perfil_1080.png")
logo.resize((800, 800), Image.LANCZOS).save(f"{OUT}/logo_perfil_youtube_800.png")
# vista previa del recorte circular
prev = Image.new("RGBA", (L, L), (0, 0, 0, 0))
cm = Image.new("L", (L, L), 0)
ImageDraw.Draw(cm).ellipse((0, 0, L, L), fill=255)
prev.paste(logo, (0, 0), cm)
prev.save(f"{OUT}/logo_perfil_vista_circulo.png")
# marca de agua del vídeo (YouTube, 150x150 con transparencia)
prev.resize((150, 150), Image.LANCZOS).save(f"{OUT}/marca_de_agua_youtube_150.png")

# ---------- 2. Logo horizontal con nombre (para vídeos, web, presentaciones) ----------
W, H = 2400, 800
hz = Image.new("RGB", (W, H), NAVY)
hz.paste(logo.resize((680, 680), Image.LANCZOS), (60, 60), cm.resize((680, 680)))
d = ImageDraw.Draw(hz)
texto(d, (800, 250), "TESTIGO", font("Gloock-Regular.ttf", 250), ORO, anchor="ls")
texto(d, (800, 500), "DEL PASADO", font("Gloock-Regular.ttf", 250), ORO, anchor="ls")
d.line((806, 560, 2300, 560), fill=ORO, width=6)
texto(d, (806, 640), "LA HISTORIA COMO NUNCA TE LA CONTARON", font("Montserrat-ExtraBold.ttf", 62), BLANCO, anchor="lm")
hz.save(f"{OUT}/logo_horizontal.png")

# ---------- 3. Miniatura YouTube del Short (1280x720) ----------
th = cover(mini, 1280, 720).convert("RGBA")
th.alpha_composite(degradado(1280, 330, (0, 0, 0), (0, 0, 0), 200, 0), (0, 0))
d = ImageDraw.Draw(th)
f1 = ajustar("LA ESTACIÓN", "Montserrat-ExtraBold.ttf", 720, 120)
f2 = ajustar("TAPIADA", "Montserrat-ExtraBold.ttf", 720, 170)
texto(d, (40, 30), "LA ESTACIÓN", f1, BLANCO, stroke=8, sombra=8)
texto(d, (40, 30 + f1.size + 4), "TAPIADA", f2, ORO_CLARO, stroke=9, sombra=8)
# cinta roja «CON TODO DENTRO»
cinta = "¡CON TODO DENTRO!"
fc = font("Montserrat-ExtraBold.ttf", 58)
tw = fc.getlength(cinta)
y0 = 30 + f1.size + f2.size + 26
d.rounded_rectangle((36, y0, 36 + tw + 44, y0 + 84), radius=14, fill=(206, 24, 30), outline=NEGRO, width=5)
texto(d, (58, y0 + 42), cinta, fc, BLANCO, anchor="lm")
th.convert("RGB").save(f"{OUT}/miniatura_youtube_chamberi_1280x720.jpg", quality=93)

# ---------- 4. Portada vertical (TikTok y Reel de Instagram, 1080x1920) ----------
# Título dentro del recorte 3:4 de la cuadrícula de Instagram (y 240..1680) y lejos de los
# botones de TikTok (derecha) y del pie (abajo).
pv = cover(portada, 1080, 1920).convert("RGBA")
pv.alpha_composite(degradado(1080, 760, (0, 0, 0), (0, 0, 0), 150, 0), (0, 0))
d = ImageDraw.Draw(pv)
fa = ajustar("LA ESTACIÓN", "Montserrat-ExtraBold.ttf", 860, 150)
fb = ajustar("TAPIADA", "Montserrat-ExtraBold.ttf", 860, 210)
y = 270
texto(d, (540, y), "LA ESTACIÓN", fa, BLANCO, stroke=10, anchor="ma", sombra=10)
y += fa.size + 6
texto(d, (540, y), "TAPIADA", fb, ORO_CLARO, stroke=12, anchor="ma", sombra=10)
fc2 = font("Montserrat-ExtraBold.ttf", 66)
tw = fc2.getlength(cinta)
yc = 1420
d.rounded_rectangle((540 - tw / 2 - 28, yc, 540 + tw / 2 + 28, yc + 100), radius=16, fill=(206, 24, 30), outline=NEGRO, width=6)
texto(d, (540, yc + 50), cinta, fc2, BLANCO, anchor="mm")
# firma del canal abajo, dentro del 3:4
fs = font("Gloock-Regular.ttf", 54)
texto(d, (540, 1625), "TESTIGO DEL PASADO", fs, ORO_CLARO, anchor="ms", sombra=5)
pv = pv.convert("RGB")
pv.save(f"{OUT}/portada_tiktok_chamberi_1080x1920.jpg", quality=93)
pv.save(f"{OUT}/portada_reel_instagram_chamberi_1080x1920.jpg", quality=93)
pv.crop((0, 240, 1080, 1680)).save(f"{OUT}/vista_cuadricula_instagram_chamberi_1080x1440.jpg", quality=90)

# ---------- 5. Banner de YouTube (2560x1440, zona segura central 1546x423) ----------
BW, BH = 2560, 1440
bw = banner.resize((BW, round(banner.height * BW / banner.width)), Image.LANCZOS)  # 2560x1097
bn = Image.new("RGB", (BW, BH))
# relleno arriba (cielo) y abajo (hierba) estirando y difuminando los bordes de la imagen
top_pad = (BH - bw.height) // 2
bn.paste(bw.crop((0, 0, BW, 40)).resize((BW, top_pad + 40)).filter(ImageFilter.GaussianBlur(30)), (0, 0))
bn.paste(bw.crop((0, bw.height - 40, BW, bw.height)).resize((BW, BH - top_pad - bw.height + 40)).filter(ImageFilter.GaussianBlur(30)), (0, top_pad + bw.height - 40))
fade = Image.new("L", bw.size, 255)
fd = ImageDraw.Draw(fade)
for i in range(40):
    fd.line((0, i, BW, i), fill=int(255 * i / 40))
    fd.line((0, bw.height - 1 - i, BW, bw.height - 1 - i), fill=int(255 * i / 40))
bn.paste(bw, (0, top_pad), fade)
bn = bn.convert("RGBA")
sx0, sy0, sx1, sy1 = (BW - 1546) // 2, (BH - 423) // 2, (BW + 1546) // 2, (BH + 423) // 2
# placa izquierda con el nombre, placa derecha con el lema (el personaje queda en el centro)
placa = Image.new("RGBA", (BW, BH), (0, 0, 0, 0))
pd = ImageDraw.Draw(placa)
pd.rounded_rectangle((sx0, sy0 + 40, sx0 + 600, sy1 - 40), radius=28, fill=(*NAVY, 215), outline=(*ORO, 255), width=6)
pd.rounded_rectangle((sx1 - 560, sy0 + 70, sx1, sy1 - 70), radius=28, fill=(*NAVY, 215), outline=(*ORO, 255), width=6)
bn.alpha_composite(placa)
d = ImageDraw.Draw(bn)
fg = ajustar("TESTIGO", "Gloock-Regular.ttf", 520, 140)
texto(d, (sx0 + 300, sy0 + 175), "TESTIGO", fg, ORO, anchor="ms")
texto(d, (sx0 + 300, sy0 + 300), "DEL PASADO", ajustar("DEL PASADO", "Gloock-Regular.ttf", 520, 120), ORO, anchor="ms")
fl = ajustar("HISTORIA EN UN MINUTO", "Montserrat-ExtraBold.ttf", 490, 46)
for k, linea in enumerate(["HISTORIA EN UN MINUTO", "ROMA · EGIPTO · GRECIA", "EDAD MEDIA · ESPAÑA"]):
    texto(d, (sx1 - 280, sy0 + 145 + k * 70), linea, fl, BLANCO if k == 0 else ORO_CLARO, anchor="mm")
bn = bn.convert("RGB")
bn.save(f"{OUT}/banner_youtube_2560x1440.jpg", quality=93)
# guía de zonas (solo para revisar)
g = bn.copy()
gd = ImageDraw.Draw(g)
gd.rectangle((sx0, sy0, sx1, sy1), outline=(255, 0, 0), width=6)
gd.rectangle(((BW - 2560) // 2, (BH - 423) // 2, (BW + 2560) // 2 - 1, (BH + 423) // 2), outline=(0, 200, 255), width=4)
g.resize((1280, 720)).save(f"{OUT}/banner_youtube_guia_zonas.jpg", quality=85)

# ---------- 6. Imagen de presentación (post fijado de Instagram 1080x1350 y cabecera de X 1500x500) ----------
ip = cover(heroe, 1080, 1350, fy=0.5).convert("RGBA")
ip.alpha_composite(degradado(1080, 420, (0, 0, 0), (0, 0, 0), 0, 200), (0, 930))
d = ImageDraw.Draw(ip)
texto(d, (540, 1150), "TESTIGO DEL PASADO", ajustar("TESTIGO DEL PASADO", "Gloock-Regular.ttf", 960, 110), ORO_CLARO, anchor="ms", sombra=6)
texto(d, (540, 1250), "LA HISTORIA COMO NUNCA TE LA CONTARON", ajustar("LA HISTORIA COMO NUNCA TE LA CONTARON", "Montserrat-ExtraBold.ttf", 960, 44), BLANCO, anchor="ms")
ip.convert("RGB").save(f"{OUT}/post_presentacion_instagram_1080x1350.jpg", quality=93)
cover(banner, 1500, 500).save(f"{OUT}/cabecera_x_1500x500.jpg", quality=92)

print("ok:", sorted(os.listdir(OUT)))
