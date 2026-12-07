---
name: "testigo-receta-cine"
description: "Receta de cámara y de guion «hipnótico» de Testigo del Pasado, sacada del análisis de los Shorts de Rick's Clips (número 1 del formato). Usar al escribir el guion, planificar los planos, escribir los prompts de animación y montar cualquier vídeo de Testigo; también para analizar un clip de referencia nuevo."
---

# Receta de cine y guion · Testigo del Pasado

Análisis del 7-dic-2026 sobre clips de Rick's Clips (@RicksClips3000): el de las vías del tren («Por qué no funcionan los ferrocarriles perfectos») y el del emperador y la vasija («La antigua vasija que advirtió a un imperio»). Se copia la FORMA (cámara, ritmo, manera de contar), nunca sus personajes, caras ni diseños: el Testigo es nuestro (bombín negro, pajarita roja). Complementa la biblia de producción (`kit/BIBLIA_PRODUCCION.md` del repo hyperframes) y gana en caso de conflicto.

## 1. Guion hipnótico (lo que hace que no puedas dejar de mirar)
- **Se cuenta la historia de UNA persona, no un tema.** «Es el más joven del trabajo. Su jefe…», no «Los ferrocarriles eran…». Si el hecho no tiene protagonista con nombre verificado, el protagonista es un rol genérico («el mando», «los obreros», «alguien») o el propio Testigo como testigo de la escena. Nunca se inventa una persona con nombre.
- **Frases de 3 a 6 palabras, en presente.** Una frase = un plano. Nada de subordinadas largas.
- **Cada frase deja algo abierto** para que se escuche la siguiente: «pero…», «y entonces…», «hasta que…», «así que…», «el problema es que…», pausas con puntos suspensivos antes del dato.
- **Contraste arriba/abajo, antes/después, bonito/peligroso** en frases gemelas: «Arriba, la gente pasea. Abajo… cavan.»
- **Detalles pequeños y humanos** (un gesto, un objeto, una reacción) en vez de cifras sueltas. Las cifras van solas, en frase corta, y con cartel en pantalla.
- **Gancho en la primera frase** que contradice lo que se ve («Este jardín es precioso. Y debajo… hay un búnker.»).
- **Remate final que vuelve al gancho** + pregunta a la audiencia para comentarios.
- Datos solo verificados (skill testigo-rigor-historico); el drama va en la forma de contarlo, nunca en inventar hechos.

## 2. Cámara: cambio real de ángulo, no zooms
- **Cada corte cambia de TIPO de plano; nunca dos seguidos iguales.** Rotación típica: plano general → primerísimo plano (la cara ocupa media pantalla) → plano a ras de suelo → plano inclinado (holandés) → plano por encima del hombro.
- **Objeto desenfocado en primer término** (vasija, caja, ladrillo, hierba) como si espiáramos la escena: da profundidad de cine. Pedirlo en el prompt de imagen: «out-of-focus foreground object».
- **El personaje se acerca a cámara** (se inclina, casi la toca) en vez de que la cámara haga zoom.
- **La cara del Testigo cambia en cada corte** acompañando a la palabra: desconfiado, ojos muy abiertos, sudor, sonrisa pícara. Muchos primeros planos de cara.
- **PROHIBIDO:** el mismo zoom pequeño de entrada en todos los cortes (se probó el 7-dic y queda repetitivo). El efecto de montaje se reserva para impactos (temblor) y para 2-3 momentos clave.
- **PROHIBIDO:** el Testigo cayendo o flotando en picado en planos aéreos; queda irreal. En los planos de dron no sale el personaje, o sale quieto en el suelo con escala correcta.

## 3. Un estilo de cámara por parte del vídeo
Cada bloque del guion tiene su propia «gramática»; así el vídeo no se siente repetitivo:
| Bloque | Cámara | Prompt de animación |
|---|---|---|
| Gancho / lugar bonito | Dron que desciende o barre suave | «slow cinematic drone descent / sweeping aerial» |
| Conflicto (guerra, peligro) | Cámara al hombro, temblor, planos cortos | «handheld shaky camera, quick reframes» |
| Exploración (túneles, edificios) | Travelling por pasillos, barridos laterales entre planos | «dolly forward tracking / fast whip pan» |
| Secreto / nombre en clave | Cine negro: primeros planos lentos, una sola luz | «slow dolly-in, noir, single light, shallow focus» |
| Abandono / paso del tiempo | Dron flotando lento dentro del espacio | «slow floating drone glide» |
| Remate | Acercamiento directo a la cara del Testigo | «fast push-in to his face» |

## 4. Ritmo
- Un corte con cada frase o palabra clave: 0,5-1,5 s por plano en los momentos de tensión, hasta 2-3 s en los de respiro.
- Un clip animado de 5 s da 2-3 planos si se cortan ángulos distintos (no el mismo encuadre dos veces).
- Subtítulo de una palabra en el centro, en minúsculas, cortado con la voz (ya en la biblia).

## 5. Cómo analizar un clip de referencia nuevo
1. Pedir el vídeo COMPLETO (30-60 s). Un recorte de 2 s solo enseña 3 planos y una frase: no basta para el guion.
2. Sacar fotogramas: `ffmpeg -i clip.mp4 -vf "fps=4,scale=220:-2,tile=12x1"` y revisar tipo de plano, objeto en primer término, cara del personaje y punto de corte respecto a la palabra.
3. Transcribir la voz (ElevenLabs creative_transcribe_audio) y medir: palabras por frase, conectores que dejan algo abierto, dónde va cada dato.
4. Añadir lo nuevo a esta skill (sección «Hallazgos») en vez de dejarlo en la conversación.

## Hallazgos guardados
- 2026-12-07 · vías del tren: plano general de grupo → primer plano de cara → primerísimo plano que llena la pantalla → plano a ras de suelo desde las vías → plano inclinado con cara de rabia. Narración en tercera persona sobre un solo trabajador («He's the youngest on the job. His boss…»).
- 2026-12-07 · emperador y vasija: plano general del trono con vasija desenfocada delante → plano medio del personaje junto al objeto; la expresión cambia en cada corte (desconfiado → ojos abiertos → sudor). Frase partida en golpes: «told the emperor… if this ever falls out… run.»
- 2026-12-07 · lección del Short del búnker de El Capricho: el usuario rechazó (a) el plano inicial con el Testigo cayendo en picado al jardín, (b) los zooms pequeños repetidos en cada corte. Corregido con esta receta.
