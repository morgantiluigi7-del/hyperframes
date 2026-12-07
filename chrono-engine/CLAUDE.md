# CLAUDE.md — Guía de Ingeniería para Claude Code

Este documento explica a **Claude Code** (y a cualquier ingeniero asistente) cómo entender, ejecutar, probar, modificar y ampliar **CHRONO ENGINE 2.5D** sin romper su arquitectura modular.

---

## 1. Comandos esenciales (Windows 11 / PowerShell)

> En Windows 11 con política restrictiva de PowerShell, invoca `npm.cmd` y `npx.cmd` en lugar de `npm` / `npx`.

```powershell
npm.cmd run dev        # Servidor Vite en http://localhost:5173
npm.cmd run typecheck  # Comprobación estricta TypeScript (tsc --noEmit)
npm.cmd test           # Suite Vitest (tests/*.test.ts)
npm.cmd run build      # Typecheck + bundle de producción en dist/
```

---

## 2. Mapa rápido de módulos

- `src/core/types.ts`: **Fuente única de verdad** para los contratos JSON (`ProjectData`, `SceneData`, `LayerData`, `SceneObjectData`, `CameraState`, `LightingConfig`, `AtmosphereConfig`, `KeyframeTrack`). Cualquier propiedad nueva serializable debe añadirse aquí primero.
- `src/core/ChronoEngine.ts`: Orquestador central. Gestiona el ciclo de vida, `Clock`, `CommandHistory`, `applySceneFrame()`, autoguardado y coordinación con `Exporter`.
- `src/renderer/PixiRenderer.ts`: Encapsula PixiJS v8 (`Application`, `worldRoot`, `overlayRoot`, `captureExportCanvas`). Nunca metas lógica de negocio o UI aquí.
- `src/layers/LayerSystem.ts`: Sincroniza `LayerData[]` con `PIXI.Container` por capa y controla `cacheAsTexture`, `BlurFilter` y `zIndex`.
- `src/camera/CameraMath.ts` y `src/camera/CameraSystem.ts`: Función pura `computeLayerProjection` + suavizado e interpolación de modos.
- `src/lighting/LightingSystem.ts`: Lightmap 2D (`multiply`) + sprites aditivos + viñeta.
- `src/atmosphere/AtmosphereSystem.ts`: 13 efectos independientes con pool de partículas limitado por `QualitySettings.maxParticles`.
- `src/scene/SceneObjectRenderer.ts`: Dibuja tanto `sprite` (PNG/JPG/WebP) como geometría 2.5D procedural (`building_facade`, `iso_block`, `ground_plane`, `street_lamp`, `tree`, `archway`, `silhouette`, `prop`).
- `src/scene/ScenarioBuilder.ts` y `src/scene/SceneManager.ts`: Generadores de los 14 escenarios y CRUD de escenas/objetos.
- `src/animation/` y `src/timeline/`: Interpolación pura (`evaluateEasing`, `evaluateTrackAtTime`) y control de pistas/keyframes.
- `src/editor/`: UI desacoplada en DOM/TypeScript puro (`EditorApp`, `LeftSidebar`, `InspectorPanel`, `TimelinePanel`, `ViewportOverlay`, `ExportModal`).

---

## 3. Reglas invariantes (NO ROMPER)

1. **No acoplar el motor al DOM del editor**: los módulos en `src/core`, `src/camera`, `src/animation`, `src/scene`, `src/presets` deben funcionar sin depender de `src/editor` para que `vitest` y la exportación headless sigan funcionando.
2. **Mantener `SceneData` 100% serializable en JSON**: nunca guardes instancias de Pixi (`Container`, `Sprite`, `Texture`) ni funciones dentro de `SceneData` o `ProjectData`. Los objetos runtime viven únicamente en los mapas internos de `LayerSystem` y `SceneObjectRenderer`.
3. **Exportación determinista**: cualquier animación nueva debe responder a `clock.currentTime` / `dt` en `applySceneFrame(dt, immediateCamera)`, no a `Date.now()` ni a `Math.random()` sin semilla si afecta a keyframes.
4. **Respetar `QualitySettings`**: todo efecto costoso (blur, god rays, máscaras dinámicas, partículas altas, grano) debe comprobar `quality.allow*` y `quality.maxParticles`.
5. **Preservar compatibilidad con `npm.cmd run typecheck` y `npm.cmd test`**: antes de dar por buena cualquier ampliación, ejecuta ambos comandos.

---

## 4. Cómo ampliar el motor paso a paso

### Añadir un nuevo tipo de objeto 2.5D procedural

1. Añade el identificador en `ObjectPrimitiveType` (`src/core/types.ts`).
2. Implementa su método `drawXxx(g, style)` en `src/scene/SceneObjectRenderer.ts` y enlázalo en `rebuildVisual()`.
3. Registra uno o varios presets en `BUILTIN_ASSETS` (`src/assets/ProceduralAssets.ts`).

### Añadir un nuevo preset de cámara o escenario

- Cámara: añade la definición en `CAMERA_PRESETS` y su rama en `buildCameraPresetTracks()` dentro de `src/presets/CameraPresets.ts`.
- Escenario: añade el ID a `ScenarioPresetType` (`src/core/types.ts`), su descriptor en `SCENARIO_DESCRIPTORS` y su constructor en `buildScenarioScene()` (`src/scene/ScenarioBuilder.ts`).

### Añadir una nueva propiedad animable en Timeline

1. Asegúrate de que la propiedad es numérica en `CameraState`, `SceneObjectData`, `LayerData`, `LightingConfig` o `AtmosphereEffectConfig`.
2. `AnimationSystem.applyAtTime` asigna automáticamente cualquier propiedad numérica coincidente; añade el botón `◆` en `InspectorPanel.ts` usando `addNumericField(..., () => addKf(...))`.

---

## 5. CHRONO WORLD — mundos 3D (editor visual + IA)

Módulo `src/world/` (three.js). **Un solo motor y un solo formato** (`.chrono-world.json`) para el editor visual y para la IA. No crees un segundo camino para modificar mundos: todo pasa por las operaciones validadas.

### Comandos

```bash
npm run world:server     # API local 127.0.0.1:4317, token en .chrono/token (no exponer a Internet)
npm run world:editor     # editor visual 3D (world-editor.html)
npm run world -- help    # CLI: list, templates, new, show, apply, run, undo/redo, log, ops, assets, validate, export
npm run world:demo       # prueba de 8 pasos editor + IA sobre el mismo mundo
npm run world:reel       # MP4 de demostración (todos los mundos + arrastrar y soltar); necesita ffmpeg
```

### Mapa

- `schema.ts`: tipos y validadores del formato (fuente de verdad). Campo nuevo → aquí primero.
- `operations.ts`: **única forma de modificar un mundo**. Cada operación valida argumentos, dependencias y recursos. `defineOp` + entrada en `api.ts`; aparece sola en `/api/operations` y `npm run world -- ops`.
- `document.ts`: transacciones atómicas, deshacer/rehacer, registro de cambios con origen (`editor`, `ai`, `script`), control de conflictos por `revision`.
- `api.ts`: `ChronoWorldAPI` tipada para scripts e IA. `generators.ts`: calle de Madrid 1919, búnker, travelling.
- `templates.ts`: **registro único de mundos** (Madrid de día y de noche, plaza monumental, pueblo castellano, puerto 1920, trinchera 1916, barrio industrial, búnker). Servidor, CLI, cliente y editor lo leen; una plantilla nueva es una entrada más aquí (y su id en `TEMPLATE_IDS`).
- `cinematography.ts`: planificador puro de planos de cine (grúa, cámara subterránea, dron, vértigo, seguimiento…), con evitación de obstáculos. Lo usan `createShot` y `createCinematicSequence`.
- `timeline.ts`: evaluación de pistas (easings + `spline` Catmull-Rom).
- `render/`: solo presentación (nunca modifica el proyecto). `WorldRenderer` sincroniza datos → three.js; `buildingDetail.ts`, `streetDetail.ts`, `props.ts` y `propsWorld.ts` (atrezo: ciudad, pueblo, frente, puerto), `foliage.ts`, `characterArt.ts` (detalle procedural), `materials.ts` (PBR procedural), `kit.ts` (fusión de geometría por material), `atmosphere.ts` (cielo físico + IBL), `skyline.ts` (alrededores: ciudad, campo, costa con mar abierto), `postfx.ts` (bloom, gradación, grano, profundidad de campo, bandas, GTAO).
- `editor/`: UI del editor; llama a `apply(operation)` igual que la IA. Soltar archivos en el visor (`dropFiles`): imágenes → `createImage` (recorte, panel en pared, calcomanía con Mayús) o `imageUri` de un personaje; `.glb/.gltf` → `importModel`; `.json` → mundo nuevo.
- `film/` + `world-film.html`: reproductor de película a pantalla completa (solo lectura). En `?capture=1` lo maneja `scripts/world-film.mjs` fotograma a fotograma y `capture()` devuelve el JPEG del lienzo (mucho más rápido que una captura de página).
- `server/`: HTTP local con token; `scripts/world-cli.ts`: CLI; `scripts/world/*.ts`: scripts de ejemplo.

### Reglas

1. El proyecto es JSON puro; los objetos three.js viven solo en `render/`.
2. Render determinista: grano, cámara en mano y animaciones dependen del tiempo de la línea de tiempo, nunca del reloj; aleatoriedad siempre con semilla (`seededRandom`, `hashId`).
3. El servidor escucha solo en `127.0.0.1` con token; no cambies ese valor por defecto.
4. Antes de terminar: `npx tsc --noEmit`, `npx vitest run`, `npx vite build` y `node scripts/demo-hybrid.mjs`.

Documentación: `API_DOCUMENTATION.md`, `SCENE_SCHEMA.md`, `ASSET_LIBRARY.md`, `EXAMPLES.md`.
