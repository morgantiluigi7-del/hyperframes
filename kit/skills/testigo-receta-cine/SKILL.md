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

## 6. Plantilla maestra (8-dic-2026): lo que se adopta
Análisis traído por Luis sobre @ricksclips3000. Se adopta lo que se puede hacer con nuestras herramientas (imagen + Seedance + motor `montar.py`); lo demás queda como referencia.
**Luz (lo que hace que no parezca barato):** en cada prompt de imagen, luz direccional marcada con haces de luz (god rays), sombras suaves en el suelo, brillos en metal, zonas en penumbra; y en el Testigo **luz de borde (rim light) del color de la luz del sitio** (naranja con velas/antorchas, azul en noche) + **sombra de contacto bajo los pies**.
**3 capas:** objeto desenfocado delante (ya estaba) + Testigo nítido + fondo con desenfoque suave (bokeh). Los brazos del Testigo pasan por delante y por detrás de los objetos.
**Actuación:** el Testigo no se pasea; se queda en su sitio y actúa con microgestos rápidos (señalar, arquear una ceja, mirar a cámara con complicidad). Los personajes históricos lo ignoran (recurso cómico fijo).
**Anclaje en el contraplano:** al cortar 180° entre dos personajes, el objeto compartido (mesa, mapa, vasija) sigue en el encuadre. Mirada coherente: si el otro está a la derecha, el Testigo mira a la derecha.
**Guion:** giro de retención hacia el segundo 25-26 («Pero había un problema que nadie calculó…»); historia real con un detalle o error pequeño que lo cambia todo; la última frase enlaza con la primera para que el vídeo haga bucle.
**Apertura alternativa al dron:** primerísimo plano de un objeto clave que se abre en 0,4 s (sube la cámara, se aleja y cambia el foco) para revelar la sala. Usar cuando el gancho es un objeto y no un lugar.
**Sonido:** whoosh en barridos (ya en el motor), sonidos reales de objetos y una capa de ambiente de época muy baja todo el vídeo (fuego, viento, multitud, eco).
**Clímax:** el Testigo inmóvil en medio del caos, con el objeto del principio.

**No se adopta (o ya lo tenemos mejor):**
- 20-24 planos: mantenemos 30-35 cortes; el ritmo actual ha dado 100.000+ en Instagram.
- Crash zoom 0,2 s y whip pan 0,15-0,25 s: ya son `golpe` y `barrido` del motor.
- Personaje recurrente con rasgo fijo: ya lo es (bombín negro + pajarita roja); no añadir gabardina ni otros rasgos.
- Datos sin fuente de la plantilla («4 veces más visitas», «hecho con Blender/Three.js») no se usan como hechos.

## 7. Mediciones de Rick's Clips (repositorios analizados el 8-dic-2026; detalle en `kit/referencias/analisis_repos_2026-12-08.md`)
- **Color**: más luz y sombras violeta, no marrones. Prompt: «bright exposure, warm key light, cool blue-violet shadows». En el montaje `"grado": "rick"` (nuestro búnker medía luz 0,31 contra 0,43-0,57 de Rick, y sombras marrones).
- **La luz cuenta la historia**: mediodía → atardecer → noche azul cuando llega la explicación.
- **Cámara a la altura de los ojos del personaje** en la mayoría de planos; inclinada (holandés) en caídas y sustos.
- **Voz más rápida**: Rick va a 3,6 palabras/s; nosotros a 2,6. Guion de 185-200 palabras para 60-66 s.
- **Guion**: 1.ª frase = el acto raro con un detalle exacto · presente desde la 2.ª · el objeto se describe sin nombrarlo hasta el final · un burlón con un chiste · una regla con número que se rompe · escalada en pasos con fecha · «Verás…» al principio (4-11 %) o en el último tercio (65-94 %), nunca en medio · la última frase es la respuesta y se corta (bucle).
- **Transiciones**: mejor seguir un objeto de un sujeto al siguiente, barrido o fundido corto al cambiar de sitio, que un corte seco entre dos planos sin relación.
- **Estilo de época para 2-3 planos «documento»** (manuscrito iluminado en la Edad Media, grabado en Florencia, mapa impreso en guerras); el resto, nuestro diorama.

## Hallazgos guardados
- 2026-12-07 · vías del tren: plano general de grupo → primer plano de cara → primerísimo plano que llena la pantalla → plano a ras de suelo desde las vías → plano inclinado con cara de rabia. Narración en tercera persona sobre un solo trabajador («He's the youngest on the job. His boss…»).
- 2026-12-07 · emperador y vasija: plano general del trono con vasija desenfocada delante → plano medio del personaje junto al objeto; la expresión cambia en cada corte (desconfiado → ojos abiertos → sudor). Frase partida en golpes: «told the emperor… if this ever falls out… run.»
- 2026-12-07 · lección del Short del búnker de El Capricho: el usuario rechazó (a) el plano inicial con el Testigo cayendo en picado al jardín, (b) los zooms pequeños repetidos en cada corte. Corregido con esta receta.
