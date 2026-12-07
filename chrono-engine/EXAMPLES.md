# CHRONO WORLD — Ejemplos

Todos los ejemplos usan la misma API y el mismo formato que el editor visual. Lo que crea la IA aparece
en el editor (y viceversa), con deshacer y registro de cambios.

## 1. Crear un mundo y abrirlo en el editor

```bash
npm run world:server &                      # 127.0.0.1:4317, token en .chrono/token
npm run world -- new "Madrid 1919" --template madrid_1919
npm run world:editor                        # Mundos → abrir "Madrid 1919"
```

## 2. Lotes JSON (`examples/world/`)

| Archivo                                      | Qué hace                                                              |
| -------------------------------------------- | --------------------------------------------------------------------- |
| `ai-add-two-buildings-three-characters.json` | Dos edificios con comercio y tres personajes animados.                |
| `bunker-civil-war.json`                      | Sala de búnker con mobiliario, luces y soldados.                      |
| `low-angle-travelling.json`                  | Cámara en contrapicado con travelling lento hacia una entrada.        |
| `cinematic-shots.json`                       | Grúa, cámara subterránea, seguimiento, vértigo y una secuencia épica. |

```bash
npm run world -- apply madrid-1919 examples/world/cinematic-shots.json --dry-run   # validar
npm run world -- apply madrid-1919 examples/world/cinematic-shots.json
```

## 3. Scripts TypeScript (`scripts/world/`)

```bash
npm run world -- run madrid-1919 scripts/world/madrid-street.ts         # calle completa de 1919
npm run world -- run madrid-1919 scripts/world/bunker.ts                # interior de búnker
npm run world -- run madrid-1919 scripts/world/low-angle-travelling.ts  # contrapicado + travelling
npm run world -- run madrid-1919 scripts/world/cinematic-sequence.ts    # rodaje de cine completo
```

Un script es una función que recibe la API:

```ts
import type { ChronoWorldAPI } from "../../src/world/api";
export const label = "Mi escena";
export default function (world: ChronoWorldAPI) {
  const casa = world.createBuilding({
    assetId: "building_madrid_1919",
    position: [-8, 0, 0],
    rotation: [0, 90, 0],
  });
  world.createShot({ type: "worms_eye", subjectId: casa, lens: 14 });
}
```

## 4. Planos de cine

### Grúa ascendente sobre una fachada

```json
{ "op": "createShot", "args": { "type": "crane_up", "subjectId": "bld_3", "duration": 10 } }
```

### Cámara subterránea (contrapicado extremo a ras de suelo)

```json
{
  "op": "createShot",
  "args": { "type": "worms_eye", "subjectId": "bld_3", "lens": 14, "side": "left" }
}
```

### Seguimiento sincronizado con un personaje que camina

```json
[
  {
    "op": "animateEntity",
    "args": {
      "entityId": "chr_5",
      "keyframes": [
        { "time": 0, "position": [-3, 0, -12] },
        { "time": 10, "position": [-3, 0, 12] }
      ]
    }
  },
  { "op": "createShot", "args": { "type": "tracking", "subjectId": "chr_5", "side": "left" } }
]
```

### Efecto vértigo, contraplano y cambio de foco

```json
[
  { "op": "createShot", "args": { "type": "dolly_zoom", "subjectId": "chr_5", "duration": 4 } },
  {
    "op": "createShot",
    "args": { "type": "over_shoulder", "subjectId": "chr_5", "otherId": "chr_6" }
  },
  {
    "op": "createShot",
    "args": { "type": "rack_focus", "subjectId": "chr_6", "otherId": "obj_12", "fStop": 1.4 }
  }
]
```

### Secuencia completa de un solo comando

```json
{
  "op": "createCinematicSequence",
  "args": { "subjectId": "bld_3", "style": "epic", "name": "Apertura" }
}
```

```json
{
  "op": "createCinematicSequence",
  "args": { "subjectId": "chr_5", "shots": ["steadicam", "close_up", "arc", "crane_up"] }
}
```

### Cámara a mano con óptica completa

```json
{
  "op": "createCamera",
  "args": {
    "name": "Teleobjetivo",
    "position": [2, 1.6, 14],
    "target": [-3, 1.5, 0],
    "fov": 10.3,
    "focusDistance": 15,
    "fStop": 2,
    "roll": -4,
    "shake": 0.3,
    "aspect": 2.39,
    "makeActive": true
  }
}
```

```json
{
  "op": "animateCamera",
  "args": {
    "cameraId": "cam_9",
    "easing": "spline",
    "keyframes": [
      { "time": 0, "position": [2, 1.6, 14], "focusDistance": 4 },
      { "time": 3, "position": [1, 1.7, 11], "focusDistance": 15, "roll": 0 },
      { "time": 6, "position": [0, 2.4, 8], "fov": 24 }
    ]
  }
}
```

## 5. Otros mundos e imágenes

```bash
npm run world -- templates
npm run world -- new "Puerto" --template puerto_1920
npm run world -- new "Frente" --template trinchera_1916
```

```ts
// Un pueblo propio, con campo alrededor y un cartel colgado en una fachada
export default (world: ChronoWorldAPI) =>
  world.transaction("Mi pueblo", () => {
    world.setEnvironment({ preset: "golden_hour", backdrop: "countryside" });
    world.createTerrain({ position: [0, 0, 0], width: 40, depth: 40, surface: "dirt" });
    world.createObject({ assetId: "fountain", position: [0, 0, 0] });
    world.createObject({ assetId: "well", position: [-8, 0, 6] });
    const casa = world.createBuilding({
      assetId: "building_modest",
      position: [0, 0, -14],
      facadeColor: "#efe7d6",
    });
    world.createImage({
      uri: "/images/bando.png",
      mode: "upright",
      width: 0.8,
      height: 1.1,
      position: [2, 1.3, -9.95],
    });
    world.createShot({ type: "crane_down", subjectId: casa });
  });
```

En el editor basta con **arrastrar** la imagen al visor: sobre el suelo queda de pie mirando a cámara,
sobre una pared se cuelga en ella, sobre un personaje le pone su imagen y con **Mayús** se pega en el
suelo. Detalles en `API_DOCUMENTATION.md` §9.

## 5b. Ver y renderizar la película

```bash
# ver en el navegador, a pantalla completa
open "http://localhost:5173/world-film.html?world=el-puerto-1920"

# MP4 de dos mundos, planos de 6 s
npm run world:film -- --templates puerto_1920,trinchera_1916 --seconds 6 --out demo-output/frente-y-puerto.mp4
```

## 6. Desde el editor

1. Selecciona un edificio o personaje → panel **🎬 Planos de cine** → elige el plano → **Crear plano**.
   El visor pasa a mirar por la nueva cámara y reproduce el movimiento.
2. **Crear secuencia y reproducir** monta varios planos según el estilo elegido.
3. Selecciona una cámara → **Óptica de cine**: objetivo en mm, inclinación, foco, diafragma, cámara en mano y formato.
4. Barra superior → **Calidad**: Borrador (rápido), Alta (bloom, grado, profundidad de campo, bandas), Cine (además GTAO y sombras 4K).

## 7. HTTP directo

```bash
TOKEN=$(cat .chrono/token)
curl -s -X POST http://127.0.0.1:4317/api/worlds/madrid-1919/commands \
  -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' -H 'X-Chrono-Source: ai' \
  -d '{"apiVersion":"1.0","label":"IA: plano de dron","commands":[{"op":"createShot","args":{"type":"drone","point":[0,0,0]}}]}'
```
