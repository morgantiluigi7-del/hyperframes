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
