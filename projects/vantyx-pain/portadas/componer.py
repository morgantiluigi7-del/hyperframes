#!/usr/bin/env python3
"""Miniatura de YouTube y portadas (Instagram / TikTok) del Short «Frases con aura #2 — Pain».

Uso: python3 componer.py   (desde cualquier carpeta)
Entradas: base/miniatura_base.png (16:9) y base/portada_base.png (9:16), de Higgsfield.
Salidas:  miniatura_youtube_pain_1280x720.jpg, portada_reel_instagram_pain_1080x1920.jpg,
          portada_tiktok_pain_1080x1920.jpg y vista_cuadricula_instagram_pain_1080x1440.jpg (recorte 3:4).
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

os.chdir(os.path.dirname(os.path.abspath(__file__)))
FUENTE = "../fonts/Montserrat-ExtraBold.ttf"
BLANCO, AMARILLO, ROJO, NEGRO = (255, 255, 255), (255, 214, 0), (206, 24, 30), (0, 0, 0)


def cubrir(img, w, h):
    """Escala y recorta al centro para llenar w x h."""
    s = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    x, y = (img.width - w) // 2, (img.height - h) // 2
    return img.crop((x, y, x + w, y + h))


def texto(lienzo, xy, txt, tam, color, borde, ancla="la", sombra=True, rot=0):
    """Texto con contorno negro grueso y sombra, opcionalmente girado."""
    f = ImageFont.truetype(FUENTE, tam)
    capa = Image.new("RGBA", lienzo.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    if sombra:
        sx, sy = xy[0] + tam // 14, xy[1] + tam // 12
        d.text((sx, sy), txt, font=f, fill=(0, 0, 0, 170), anchor=ancla, stroke_width=borde, stroke_fill=(0, 0, 0, 170))
    d.text(xy, txt, font=f, fill=color, anchor=ancla, stroke_width=borde, stroke_fill=NEGRO)
    if rot:
        capa = capa.rotate(rot, resample=Image.BICUBIC, center=xy)
    lienzo.alpha_composite(capa)


def placa(lienzo, xy, txt, tam, ancla="la"):
    """Etiqueta roja de la serie («FRASES CON AURA #2»)."""
    f = ImageFont.truetype(FUENTE, tam)
    d = ImageDraw.Draw(lienzo)
    x0, y0, x1, y1 = d.textbbox(xy, txt, font=f, anchor=ancla)
    pad = tam // 2
    d.rounded_rectangle((x0 - pad, y0 - pad // 1.4, x1 + pad, y1 + pad // 1.4), radius=tam // 3, fill=ROJO, outline=NEGRO, width=4)
    d.text(xy, txt, font=f, fill=BLANCO, anchor=ancla)


def oscurecer(lienzo, caja, fuerza=150, radio=60):
    """Sombra difusa detrás del título para que se lea sobre la explosión."""
    m = Image.new("L", lienzo.size, 0)
    ImageDraw.Draw(m).rectangle(caja, fill=fuerza)
    m = m.filter(ImageFilter.GaussianBlur(radio))
    negro = Image.new("RGBA", lienzo.size, (0, 0, 0, 255))
    lienzo.paste(Image.composite(negro, lienzo, m), (0, 0))


# 1. Miniatura de YouTube 1280x720: título a la izquierda, Vantyx-Pain a la derecha.
m = cubrir(Image.open("base/miniatura_base.png").convert("RGBA"), 1280, 720)
oscurecer(m, (0, 0, 700, 330), 170, 70)
placa(m, (44, 40), "FRASES CON AURA #2", 30)
texto(m, (40, 104), "BORRÓ UNA", 92, BLANCO, 9)
texto(m, (40, 200), "ALDEA ENTERA", 92, BLANCO, 9)
texto(m, (48, 312), "¡Y NI ESTABA ALLÍ!", 64, AMARILLO, 8, rot=4)
m.convert("RGB").save("miniatura_youtube_pain_1280x720.jpg", quality=92)

# 2. Portada vertical 1080x1920 (Reels y TikTok). El texto va dentro del recorte 3:4 de la cuadrícula
#    de Instagram (y 240-1680).
p = cubrir(Image.open("base/portada_base.png").convert("RGBA"), 1080, 1920)
# El título va abajo (sobre la aldea) para no tapar la cara; la placa de la serie, arriba.
oscurecer(p, (0, 1230, 1080, 1700), 165, 80)
placa(p, (540, 262), "FRASES CON AURA #2", 40, ancla="mm")
texto(p, (540, 1310), "BORRÓ UNA", 118, BLANCO, 11, ancla="mm")
texto(p, (540, 1435), "ALDEA ENTERA", 118, BLANCO, 11, ancla="mm")
texto(p, (540, 1565), "¡Y NI ESTABA ALLÍ!", 84, AMARILLO, 9, ancla="mm", rot=3)
p.convert("RGB").save("portada_reel_instagram_pain_1080x1920.jpg", quality=92)
p.convert("RGB").save("portada_tiktok_pain_1080x1920.jpg", quality=92)
p.crop((0, 240, 1080, 1680)).convert("RGB").save("vista_cuadricula_instagram_pain_1080x1440.jpg", quality=90)
print("ok")
