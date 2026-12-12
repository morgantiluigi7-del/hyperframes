# Arquitectura del sistema de producción · Testigo del Pasado

Versión 1 · 12-dic-2026. Aplica `kit/BIBLIA_DIRECCION.md` (qué se pide) sobre nuestro motor propio `kit/motor3d/` (cómo se hace). Higgsfield queda como recurso opcional para 1-2 planos de lujo por vídeo; el sistema funciona entero sin él.

## 0. La idea en una frase
**Cada episodio es un archivo de texto (`episodio.json`) que describe la historia en acciones; el motor lo compila en planos, los renderiza, les pone sonido y los revisa solo.** El trabajo creativo (historia, gancho, storyboard, decisiones de cámara) lo hace la dirección; todo lo repetible lo hacen las bibliotecas y el compilador.

```
investigación ─► guion ─► voz + tiempos ─► episodio.json ─► compilador ─► render ─► QC automático ─► mezcla ─► revisión de Luis
   (manual)      (manual)   (automático)     (dirección)     (automático)  (auto)       (auto)          (auto)       (manual)
```

## 1. Qué se automatiza y qué es dirección manual (puntos 1 y 2)

| Paso | Automático | Dirección (Claude + aprobación de Luis) |
|---|---|---|
| Investigación | Tabla de fuentes, detector de cifras sin fuente | Elegir la historia, separar hecho de hipótesis |
| Guion | Recuento de palabras (185-200), duración estimada, posición de «Verás…», frases > 6 palabras | Escribir la historia, el gancho, los chistes |
| Voz | Enzo, recorte de pausas, `atempo`, `words.json` palabra a palabra | Aprobar la toma |
| Desglose | Lista de verbos y sustantivos de cada frase → sugerencia de acciones y objetos | Decidir qué objeto protagoniza cada bloque |
| Storyboard | Rellena 14 de los 20 campos (tiempos, narración, luz por defecto, sonido por verbo, transición, continuidad) | Encuadre, movimiento de cámara, acción y expresión de cada plano |
| Escenarios | Montaje modular desde piezas de época con semilla fija | Elegir época, lugar y capas |
| Animación | Caminar, IK, pies apoyados, parpadeos, respiración, labios, inercia, física | Momentos clave (poses y expresiones por palabra) |
| Cámara | Trayectorias, suavizado, desenfoque de barrido, colisiones | Qué movimiento y por qué |
| Sonido | Efectos colocados en el fotograma de contacto, mezcla a −14 LUFS, voz por encima | Música (prompt) y remates cómicos |
| Control de calidad | Ver §10 | Mirada final y aprobación de Luis |

## 2. Bibliotecas (punto 3)
Todo vive en `kit/motor3d/` y se llama por nombre desde `episodio.json`.

| Biblioteca | Archivo | Hoy | Falta |
|---|---|---|---|
| Poses | `esqueleto.js` → `POSES` | 23 | agacharse, empujar, tirar, leer, cargar, subir escalón, asomarse |
| Expresiones | `caras.js` → `EXPR` | 24 | **curiosidad, desconfianza, preocupación, concentración, satisfacción, ironía** (las 15 de la biblia quedan cubiertas al añadir estas 6) |
| Ciclos | `esqueleto.js` | andar, correr, girar en el sitio, saltar | puntillas, cojear, empujar andando, subir escaleras |
| Gestos de vida | `caras.js` → `vida()` | parpadeo, microsacadas, respiración | mirar alrededor, rascarse, ajustar bombín |
| Habla | `caras.js` → `habla()` | visemas desde `words.json` | — |
| Cámara | `camara.js` → `MOV` | fijo, dolly, empuje, seguir, grúa, órbita, vértigo, cenital, barrido | los de §4 |
| Interacciones | `interacciones.js` (nuevo) | — | ver §6 |
| Objetos | `objetos/` (nuevo) | puertas y ventanas sueltas en `escenario.js` | ver §5 |
| Escenarios | `escenario.js` → piezas | calle de Madrid 1900-1950 | ver §8 |
| Luz | `luz.js` | hora del día, sol, farolas, noche | interiores, velas, antorchas, rayos volumétricos |
| Sonidos | `kit/sonidos/` | 68 efectos propios | se amplían por tandas con Muse |

**Regla de nombres:** cada entrada tiene nombre en español, una hoja de prueba renderizada (`hoja_*.png`) y una línea en `README.md`. Lo que no tiene hoja no existe.

**Capas de animación del personaje** (de abajo arriba, se suman):
1. Locomoción (camino `[t, x, z]` → andar, correr, girar, saltar).
2. Pose del cuerpo (por palabra o por tiempo, con transición escalonada cuerpo → brazos → cabeza).
3. Interacción (IK de mano hacia un ancla de objeto; manda sobre los brazos de la pose).
4. Cara (expresión + vida + habla).
5. Secundario (inercia de manos, codos, rodillas y bombín).

## 3. `episodio.json`: el formato único
Un episodio entero en un archivo legible. Ejemplo del plano del búnker de la biblia (§12):

```json
{
  "voz": "audio/voz.mp3", "palabras": "audio/words.json",
  "escenarios": { "bunker": { "tipo": "interior_hormigon", "epoca": 1937, "semilla": 4, "luz": { "hora": "linterna" } } },
  "objetos": { "puerta_b": { "tipo": "puerta_blindada", "en": "bunker", "pos": [0, 0, -3] } },
  "personajes": { "testigo": { "tipo": "testigo" } },
  "planos": [
    { "id": 12, "desde": "palabra:sellada", "dur": 5, "escenario": "bunker",
      "testigo": [
        { "t": 0,   "accion": "andar_a", "objetivo": "puerta_b.frente" },
        { "t": 1,   "mira": "puerta_b.cerradura", "cara": "curiosidad" },
        { "t": 2,   "accion": "agarrar", "objeto": "puerta_b.manilla" },
        { "t": 3,   "accion": "girar", "objeto": "puerta_b.manilla", "grados": 70 },
        { "t": 4,   "accion": "abrir", "objeto": "puerta_b", "k": 0.35, "cara": "sorpresa", "pose": "retroceder" }
      ],
      "camara": [
        { "t": 0, "mov": "seguir", "desde": "detras", "plano": "medio" },
        { "t": 1, "mov": "empuje", "hacia": "puerta_b.cerradura", "plano": "primer" },
        { "t": 2, "mov": "fijo", "plano": "macro", "sujeto": "puerta_b.manilla" },
        { "t": 4, "mov": "empuje", "hacia": "puerta_b.hueco", "transicion": "push_through" }
      ],
      "ambiente": ["polvo:puerta_b.marco@3.2"],
      "sonido": "auto"
    }
  ]
}
```
- `desde` acepta segundos o `palabra:<palabra>` (la n-ésima con `palabra:<palabra>#2`); así los planos siguen a la voz aunque se cambie la toma.
- `"sonido": "auto"` coloca los efectos de cada verbo (pasos, contacto metálico, giro, crujido, polvo) en su fotograma.
- El compilador rellena los 20 campos del storyboard y genera `storyboard.md` para que Luis lo lea sin abrir el JSON.

## 4. Cámara reutilizable (punto 4)
Cada movimiento es una función `(t, contexto) → {posición, mirada, fov}` que se apunta a **nombres** (`testigo.cara`, `puerta_b.manilla`), nunca a coordenadas sueltas. Así el mismo movimiento sirve en cualquier escenario.

| Movimiento de la biblia | Estado | Cómo |
|---|---|---|
| Pull-back reveal | Se hace hoy con `dolly` inverso | Añadir preset `revelar` (empieza en macro, acelera, frena en general) |
| Tilt reveal | Falta | Preset `subir_mirada`: gira solo el ángulo vertical |
| Object follow | Hoy `seguir` (personajes) | Generalizar a cualquier objeto con trayectoria |
| Orbit | Hecho (`orbita`) | — |
| Foreground wipe | Falta | Objeto de primer plano que cruza la lente; el corte cae cuando tapa el 100 % |
| Push through | Falta | `empuje` que atraviesa un hueco con plano de recorte; corte invisible al otro lado |
| Look through | Falta | Máscara (cerradura, ventana, catalejo) sobre el plano siguiente |
| Moving dissolve | Falta | Dos renders mezclados mientras la cámara sigue moviéndose |
| Speed whip | Hecho (`barrido`, con desenfoque) | — |
| Cutaway / rayos X | Falta | Plano de corte que oculta media escena + material «sección»; aquí Sculta sirve para la geometría exacta |

**Reglas que comprueba el compilador:** un movimiento por plano (salvo transición), ningún movimiento sin `motivo` o sin acción asociada, ningún encuadre repetido dos planos seguidos, alternancia de tamaños (macro … general), la cámara nunca dentro de un objeto (ya nos pasó con la farola).

## 5. Continuidad de objetos (punto 5)
**Registro de objetos:** cada objeto importante se declara una vez por episodio con un id y una ficha:

```
id, tipo, escenario, pos, escala, material, estado (nuevo/gastado/roto),
partes móviles (con su rango: puerta 0-1, cajón 0-0,4 m, palanca −30°-30°),
anclas (manilla, cerradura, borde, hueco, centro), peso aparente, sonido propio
```
- El **estado se calcula en el tiempo**, no por plano: si la puerta se abre en el plano 12, en el plano 13 sigue abierta porque su valor `k(t)` es una función de todo el episodio.
- Un objeto que el Testigo coge pasa a ser hijo de su mano hasta que lo suelta (`agarrar` / `soltar`); no puede desaparecer ni cambiar de tamaño.
- El QC compara en cada corte la posición y escala de los objetos que aparecen en los dos lados y avisa si algo salta.

## 6. Interacciones físicas reutilizables (punto 6)
Un **verbo** es una pequeña receta que sabe cómo se hace la acción con cualquier objeto que tenga las anclas necesarias:

| Verbo | Necesita | Qué hace (niveles de la biblia) |
|---|---|---|
| `mirar` | ancla | atención: cabeza y ojos al ancla, cara `curiosidad` |
| `andar_a` | punto | se acerca y se para a distancia de brazo |
| `tocar` / `señalar` | ancla | contacto: IK de mano hasta el ancla, sin atravesarla |
| `agarrar` / `soltar` | ancla | contacto y manipulación: la mano cierra; el objeto pasa a la mano |
| `girar` | ancla con eje | manipulación: rota la muñeca y la parte móvil a la vez |
| `empujar` / `tirar` | parte móvil | manipulación con peso: el cuerpo se inclina, la velocidad depende del peso |
| `abrir` / `cerrar` | puerta, cajón, tapa | reacción: la parte móvil va de 0 a 1 con inercia y rebote |
| `levantar` / `dejar` | objeto suelto | peso aparente: anticipación, esfuerzo, objeto con física al soltar |
| `leer` / `mostrar` | documento | lo despliega, lo gira hacia cámara |
| `accionar` | palanca, manivela, botón | activa un mecanismo con su consecuencia |

- **Contacto real:** la mano llega por IK al ancla; el QC mide la distancia mano-ancla durante el contacto (tolerancia 1 cm a escala del personaje).
- **Reacción y consecuencia** vienen de la ficha del objeto (polvo, vibración, sonido, rebote) y de la física determinista que ya tenemos (`fisica.js` del laboratorio, a portar al motor 3D).
- **Transformación narrativa** la decide la dirección: el verbo solo dispara el evento (`abrir` → plano siguiente `push_through` al hueco).

## 7. Sincronía de voz, imagen y sonido (punto 7)
- La **voz manda**. `words.json` da el tiempo de cada palabra; todo se ancla a palabras, no a segundos.
- **Regla de la biblia «la imagen cuenta lo que dice la voz»:** cada verbo de acción del guion («abre», «cierra», «cava») tiene que tener su verbo de animación en ese plano, con el contacto cayendo entre 0,1 s antes y 0,2 s después de la palabra. El compilador avisa de los que faltan.
- **Efectos:** se colocan en el fotograma del contacto (no del inicio del gesto). Cada verbo y cada objeto traen su sonido por defecto de `kit/sonidos/`.
- **Mezcla:** voz −14 LUFS por encima; música con «ducking» bajo la voz; efectos con techo para no saturar (la biblia pide evitar saturación; hoy llevamos 57 efectos en 62 s, el compilador limitará a uno por acción importante).
- **Labios** del Testigo cuando habla a cámara, desde las mismas palabras.

## 8. Escenarios históricos modulares (punto 8)
**Kit de época** = un juego de piezas con la misma escala (1 unidad = 1 m), paleta y materiales:

| Kit | Piezas |
|---|---|
| Madrid 1880-1950 (hecho en parte) | calle, casas, portales, tiendas, farolas, carros, tranvía, metro (andén, túnel, azulejos) |
| Interior de época | paredes, suelo, ventanas, puertas, muebles, lámparas, chimenea |
| Subterráneo | galería, pozo, bóveda de ladrillo, hormigón, puerta blindada (búnker, viajes de agua, metro) |
| Antigüedad | templo, columnas, mercado, murallas, barcos, pirámides |
| Medieval | castillo, muralla, puente levadizo, plaza, iglesia |

- Cada escenario = **tipo + semilla + época**: se monta solo con piezas al azar fijo, y la dirección coloca los objetos protagonistas.
- **Tres capas obligatorias** (la biblia §7): el compilador comprueba que cada plano tenga algo en primer plano (para el paralaje), la acción en el medio y fondo con actividad; si falta, añade una pieza de primer plano del kit.
- **Formas exactas** (cortes, pozos, pirámides): Sculta da la geometría y el motor la viste con nuestros materiales.
- **Rigor:** cada kit lleva su lista de anacronismos prohibidos (testigo-rigor-historico) y el compilador la aplica a las piezas.

## 9. Reducir tiempo de producción (punto 9)
1. **Construir una vez, reutilizar siempre:** cada vídeo añade piezas a las bibliotecas; el siguiente vídeo del mismo kit cuesta mucho menos.
2. **Plantillas de episodio:** la estructura de 7 bloques de la biblia viene como `episodio.json` de partida, con un plano por bloque ya puesto.
3. **Prueba del gancho primero (fase 6):** solo 3 s renderizados; si no convence, se cambia antes de gastar el resto.
4. **Render barato antes del bueno:** vista previa a 540×960 y 12 fps (unos 4 veces más rápida) para revisar movimiento; el final a 1080×1920 y 30 fps.
5. **Render en paralelo por planos** y caché: un plano que no cambia no se vuelve a renderizar.
6. **Revisión automática** antes de que lo mire nadie (§10), para no gastar la atención de Luis en errores mecánicos.

**Objetivo de ritmo:** el primer vídeo con el sistema completo, 3-4 sesiones; con bibliotecas llenas, un Short por sesión (render 1-2 h corriendo solo).

## 10. Calidad constante (punto 10)
**QC automático** sobre cada render (`kit/motor3d/qc.mjs`, a construir; parte ya existe en el analizador de clips):

| Comprobación | Umbral |
|---|---|
| Fotogramas negros o vacíos | 0 |
| Parpadeo (cambio brusco de luminancia sin corte) | 0 |
| Personaje fuera de encuadre o cortado por el borde | 0 (salvo plano que lo pida) |
| Tamaño del personaje en plano general | ≤ 1/3 de la altura |
| Mano-ancla durante un contacto | ≤ 1 cm |
| Pies patinando en apoyo | ≤ 2 cm |
| Piernas cruzadas o miembros desconectados | 0 |
| Cámara dentro de un objeto | 0 |
| Duración de plano | 1-2,5 s de media; ninguno quieto > 3 s |
| Encuadre repetido en planos seguidos | 0 |
| Gancho: movimiento en los 3 primeros s y acción en el primer fotograma | sí |
| Subtítulos sobre caras | 0 |
| Volumen | −14 LUFS ± 1 |

Después del QC automático: hoja de contactos con un fotograma por plano, revisión con testigo-control-calidad y nota de testigo-viralidad, y luego Luis.

## 11. Qué falta construir (hoja de ruta)
Orden pensado para que cada paso se pueda ver y aprobar:

| # | Pieza | Por qué primero |
|---|---|---|
| 1 | Las 6 expresiones que faltan + hoja | Rápido; cierra la lista de la biblia |
| 2 | Registro de objetos + `puerta` y `cajón` con anclas | Base de toda interacción |
| 3 | Verbos `mirar`, `andar_a`, `tocar`, `agarrar`, `girar`, `abrir` con IK de mano | La biblia pide manos que tocan |
| 4 | **Prueba: el plano del búnker de la biblia (§12), 5 s** | Demuestra objetos + interacción + cámara juntos |
| 5 | `episodio.json` + compilador + `storyboard.md` | Ya con algo que compilar |
| 6 | Movimientos de cámara que faltan (revelar, subir_mirada, push_through, foreground_wipe, look_through, dissolve, cutaway) | Transiciones creativas |
| 7 | QC automático (`qc.mjs`) | Calidad constante |
| 8 | Kit interior + kit subterráneo | Los próximos temas (búnker, viajes de agua, metro) |
| 9 | Secundarios y multitudes, luz volumétrica, macro con desenfoque | Mundo vivo |

**Huecos que conviene saber (sinceridad):**
- El render es por procesador, sin tarjeta gráfica: el detalle de materiales tiene un límite; nunca llegará al ultradetalle de la IA de vídeo.
- La interacción mano-objeto es lo más difícil de todo el sistema y lo que más vale; por eso es la prueba nº 4.
- Las multitudes se harán con figuras sencillas y pocas animaciones repetidas.

## 12. Cambios respecto a lo anterior
- El guion pasa a **185-200 palabras** (antes 150-165 en la receta). Prevalece esta biblia.
- La fórmula de guion de Rick's Clips (11-dic) sigue valiendo para la historia; esta biblia añade la estructura en 7 bloques y la regla «narración = acciones físicas».
- La fase 6 (prueba del gancho) se suma a los pasos de la receta como puerta obligatoria antes de producir el resto.
