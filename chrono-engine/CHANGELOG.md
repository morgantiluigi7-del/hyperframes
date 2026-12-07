# Changelog — CHRONO ENGINE 2.5D

## [1.0.0] - 2026-12-07

### Añadido

- Núcleo `ChronoEngine` modular en TypeScript estricto con `EventBus`, `Clock` determinista, `CommandHistory` (Undo/Redo) y `QualityProfile` (Baja / Media / Alta).
- Renderizador `PixiRenderer` sobre PixiJS v8 con WebGL prioritario, WebGPU opcional con fallback automático y captura offscreen multi-resolución.
- `LayerSystem` de 8 capas 2.5D con ordenamiento Z, oclusión, opacidad, desenfoque, visibilidad, caché estática (`cacheAsTexture`) y parallax.
- `CameraSystem` con modos (`cinematic`, `isometric`, `lateral`, `zenithal`, `street_level`), DOF simulado, seguimiento de objetos, suavizado y 7 presets cinematográficos parametrizables.
- `LightingSystem` con luz ambiental, sol direccional, ciclo día/noche, sombras proyectadas, gradientes, viñeta, iluminación por máscaras (lightmap) y luces puntuales/cálidas/frías/contraluz.
- `AtmosphereSystem` con 13 módulos independientes (niebla, polvo, humo, lluvia, nieve, partículas, rayos de luz, nubes, hojas, viento, desenfoque atmosférico, grano y viñeta).
- `AssetManager` con biblioteca categorizada, caché bajo demanda e importador PNG/JPG/WebP con alfa.
- `ScenarioBuilder` con 14 arquetipos históricos generables y `SceneManager` con agrupación, duplicación, copiar/pegar y sustitución de assets.
- Editor Visual completo (paneles izquierdo, central, derecho e inferior) con Timeline, keyframes, curvas de interpolación y guías/rejilla.
- `Exporter` (WebM, secuencia PNG en ZIP con `fflate`, PNG individual, JSON editable) + helper externo `scripts/export-mp4.mjs` para FFmpeg.
- Demo cinematográfica obligatoria: **Madrid, 1919**.
- Suite de pruebas unitarias e integración (`vitest`) y documentación completa incluyendo `CHRONO_ENGINE_BIBLE.md` y `CLAUDE.md`.
