# Biblia de producción · fórmula «muñeco 2D en mundo 3D» (6 dic 2026)

Analizada sobre dos Shorts de referencia (The Strangest Tree of World War I; Why Samurai
Feared The Flying Thunder, 59 s). Copiamos la FÓRMULA, no el diseño de sus personajes:
muñeco y caras propios (pajarita roja), para no ser marcados como contenido reutilizado.

## 5 reglas de oro
1. Contraste: personaje plano y tonto en un mundo 3D precioso.
2. Nada quieto: cada plano tiene movimiento de cámara y algo vivo (fuego, chispas, humo, cara).
3. Corte cada 1-2 s: 30-40 planos por vídeo de 60 s.
4. El objeto protagonista es 3D y realista aunque los personajes sean 2D.
5. Una palabra en pantalla cada vez, siempre en el mismo sitio.

## Personaje (mismo muñeco base; cambian sombrero, ropa y expresión)
- Cabeza: bola blanca enorme (1/3 de la altura), contorno negro grueso.
- Torso: cápsula de color plano (aquí va la ropa). Brazos/piernas: alambre negro fino.
- Proporción 1/3 cabeza, 1/3 torso, 1/3 piernas.
- Cara: cejas gruesas (lo que más expresa), ojos punto (óvalos grandes en susto), boca línea/curva/D/ola.
  Extras: gota de sudor azul, mejillas, bigote como trazo.
- Expresiones de la hoja: serio de reojo, aburrido con gota, enfadado (V), susto (ojos grandes, O),
  risa (ojos cerrados, D), concentrado.
- Ropa: 1 prenda clave + 1 sombrero clave + 1 color dominante. Nunca más.
- Integración: sombra suave en el suelo 3D, recibe la luz de la escena, interactúa con objetos 3D,
  escala humana, grupos de 2-4.

## Mundo
- 3D estilizado tipo motor de videojuego / diorama; no fotorrealista ni dibujado.
- Profundidad: primer término, personajes, fondo lejano. Cielo enorme (1/3-1/2), niebla suave.
- Luz: noche (luna grande, azul + acento naranja), atardecer (dorado lateral), nublado (difusa).
- Regla de color: fondo frío dominante + un punto cálido donde está la acción.
- Atrezo 3D realista; el objeto de la historia es el «héroe» en primer plano.
- Ambientes recurrentes: campamento nocturno con hoguera, vista aérea, pueblo con ventanas
  iluminadas, interior con farolillos, campo de batalla.

## Cámara (siempre en movimiento, lenta y suave, 1-2 s por plano)
Dron que desciende · órbita 15-30° · acercamiento lento · seguimiento a ras de suelo ·
inserto de detalle · contrapicado · plano general que avanza.
Nunca dos planos seguidos con el mismo movimiento. Corte con cada idea de la voz.
9:16, acción centrada, tercio inferior limpio para el subtítulo.
**Actualizado 7-dic-2026 (receta Rick's Clips, skill `kit/skills/testigo-receta-cine`):** cada
corte cambia de TIPO de plano (general → primerísimo plano → ras de suelo → inclinado → por encima
del hombro), objeto desenfocado en primer término, muchos primeros planos del Testigo con cara
distinta en cada corte, un estilo de cámara por bloque del guion (dron / al hombro / travelling y
barridos / cine negro / dron flotando / acercamiento final). Prohibido el mismo zoom pequeño en
todos los cortes y el Testigo cayendo en picado en planos aéreos.

## Estructura de 60 s
0-3 gancho (la acción más rara, ya en movimiento) · 3-10 situación (dron + general) ·
10-40 explicación (órbita, caras, detalle) · 40-52 clímax (contrapicado + seguimiento) ·
52-59 remate (chiste o dato final).

## Animación
Cada plano es un clip animado, no una foto con zoom: boca que habla, gesto corto, idle
(parpadeo, balanceo) y al menos un efecto de ambiente (fuego, chispas, humo, nubes, farolillos,
viento). Receta: imagen fija -> imagen a vídeo de 5 s (cámara + acción + ambiente) -> usar 1-2 s;
un clip puede dar 2 planos.

## Subtítulos, guion y audio
- Una palabra cada vez, blanca, sans muy gruesa (Montserrat ExtraBold), borde negro fino,
  centrada en el tercio inferior, minúsculas con puntuación, sin animaciones raras.
- Guion: «Por qué X temía a Y» / «El X más extraño de Y». Narrador en tercera persona, humor seco,
  frases de 5-10 palabras (una por plano), 130-150 palabras, empieza en mitad de la acción.
- Voz en off única; efecto de sonido en cada acción; música baja o ninguna.

## Prompts Higgsfield
Plano (imagen, gpt_image_2_6, 0,75 cr, referencia personaje/hoja_personaje.png):
Vertical 9:16. Stylized 3D game-engine environment, cinematic lighting, volumetric clouds,
[AMBIENTE]. Cold blue palette with warm orange accent. In it, [N] flat 2D cartoon stick figures
(reference character): big round white heads, thick black outlines, wire legs, wearing [ROPA],
expression [EXPRESIÓN]. Characters cast soft shadows on the 3D ground and are lit by the scene.
Lower third of the frame kept clean. No text.

Imagen a vídeo (siempre los tres movimientos):
Camera: [movimiento]. Characters: [acción]. Ambient: [fuego, humo, nubes]. Smooth, cinematic,
cartoon characters keep their flat 2D style.

Precios medidos (9:16, 5-6 s, con imagen inicial): Seedance 2.5 (por defecto) 35 cr;
Seedance 2.5 Flash 25; Grok Video 1.5 Lite 5; Seedance 2.0 Mini 5; Hailuo 2.3 Fast 4.
Presupuesto de un Short: ~18 imágenes (13,5 cr) + ~18 clips baratos (72-90 cr) ≈ 90-105 cr.

## Checklist por plano
[ ] Personaje igual que en la hoja · [ ] sombra y escala · [ ] cámara + efecto de ambiente ·
[ ] tercio inferior libre · [ ] movimiento distinto al plano anterior · [ ] rigor histórico.

## Física: la diferencia (regla obligatoria)
Todo lo que choca, golpea, cae o se topa con algo tiene física: peso, inercia y reacción.
Nada atraviesa nada. Los modelos de imagen a vídeo calculan la física si la acción se describe
con peso y fuerza.

Las 6 leyes:
1. Peso: lo pesado frena y arranca despacio; al frenar, el morro se hunde.
2. Acción-reacción: el que golpea empuja de verdad al golpeado.
3. Rebote y asentamiento: tras el golpe, todo rebota (suspensión, objetos) y luego se queda quieto.
4. Sacudida de cámara justo en el impacto, y después se calma.
5. Reacción retrasada: la cara del muñeco cambia ~0,5 s DESPUÉS del golpe, no a la vez.
6. Consecuencias: polvo, trozos, papeles o chispas que salen volando y caen con gravedad.

Trucos de producción:
1. Una sola acción física por clip (frenar, chocar o rebotar); tres a la vez sale como gelatina.
2. La imagen inicial es el instante JUSTO ANTES del golpe (antes - golpe - después).
3. Palabras de física en el prompt: heavy, weight, inertia, impact, recoil, bounce, settle,
   camera shake, debris flying, dust burst.
4. Modelo caro solo en planos de acción; diálogos y paisajes con modelo barato.

Plantilla de prompt de acción:
One physical action: [ACCIÓN con peso y fuerza]. [Reacción del objeto golpeado: empuje, rebote,
se asienta]. [Consecuencias: polvo, trozos, papeles vuelan y caen]. Camera shakes at the impact,
then settles. Half a second later the cartoon character reacts with [EXPRESIÓN]. The cartoon
character stays a flat 2D stick figure with thick black outline.

Checklist de física: [ ] nada atraviesa nada · [ ] el golpe empuja/mueve al golpeado ·
[ ] hay rebote y asentamiento · [ ] sacudida de cámara en el impacto · [ ] reacción de cara
retrasada · [ ] restos con gravedad · [ ] el muñeco sigue en 2D.

## Guion: entretener primero (regla obligatoria)
- Se CUENTA una historia con protagonista, problema, giro y remate; no es una lista de datos.
- Divertido: humor seco del narrador, reacciones exageradas del muñeco, un chiste cada 10-15 s.
- Fluidez: cada frase empuja a la siguiente («pero», «y entonces», «el problema es que»).
- Cada fotograma con sentido: todo lo que sale en pantalla ilustra lo que dice la voz en ese
  segundo; nada de relleno. Si un plano no aporta, se quita.
- Física clara en cada contacto (ver sección Física).
- Datos solo verificados; el humor va en el tono y en las reacciones, nunca inventando hechos.

## Guion hipnótico (7-dic-2026, receta Rick's Clips)
Historia de UNA persona o rol, no de un tema · frases de 3-6 palabras en presente, una por plano ·
cada frase deja algo abierto («pero…», «hasta que…», «así que…») · frases gemelas de contraste
(«Arriba, la gente pasea. Abajo… cavan.») · cifras solas en frase corta con cartel · gancho que
contradice la imagen y remate que vuelve a él. Detalle completo en la skill
`kit/skills/testigo-receta-cine/SKILL.md`.

## Fórmula de guion Rick's Clips (11-dic-2026 · decisión de Luis · MANDA sobre lo anterior)
Copiamos la fórmula de guion de Rick's Clips. La gente se queda por una **historia divertida**, no por datos.
Ejemplo de referencia: `projects/especial-reyes/guion_v4_historia.md`.

**Reglas fijas**
1. **Una sola fecha** en todo el vídeo (año o época). Ninguna otra cifra salvo que sea el chiste.
2. **Es un cuento con protagonista y rival**, no un documental: alguien quiere algo, algo se lo impide.
3. **Gancho = el problema visible en la 1.ª frase** y se entiende sin sonido («llega con un saco lleno de regalos… y nadie le abre la puerta»).
4. **Cada frase se puede dibujar tal cual.** Si una frase no tiene imagen, se quita.
5. **Una regla que el protagonista no conoce** («Pero aquí hay una regla…»).
6. **Burla o rechazo** de un personaje secundario con cara exagerada (la abuela que cierra la puerta).
7. **Escalada en 3 pasos**, con repetición cómica cuando pasa el tiempo («Y espera. Y espera. Y espera.»).
8. **Giro hacia el segundo 25-35** («Hasta que…») y **choque** («Esto es la guerra.»).
9. **«Verás…» en el último tercio (65-94 % del texto)**: explica en 2-3 frases cortas por qué pasa.
10. **Neutral en temas de debate**: cada bando gana algo; el vídeo no declara ganador.
11. **Final en bucle**: la penúltima frase vuelve a la imagen del gancho; la última es UNA pregunta para comentarios.
12. **Un chiste o reacción exagerada cada 10-15 s.** Frases de 3-8 palabras, en presente.
13. **Verdad y cuento separados**: el marco histórico es verdad y comprobado; los personajes inventados y sus reacciones son exageración cómica, nunca un «dato» que se pueda desmentir.
14. Longitud: 185-205 palabras (≈ 60-66 s con Enzo tras recortar pausas y `atempo` 1,1).

**Plantilla**
| Bloque | Qué pasa | Ejemplo (Reyes vs Papá Noel) |
|---|---|---|
| Gancho | Protagonista + problema visible | «Este señor llega a Madrid con un saco lleno de regalos… y nadie le abre la puerta.» |
| Situación | La única fecha, lugar, protagonista seguro de sí | «Madrid, 1935. Papá Noel acaba de aterrizar…» |
| Regla | Lo que no sabe | «Pero aquí hay una regla…» |
| Rechazo | Burla del secundario, 2 intentos | Portazo de la abuela; niños dejando zapatos |
| Espera / escalada | Paso del tiempo cómico | «Y espera. Y espera. Y espera.» |
| Giro + choque | Cambia todo | «Hasta que los nietos… le ven en la tele.» «Esto es la guerra.» |
| Verás… | La explicación corta y neutral | «Papá Noel tiene un truco… Pero los Reyes tienen cabalgata.» |
| Bucle + pregunta | Vuelve al gancho + pregunta | «La abuela sigue sin abrirle la puerta. En tu casa, ¿quién manda?» |

**Cámara y planos de esta fórmula** (del análisis fotograma a fotograma de Luis)
- Cortes cada 1,5-2,5 s (unos 30 planos); ningún plano pasa de 3 s.
- Cámara lenta: UN movimiento suave por plano (dolly-in, dolly-out con subida, travelling lateral, atravesar la escena, POV acompañante). Sin zoom digital, sin temblor, sin órbitas, sin movimientos combinados. La velocidad la dan los cortes y el parallax.
- Siempre tres capas: objeto grande delante, personaje, fondo 3D completo.
- Cara exagerada y distinta en cada plano; física con causa visible; nada se transforma en otra cosa.

## Herramienta: Sculta (11-dic-2026 · Luis la está probando)
Repositorio `morgantiluigi7-del/sculta` (fork). Motor 3D sin GPU para piezas y maquetas geométricas exactas:
exporta `.glb`, renders PNG de estudio (frente, lado, planta, isométrica) y planos SVG con medidas. **No hace personajes ni animación.**
Uso previsto en Testigo:
1. **Maquetas exactas** que la IA dibuja mal: corte del búnker a 15 m, pozos en fila con galería en pendiente, planta de un túnel, un mecanismo (engranajes, puertas). Se modela en Sculta → render isométrico → se usa como **imagen de referencia** en gpt_image para pasarlo a diorama de plastilina con el Testigo. Geometría correcta, coste 0.
2. **Planos «documento»** (SVG con medidas) para 1-2 planos de estilo plano técnico.
3. **GLB** para Blender o Three.js si un día hacemos un movimiento de cámara 3D real.
Condición: es código de terceros → se instala y ejecuta solo con el «sí» de Luis (por npm `sculta-3d` o compilando el repo).

## Sonido en cada acción (11-dic-2026 · decisión de Luis)
Librería propia en `kit/sonidos/` (68 efectos en dos tandas; ya no hace falta Epidemic para efectos sintetizados, sin derechos, reutilizables en todos los vídeos; ver su README).
- Un efecto en **cada acción física y cada corte importante**, sincronizado al fotograma con la física de la escena (portazo, rebote, salto, aparición).
- **Reyes:** `campana` cuando aparecen o mandan; `trompeta-comica` en sus gags y en los fracasos cómicos.
- **Gags:** `boing` en saltos y bombines, `rebote` en objetos que botan, `pop` en apariciones, `golpe-seco` en impactos.
- **Cambios de plano:** `whoosh-rapido` (o `whip-pan`) en cada cambio de escena; no en los reencuadres del mismo clip.
- En `plan.json`: rutas `../../kit/sonidos/<nombre>.wav`, volumen 0,3-0,55 bajo la voz.

## Control de planos del motor de papel (12-dic-2026 · tras la revisión de Luis)
- **Personajes pequeños en un decorado grande:** ningún personaje ocupa más de un tercio del alto de la pantalla salvo un primer plano pedido por el guion; en el montaje, encuadre como mucho 1,1.
- **Nadie cortado:** un personaje que asoma por una ventana lleva pared delante; nadie sale por el borde del cuadro.
- **Mismo personaje en todo el vídeo:** los planos de Higgsfield no sustituyen a un protagonista dibujado con el motor (el gancho se hace en papel).
- **Sin parpadeos:** dos objetos nunca a la misma profundidad; antes de montar, `python3 kit/receta/analizar_clips.py clips/*.mp4` debe dar «OK» en todos.

## Motor 3D propio (12-dic · kits en `kit/motor3d/`)
Método para hacer los planos con código y sin créditos (la técnica de Rick's Clips: mundo 3D en cel shading y personaje plano de tinta sobre un esqueleto 3D). Ver `kit/motor3d/README.md`.
- **Esqueleto:** 23 poses; mezcla con acción superpuesta (cadera primero, brazos +0,05 s, cabeza +0,09 s); pies plantados al andar y correr; giros en el sitio con pasitos; saltos con anticipación y rebote; mirar a cámara; respiración. Para hablar sentado: `combina('sentado', 'hablar')`.
- **Expresiones:** 24 caras; cambio escalonado cejas → ojos → boca en ~10 fotogramas; parpadeo que esconde el cambio; boca sincronizada con `words.json`.
- **Cámara:** dolly, empuje, seguir, grúa, órbita, vértigo, cenital; cortes o barridos con desenfoque real; temblor de mano suave e impactos. Un movimiento por plano.
- **Escenario:** calle de Madrid por piezas con semilla; farolas, bancos, árboles, castañero, carro, fuente; nieve, humo y ventanas que se encienden.
- **Luz:** la hora mueve el sol; la cara se ilumina con la luz real de la escena (sol, cielo, farolas, sombra del ala del sombrero).
- **Reglas:** el personaje es una lámina a su profundidad (lo tapan los objetos de delante); revisar fotogramas sueltos (`render.mjs demo f.png 30 1 "t=…"`) antes de renderizar entero; tras girar o sentarse, comprobar que las piernas no se cruzan.

## Cierre del vídeo (16-dic-2026 · estudio «Finales de Ricks Clips» · MANDA sobre el final de la fórmula del 11-dic)
Ricks cierra con el **pago físico sobre el rival** y una frase-imagen que llama al gancho; corte seco 0,05-0,5 s tras la última palabra. **No** hay pregunta de debate ni CTA en la voz, ni analogía obligatoria, ni explicación larga después del desastre. La explicación (si hace falta) va antes del pago, en 2-3 frases. El final visitable va **dentro** de la última frase; el debate («¿perfecto o con grumos?») va al comentario fijado y a la descripción. Plantillas guardadas en `kit/plantillas-ricks/`.

## Higgsfield solo anima; las imágenes salen de nuestro motor (16-dic-2026 · decisión de Luis)
Cuando un plano se haga con Higgsfield, **la imagen de partida (y la final, si hay) la renderiza nuestro motor**, nunca la genera Higgsfield. Así colores, formas, personaje y escenario son idénticos a los planos del motor. Se usa `start_image` (+ `end_image` para controlar el destino) en el modelo mini; coste solo del clip (5 créditos), sin gastar en la imagen. Cada clip se revisa contra el fotograma de partida antes de aceptarlo.
