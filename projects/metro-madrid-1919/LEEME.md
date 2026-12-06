# Testigo del Pasado · Madrid 1919, el primer metro (v1)

Proyecto completo del vídeo (7:58, 1920x1080, 30 fps). Todo está hecho con código: no hace falta ningún programa de pago.

## Qué hay dentro
- `montaje/world.js`: el mundo 3D (Sol, Gran Vía, Cibeles, mapa de la línea 1) y el dibujo de los personajes.
- `montaje/director.js`: subtítulos karaoke, rótulos, cámaras del primer minuto (planos 1-8) y `renderAt(t)`.
- `montaje/scenes.js`: escenarios y cámaras de los planos 8a-42 (ministerio, banco, túnel, andén, vestíbulo, vagón, cabina, Chamberí).
- `montaje/timeline.json`: cada plano con su voz, tiempos y palabras (de ElevenLabs). Lo genera `timeline.py`.
- `montaje/montaje.html`: la página que se dibuja. Se reconstruye con `bash build.sh` (une world + director + scenes + timeline).
- `montaje/three.min.js`: Three.js r128 local.
- `voces/`: narración de Enzo (n01-n14) y personajes (p01-p11), más los tiempos palabra a palabra.
- `musica/`: las 8 pistas de Gemini, una por capítulo.

## Cómo sacar el vídeo
Necesita Node con Playwright (Chromium), Python 3 y ffmpeg. Las fuentes van incluidas en `montaje/fonts/` (licencia OFL): no hace falta instalar nada más.
1. `cd montaje && bash build.sh`
2. Probar fotogramas sueltos: `node still.js 2 40 120` (crea st_2.jpg, etc.; los tiempos se ordenan solos).
3. Fotogramas del vídeo (se puede repartir en varios procesos; el resultado es idéntico al de un render seguido):
   `node render.js 0 120 frames & node render.js 120 240 frames & node render.js 240 360 frames & node render.js 360 478 frames & wait`
   Comprobación de que dos arranques distintos dan los mismos píxeles: `node verify_determinism.js 240 4`
4. Audio: `python3 mixall.py` (voz + música con la música bajando cuando se habla).
5. Unir: `ffmpeg -framerate 30 -i frames/f%05d.jpg -i ../salida/audio.wav -c:v libx264 -crf 20 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5 -c:a aac -b:a 192k -shortest ../salida/metro-madrid-1919.mp4`

## Reglas del canal que hay que respetar al pulirlo
- Arquitectura y objetos de 1919 o antes; datos verificados.
- La gente no atraviesa edificios ni fuentes; personajes de perfil al cruzar, de frente o de espaldas, nunca deslizándose.
- Personajes siempre con animación fluida.
- El reloj de arena aparece exactamente 6 veces (cartel de Sol, estantería del ministerio, caja del túnel, banco del andén, portaequipajes del vagón y cuadro de Chamberí).
- El hombre del sombrero gris sale en cada capítulo.
- Planos prohibidos: travelling lateral. (Desde la etapa 4, a petición del autor, se permiten el contrapicado y el plano holandés.)

## Pendiente conocido
- En el mapa, el título "LÍNEA 1 · 1919" se cruza un momento con los subtítulos.
- En el banco, el rótulo "19 enero 1917" queda encima del cartel del banco.
- La boca de metro de Sol es aproximada (faltan fotos de época).

## Remasterización · registro de cambios
### Etapa 1 · motor reproducible (sin cambios visuales intencionados)
- `renderAt(t)` ya no depende de la historia del render: la lógica (cámaras, visibilidad de actores, gente que camina, parpadeos, el destello de la foto del plano 26b) avanza en pasos fijos de 1/30 s desde 0 y solo se dibuja el fotograma pedido. Antes, repartir el render en 4 procesos hacía saltar a la gente en 2:00, 4:00 y 6:00, y los destellos de corte desaparecían entre 4:48 y 6:00 pero volvían después. Solo admite tiempos crecientes; para volver atrás hay que recargar la página.
- `render.js` y `still.js` ya no necesitan fotogramas de calentamiento y paran con un error claro si la página no carga.
- Texturas de madera, tierra y polvo: generador con semilla propio (antes `Math.random`, distinto en cada proceso). La disposición de la ciudad y la gente no cambia.
- Fuentes incrustadas: Montserrat ExtraBold (subtítulos y rótulos), Gelasio servida con el nombre «Georgia» (mismas medidas; carteles 3D) y Archivo en peso 900 (etiquetas del mapa). La página espera a que estén cargadas antes de dibujar las texturas.
- `timeline.py` funciona desde cualquier carpeta y reproduce exactamente `timeline.json`, incluido el recorte de p08 (la frase del conductor venía repetida) que antes estaba hecho a mano.
- `mix.py` y `mixall.py` funcionan desde cualquier carpeta.
- `package.json` marca la carpeta como CommonJS para poder ejecutar los scripts dentro del repositorio.


## Etapa 4 · Remaster visual (estilo «short»)

- `prelude.js`: materiales MeshStandard en lugar de toon, sin contornos en el decorado, suciedad procedimental en texturas y carga de fotos CC0 (`texturas/`, ver `texturas/CREDITOS.md`). Las texturas son genéricas (adoquín, ladrillo, madera, azulejo, balasto, cielos) y no se presentan como documento histórico.
- `remaster.js`: tono ACES, sombras suaves, cielos fotográficos, cortes internos cada 1-2 s alineados con palabras (acercamiento, contrapicado, holandés, gran angular), subtítulo de una palabra con golpe de escala.
- `world.js`: variantes fijas por persona (complexión, pelo, barba, chaleco con cadena, cuadros, gafas, ojeras, gorra a rayas, cejas y bocas más expresivas). Todo sale de semillas: el render sigue siendo determinista.
- Exportación final: H.264 CRF 20, bt709, audio AAC 48 kHz normalizado a -14 LUFS.
