# Marca · Testigo del Pasado

Mascota: el monigote 2D de pajarita roja y bombín (`kit/personaje/hoja_personaje.png`) dentro de un reloj de bolsillo dorado.
Colores: dorado #D6B26E (claro #F5DEA0), azul noche #0A163A, rojo cinta #CE181E y blanco.
Fuentes (OFL, en `../fuentes/`): Gloock para el nombre y Montserrat ExtraBold para títulos y subtítulos.

`base/` guarda las ilustraciones sin texto (Higgsfield gpt_image_2_6, unos 4 créditos). `componer.py` les pone los textos y saca los formatos en `entregables/`:

| Archivo | Dónde va |
|---|---|
| `logo_perfil_youtube_800.png`, `logo_perfil_1080.png` | Foto de perfil de YouTube, Instagram y TikTok (se recorta en círculo; `logo_perfil_vista_circulo.png` muestra cómo queda) |
| `marca_de_agua_youtube_150.png` | YouTube Studio → Personalización → Marca de agua |
| `logo_horizontal.png` | Cartela de inicio o final, web, presentaciones |
| `banner_youtube_2560x1440.jpg` | Banner del canal. El texto va dentro de la zona segura de 1546x423 (ver `banner_youtube_guia_zonas.jpg`) |
| `cabecera_x_1500x500.jpg` | Cabecera de X / Twitter o Facebook |
| `post_presentacion_instagram_1080x1350.jpg` | Primer post fijado de Instagram |
| `miniatura_youtube_chamberi_1280x720.jpg` | Miniatura del Short de Chamberí |
| `portada_tiktok_chamberi_1080x1920.jpg` / `portada_reel_instagram_chamberi_1080x1920.jpg` | Portada del vídeo en TikTok y del Reel. El título cae dentro del recorte 3:4 de la cuadrícula de Instagram (`vista_cuadricula_…`) |

Para la portada de otro Short: cambia la ilustración de `base/` y los textos de los apartados 3 y 4 de `componer.py`.
