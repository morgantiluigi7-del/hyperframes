# CHRONO WORLD — Documentación de la API

CHRONO WORLD es **un solo motor** con dos puertas de entrada:

| Puerta                                 | Quién la usa              | Cómo modifica el mundo                        |
| -------------------------------------- | ------------------------- | --------------------------------------------- |
| Editor visual 3D (`world-editor.html`) | Personas                  | Envía operaciones validadas a `WorldDocument` |
| API / servidor / CLI / scripts         | IA (Claude Code, agentes) | Envía **las mismas** operaciones validadas    |

No existe ningún otro camino para cambiar un mundo: todo cambio es una **operación** (`src/world/operations.ts`) que se valida (tipos, rangos, ids, recursos), se aplica de forma atómica, se puede deshacer y queda en el registro de cambios con su origen (`editor`, `ai`, `script`, `system`).

---

## 1. Arranque rápido

```bash
npm run world:server            # servidor local en http://127.0.0.1:4317 (solo localhost)
npm run world:editor            # editor visual (Vite) — se conecta al servidor si está activo
npm run world -- templates       # mundos listos para rodar
npm run world -- new "Madrid 1919" --template madrid_1919
npm run world -- apply <worldId> examples/world/cinematic-shots.json
npm run world -- run <worldId> scripts/world/cinematic-sequence.ts
npm run world:demo              # prueba obligatoria de 8 pasos (editor + IA sobre el mismo mundo)
```

### Seguridad del servidor

- Escucha **solo en `127.0.0.1`**. Para exponerlo hay que cambiar `CHRONO_HOST` explícitamente (avisa por consola).
- Todas las rutas `/api/*` salvo `/api/health` exigen `Authorization: Bearer <token>`.
  El token se lee de `CHRONO_TOKEN` o se genera en `.chrono/token` (permisos 600, ignorado por git).
- Rechaza cabeceras `Host` / `Origin` no locales (protección contra DNS rebinding).
- Límite de tamaño de cuerpo y validación completa de cada comando.

Variables: `CHRONO_PORT` (4317), `CHRONO_HOST` (127.0.0.1), `CHRONO_WORLDS_DIR` (`worlds`), `CHRONO_TOKEN`.

---

## 2. API TypeScript (`ChronoWorldAPI`)

```ts
import { WorldDocument } from "./src/world/document";
import { ChronoWorldAPI } from "./src/world/api";
import { createEmptyProject } from "./src/world/project";

const doc = new WorldDocument(createEmptyProject({ name: "Madrid 1919" }));
const world = new ChronoWorldAPI(doc, { source: "ai" });

const casa = world.createBuilding({
  assetId: "building_madrid_1919",
  position: [-8, 0, 0],
  rotation: [0, 90, 0],
  floors: 5,
});
const calle = world.createStreet({ assetId: "street_cobblestone_1919", length: 80 });
const farola = world.createObject({ assetId: "lamp_post_1919", position: [-6.2, 0, 4] });
const paseante = world.createCharacter({ assetId: "man_suit_1919", position: [-3, 0, -12] });
// Imágenes: recorte que mira a cámara, panel en una pared o calcomanía en el suelo
const cartel = world.createImage({
  uri: "/images/cartel.png", // o data:image/png;base64,… o https://…
  mode: "upright",
  width: 1.2,
  height: 1.8,
  position: [-7.95, 1.2, 3],
  rotation: [0, 90, 0],
});
world.animateEntity({
  entityId: paseante,
  keyframes: [
    { time: 0, position: [-3, 0, -12] },
    { time: 10, position: [-3, 0, 12] },
  ],
});

// Cine: un plano de grúa y una secuencia completa
const grua = world.createShot({ type: "crane_up", subjectId: casa });
const secuencia = world.createCinematicSequence({ subjectId: casa, style: "epic" });

world.transaction("Varios cambios en un paso", (w) => {
  /* … todo o nada … */
});
world.undo();
const json = world.exportScene(); // contenido de .chrono-world.json
```

Cada método `createX` devuelve el id creado; `animateX` devuelve el id de la línea de tiempo;
`createCinematicSequence` devuelve el id de la secuencia. Los errores lanzan `ChronoApiError` con `issues[]` (`path` + `message`).

Consultas: `world.project`, `world.scene(sceneId?)`, `world.entity(id)`.

---

## 3. Operaciones

Todas aceptan `sceneId` opcional (por defecto, la escena activa) e `id` explícito opcional.
`npm run world -- ops <nombre>` o `GET /api/operations` devuelven el esquema JSON exacto de argumentos.

| Operación                                                            | Categoría    | Descripción                                                                                                                                              |
| -------------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createScene`                                                        | escena       | Crea una escena nueva (con cámara, sol y cielo por defecto) y opcionalmente la activa.                                                                   |
| `duplicateScene`                                                     | escena       | Duplica una escena completa con ids nuevos.                                                                                                              |
| `renameScene`                                                        | escena       | Cambia el nombre de una escena.                                                                                                                          |
| `deleteScene`                                                        | escena       | Elimina una escena (no la última) y los planos de secuencia que la usan.                                                                                 |
| `setActiveScene`                                                     | escena       | Activa una escena.                                                                                                                                       |
| `setEnvironment`                                                     | escena       | Cielo, niebla, exposición, suelo; `preset`: day, golden_hour, dusk, night, overcast, interior; `backdrop` (alrededores): city, countryside, coast, none. |
| `setProjectInfo`                                                     | escena       | Nombre y descripción del mundo.                                                                                                                          |
| `createBuilding`                                                     | construcción | Edificio procedural detallado (fachadas, balcones, comercios, cornisas, tejados).                                                                        |
| `createStreet`                                                       | construcción | Calle con calzada, aceras, bordillos, alcantarillas y vías de tranvía con catenaria.                                                                     |
| `createRoom`                                                         | construcción | Sala interior con muros, huecos de puerta, rodapiés, molduras y techo opcional.                                                                          |
| `createTerrain`                                                      | construcción | Terreno plano (plaza, explanada, campo); `surface: "water"` para mar, río o dársena.                                                                     |
| `createObject`                                                       | construcción | Objeto de la biblioteca (farolas, tranvía, árboles, mobiliario, atrezo…).                                                                                |
| `importModel`                                                        | construcción | Modelo glTF/GLB (data: URI, `/models/…` o URL http(s)).                                                                                                  |
| `createCharacter`                                                    | construcción | Personaje 2D pintado (billboard orientado a cámara).                                                                                                     |
| `createImage`                                                        | construcción | Imagen PNG/JPEG/WebP/GIF: `billboard` (recorte), `upright` (panel) o `ground` (calcomanía).                                                              |
| `updateEntity`                                                       | entidades    | Nombre, transformación, material, visibilidad o parámetros.                                                                                              |
| `placeCharacter`                                                     | entidades    | Mueve/orienta un personaje.                                                                                                                              |
| `deleteEntity`                                                       | entidades    | Elimina una entidad (y sus hijos) y sus pistas.                                                                                                          |
| `duplicateEntity`                                                    | entidades    | Duplica una entidad desplazada por `offset`.                                                                                                             |
| `groupEntities` / `ungroup`                                          | entidades    | Agrupar / desagrupar.                                                                                                                                    |
| `createCamera` / `updateCamera` / `deleteCamera` / `setActiveCamera` | cámaras      | Cámaras con óptica de cine (ver §5).                                                                                                                     |
| `createShot`                                                         | cámaras      | **Plano de cine completo** (ver §5).                                                                                                                     |
| `createCinematicSequence`                                            | secuencias   | **Secuencia de varios planos de cine** alrededor de un sujeto.                                                                                           |
| `createLight` / `updateLight` / `deleteLight`                        | luces        | directional, point, spot, ambient, hemisphere.                                                                                                           |
| `createTimeline` / `updateTimeline` / `deleteTimeline`               | animación    | Líneas de tiempo.                                                                                                                                        |
| `animateCamera`                                                      | animación    | Keyframes de `position`, `target`, `fov`, `roll`, `focusDistance`.                                                                                       |
| `animateEntity`                                                      | animación    | Keyframes de `position`, `rotation`, `scale`.                                                                                                            |
| `animateLight`                                                       | animación    | Keyframes de `position`, `target`, `intensity`.                                                                                                          |
| `createSequence` / `deleteSequence`                                  | secuencias   | Lista ordenada de planos (escena + cámara + línea de tiempo + duración).                                                                                 |

Easings: `linear`, `easeIn`, `easeOut`, `easeInOut`, `cubic`, `smooth`, `spline` (Catmull-Rom: trayectorias de cámara suaves).

---

## 4. Lotes de comandos (formato para IA)

```json
{
  "apiVersion": "1.0",
  "label": "IA: dos edificios y un plano de grúa",
  "baseRevision": 12,
  "commands": [
    {
      "op": "createBuilding",
      "as": "casa",
      "args": { "assetId": "building_madrid_1919", "position": [-8, 0, 0] }
    },
    { "op": "createShot", "args": { "type": "crane_up", "subjectId": "$casa" } }
  ]
}
```

- `as` da nombre al primer id creado; `"$nombre"` lo reutiliza en comandos posteriores.
- El lote es **atómico**: si un comando falla no se aplica ninguno y la respuesta indica `commandIndex` e `issues`.
- `baseRevision` (opcional) evita sobrescribir cambios ajenos: si no coincide → **409 Conflicto**.
- `?dryRun=1` (HTTP) o `--dry-run` (CLI) valida sin guardar.

---

## 5. Cinematografía

### Óptica de cada cámara (`CameraDef`)

| Campo           | Significado                                                                                          |
| --------------- | ---------------------------------------------------------------------------------------------------- |
| `fov`           | Campo de visión vertical (°). Objetivo en mm ↔ fov: `fov = 2·atan(24 / (2·mm))` (sensor full-frame). |
| `roll`          | Inclinación del horizonte (°) — plano holandés. Animable.                                            |
| `focusDistance` | Distancia de enfoque (m). 0 = todo nítido. Animable (cambios de foco).                               |
| `fStop`         | Diafragma: 1.4 = muy poca profundidad de campo, 16 = todo nítido.                                    |
| `shake`         | Cámara en mano 0..1 (determinista: depende del tiempo de la línea de tiempo).                        |
| `aspect`        | Formato con bandas: 2.39 (scope), 2, 1.85, 1.33; 0 = pantalla completa.                              |

En calidad **Alta** y **Cine** el renderizador aplica profundidad de campo (bokeh de lente fina), bandas negras, grano de película, viñeta, bloom y gradación de color; en **Cine** además oclusión ambiental GTAO y sombras de 4096 px.

### `createShot`

```json
{
  "op": "createShot",
  "args": { "type": "worms_eye", "subjectId": "bld_3", "lens": 14, "side": "left", "duration": 7 }
}
```

| Argumento             | Descripción                                                                                        |
| --------------------- | -------------------------------------------------------------------------------------------------- |
| `type`                | Tipo de plano (tabla siguiente).                                                                   |
| `subjectId` / `point` | Sujeto: una entidad o un punto `[x, y, z]`.                                                        |
| `otherId`             | Segundo sujeto: contraplano (`over_shoulder`), primer término (`rack_focus`), origen (`whip_pan`). |
| `duration`            | Segundos (por defecto la duración típica del plano).                                               |
| `lens`                | Focal en mm (14 gran angular … 135 tele).                                                          |
| `fStop`               | Diafragma.                                                                                         |
| `side`                | `left` / `right` respecto al eje de acción.                                                        |
| `intensity`           | Amplitud del movimiento (0.2 … 3).                                                                 |
| `aspect`              | Formato; por defecto 2.39.                                                                         |
| `makeActive`          | Por defecto `true`.                                                                                |

Crea la cámara, una línea de tiempo `Plano: …` con pistas muestreadas y suavizadas (`spline`) de posición, mira, fov, inclinación y foco (solo las que cambian), y la activa. El foco sigue al sujeto durante todo el movimiento. En `tracking`, si el sujeto ya tiene una animación de posición, las pistas de cámara se escriben **en la misma línea de tiempo** para quedar sincronizadas.

| `type`          | Plano                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------- |
| `establishing`  | Plano general de situación: gran angular alto y lejano con empuje lento.                  |
| `crane_up`      | Grúa ascendente: el brazo sube y retrocede desde la altura de los ojos hasta los tejados. |
| `crane_down`    | Grúa descendente: de los tejados al sujeto.                                               |
| `worms_eye`     | **Cámara subterránea**: objetivo a 9 cm del suelo, contrapicado extremo.                  |
| `low_tracking`  | Travelling rasante lateral a 45 cm.                                                       |
| `dolly_in`      | Travelling de acercamiento.                                                               |
| `pull_back`     | Retroceso con revelación.                                                                 |
| `truck`         | Travelling lateral.                                                                       |
| `arc`           | Arco/órbita de 120°.                                                                      |
| `drone`         | Vuelo de dron descendente desde el cielo.                                                 |
| `tracking`      | Seguimiento de un personaje animado.                                                      |
| `dolly_zoom`    | Efecto vértigo: dolly + zoom inverso con el sujeto a tamaño constante.                    |
| `handheld`      | Cámara en mano documental.                                                                |
| `top_down`      | Plano cenital con giro.                                                                   |
| `over_shoulder` | Sobre el hombro.                                                                          |
| `rack_focus`    | Cambio de foco del primer término al sujeto.                                              |
| `dutch`         | Plano holandés (12–17°).                                                                  |
| `whip_pan`      | Barrido rápido.                                                                           |
| `steadicam`     | Steadicam caminando hacia el sujeto.                                                      |
| `close_up`      | Primer plano con teleobjetivo y poca profundidad de campo.                                |

### `createCinematicSequence`

```json
{
  "op": "createCinematicSequence",
  "args": { "subjectId": "bld_3", "style": "thriller", "name": "Tensión en la calle" }
}
```

Estilos: `epic` (dron, grúa descendente, subterránea, travelling lateral, acercamiento, retroceso), `documentary`, `thriller` (holandés, subterránea, cambio de foco, vértigo, cámara en mano, barrido) e `intimate`. O bien `shots: ["crane_up", "close_up", …]`. Alterna el lado del eje en cada plano y monta la secuencia reproducible desde el editor.

---

## 6. Servidor HTTP

| Método y ruta                              | Descripción                                                             |
| ------------------------------------------ | ----------------------------------------------------------------------- |
| `GET /api/health`                          | Estado (sin token).                                                     |
| `GET /api/operations`                      | Operaciones y esquemas de argumentos.                                   |
| `GET /api/catalog`                         | Biblioteca de assets.                                                   |
| `POST /api/validate`                       | Valida un `.chrono-world.json`.                                         |
| `GET /api/worlds`                          | Lista de mundos.                                                        |
| `POST /api/worlds`                         | Crea `{ name, template? }` (ver plantillas en §8).                      |
| `GET /api/worlds/:id`                      | Proyecto completo y revisión.                                           |
| `PUT /api/worlds/:id`                      | Reemplaza el proyecto (`baseRevision` opcional → 409 si hay conflicto). |
| `DELETE /api/worlds/:id`                   | Borra el mundo.                                                         |
| `POST /api/worlds/:id/commands[?dryRun=1]` | Aplica un lote de comandos.                                             |
| `POST /api/worlds/:id/undo` / `redo`       | Deshacer / rehacer.                                                     |
| `GET /api/worlds/:id/log`                  | Registro de cambios (origen, etiqueta, operaciones).                    |
| `POST /api/worlds/:id/duplicate`           | Duplica el mundo.                                                       |

Cabecera opcional `X-Chrono-Source: ai | editor | script` para el registro.

```bash
TOKEN=$(cat .chrono/token)
curl -s -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d @examples/world/cinematic-shots.json http://127.0.0.1:4317/api/worlds/<id>/commands
```

## 7. CLI

```
npm run world -- list
npm run world -- templates
npm run world -- new "Nombre" [--template <plantilla>]
npm run world -- show <worldId> [--json]
npm run world -- apply <worldId> <commands.json> [--dry-run]
npm run world -- run <worldId> <script.ts> [--dry-run]
npm run world -- undo|redo <worldId>
npm run world -- log <worldId> [--limit 20]
npm run world -- ops [operación]
npm run world -- assets [--kind object|building|street|room|character]
npm run world -- validate <file.chrono-world.json>
npm run world -- export <worldId> <out.chrono-world.json>
```

Con el servidor activo, la CLI habla con él (el editor ve los cambios al instante); si no, trabaja sobre `worlds/`.
`run` ejecuta un script `export default (world: ChronoWorldAPI) => …` sobre una copia local y envía las operaciones grabadas como **un único lote** validado.

---

## 8. Plantillas de mundos

`src/world/templates.ts` es el único registro: lo usan el servidor (`POST /api/worlds`), la CLI
(`--template`), el cliente del navegador y el diálogo **Nuevo mundo** del editor. Cada plantilla se
construye solo con la API pública, en una transacción (un paso de deshacer), y deja dos cámaras de
cine listas (la segunda activa).

| Plantilla           | Mundo                                                                                    | Luz / alrededores          |
| ------------------- | ---------------------------------------------------------------------------------------- | -------------------------- |
| `empty`             | Mundo vacío con una cámara                                                               | día / ciudad               |
| `madrid_1919`       | Calle con tranvía, comercios, farolas, acacias, vehículos y transeúntes; travelling bajo | hora dorada / ciudad       |
| `madrid_noche`      | La misma calle de noche con cuatro transeúntes                                           | noche / ciudad             |
| `plaza_monumental`  | Plaza con monumento de bronce, dos fuentes, setos, bancos y palacios clásicos            | día / ciudad               |
| `pueblo_castellano` | Plaza de pueblo con ayuntamiento, fuente, pozo, mercado, almiares, cercas y camino real  | hora dorada / campo        |
| `puerto_1920`       | Muelle de granito, grúas, almacenes, vapor atracado, embarcadero con botes y mar abierto | atardecer / costa          |
| `trinchera_1916`    | Trinchera con parapeto, pasarela, alambradas, cañón de campaña y campamento              | nublado con niebla / campo |
| `barrio_industrial` | Fábricas, corralas obreras, postes de telégrafo y calle de tierra                        | nublado / ciudad           |
| `bunker`            | Interior de búnker con pasillo, sala de mando y dormitorios                              | interior                   |

### Alrededores (`environment.backdrop`)

- `city` (por defecto): ciudad lejana en retícula alrededor del contenido, torres, cúpulas y colinas.
- `countryside`: campo abierto — granjas con pajar, choperas, sotos, un pueblo con campanario en el horizonte y colinas cercanas.
- `coast`: la línea de costa la marca el borde del terreno de agua (`surface: "water"`) más cercano; el suelo y la ciudad quedan del lado de tierra y el mar abierto sigue hasta el horizonte.
- `none`: nada más allá de la escena.

## 9. Imágenes y arrastrar y soltar

`createImage({ uri, width?, height?, mode? })` — `uri` admite `data:image/(png|jpeg|webp|gif);base64,…`
(hasta ~20 MB), `/images/archivo.png` (servido por el proyecto) o una URL `http(s)`. El origen está en
la base de la imagen (en `ground`, en el centro). Los PNG con transparencia proyectan la sombra de su
propia silueta.

En el editor, suelta archivos sobre el visor:

| Qué sueltas                      | Dónde           | Resultado                                                |
| -------------------------------- | --------------- | -------------------------------------------------------- |
| Imagen (PNG, JPG, WebP, GIF)     | Suelo           | Recorte de pie que mira a cámara (`billboard`)           |
| Imagen                           | Pared o fachada | Cuadro/cartel colgado y orientado a la pared (`upright`) |
| Imagen + **Mayús**               | Cualquier sitio | Calcomanía en el suelo (`ground`)                        |
| Imagen                           | Un personaje    | Sustituye la figura pintada por la imagen (`imageUri`)   |
| Imagen arrastrada desde otra web | Cualquier sitio | Igual, con la URL http(s) original                       |
| `.glb` / `.gltf`                 | Cualquier sitio | `importModel` en ese punto                               |
| `.chrono-world.json`             | Cualquier sitio | Se abre como mundo nuevo                                 |

Las imágenes se reducen a 2048 px como máximo antes de guardarse en el mundo. Varias imágenes
soltadas a la vez se colocan una junto a otra. El botón **🖼 Importar imagen** de la barra hace lo
mismo con un selector de archivos, y el inspector de una imagen permite cambiar el modo, el tamaño y
la imagen.

## 10. Película y reel de demostración

### Reproductor (`world-film.html`)

`world-film.html?world=<id>` muestra los planos del mundo a pantalla completa, sin interfaz de
editor, con fundidos a negro entre planos y un rótulo con el nombre del mundo. Se reproducen
**todas** las líneas de tiempo de la escena a la vez (el movimiento de la cámara del plano, los
personajes que caminan, las luces), porque `evaluateTimelines` las fusiona; la del plano se aplica la
última. Los planos son la primera secuencia del proyecto o, si no hay ninguna, cada cámara movida por
una línea de tiempo. El reproductor solo lee el proyecto; nunca lo modifica.

| Parámetro     | Efecto                                                           |
| ------------- | ---------------------------------------------------------------- |
| `world=<id>`  | Mundo a cargar (por defecto, el primero de la lista)             |
| `quality=<q>` | `draft`, `high` (por defecto) o `cinema`                         |
| `capture=1`   | Sin reloj: un script avanza fotograma a fotograma (determinista) |

En modo `capture`, `window.__CHRONO_FILM__` expone `shots()`, `frame(shot, t)`, `black(0..1)`,
`title({ title, subtitle, layout: "center" | "lower", opacity })`, `pending()` (texturas aún
cargando) y `capture(calidad)`, que devuelve el fotograma terminado (imagen, fundido y rótulo) como
JPEG leído directamente del lienzo.

### Renderizar un MP4

```bash
npm run world:reel                                   # demo: todos los mundos + arrastrar y soltar
npm run world:film -- --templates puerto_1920,trinchera_1916 --seconds 6
npm run world:film -- --worlds madrid-1919 --quality cinema --size 1920x1080   # con world:server en marcha
```

| Opción         | Por defecto                         |                                                     |
| -------------- | ----------------------------------- | --------------------------------------------------- |
| `--worlds a,b` | —                                   | Mundos existentes (requiere `npm run world:server`) |
| `--templates`  | todas las plantillas del reel       | Mundos que se crean en un servidor aislado          |
| `--seconds`    | `4`                                 | Duración máxima de cada plano                       |
| `--fps`        | `24`                                |                                                     |
| `--size`       | `1280x720`                          |                                                     |
| `--quality`    | `high`                              | `draft`, `high` o `cinema`                          |
| `--out`        | `demo-output/chrono-world-reel.mp4` |                                                     |
| `--no-drop`    | —                                   | Omite el segmento de arrastrar y soltar             |

Sin `--worlds`, el script arranca su propio servidor (`127.0.0.1`, token aleatorio, carpeta
`demo-output/film-worlds`) y el editor, crea cada mundo desde su plantilla y, para el segmento de
arrastrar y soltar, suelta archivos de imagen reales sobre el visor del editor (un cartel en una
fachada, un recorte de figura en el suelo, una calcomanía con Mayús y una imagen sobre un
personaje) y les añade planos con `createShot`. Necesita Chromium + Playwright y `ffmpeg` con
libx264. Con GPU por software (SwiftShader) cada fotograma `high` a 720p tarda alrededor de 1 s.
