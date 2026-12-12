# EPISODE_SPEC — Papá Noel vs Reyes Magos

Short vertical de Testigo del Pasado: 1080x1920, 30 fps, 37,96 s (bucle sin costura: la última
palabra «y» enlaza con la primera, «te dejan solo un día antes del cole»).

La directiva pedía un `EPISODE_SPEC.md` que no estaba en ningún repositorio, así que este documento
lo sustituye: es la escaleta que se ha producido. Los tiempos salen de la voz real (alineación palabra
a palabra con ElevenLabs Scribe) y los calcula `tools/config.py`; no se escriben a mano.

## Fuentes de verdad

| Qué | Archivo |
|---|---|
| Voz (Enzo, es-ES, atempo 1,1) | `audio/voz.wav` (no se sube al repo) |
| Palabras con tiempos | `audio/words.json` |
| Escenas, subtítulos y efectos con segundo y fotograma | `render_config.json` (copia en `kit/motor3d/episodios/papa_noel_config.json`) |
| Escenas en 3D, cámaras y transiciones | `kit/motor3d/episodios/papa_noel.js` |
| Música, ducking, efectos y montaje final | `tools/mezcla.py` |

## Escenas

Hora del día: 8:36 en el cole, 12:48 en diciembre (luz cálida, rayos de sol a 35°) y 18:40 en enero
(azul frío, sin rayos). Una sola calle 3D sirve para todo el episodio; cambian la luz, los carteles y el reparto.

| # | Tiempo (s) | Entrada | Lo que se ve | Cámara | Sonido |
|---|---|---|---|---|---|
| 1 | 0,00–1,82 | corte | El Testigo ante la pancarta «7 ENERO: COLE» | dolly lento hacia la puerta, sube la mirada | campana |
| 2 | 1,82–3,71 | iris | Calle nevada de diciembre, pancarta «25 DIC», árbol al fondo | grúa que baja de 6 m a la altura de los ojos | whoosh |
| 3 | 3,71–6,33 | corte | Papá Noel le convence junto al árbol y los regalos | órbita de 30° | cascabeles, papel |
| 4 | 6,33–8,73 | corte | Zapatos de Reyes solos con telaraña y cartel «6 ENERO» | dolly desde el suelo que sube y descubre el árbol | whoosh |
| 5 | 8,73–10,30 | push through | El Testigo abre un regalo: la tapa salta en «estrenas» | dolly de cerca | papel, pop |
| 6 | 10,30–12,52 | corte | Cartel «TEAM PAPÁ NOEL», el Testigo saluda | travelling lateral | trompeta |
| 7 | 12,52–15,46 | corte | Primer plano de Papá Noel hablando; sonrisa de dientes cuadrados en «sonrisa» | empuje lento | — |
| 8 | 15,46–16,75 | corte | Papá Noel se despide y se va | dolly | cascabeles |
| 9 | 16,75–21,72 | fundido | El Testigo celebra con los brazos arriba: el paraíso | órbita; termina con zoom a la etiqueta azul | fanfarria, brillo |
| 10 | 21,72–25,76 | match cut | Enero: los vecinos vuelven con cajas gigantes | cámara baja que sube mientras se acercan | golpe grave, pasos |
| 11 | 25,76–27,24 | corte | El Testigo con lupa sobre sus zapatos vacíos; cartel «0€ ENERO» | golpe de zoom a los zapatos | ding |
| 12 | 27,24–30,23 | corte | Un niño pasa con el regalo estrella azul; al Testigo le salta el bombín en «Reyes» | dolly detrás del Testigo | swoosh grave |
| 13 | 30,23–32,94 | iris | Los tres Reyes asoman tras un muro; sonrisa de dientes cuadrados | empuje hacia Melchor | parpadeo, brillo |
| 14 | 32,94–35,38 | corte | Gaspar señala con el cartel «TRAIDOR»; carcajada en «gordo» | órbita alrededor del grupo | tambor cómico |
| 15 | 35,38–37,96 | fundido | Los Reyes se marchan; vuelve la pancarta del cole | grúa que se eleva | whoosh, campana (enlaza el bucle) |

## Reglas aplicadas

- Ningún fotograma quieto: cada escena mueve la cámara de principio a fin.
- Contorno de tinta en todo (1,5–2 px a 1080), rayos de sol #FFE885 al 22 % a 35° solo en diciembre.
- El Testigo y los demás respiran con escala vertical 0,97–1,03 al ritmo de la voz.
- Subtítulos palabra a palabra: Montserrat Black 76 px, blanco con trazo negro de 8 px, centro en
  X 50 % e Y 72 % (1382 px), entrada de 1,15 a 1,0 en 3 fotogramas.
- Transiciones: iris de 8 fotogramas, fundido de 9, push through de 10, match cut de 12 sobre el azul #1E6FD9.
- Música propia: alegre (pizzicato, 132 bpm) hasta «Luego llega enero» y grave y tensa desde ahí;
  baja 18 dB cuando habla la voz.

## Diferencias con la directiva

- Duración 37,96 s en vez de ~33,5 s: la voz original duraba 44,5 s; se recortaron las pausas y se
  aceleró al máximo que permite la receta (atempo 1,1). Para llegar a 33,5 s hay que acortar el texto.
- No llegó `protagonist_sheet.png`: el Testigo se dibuja con el motor. `tools/extraer_sprites.py`
  queda listo (relleno desde los bordes, nunca por color) para cuando llegue la hoja.
