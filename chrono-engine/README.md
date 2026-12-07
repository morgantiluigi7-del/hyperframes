# CHRONO ENGINE 2.5D

**Motor gráfico cinematográfico ligero para mundos históricos y documentales**  
Diseñado y construido para el canal **Testigo del Pasado**.

---

## ¿Qué es CHRONO ENGINE 2.5D?

CHRONO ENGINE 2.5D es un motor gráfico y editor visual web/escritorio basado en **TypeScript + PixiJS v8 (WebGL / WebGPU opcional) + Vite**, pensado para producir escenas históricas con sensación tridimensional de maqueta cinematográfica sin la pesadez de un motor 3D tradicional.

### Capacidades principales

- **Composición por 8 capas 2.5D**: cielo, montañas/edificios lejanos, arquitectura media, calles y terreno, elementos animados, primer plano, iluminación y efectos atmosféricos.
- **Ordenamiento por profundidad Z y oclusión**: cada capa y cada objeto posee profundidad Z real proyectada.
- **Cámara cinematográfica 2.5D**: zoom, pan, travelling Z, dolly, movimiento orbital simulado, inclinación, modos (`Cinematográfica`, `Isométrica`, `Lateral`, `Cenital`, `Nivel de Calle`), seguimiento de objetos, profundidad de campo (DOF) y **7 presets configurables** por duración y velocidad.
- **Iluminación 2.5D**: luz solar direccional, ambiente, luces puntuales/cálidas/frías/contraluz, sombras proyectadas simuladas, gradientes, viñeta, iluminación por máscaras (lightmap) y ciclo día/noche.
- **13 módulos atmosféricos independientes**: niebla, polvo, humo, lluvia, nieve, partículas, rayos de luz, nubes, hojas, viento, desenfoque atmosférico, grano cinematográfico y viñeta.
- **Constructor modular de 14 escenarios históricos**: ciudades históricas, calles antiguas, estaciones de metro, búnkeres, trincheras, edificios, interiores, bosques, montañas, campos de batalla, puertos, fábricas, monumentos y plazas.
- **Importación de assets**: soporte para **PNG, JPG y WebP** con transparencia alfa.
- **Editor visual completo + Timeline por keyframes** con curvas de interpolación (`linear`, `easeIn`, `easeOut`, `easeInOut`, `cubic`, `smooth`).
- **Exportación audiovisual**: WebM nativo, secuencia PNG en ZIP sin pérdida, imagen PNG individual, proyecto JSON editable y conversión opcional a MP4 con FFmpeg (`1920x1080`, `1080x1920`, `2560x1440`, `3840x2160` a `24/25/30/50/60 FPS`).
- **Demo cinematográfica incluida**: **Madrid, 1919**.

---

## Inicio rápido

```bash
npm install
npm run dev
```

Abre en el navegador la URL local que muestre Vite (por defecto `http://localhost:5173`).

---

## CHRONO WORLD — mundos 3D con editor visual + IA

Además del motor 2.5D, el proyecto incluye **CHRONO WORLD** (`src/world/`, three.js): un motor 3D con editor visual y una API para IA que comparten **el mismo formato** (`.chrono-world.json`) y **las mismas operaciones validadas**, con deshacer y registro de cambios.

- **Detalle procedural**: fachadas con balcones de forja, comercios con rótulo y escaparate, cornisas, mansardas; calles con adoquín, bordillos de granito, alcantarillas y tranvía con catenaria; materiales PBR, cielo físico, ciudad lejana y ciclo día/noche con ventanas encendidas.
- **Cinematografía**: 20 tipos de plano en un comando — grúa, cámara subterránea a ras de suelo, dron, travelling, órbita, seguimiento, efecto vértigo, cámara en mano, cenital, sobre el hombro, cambio de foco, holandés, barrido, steadicam… — con objetivos en mm, profundidad de campo real, bandas 2.39:1, trayectorias spline y evitación de obstáculos. Secuencias completas (`epic`, `documentary`, `thriller`, `intimate`).
- **Muchos mundos**: plantillas listas para rodar — calle de Madrid 1919 (de día y de noche), plaza monumental, pueblo castellano, puerto de 1920 con vapor atracado y mar abierto, trinchera de 1916 en la niebla, barrio industrial y búnker — y alrededores por escena (ciudad, campo, costa o nada).
- **Arrastrar y soltar imágenes**: suelta un PNG/JPG/WebP en el visor y queda como recorte que mira a cámara, como cuadro colgado en una pared, como calcomanía en el suelo (Mayús) o como imagen de un personaje. También se sueltan modelos `.glb`/`.gltf` y mundos `.chrono-world.json`.
- **IA**: servidor local (solo `127.0.0.1`, con token), CLI y scripts TypeScript.
- **Película**: `world-film.html` reproduce los planos de un mundo a pantalla completa, sin interfaz, y `npm run world:reel` renderiza fotograma a fotograma un MP4 de demostración que recorre todos los mundos y el arrastrar y soltar imágenes.

```bash
npm run world:server   # API local
npm run world:editor   # editor visual 3D
npm run world -- templates                                  # lista de mundos
npm run world -- new "Puerto" --template puerto_1920
npm run world -- new "Madrid 1919" --template madrid_1919
npm run world -- apply madrid-1919 examples/world/cinematic-shots.json
npm run world:reel     # demo en vídeo: demo-output/chrono-world-reel.mp4 (necesita ffmpeg)
```

Documentación: [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) · [SCENE_SCHEMA.md](./SCENE_SCHEMA.md) · [ASSET_LIBRARY.md](./ASSET_LIBRARY.md) · [EXAMPLES.md](./EXAMPLES.md)

---

## Documentación incluida

- [CHRONO_ENGINE_BIBLE.md](./CHRONO_ENGINE_BIBLE.md) — Biblia técnica completa (20 secciones).
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Arquitectura modular y flujo de renderizado.
- [INSTALLATION.md](./INSTALLATION.md) — Instalación paso a paso en Windows 11 y configuración de FFmpeg.
- [ASSET_GUIDE.md](./ASSET_GUIDE.md) — Cómo preparar e importar recursos PNG/JPG/WebP y crear assets procedurales.
- [EXPORT_GUIDE.md](./EXPORT_GUIDE.md) — Flujos de exportación WebM, Secuencia PNG y MP4 con FFmpeg.
- [CLAUDE.md](./CLAUDE.md) — Guía de mantenimiento y ampliación con Claude Code.
- [CHANGELOG.md](./CHANGELOG.md) — Historial de versiones.
