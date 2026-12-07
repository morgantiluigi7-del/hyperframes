# CHRONO ENGINE 2.5D — BIBLIA TÉCNICA Y DE PRODUCCIÓN

**Motor gráfico cinematográfico ligero para mundos históricos y documentales**  
Canal: **Testigo del Pasado** · Versión `1.0.0`

---

## 1. Filosofía del motor

**CHRONO ENGINE 2.5D** nace con una premisa clara: crear mundos históricos cinematográficos con sensación de maqueta tridimensional utilizando principalmente planos y recursos 2D, sin el coste de hardware, complejidad ni sobrecarga de los motores 3D tradicionales.

Principios rectores:

- **Profundidad antes que polígonos**: la sensación de escala y volumen nace de separar los planos en profundidades Z reales, aplicar parallax proporcional, perspectiva focal, oclusión, iluminación atmosférica y movimiento suave de cámara.
- **Ligereza real**: pensado para ejecutarse con fluidez en equipos modestos con Windows 11.
- **Modularidad para evolucionar meses**: cada subsistema está aislado detrás de contratos tipados (`src/core/types.ts`) para que puedas ampliar el motor con Claude Code sin reescribirlo.
- **Orientado a producción audiovisual**: todo proyecto está pensado para terminar en YouTube (horizontal 16:9 o vertical 9:16) con animaciones deterministas sincronizadas al fotograma.

---

## 2. Arquitectura técnica

El motor sigue una arquitectura desacoplada orientada a datos serializables:

1. **Core (`src/core/`)**: `ChronoEngine`, `Clock`, `EventBus`, `CommandHistory`, `QualityProfile`, `types.ts`.
2. **Renderer (`src/renderer/`)**: `PixiRenderer` sobre PixiJS v8 (WebGL primero, WebGPU opcional con fallback automático a WebGL).
3. **Layers (`src/layers/`)**: `LayerSystem` con 8 capas semánticas, orden Z, opacidad, desenfoque y caché estática (`cacheAsTexture`).
4. **Camera (`src/camera/`)**: `CameraMath` (proyección 2.5D) y `CameraSystem` (suavizado, modos y seguimiento).
5. **Lighting (`src/lighting/`)**: `LightingSystem` con lightmap Canvas2D en modo `multiply`, focos aditivos, gradientes, sol direccional, ciclo día/noche y viñeta.
6. **Atmosphere (`src/atmosphere/`)**: `AtmosphereSystem` con 13 módulos independientes y pool de partículas acotado.
7. **Scene & Assets (`src/scene/`, `src/assets/`)**: `ScenarioBuilder` (14 arquetipos), `SceneManager`, `SceneObjectRenderer` (2.5D procedural + sprites) y `AssetManager`.
8. **Animation & Timeline (`src/animation/`, `src/timeline/`)**: `Easing`, `AnimationSystem` y `TimelineController`.
9. **Exporter (`src/exporter/`, `scripts/`)**: `Exporter`, `FfmpegHelper` y `export-mp4.mjs`.
10. **Editor UI (`src/editor/`)**: Interfaz profesional oscura de 4 paneles.

---

## 3. Tecnologías utilizadas

- **TypeScript** (modo estricto, ES2022)
- **PixiJS v8** (`pixi.js` ^8.23.0)
- **WebGL2** (motor principal) y **WebGPU** (opcional con fallback automático)
- **Vite** (desarrollo rápido y bundling optimizado)
- **fflate** (empaquetado ZIP sin pérdida para secuencias PNG en navegador)
- **Vitest** (pruebas automatizadas de núcleo, matemáticas 2.5D, animación y escenarios)
- **HTML5 Canvas2D + CSS Grid/Flexbox moderno**
- **FFmpeg** _(opcional externo)_ para transcodificación a MP4 H.264.

---

## 4. Instalación

1. Instala **Node.js 20+** en Windows 11.
2. Sitúate en la carpeta del proyecto:
   ```powershell
   cd chrono-engine-2.5d
   npm.cmd install
   ```
3. _(Opcional para MP4)_ Instala FFmpeg con `winget install Gyan.FFmpeg`.

Consulta [INSTALLATION.md](./INSTALLATION.md) para más detalle.

---

## 5. Cómo ejecutar el motor

```powershell
npm.cmd run dev
```

Abre `http://localhost:5173` en tu navegador. El motor arranca automáticamente con la demo cinematográfica **Madrid, 1919**.

---

## 6. Cómo crear un proyecto

1. Cambia el título del proyecto en la barra superior (`Testigo del Pasado — ...`).
2. Ve al panel izquierdo → pestaña **Escenarios** y pulsa **Generar** en cualquiera de los 14 arquetipos históricos, o edita la escena actual.
3. Ajusta duración (`s`) y `FPS` (`24/25/30/50/60`) en el panel inferior (Timeline).
4. Pulsa **Guardar** en la cabecera (o `Ctrl+S`): se guarda en el autoguardado local del navegador y descarga un archivo `.json` editable portable.
5. Para retomar un proyecto anterior, pulsa **Abrir** y selecciona el archivo `.json`.

---

## 7. Cómo construir un mundo 2.5D

Para lograr profundidad real tipo maqueta:

1. Coloca cielo y horizontes lejanos en capas con `Z` alto (`650–1100`) y `parallaxSpeed` bajo (`0.03–0.25`).
2. Coloca la calzada o terreno en la capa `Calles y Terreno` (`renderOrder: 2`) con un plano en perspectiva.
3. Sitúa la arquitectura y monumentos en `Arquitectura Plano Medio` (`renderOrder: 3`) escalonando sus `Z` individuales (`60`, `150`, `240`, `330`, `420`) para que la oclusión y el tamaño creen un túnel de perspectiva real.
4. Añade vehículos y figuras animadas en `Elementos Animados`.
5. Coloca siluetas, cajas o ramas cerca de la cámara en `Objetos Primer Plano` (`Z: 25–60`, `parallaxSpeed: 1.25+`): al mover la cámara en `Z`, pasarán frente al objetivo creando un parallax cinematográfico inmediato.

---

## 8. Cómo importar assets

1. Panel izquierdo → pestaña **Assets**.
2. Usa el selector **Importar PNG / JPG / WebP** (acepta múltiples archivos y mantiene canal alfa).
3. Los assets importados se almacenan en el proyecto JSON (`dataUrl`) y aparecen en el catálogo listos para insertar con un clic o sustituir objetos existentes.

---

## 9. Cómo utilizar las capas

Cada capa posee:

- `Posición X/Y`, `Escala X/Y`, `Rotación`, `Opacidad`, `Desenfoque opcional`, `Visibilidad`.
- `Profundidad Z` y `Parallax`: determinan cuánto se desplaza y escala la capa cuando la cámara realiza paneo o travelling.
- `Orden de renderizado` (`renderOrder`): controla el apilado global entre capas.
- `Caché estática` (`cacheAsStatic`): convierte capas complejas inmóviles (cielo/horizonte) en textura cacheada para liberar GPU.

Dentro de cada capa, el motor ordena automáticamente los objetos hijos según su `Z` local para garantizar oclusión correcta.

---

## 10. Cómo controlar la cámara

Desde el visor central:

- **Arrastrar**: Pan X/Y (en modo _Mover Cámara_).
- **Rueda del ratón**: Zoom In / Zoom Out.
- **`Shift` + Rueda**: Travelling / Dolly en profundidad Z.

Desde el panel derecho → pestaña **Cámara**:

- **Modos**: `Cinematográfica 2.5D`, `Isométrica`, `Lateral`, `Cenital`, `Nivel de Calle`.
- **Orbital (`orbitAngle`) e Inclinación (`tilt`)**: simulan rotación 3D de maqueta desplazando las capas según su distancia al plano focal.
- **Seguimiento (`targetObjectId`)** y suavizado (`followSmoothing`).
- **Profundidad de campo (`DOF`)**: desenfoque óptico progresivo de planos alejados de `dofFocusZ`.

---

## 11. Cómo configurar luces

Panel derecho → pestaña **Luces**:

- **Luz ambiental** (`ambientColor`, `ambientIntensity`) e **Iluminación por máscaras** (`maskLightingEnabled`).
- **Sol direccional** (`sunAngle`, `sunColor`, `sunIntensity`) y **Sombras proyectadas** (`shadowGlobalOpacity`, `shadowGlobalAngle`).
- **Ciclo Día/Noche**: mueve la hora (`0–24h`) manualmente, anímala con keyframes (`◆`) o activa `Ciclo Auto`.
- **Fuentes de luz** (`+ Luz`): añade farolas cálidas, luces frías nocturnas, puntos o contraluces y colócalos en `(X, Y)`.

---

## 12. Cómo utilizar efectos atmosféricos

Panel derecho → pestaña **Atmósfera**:
Activa de forma independiente cualquiera de los 13 módulos: `Niebla Volumétrica`, `Polvo Ambiental`, `Humo`, `Lluvia`, `Nieve`, `Partículas / Brasas`, `Rayos de Luz`, `Nubes en Movimiento`, `Hojas / Elementos`, `Viento`, `Desenfoque Atmosférico`, `Grano Cinematográfico` y `Viñeta Atmosférica`. Cada uno cuenta con **Intensidad, Velocidad, Tamaño, Densidad, Opacidad y Color**.

---

## 13. Cómo crear animaciones

1. Mueve el cabezal en el **Timeline inferior** haciendo clic o arrastrando en la barra superior de tiempo.
2. En el panel derecho, ajusta cualquier propiedad numérica (cámara, objeto, capa, luces o atmósfera) y pulsa el botón **`◆`** para crear un keyframe en ese segundo.
3. Selecciona la curva de interpolación (`linear`, `easeIn`, `easeOut`, `easeInOut`, `cubic`, `smooth`) y previsualízala en la gráfica SVG.
4. Pulsa **Play** (o `Espacio`) para reproducir en tiempo real. `Alt + Clic` sobre un diamante elimina un keyframe.

---

## 14. Cómo exportar vídeos

Pulsa **Exportar Vídeo** en la barra superior:

- **WebM**: grabación nativa directa desde navegador a la resolución y FPS elegidos.
- **Secuencia PNG (ZIP)**: renderizado fotograma a fotograma sin pérdida de calidad.
- **Imagen PNG individual**: captura del fotograma actual sin guías del editor.
- **Proyecto JSON editable**: respaldo completo.
- **MP4 H.264**: exporta la secuencia PNG ZIP y ejecuta `npm.cmd run export:mp4 -- <archivo.zip> <fps>` (requiere FFmpeg en PATH).

---

## 15. Presets disponibles

- **7 Presets de Cámara** (configurables en duración y velocidad): `Establishing Shot`, `Slow Cinematic Push`, `Street Tracking`, `Aerial Reveal`, `Dramatic Zoom`, `Historical Reconstruction`, `Interior Exploration`.
- **5 Presets de Iluminación**: `Tarde Dorada Histórica`, `Noche con Farolas de Gas`, `Día Nublado Documental`, `Interior Cálido de Época`, `Amanecer con Bruma`.
- **4 Presets Atmosféricos**: `Bruma Dorada de Época`, `Tormenta y Campo de Batalla`, `Invierno Histórico`, `Otoño y Hojas al Viento`.
- **14 Escenarios Modulares**: Ciudad Histórica, Calle Antigua, Estación de Metro, Búnker, Trincheras, Edificio Monumental, Interior de Época, Bosque Histórico, Cordillera/Montañas, Campo de Batalla, Puerto Histórico, Fábrica Industrial, Monumento/Arco y Plaza Urbana.

---

## 16. Limitaciones actuales

1. **Exportación MP4 nativa en navegador**: los navegadores de escritorio no ofrecen codificación H.264 MP4 universal y fiable sin dependencias; se soluciona exportando WebM nativo o Secuencia PNG ZIP + conversión en 1 comando con FFmpeg (`scripts/export-mp4.mjs`).
2. **Audio multipista**: la versión `1.0.0` se centra en imagen, iluminación, cámara y animación 2.5D; la narración y música de _Testigo del Pasado_ se añaden en el editor de montaje (Premiere/DaVinci) sobre el vídeo o secuencia exportada.
3. **Geometría 3D real**: el motor es 2.5D (planos + extrusiones isométricas/perspectiva ligeras), no un visor PBR 3D con mallas `.glb`.

---

## 17. Rendimiento

- **Selector de calidad (`Baja` / `Media` / `Alta`)**: ajusta escala de resolución, antialias, presupuesto máximo de partículas (`90 / 240 / 550`), desenfoques, god rays, grano y caché automática de capas estáticas.
- **Monitor en vivo**: muestra FPS, milisegundos por fotograma y backend activo (`WEBGL` / `WEBGPU`) en la cabecera.

---

## 18. Solución de errores

- **PowerShell bloquea `npm`**: usa `npm.cmd` y `npx.cmd`.
- **WebGPU no disponible**: el motor cambia automáticamente a `WebGL` sin perder funcionalidad.
- **Exportación WebM lenta en 4K**: usa **Secuencia PNG (ZIP)** + `npm.cmd run export:mp4` para renderizado determinista sin pérdida de sincronización en 4K (`3840x2160`).
- **Proyecto pesado al guardar JSON**: optimiza imágenes importadas a WebP antes de importarlas si superan 2048 px.

---

## 19. Estructura completa de carpetas

```text
chrono-engine-2.5d/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── README.md
├── CHRONO_ENGINE_BIBLE.md
├── ARCHITECTURE.md
├── INSTALLATION.md
├── ASSET_GUIDE.md
├── EXPORT_GUIDE.md
├── CHANGELOG.md
├── CLAUDE.md
├── examples/
│   └── madrid_1919_project.chrono.json
├── scripts/
│   └── export-mp4.mjs
├── src/
│   ├── main.ts
│   ├── core/
│   ├── renderer/
│   ├── layers/
│   ├── camera/
│   ├── lighting/
│   ├── atmosphere/
│   ├── scene/
│   ├── assets/
│   ├── animation/
│   ├── timeline/
│   ├── presets/
│   ├── exporter/
│   ├── demos/
│   └── editor/
└── tests/
    ├── core.test.ts
    ├── camera_animation.test.ts
    └── scenarios_demo.test.ts
```

---

## 20. Guía para ampliar el motor con Claude Code

Lee siempre `CLAUDE.md` antes de pedir nuevas funciones a Claude Code. Pídele cambios modulares apuntando a un subsistema concreto (por ejemplo: _"Añade un nuevo tipo procedural `aqueduct` en `SceneObjectRenderer.ts` y `ProceduralAssets.ts`, manteniendo `typecheck` y `vitest` en verde"_). Gracias al tipado estricto en `src/core/types.ts` y a la batería de pruebas en `tests/`, podrás iterar durante meses con seguridad.
