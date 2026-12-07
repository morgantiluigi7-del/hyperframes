# Arquitectura Técnica — CHRONO ENGINE 2.5D

## 1. Principios de diseño

1. **Ligereza extrema**: renderizado 2.5D en **PixiJS v8** sobre WebGL2 (con opción WebGPU y respaldo automático a WebGL), evitando mallas 3D pesadas y motores de físicas innecesarios.
2. **Separación estricta de responsabilidades**: cada subsistema (`core`, `renderer`, `layers`, `camera`, `lighting`, `atmosphere`, `scene`, `assets`, `animation`, `timeline`, `presets`, `exporter`, `editor`) es independiente y se comunica mediante contratos tipados en `src/core/types.ts` y eventos en `EventBus`.
3. **Modelo de datos 100% serializable**: todo el estado del proyecto (`ProjectData` -> `SceneData`) es JSON puro, lo que habilita Undo/Redo por instantáneas (`CommandHistory`), autoguardado en `localStorage`, exportación/importación `.json` y renderizado determinista.

---

## 2. Diagrama de flujo por fotograma

```text
Clock.tick(rawMs)
   │
   ▼
AnimationSystem.applyAtTime(scene, currentTime)
   │  Evalúa KeyframeTracks (camera, object, layer, lighting, atmosphere)
   ▼
LayerSystem.syncLayers(scene.layers)
   │  Ordena por renderOrder/Z, gestiona cacheAsTexture y BlurFilter
   ▼
SceneObjectRenderer.syncObjects(scene.objects)
   │  Construye geometría 2.5D o sprites, aplica sombras proyectadas y orden Z
   ▼
CameraSystem.update(scene.camera, layers)
   │  Aplica CameraMath.computeLayerProjection() + parallax + DOF por capa
   ▼
LightingSystem.update(scene.lighting)
   │  Lightmap Canvas2D (multiply) + focos aditivos + gradiente + viñeta
   ▼
AtmosphereSystem.update(scene.atmosphere)
   │  Niebla, nubes, rayos de luz, pool de partículas, viento, grano
   ▼
PixiRenderer.renderFrame()
```

---

## 3. Modelo matemático 2.5D (`src/camera/CameraMath.ts`)

Cada capa tiene una profundidad `z` y un `parallaxSpeed`. Para simular volumen real al hacer travelling (`camera.z`):

- $\text{effectiveDepth} = \max(35, \text{layer.z} - \text{camera.z} \cdot 0.85 \cdot \text{fovMultiplier})$
- $\text{perspectiveRatio} = \left(\frac{220}{\text{effectiveDepth}}\right)^{0.38 \cdot \text{fovScale} \cdot \text{fovMultiplier}}$
- $\text{orbitShift} = (\text{layer.z} - \text{dofFocusZ}) \cdot \text{orbitAngle} \cdot 0.28$

Esto provoca que los planos cercanos (`foreground`) se expandan y desplacen mucho más rápido que los edificios intermedios (`midground`), las montañas (`far`) y el cielo (`sky`), generando una ilusión de maqueta tridimensional fluida incluso con elementos 2D.
