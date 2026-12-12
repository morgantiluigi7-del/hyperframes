---
name: "testigo-receta-video"
description: "Receta fija y paso a paso para producir un Short de Testigo del Pasado (60-70 s) siempre igual y sin malgastar créditos: plantilla de guion por bloques, plantilla de planos y cámara por bloque, prompts fijos de imagen y animación, controles de aprobación antes de cada gasto, motor de montaje único (kit/receta/montar.py) y registro de errores ya cometidos. Usar SIEMPRE que se vaya a hacer un vídeo de Testigo, de principio a fin."
---

# Receta fija de un Short · Testigo del Pasado

**Desde el 12-dic-2026 (decisión de Luis): el camino normal es el motor propio, a 0 créditos** (`kit/ARQUITECTURA_PRODUCCION.md`: `episodio.json` → `film_plan.py check` → prueba del gancho de 3 s → render por planos en `kit/motor3d/` → QC → montaje). Higgsfield y Seedance quedan para **1-2 planos de lujo por vídeo como mucho**, con las puertas de testigo-supervision; el presupuesto y los prompts de abajo se aplican solo a esos planos. Los 9 pasos se mantienen; en los pasos 6-7 «imágenes» y «animación» pasan a ser hojas de prueba y render del motor.

Objetivo: que cada vídeo salga igual de bien y que **ningún error llegue a la fase cara**. Cada paso barato se aprueba antes de pagar el siguiente. Complementa a testigo-receta-cine (cómo contar y cómo mover la cámara), testigo-rigor-historico (datos y anacronismos), testigo-control-calidad y testigo-produccion-higgsfield. Archivos en el repo hyperframes: `kit/receta/` (motor y plantillas) y `kit/personaje/hoja_personaje.png`.

## Presupuesto por Short si se usa Higgsfield (solo planos de lujo)
| Paso | Cantidad | Coste |
|---|---|---|
| Imágenes (gpt_image_2_6, 0,75) | 16 planos + hasta 4 repeticiones | ≈ 15 |
| Animación (seedance_2_0_mini 5 s, 720p, bitrate «high», sin audio: 5) | 14 clips | ≈ 70 |
| Total | | **≈ 85, tope 95** |
Cada clip de 5 s da 2-3 cortes (inicio distinto + encuadre distinto), así 14 clips llenan 30-35 cortes. Nada de modelos de 22-60 créditos salvo que Luis lo pida por escrito. **El tope por Short lo confirma Luis antes de empezar; si se va a superar, se para y se pregunta.**

## Generaciones gratis guardadas (usar en el vídeo 3)
- Luis tiene en Higgsfield 5 generaciones gratis: **2 de Isekai y 3 de Genjutsu** (anotado el 7-dic-2026).
- Se usan en el **tercer vídeo** («Madrid oculto · parte 3»), con `use_free_gens: true` y sin pasar nunca a créditos si se rechazan.
- Antes de planificar: comprobar con Higgsfield que siguen disponibles y qué hace cada una. Genjutsu sirve para mover un personaje con el movimiento de otro vídeo o para cambiar un objeto. Reservarlas para los 2-3 planos más espectaculares (gancho y remate), no para relleno.
- Al gastarlas, borrar esta nota.

## Los 9 pasos (no se salta ninguno)
| # | Paso | Gasto | Control antes de seguir |
|---|---|---|---|
| 1 | Datos y fuentes (testigo-rigor-historico) | 0 | Tabla de datos con fuente; lo dudoso se marca o se quita |
| 2 | Guion con la plantilla de abajo | 0 | **Luis aprueba el texto** |
| 3 | Voz (ElevenLabs, Enzo `4L2A19qwD3pMcNlt484F`, eleven_v4, 1 sola toma) | voz | Duración 60-70 s; si pasa de 70, `atempo` hasta 1,1; nunca otra toma por la duración |
| 4 | Tiempos palabra a palabra (creative_transcribe_audio conectado al nodo de la voz) | 0 | `audio/words.json` sin etiquetas [ ] |
| 5 | Plan de planos `plan.json` + prompts (plantillas de abajo) | 0 | `montar.py` lo valida; **Luis ve la lista de planos** |
| 6 | Imágenes en lotes de 6 | ≈ 15 | Hoja de contactos revisada con la lista de errores; **Luis aprueba la hoja** antes de animar |
| 7 | Animación en lotes de 6 | ≈ 70 | Tira de 6 fotogramas por clip revisada; un clip malo se rehace 1 vez, si vuelve a fallar se resuelve en el montaje |
| 8 | Efectos de sonido (paso fijo, ver abajo) + gráficos gratis | 0 | 10-15 efectos colocados en `plan.json`; ninguno tapa la voz |
| 9 | Montaje `python3 kit/receta/montar.py projects/<proyecto>` + música, con `"grado": "rick"` en plan.json | 0 | −14 LUFS, revisión de fotogramas, vídeo a Luis; publicar solo con su «sí» |

## Plantilla de guion (185-205 palabras · 60-66 s · frases cortas)
**Desde el 11-dic-2026 manda la «Fórmula de guion Rick's Clips» de `kit/BIBLIA_PRODUCCION.md`: historia divertida con protagonista y rival, UNA sola fecha, regla que no conoce, rechazo, «Y espera» ×3, giro, «Verás…» en el último tercio, bucle y una pregunta. La tabla de abajo queda para vídeos de lugar (búnker, túneles) y también con una sola fecha.**

| Bloque | Segundos | Frases | Qué cuenta | Cámara (testigo-receta-cine) |
|---|---|---|---|---|
| A Gancho | 0-5 | 2 | Lo que se ve contradice lo que hay («Este jardín es precioso. Y debajo… hay un búnker.») | Dron que desciende sobre el lugar, sin el Testigo cayendo |
| B Situación | 5-15 | 4-5 | Fecha, lugar, peligro, con un protagonista (persona verificada o rol) | Al hombro, temblor, planos cortos |
| C Giro | 15-25 | 3-4 | El problema y la idea rara («Así que alguien tiene una idea rarísima…») | Primeros planos del Testigo, cara distinta en cada corte |
| D Exploración | 25-45 | 7-9 | Cómo es por dentro; cifras sueltas con cartel; frases gemelas arriba/abajo | Travelling y barridos laterales |
| E Secreto | 45-52 | 2-3 | Nombre en clave, quién manda, el dato más jugoso | Cine negro: acercamiento lento, una luz |
| F Después | 52-60 | 2-3 | Qué pasó luego (abandono, hoy) | Dron flotando lento |
| G Remate | 60-70 | 2 | Vuelve al gancho + pregunta para comentarios | Acercamiento directo a la cara del Testigo |
Reglas: giro de retención hacia el segundo 25 («Pero había un problema…»), la última frase enlaza con la primera (bucle), presente, cada frase deja algo abierto («pero…», «hasta que…», «así que…»), 1 chiste o reacción exagerada cada 10-15 s, ni un dato sin fuente.

## Plantilla de planos (16 imágenes → 14 clips → 30-35 cortes)
- A: 1 vista aérea tipo infografía (sin personajes) + 1 corte transversal con el Testigo dentro → clip con `start_image` y `end_image` (bajada continua, `continuo: true`).
- B: 2-3 planos (calle, interior), uno con la cara del Testigo asustada.
- C: 2 planos, al menos 1 primer plano del Testigo con objeto desenfocado delante.
- D: 5-6 planos (galerías, puertas, depósitos, plano/maqueta, corte con bomba).
- E: 2 planos (susurro en primer plano, sala de mando con personaje genérico).
- F: 2 planos (abandonado sin personas, restaurado con visita).
- G: 1-2 planos (pista final, Testigo señalando a cámara).
En `plan.json`: cada corte cambia de clip o de encuadre (1.0 / 1.2 / 1.4); `golpe` como mucho 3 veces; `barrido` solo en D; `temblor` en impactos.

## Prompts fijos
**Imagen con Testigo** (referencia de personaje `c7891a5c-a595-429c-a5c0-4ff1d03c61c7` como `image_references`):
`Vertical 9:16. Highly detailed stylized 3D miniature diorama (tilt-shift, clay and painted-wood textures, cinematic lighting, rich small details). <Lugar, año>. The flat 2D cartoon narrator 'El Testigo' is composited inside exactly as in the reference image: white round head, thick black outline, wire-thin black limbs, black bowler hat and red bow tie. Only ONE character with a bowler hat and red bow tie in the whole image; other people are plain stick figures without bow ties. Strong directional light with volumetric god rays, soft cast shadows, specular highlights on metal, controlled shadow areas. The Testigo has a rim light matching the scene light color and a dark contact shadow under his feet. Out-of-focus foreground object, sharp Testigo, softly blurred background (bokeh). <Fondo correcto: lo que SÍ hay alrededor y «no city buildings / no domes» si el lugar no está en el centro>. Bright exposure, warm key light, cool blue-violet shadows, camera at the character's eye level. No modern objects, no real people's faces, no political symbols or flags, no readable text. SCENE: <una acción, un plano>.`
**Imagen sin personas** (sin referencia, para no duplicar al Testigo): `Vertical 9:16. Highly detailed stylized 3D miniature diorama (tilt-shift, clay and painted-wood textures, cinematic lighting). No people, no text. SCENE: …`
**Animación**: `model seedance_2_0_mini, duration 5, resolution 720p, bitrate_mode high, generate_audio false, genre <del bloque>`, texto = `Cinematic <movimiento del bloque>: <acción física concreta con causa y efecto>. El Testigo stays in place and acts with quick snappy micro-gestures (point, raise one eyebrow, glance at camera). Stylized 3D miniature, volumetric light, shallow depth of field.` Movimientos: A «slow drone descent», B «handheld shaky camera», C «slow push-in on his face», D «dolly forward tracking» o «crane down through the cutaway», E «slow noir dolly-in, single flickering light», F «slow floating drone glide», G «fast push-in to his face».
**Música** (Gemini, en inglés, género Electronic; si no hay, Hip hop/Trap; nunca Pop/K-pop): `Create a <duración>-second instrumental track for a short historical mystery video about <tema>. 0–5 s: soft curious piano. 5 s: deep percussion and tense strings. <segundo del bloque D>: strong hit and faster driving rhythm. <segundo de E>: dark eerie tone. <segundo de F/G>: warm hopeful ending with a playful sting. No vocals, cinematic documentary style, punchy and modern for TikTok.`

## Efectos de sonido (paso fijo, gratis con Higgsfield · Epidemic Sound)
1. `search_sound_effects` con 1 búsqueda por momento del guion (en inglés: «air raid siren», «distant explosion», «metal door slam heavy», «light bulb switch», «shovel dig», «water drip cave», «typewriter», «eerie suspense hit», «whoosh»).
2. `download_sound_effect` **una sola vez por sonido y vídeo** (la licencia cubre una pista en un vídeo; no reutilizar archivos de otro vídeo). Guardar en `audio/sfx/` (está en .gitignore: no se sube al repo). El servidor `pdn.epidemicsound.com` ya está permitido en el entorno.
3. En `plan.json`: `"sonidos": [[segundo, "audio/sfx/x.mp3", volumen, duración_máx], …]` y `"whoosh": {"archivo": "audio/sfx/whoosh.mp3", "volumen": 0.45}` (suena solo en cada `barrido` y en los cortes con `"sfx_whoosh": true`, p. ej. los gráficos).
4. Volúmenes de partida: explosión 0,45-0,7 · sirena 1,6 (viene muy baja) · puerta 0,8 · ambiente (patos, gotas) 0,35-0,45 · golpe de suspense 0,6. Un efecto por frase como mucho; el ambiente dura ≤ 2,6 s.
Mapa típico: sirena al final del gancho · explosión en cada impacto · bombilla tras el susto · ambiente del lugar al presentarlo · herramienta al «cavan» · puerta pesada en la exploración · golpe de suspense antes del nombre en clave · máquina de escribir en el nombre en clave · gotas en el abandono · luces al reabrir.

## Gráficos gratis
Línea de tiempo (año que cuenta): `kit/receta/grafico_linea.py` con un fotograma del vídeo como fondo → `clips/g01.mp4`; 1-2 por vídeo en los saltos de fecha (fin de la guerra, reapertura). Coste 0.

## Revisión de imágenes (antes de animar)
Rechazar y rehacer (0,75 cr) si: hay 2 Testigos o un extra con pajarita roja · el fondo no es el del lugar (p. ej. Gran Vía en El Capricho) · texto legible inventado · cara reconocible de persona real · objeto anacrónico · el Testigo no es 2D plano. Un texto correcto como «15 m» se acepta.

## Errores ya pagados (no repetir)
- 2026-12-11 · búnker: pocas visitas; guiones con muchas cifras (fechas, metros, kilos) → Luis fija UNA sola fecha y guion en forma de historia divertida (Biblia, «Fórmula de guion Rick's Clips»).
- 2026-12-07 · búnker de El Capricho: hoja de personaje con 2 vistas como referencia → Testigos duplicados; usar solo `c7891a5c…` y la frase «Only ONE character…».
- 2026-12-07: fondo de Gran Vía en un jardín de Alameda de Osuna → describir siempre el entorno real.
- 2026-12-07: el Testigo cayendo en picado en el plano de dron y zooms pequeños en todos los cortes → rechazados por Luis; prohibidos.
- 2026-12-07: voz de 76 s con guion de 16 frases largas → plantilla de 150-165 palabras en frases cortas; ajustar con `atempo` ≤ 1,1.
- 2026-12-07: el modelo Seedance 2.0 completo a 1080p (60 cr) fue rechazado por el plan Plus aunque había saldo → no planificar con él.
- 2026-12-07: Higgsfield rechaza más de 6 trabajos a la vez y a veces responde «Out of credits» por la cola; esperar a que acaben y reenviar, sin duplicar.
- 2026-12-07: el proxy bloqueaba `pdn.epidemicsound.com` y los sonidos no bajaban → ya añadido al entorno; si vuelve a fallar con 403, pedir añadir ese servidor.
- 2026-12-07: los efectos de Epidemic tienen licencia por vídeo → nunca subirlos al repo ni copiarlos a otro proyecto.
- 2026-12-06 · Vantyx: carteles tapando caras → carteles de cifras a y=520 o y=1150 y revisar fotogramas.
