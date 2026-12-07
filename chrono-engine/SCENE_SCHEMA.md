# CHRONO WORLD — Esquema del formato `.chrono-world.json`

El editor visual, el servidor, la CLI, los scripts y la IA leen y escriben **exactamente este formato**
(`src/world/schema.ts`). Es JSON puro: sin objetos de runtime ni funciones. Se valida al cargar, al
importar, en `PUT /api/worlds/:id` y con `npm run world -- validate <archivo>`.

**Sistema de coordenadas**: metros, Y arriba, X este, Z sur (convención three.js). Rotaciones en
grados Euler `[x, y, z]`. Colores `#rrggbb`. Ids: letras, números, `_` y `-`.

## WorldProject

```jsonc
{
  "format": "chrono-world",
  "schemaVersion": "1.0.0",
  "id": "madrid-1919",
  "name": "Madrid 1919",
  "description": "",
  "revision": 14, // sube con cada transacción; base del control de conflictos (409)
  "nextId": 57, // contador de ids deterministas (bld_12, cam_3…)
  "activeSceneId": "scene_1",
  "scenes": [
    /* WorldScene */
  ],
  "sequences": [
    /* Sequence */
  ],
}
```

## WorldScene

| Campo            | Tipo           |
| ---------------- | -------------- |
| `id`, `name`     | string         |
| `environment`    | Environment    |
| `entities`       | Entity[]       |
| `cameras`        | CameraDef[]    |
| `lights`         | LightDef[]     |
| `timelines`      | Timeline[]     |
| `activeCameraId` | string \| null |

### Environment

| Campo                                                 | Tipo                                                                    | Notas                                                                       |
| ----------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `preset`                                              | `day` \| `golden_hour` \| `dusk` \| `night` \| `overcast` \| `interior` | Cielo físico, iluminación por imagen, brillo nocturno de ventanas y farolas |
| `skyColor`, `horizonColor`, `fogColor`, `groundColor` | color                                                                   | `horizonColor` también tiñe la bruma de la ciudad lejana                    |
| `fogDensity`                                          | 0 … 0.2                                                                 | Niebla exponencial                                                          |
| `exposure`                                            | 0.1 … 4                                                                 | Exposición del tone mapping ACES                                            |
| `showGround`                                          | boolean                                                                 | Suelo infinito y alrededores                                                |
| `backdrop`                                            | `city` \| `countryside` \| `coast` \| `none` (opcional, `city`)         | Alrededores hasta el horizonte; `coast` usa el agua de la escena como costa |

## Entity

Campos comunes: `id`, `name`, `kind`, `parentId` (grupo o `null`), `transform { position, rotation, scale }`,
`material { color, texture, roughness, metalness, emissive, emissiveIntensity, opacity }`, `visible`,
`locked`, `tags[]`, `params` (según `kind`).

| `kind`      | `params`                                                                                                                                                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `building`  | `style` (`madrid_1919`, `classical`, `industrial`, `modest`, `bunker_block`), `width`, `depth`, `floors`, `floorHeight`, `facadeColor`, `trimColor`, `roofColor`, `windowColor`, `balconies`, `shopfront`, `shopSign`, `seed` |
| `street`    | `length`, `roadWidth`, `sidewalkWidth`, `surface` (`cobblestone`, `asphalt`, `dirt`), `tramTracks`                                                                                                                            |
| `room`      | `width`, `depth`, `height`, `wallThickness`, `wallColor`, `floorColor`, `ceiling`, `doors[] { wall, offset, width, height }`                                                                                                  |
| `terrain`   | `width`, `depth`, `surface`, `color`                                                                                                                                                                                          |
| `object`    | `assetId`                                                                                                                                                                                                                     |
| `model`     | `uri` (data: URI, `/models/…`, http(s)), `format` (`glb`, `gltf`), `assetId`                                                                                                                                                  |
| `character` | `assetId`, `height`, `color`, `imageUri` (PNG/WebP opcional)                                                                                                                                                                  |
| `image`     | `uri` (`data:image/png\|jpeg\|webp\|gif;base64,…`, `/images/…`, http(s)), `width`, `height` (0.05 … 500 m), `mode` (`billboard`, `upright`, `ground`)                                                                         |
| `group`     | `{}`                                                                                                                                                                                                                          |

`material.texture` y `terrain.surface`: `none`, `plaster`, `brick`, `stone`, `cobblestone`, `asphalt`, `concrete`, `wood`, `dirt`, `grass`, `metal`, `water` (oleaje procedural; un terreno de agua bajo el nivel del suelo hace de mar, río o dársena).

## CameraDef

| Campo                | Tipo                  | Notas                                                         |
| -------------------- | --------------------- | ------------------------------------------------------------- |
| `id`, `name`         | string                |                                                               |
| `position`, `target` | Vec3                  |                                                               |
| `fov`                | 5 … 150               | Vertical, grados. Objetivo en mm: `fov = 2·atan(24 / (2·mm))` |
| `near`, `far`        | número                |                                                               |
| `roll`               | −180 … 180 (opcional) | Plano holandés                                                |
| `focusDistance`      | 0 … 10000 (opcional)  | Profundidad de campo; 0 = todo nítido                         |
| `fStop`              | 0.7 … 32 (opcional)   | Diafragma                                                     |
| `shake`              | 0 … 1 (opcional)      | Cámara en mano determinista                                   |
| `aspect`             | 0 … 4 (opcional)      | Formato con bandas (2.39, 1.85…); 0 = completo                |

## LightDef

`id`, `name`, `type` (`directional`, `point`, `spot`, `ambient`, `hemisphere`), `color`, `groundColor`,
`intensity`, `position`, `target`, `distance`, `angle` (°), `castShadow`, `visible`.

## Timeline, Track, Keyframe

```jsonc
{
  "id": "tl_8",
  "name": "Plano: Grúa ascendente",
  "duration": 9,
  "tracks": [
    {
      "id": "trk_9",
      "targetType": "camera",
      "targetId": "cam_7",
      "property": "position",
      "keyframes": [
        { "time": 0, "value": [0, 1.1, 18], "easing": "spline" },
        { "time": 9, "value": [0, 21, 30], "easing": "spline" },
      ],
    },
  ],
}
```

- `targetType`: `camera`, `entity`, `light`.
- `property`: `position`, `target`, `rotation`, `scale`, `fov`, `intensity`, `roll`, `focusDistance`
  (cámaras: position/target/fov/roll/focusDistance; entidades: position/rotation/scale; luces: position/target/intensity).
- `easing` (del tramo que empieza en ese keyframe): `linear`, `easeIn`, `easeOut`, `easeInOut`, `cubic`, `smooth`,
  `spline` (Catmull-Rom con los keyframes vecinos: curvas continuas para movimientos de cámara).

## Sequence y Shot

```jsonc
{
  "id": "seq_40",
  "name": "Apertura épica",
  "shots": [
    {
      "id": "shot_41",
      "sceneId": "scene_1",
      "cameraId": "cam_7",
      "timelineId": "tl_8",
      "duration": 10,
    },
  ],
}
```

El editor reproduce las secuencias plano a plano, mirando por cada cámara con su línea de tiempo.
`createShot` y `createCinematicSequence` generan cámaras, líneas de tiempo y secuencias en este mismo formato.
