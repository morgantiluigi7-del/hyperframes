# Arquitectura del sistema de producción · Testigo del Pasado

Versión 2 · 12-dic-2026. Sustituye a la versión 1 de esta misma mañana (en el historial de git). Aplica `kit/BIBLIA_DIRECCION.md` (qué se pide) con los seis repositorios de trabajo (cómo se hace).

**Qué cambia respecto a la v1:** la v1 inventaba un formato propio (`episodio.json`) y un control de calidad por construir (`qc.mjs`). Revisados los repositorios, ya existe un formato con su comprobador probado contra 24-26 Shorts de referencia: `film.json` + `tools/film_plan.py` de RicksClips V1.2 (42 controles, Python puro, menos de 1 s; probado hoy sobre su ejemplo: 0 fallos, 1 aviso). La v2 **adopta ese formato como columna vertebral y le añade lo que pide nuestra biblia** (objetos con anclas, verbos de interacción, bloques de guion, storyboard de 20 campos, gancho), en vez de empezar de cero.

---

## 0. Qué hace cada repositorio

| Repositorio | Papel en el sistema | Qué se usa | Licencia y límite |
|---|---|---|---|
| **RicksClips_Animation_Skill_V1.2** | **Plan y control.** El formato del episodio y los controles numéricos | `film.json`, `tools/film_plan.py` (horneado de cámara y actuación por fotograma + 42 controles), biblioteca de cámara M00-M26 con sus estaciones (`references/camera_moves/`), 50 acciones de cuerpo (`templates/motion_styles/moves/act_*.mjs`), piezas de efectos (`templates/pieces/fx/`), plantilla `PICTURE_PLAN.md`, kit de sonido (`templates/sound_kit/`), biblioteca de errores (`library/pitfall/`) | MIT. Sus fotogramas de Rick son **privados**: se miran para medir, nunca salen en un vídeo nuestro ni en una página publicada |
| **ricksclips-animation-skill** (V1.1) | Consulta: episodio completo de ejemplo (Law 11) y documentación del proceso | `docs/PIPELINE.md`, `episodes/law11/` | CC BY 4.0: si se copia algo, se cita |
| **hyperframes** | **Casa del canal y montaje final.** Aquí vive `kit/` (motor propio, biblias, receta, sonidos, marca) y aquí se monta: voz, música, efectos, subtítulos de una palabra, mezcla a −14 LUFS, MP4 final | `kit/motor3d/` (el Testigo: esqueleto, 24 caras, labios, luz por píxel), `kit/receta/montar.py`, composiciones HTML con `npx hyperframes lint` y `check` | Apache 2.0 |
| **hyperframes, rama `chrono-visual-ai-builder`** | **Constructor de mundos.** CHRONO WORLD (three.js): mundos de época con operaciones validadas, deshacer y API para IA | Plantillas `madrid_1919`, `madrid_noche`, `plaza_monumental`, `pueblo_castellano`, `puerto_1920`, `trinchera_1916`, `barrio_industrial`, `bunker`; fachadas, adoquín, tranvía, cielo, ciclo día-noche; 20 tipos de plano | Nuestro código |
| **three.js** | Motor de render común a todo (`kit/motor3d`, CHRONO WORLD y el kit de RicksClips usan three.js) | Postprocesado (profundidad de campo, bloom, desenfoque de movimiento), recortes con planos de corte (para la vista en sección), `examples/jsm` | MIT |
| **sculta** | **Objetos con forma exacta:** maquinaria, puertas blindadas, mecanismos, piezas para cortes en sección | CLI o MCP: `eval` → `.glb` + hoja de 4 vistas + plano acotado; comprobación de que las piezas se tocan sin atravesarse | GPL-3: se usa **como herramienta externa**; sus `.glb` son nuestros, pero no se copia su código dentro de `kit/` |
| **video3d-skills** | Segundo par de ojos | `critico-render/scripts/conferir.py` (pantalla negra, imagen congelada, huecos de audio, objetos que atraviesan, escena fuera de la frase), `estilo-extrator` (medir un canal nuevo) | MIT |

**Decisión de motor (una sola escena three.js por plano):** el mundo sale de CHRONO WORLD, el Testigo y los secundarios de `kit/motor3d`, los objetos protagonistas de Sculta (`.glb`), y la cámara y la actuación del horneado de `film_plan.py`. Todo se pinta en el mismo render; nada de pegar capas de motores distintos encima. Higgsfield queda fuera del flujo normal: como mucho 1-2 planos de lujo por vídeo, con las puertas de `testigo-supervision`.

```
INVESTIGACIÓN ─► GUION ─► VOZ ─► words.json ─► episodio.json ─► film_plan.py check ─► GANCHO 3 s ─► RENDER por planos ─► QC ─► MONTAJE hyperframes ─► Luis
  (dirección)   (direc.)  (auto)   (auto)        (dirección)       (auto, <1 s)       (Luis aprueba)    (auto, paralelo)   (auto)     (auto)            (aprueba)
```

---

## 1. Qué se automatiza (punto 1)

| Fase | Lo hace la máquina |
|---|---|
| Investigación | Tabla `fuentes.md` con cada dato y su fuente; aviso de cifras del guion sin fila en la tabla |
| Guion | Recuento (185-200 palabras), duración estimada a 3,0-3,2 palabras/s, frases de más de 6 palabras, posición de «Verás…», bloques de la biblia que faltan, conectores de suspense por bloque |
| Voz | Toma de ElevenLabs (Enzo), pausas, `atempo` ≤ 1,1, `words.json` palabra a palabra |
| Desglose | Lista de verbos y sustantivos de cada frase → propuesta de verbo de animación y de objeto (diccionario `verbos.json`: «abre» → `abrir`, «cava» → `cavar`…) |
| Storyboard | 14 de los 20 campos (§11), `storyboard.md` legible y hoja de miniaturas |
| Escenario | Montaje desde plantilla CHRONO WORLD + semilla + época; capas primer plano / medio / fondo comprobadas |
| Animación | Andar con pies plantados, giros, IK de mano al ancla, parpadeo, respiración, labios, inercia de bombín y manos, transiciones de cara escalonadas |
| Cámara | Trayectorias horneadas desde estaciones, suavizado, desenfoque de barrido, cámara que no entra en objetos |
| Sonido | Efecto de cada verbo y objeto en el fotograma del contacto; ambiente por lugar; mezcla y techo de efectos |
| Calidad | Los tres niveles de §10 |
| Montaje | Subtítulos de una palabra, música con «ducking», −14 LUFS, MP4 1080×1920, portada y miniatura con `kit/marca/testigo/componer.py` |

## 2. Qué es dirección manual (punto 2)

Esto no se automatiza nunca; lo hace Claude como director y lo aprueba Luis:

1. **Elegir la historia** y separar hechos de hipótesis.
2. **El gancho** (0-3 s): qué acción abre el vídeo y qué contradicción la sigue.
3. **El guion**: la persona, los chistes, la ironía, el giro del segundo 25, el bucle final.
4. **Qué objeto protagoniza cada bloque** y qué nivel de interacción (1-7) necesita.
5. **Por cada plano:** encuadre, movimiento de cámara con su motivo, acción del Testigo y expresión. La máquina propone, el director decide.
6. **La idea de cámara del vídeo** (`camera_idea` en `film.json`: una figura que une todo el vídeo, como «el reloj que se da cuerda»).
7. **La música** (prompt) y los remates cómicos de sonido.
8. **La mirada final**: hoja de contactos, `testigo-control-calidad`, `testigo-viralidad`, y el sí de Luis.

---

## 3. Bibliotecas (punto 3)

Todo en `kit/biblioteca/` (carpeta nueva; hoy las piezas están repartidas en `kit/motor3d/` y en los repositorios de la tabla), una carpeta por tipo, cada entrada con **nombre en español, versión, hoja de prueba renderizada y una línea en el `INDICE.md`**. Lo que no tiene hoja no existe. Cada episodio puede añadir entradas; ninguna se cambia sin volver a renderizar su hoja.

| Biblioteca | Carpeta | Punto de partida | Qué falta |
|---|---|---|---|
| Personaje | `personaje/` | `kit/motor3d/personaje.js` (Testigo bloqueado: bombín, pajarita, proporciones) | Hoja de giro de 8 vistas aprobada por Luis = referencia de continuidad |
| Expresiones | `caras/` | 24 en `caras.js` | Las 6 de la biblia que faltan: curiosidad, desconfianza, preocupación, concentración, satisfacción, ironía. Mezclas (sorpresa + preocupación) |
| Poses | `poses/` | 23 en `esqueleto.js` | agacharse, empujar, tirar, leer, cargar, subir escalón, asomarse |
| Acciones de cuerpo | `acciones/` | Portar de RicksClips las 50 de `motion_styles/moves/` al esqueleto del Testigo, empezando por `act_push`, `act_inspect`, `act_peek`, `act_button`, `act_tool`, `act_carry`, `act_write`, `kneel`, `sit`, `fall` | Cada una con nombre español (`empujar`, `examinar`, `asomarse`…) |
| Verbos de interacción | `verbos/` | — | §6 |
| Objetos | `objetos/` | Puertas y ventanas sueltas de `escenario.js`; props de CHRONO WORLD | Fichas de §5; formas exactas con Sculta |
| Cámara | `camara/` | `MOV` de `camara.js` + estaciones M00-M26 de RicksClips | §4 |
| Transiciones | `transiciones/` | `barrido` | push_through, foreground_wipe, look_through, dissolve en movimiento, match dissolve |
| Escenarios | `escenarios/` | 8 plantillas CHRONO WORLD + calle de Madrid de `escenario.js` | Interior de época, subterráneo (galería, pozo, bóveda, metro), §8 |
| Luz | `luz/` | `luz.js` (hora 0-24, farolas) | Interiores, velas, antorchas, linterna, rayos volumétricos |
| Ambiente | `ambiente/` | lluvia, nieve, humo en `escenario.js`; `pieces/fx` de RicksClips | polvo que cae, vapor, chispas, agua, telas al viento |
| Sonido | `kit/sonidos/` (68 propios) | + índice de `sound_kit` (`find_sound.py`) | Un sonido por verbo y por material |

**Capas de animación del personaje** (se suman de abajo arriba): locomoción → pose → acción de cuerpo → interacción (la IK de la mano manda sobre el brazo) → cara (expresión + vida + habla) → secundario (inercia de manos, codos, rodillas, bombín).

---

## 4. Cámara reutilizable (punto 4)

Cada movimiento es una receta de **estaciones** (posición, mirada, objetivo, tiempo, encuadre) que apunta a **nombres de anclas** (`testigo.cara`, `puerta_b.manilla`, `anden.fondo`), nunca a coordenadas sueltas. La misma receta sirve en cualquier escenario. `film_plan.py` la hornea y comprueba velocidades, reposos y encuadres.

| Movimiento de la biblia | Receta medida en Rick | Hoy en `camara.js` | Falta |
|---|---|---|---|
| Pull-back reveal | M04 (y M05 con grúa) | `dolly` inverso | preset `revelar` |
| Tilt reveal | M18 | — | preset `subir_mirada` |
| Object follow | M14, M15 | `seguir` (solo personajes) | seguir cualquier objeto con trayectoria |
| Orbit | M16 (solo en el pico emocional) | `orbita` | — |
| Foreground wipe | M22 | — | objeto que cruza la lente; corte al 100 % tapado |
| Push through | M07 | `empuje` | atravesar un hueco con plano de corte |
| Look through | M19 | — | máscara de cerradura, ventana o catalejo |
| Moving dissolve | M20, M21 | — | dos renders mezclados con la cámara en marcha (6-14 fotogramas) |
| Speed whip | M03 | `barrido` con desenfoque | — |
| Cutaway / rayos X | M07 + sección | — | planos de corte de three.js + geometría de Sculta |
| Reposo vivo | M00 | `fijo` | deriva lenta < 2 px/fotograma: nunca congelado |
| Cadena de atención | M10 (cara → mano → pieza → resultado → reacción) | — | **la receta clave de la biblia**: los 7 niveles de interacción en un solo vuelo |

**Menú por función narrativa** (de la biblioteca de Rick, adaptado a nuestros bloques):

| Bloque de la biblia | Movimientos |
|---|---|
| Gancho 0-3 s | M02 o M03 sobre la acción rara; M04 o M05 para revelar. Primer movimiento antes de 1 s |
| Contexto 3-10 s | M09 a lo largo de una línea del escenario, o M17 cenital y bajada; M11 para llegar al Testigo |
| Conflicto 10-20 s | M01 acercamiento lento al que habla; M02 en la palabra fuerte; M24 holandés en peligro |
| Mecanismo 20-35 s | M10 cadena de atención; M07 dentro del objeto; M06 bajando por la lista; cutaway |
| Escalada 35-48 s | M13 a lo largo de la fila; M25 mismo movimiento a dos velocidades; M23 golpe en el impacto |
| Revelación 48-58 s | M04, M05 o M12; foreground wipe o look through |
| Remate 58-70 s | M26: alejarse del resultado con el Testigo delante y acercarse a su cara para cerrar el bucle |

**Controles que ya existen** (`film_plan.py`): cortes por 10 s, % de tiempo en reposo, reposo en caras ≥ 40 %, velocidad mediana y pico, objetivo 16-55 mm, ningún giro de más de 120°, mismo encuadre sobre el mismo sujeto ≤ 3 seguidos, mezcla de tamaños de plano, cabeza fuera de la franja de subtítulos. **Se añade:** cada movimiento lleva un campo `motivo` con la palabra o la acción que lo justifica; sin motivo, fallo.

---

## 5. Continuidad de objetos (punto 5)

**Registro de objetos** en `episodio.json`, una ficha por objeto importante, declarada una vez por episodio:

```json
"puerta_b": {
  "tipo": "puerta_blindada", "fuente": "sculta:puertas/blindada_1937.glb",
  "en": "bunker", "pos": [0, 0, -3], "escala": 1.0,
  "material": "acero_remachado", "estado": "oxidado", "peso": "muy_pesado",
  "partes": { "hoja": { "eje": "y", "rango": [0, 95] }, "manilla": { "eje": "z", "rango": [0, 70] } },
  "anclas": { "frente": [0, 0, -2.2], "manilla": [0.42, 1.05, -2.95], "cerradura": [0.42, 1.2, -2.95], "hueco": [0, 1.1, -3.2], "marco_sup": [0, 2.1, -3] },
  "reacciones": { "abrir": ["polvo:marco_sup", "vibracion:0.15s", "crujido_metal"] },
  "sonido": { "contacto": "metal_golpe_suave", "giro": "cerrojo_oxidado", "abrir": "bisagra_pesada" }
}
```

- **El estado es una función del tiempo de todo el episodio**, no de cada plano: si la puerta se abre en el plano 12, en el 13 sigue abierta.
- **Objeto en la mano = hijo de la mano** entre `agarrar` y `soltar`; no puede desaparecer ni cambiar de tamaño. Control existente: «objetos sostenidos sin mano» = 0.
- **En cada corte** el QC compara posición, escala y estado de los objetos visibles a los dos lados y avisa de cualquier salto.
- **Contraplano de 180°:** el objeto compartido (mesa, mapa, puerta) sigue en cuadro (receta de cine, «anclaje en el contraplano»).
- Cada ficha lleva la **lista de anacronismos prohibidos** de su época (`testigo-rigor-historico`).

---

## 6. Interacciones físicas reutilizables (punto 6)

Un **verbo** sabe hacer una acción con cualquier objeto que tenga las anclas que necesita. Cada verbo cubre unos niveles de la biblia y trae por defecto su pose, su cara, su sonido y su reacción.

| Verbo | Necesita | Niveles | Qué hace |
|---|---|---|---|
| `mirar` | ancla | 2 | cabeza y ojos al ancla; cara `curiosidad` |
| `andar_a` | punto | — | llega y se para a distancia de brazo |
| `tocar` / `señalar` | ancla | 3 | IK de la mano hasta el ancla, sin atravesarla |
| `agarrar` / `soltar` | ancla | 3-4 | la mano se cierra; el objeto pasa a ser hijo de la mano |
| `girar` | ancla con eje | 4-5 | muñeca y pieza giran juntas |
| `empujar` / `tirar` | parte móvil | 4-5 | el cuerpo se inclina; la velocidad depende del peso |
| `abrir` / `cerrar` | puerta, cajón, tapa | 4-5-6 | la parte va de 0 a 1 con inercia y rebote; dispara `reacciones` |
| `levantar` / `dejar` | objeto suelto | 4-5 | anticipación, esfuerzo según peso, caída con física al soltar |
| `leer` / `mostrar` | documento | 4-7 | lo despliega y lo gira hacia cámara |
| `accionar` | palanca, manivela, botón | 4-5-6 | activa el mecanismo y su consecuencia |
| `reaccionar` | — | 6 | cara + pose (retroceder, saltar, encogerse) en el fotograma de la consecuencia |

- **Interacción completa = cadena de verbos.** El ejemplo de la puerta de la biblia §12 son 5 entradas: `andar_a` → `mirar` → `agarrar` → `girar` → `abrir` + `reaccionar`, con cámara M10 (cadena de atención) y transición `push_through`.
- **Nivel 7 (transformación narrativa)** lo decide la dirección: el verbo solo dispara el evento («abrir» → el plano siguiente atraviesa el hueco).
- **Física comprobada:** distancia mano-ancla durante el contacto ≤ 1 cm a escala del personaje; pies sin patinar ≤ 2 cm; ningún sólido atraviesa a un personaje (control existente).

---

## 7. Sincronía de voz, imagen y sonido (punto 7)

- **La voz manda.** Todos los tiempos se anclan a palabras con la sintaxis de `film.json`: `["puerta", 1, -3]` = 3 fotogramas antes de la primera vez que se dice «puerta». Si cambia la toma, todo se recoloca solo.
- **«La imagen cuenta lo que dice la voz»** ya está medido en `film_plan.py`: frases cuyo sujeto o acción está en pantalla ≥ 90 % y sustantivos nombrados que no aparecen en 0,5 s = 0. **Se añade:** cada verbo de acción del guion tiene su verbo de animación en ese plano, con el contacto entre 0,1 s antes y 0,2 s después de la palabra.
- **Efectos** en el fotograma del contacto, no del inicio del gesto; salen horneados en `sound_events.json` desde las mismas palabras. Un efecto por acción importante (Rick: 1-2 por 10 s; el control existe).
- **Mezcla** (hyperframes o `montar.py`): voz arriba, música con «ducking», efectos con techo, −14 LUFS ± 1.
- **Subtítulos** de una palabra, centrados; ninguna cara en la franja del 58-76 % de la altura (control existente).
- **Labios** del Testigo desde `words.json` cuando habla a cámara.

---

## 8. Escenarios históricos modulares (punto 8)

**Escenario = plantilla + época + semilla + luz.** Misma semilla, mismo escenario. Escala única: 1 unidad = 1 m.

| Kit | Fuente | Estado |
|---|---|---|
| Madrid 1880-1950 (calle, portales, tiendas, farolas, tranvía) | CHRONO WORLD `madrid_1919`, `madrid_noche`, `plaza_monumental` + `escenario.js` | Hecho |
| Castilla rural | `pueblo_castellano` | Hecho |
| Puerto | `puerto_1920` | Hecho |
| Guerra | `trinchera_1916`, `bunker` | Hecho |
| Industria | `barrio_industrial` | Hecho |
| Subterráneo (metro, viajes de agua, galerías, pozos) | por construir; formas con Sculta | **Siguiente** (Chamberí, búnkeres) |
| Interior de época | por construir | **Siguiente** |
| Antigüedad, medieval | por construir; los 40 fondos de `kit/fondos/antiguo/` sirven de referencia de ambiente, no de escenario | Después |

- **Tres capas obligatorias** por plano (biblia §7): algo en primer plano que dé paralaje, la acción en el medio y fondo con actividad. Si falta el primer plano, el compilador añade una pieza del kit (columna, farola, planta, mueble).
- **Controles existentes:** 4-8 lugares por vídeo y ninguna luz más del 75 % del tiempo (la luz cambia en el giro: mediodía → atardecer → noche azul).
- **Cortes en sección (rayos X):** plano de corte de three.js sobre la geometría, con material «sección» en la cara cortada; Sculta da la forma exacta de pozos, galerías y máquinas.
- **Rigor:** cada kit lleva su lista de anacronismos y su nota de «recreación, no documento».

---

## 9. Reducir el tiempo de producción (punto 9)

1. **Construir una vez, reutilizar siempre.** Cada episodio deja piezas en las bibliotecas; el siguiente del mismo kit cuesta mucho menos.
2. **Plantilla de episodio** `kit/plantillas/episodio_7_bloques.json` (por crear, paso 2 de la hoja de ruta): los 7 bloques de la biblia con un plano y un movimiento de cámara por defecto en cada uno.
3. **Controles antes de renderizar:** `film_plan.py check` tarda menos de 1 s y encuentra los errores de plan que antes costaban un render entero.
4. **Prueba del gancho primero** (fase 6): solo los 3 primeros segundos, a calidad final. Si no convence, se cambia antes de construir el resto.
5. **Vista previa barata:** 540×960 a 12 fps (unas 4 veces más rápida) para revisar movimiento; final a 1080×1920 y 30 fps.
6. **Render en paralelo por planos y caché:** cada plano es función del tiempo; un plano que no cambia no se vuelve a renderizar.
7. **QC automático antes de que mire nadie**, para no gastar la atención de Luis en errores mecánicos.
8. **Biblioteca de errores** `kit/biblioteca/errores/`: cada error pagado se apunta una vez, como `library/pitfall/` de RicksClips y la sección «Errores ya pagados» de la receta.

**Objetivo:** el primer episodio completo con el sistema, 3-4 sesiones; con bibliotecas llenas, un Short por sesión (render de 15-20 min con 3 navegadores en paralelo en este servidor).

---

## 10. Calidad constante (punto 10)

Tres niveles, en orden; no se pasa al siguiente sin aprobar el anterior.

**Nivel 1 · Plan (antes de renderizar, automático).** Los 42 controles de `film_plan.py` (cámara, encuadre, historia, actuación, mundo) más los nuevos de Testigo:

| Control nuevo | Umbral |
|---|---|
| Primer fotograma con acción reconocible | sí (campo `gancho.accion_f0`) |
| Movimiento en los 3 primeros segundos | sí; primer movimiento antes de 1 s |
| Palabras del guion | 185-200 |
| Bloques de la biblia presentes | 7 de 7 (o justificación) |
| Verbos de acción del guion sin verbo de animación | 0 |
| Movimientos de cámara sin `motivo` | 0 |
| Planos sin primer plano para el paralaje | avisar |
| Tramo sin evolución visual | ninguno > 2,5 s; ninguno quieto > 3 s |

**Nivel 2 · Render (después de renderizar, automático).** `conferir.py` de video3d-skills (pantalla negra, imagen congelada, huecos de audio, objetos que atraviesan, escena fuera de la frase) + comprobaciones propias: parpadeo de luminancia sin corte, personaje cortado por el borde, distancia mano-ancla, pies patinando, cámara dentro de un objeto, saltos de objetos en los cortes, subtítulos sobre caras, −14 LUFS.

**Nivel 3 · Mirada (dirección + Luis).** Hoja de contactos con un fotograma por plano y una tira de 2 fps junto a fotogramas de referencia de la misma luz (solo para medir; nunca se publican), revisión con `testigo-control-calidad`, nota de `testigo-viralidad`, y el sí de Luis.

**Puertas de aprobación de Luis:** historia → guion → voz → lista de planos (`storyboard.md`) → **gancho de 3 s** → versión completa → final. Cada sí cubre su paso entero.

---

## 11. El archivo del episodio y el storyboard de 20 campos

`episodio.json` = el `film.json` de RicksClips V1.2 (reparto, lugares, props, tomas con estaciones de cámara, actuación, tiempos anclados a palabras) **+ estas extensiones**: `bloques` (los 7 de la biblia con sus tiempos), `gancho` (acción del fotograma 0, dato, contradicción), `objetos` (fichas de §5, sustituyen a `props`), `testigo` (cadena de verbos por plano), `motivo` en cada estación de cámara, `transicion`, `ambiente`, `fuentes` (dato → fuente). Un adaptador traduce las extensiones al `film.json` que `film_plan.py` ya entiende, así se aprovechan sus 42 controles sin tocarlo.

De dónde sale cada campo del storyboard (`storyboard.md` se genera; nadie lo escribe a mano):

| # | Campo | Origen | | # | Campo | Origen |
|---|---|---|---|---|---|---|
| 1 | Número | auto | | 11 | Secundarios | dirección |
| 2 | Código temporal | auto (palabras) | | 12 | Objeto protagonista | dirección |
| 3 | Duración | auto | | 13 | Interacción física | auto desde los verbos |
| 4 | Narración exacta | auto (`words.json`) | | 14 | Ambiente | auto por lugar, dirección añade |
| 5 | Localización | auto (lugar) | | 15 | Iluminación | auto por lugar y hora |
| 6 | Encuadre | **dirección** | | 16 | Efectos visuales | auto desde reacciones |
| 7 | Posición de cámara | auto (estación) | | 17 | Efectos sonoros | auto desde verbos y objetos |
| 8 | Movimiento de cámara | **dirección** (+ motivo) | | 18 | Transición | dirección, valor por defecto |
| 9 | Acción del Testigo | **dirección** | | 19 | Continuidad con el anterior | auto (estado de objetos) |
| 10 | Expresión | **dirección** | | 20 | Continuidad con el siguiente | auto |

---

## 12. Las 9 fases con su herramienta y su puerta

| Fase | Herramienta | Sale | Puerta |
|---|---|---|---|
| 1 Investigación | `testigo-rigor-historico` | `fuentes.md`, lista de anacronismos | Datos con fuente; hipótesis marcadas |
| 2 Narrativa | `testigo-guion`, `testigo-receta-cine` | `guion.md` (7 bloques) | **Luis aprueba el guion** |
| 3 Desglose | diccionario de verbos | beats, verbos, objetos, lugares | — |
| 4 Diseño | CHRONO WORLD, Sculta, bibliotecas | fichas de objetos, escenarios con hoja | **Luis aprueba objetos protagonistas y escenarios** |
| 5 Storyboard | `episodio.json` + `film_plan.py check` | `storyboard.md`, hoja de miniaturas | 0 fallos; **Luis ve la lista de planos** |
| 6 Prueba del gancho | render de 0-3 s a calidad final | `gancho.mp4` | **Luis aprueba el gancho** |
| 7 Producción | render por planos en paralelo | planos MP4 | QC nivel 2 |
| 8 Sonido | `kit/sonidos`, música, hyperframes | mezcla | −14 LUFS, voz por encima |
| 9 Calidad y entrega | QC nivel 2 y 3, `testigo-viralidad`, `testigo-publicacion-auditoria` | MP4 final, portada, textos | **Luis da el sí final** |

---

## 13. Contradicciones (decididas el 12-dic-2026)

Al cruzar la biblia nueva con las skills que ya existían aparecían tres reglas que chocaban. Luis aprobó las tres propuestas el 12-dic-2026 y ya están aplicadas en `kit/skills/testigo-biblia-visual` y `kit/skills/testigo-receta-video`.

1. **`testigo-biblia-visual` dice «El Testigo nunca enseña la cara»** y la biblia nueva pide 15 expresiones. (Propuesta: esa regla era para la imagen generada con IA; en el motor propio el Testigo enseña la cara siempre.)
2. **`testigo-biblia-visual` prohíbe «manos que cogen o sueltan cosas» y «cambios fuertes de expresión»** en la animación, y la biblia nueva se basa justo en eso. (Propuesta: limitar esa prohibición a los clips de vídeo generados con IA, donde fallan; en el motor propio son la base.)
3. **`testigo-receta-video` fija Higgsfield y Seedance como camino normal** (≈ 85 créditos por Short) y la biblia nueva pide interacción física que la IA de vídeo no garantiza. (Propuesta: el motor propio es el camino normal, a 0 créditos; Higgsfield, 1-2 planos de lujo como mucho.)

La duración ya quedó decidida en la v1: guion de 185-200 palabras (la biblia manda sobre la receta de 150-165).

---

## 14. Hoja de ruta (cada paso se enseña antes de seguir)

| # | Pieza | Prueba que se enseña |
|---|---|---|
| 1 | Las 6 expresiones que faltan | Hoja de 30 caras |
| 2 | Adaptador `episodio.json` → `film.json` + `storyboard.md` | `film_plan.py check` sobre un plano de prueba |
| 3 | Registro de objetos + puerta blindada (Sculta) con anclas | Hoja de 4 vistas de la puerta con sus anclas marcadas |
| 4 | Verbos `mirar`, `andar_a`, `agarrar`, `girar`, `abrir`, `reaccionar` con IK de mano | Hoja de poses de contacto |
| 5 | **Prueba completa: la puerta del búnker de la biblia §12, 5 s, en la plantilla `bunker`** | Vídeo de 5 s: objetos + interacción + cámara M10 + push_through + sonido |
| 6 | Movimientos de cámara que faltan (revelar, subir_mirada, foreground_wipe, look_through, dissolve, cutaway) | Un clip de 3 s por movimiento |
| 7 | QC nivel 2 (`qc.mjs` + `conferir.py`) | Informe sobre la prueba 5 |
| 8 | Kit subterráneo + interior de época | Hoja de escenarios |
| 9 | Primer episodio entero (propuesta: Chamberí, el ejemplo de gancho de la biblia) | Guion → gancho → vídeo |

## 15. Límites, dichos claramente

- El render es por procesador, sin tarjeta gráfica: los materiales tienen un techo de detalle; no llegará al ultradetalle de la IA de vídeo ni a los renders con GPU de Rick.
- La interacción mano-objeto es lo más difícil y lo que más vale; por eso es la prueba nº 5 y va antes que el resto.
- Las multitudes serán figuras sencillas con pocas animaciones repetidas.
- Los números de los controles salen de medir los Shorts de Rick; son referencias, no leyes: un aviso con razón narrativa escrita se acepta.
