# Guía de Assets — CHRONO ENGINE 2.5D

## 1. Formatos admitidos

El Gestor de Assets (`AssetManager`) admite importación directa de:

- **PNG (`.png`)**: recomendado para arquitectura recortada, personajes, farolas, árboles y elementos de primer plano con **transparencia alfa**.
- **WebP (`.webp`)**: excelente alternativa ligera con transparencia alfa y menor peso en el JSON del proyecto.
- **JPG / JPEG (`.jpg`, `.jpeg`)**: ideal para cielos, fondos opacos y texturas de terreno.

---

## 2. Convenciones de preparación artística

Para conseguir el efecto maqueta 2.5D cinematográfico:

1. **Separación por planos**: exporta tus edificios, farolas, siluetas y fondos como capas independientes con fondo transparente (`PNG` o `WebP`).
2. **Anclaje inferior (`anchorY = 1`)**: por defecto los objetos de suelo/arquitectura se anclan en su base inferior central (`0.5, 1.0`), facilitando colocar edificios y farolas exactamente sobre la acera.
3. **Resolución equilibrada**:
   - Objetos de primer plano: `800–1600 px` de alto.
   - Plano medio: `500–1000 px`.
   - Fondos y montañas: `1920–2560 px` de ancho.
4. **Iluminación neutra en los sprites**: evita pintar sombras negras muy duras en el PNG si quieres que el sistema de iluminación 2.5D y las sombras proyectadas del motor integren todo de forma coherente.

---

## 3. Cómo importar assets en el Editor

1. En el panel izquierdo, selecciona la pestaña **Assets**.
2. En el bloque **Importar PNG / JPG / WebP**, pulsa el selector de archivos y elige una o varias imágenes.
3. Cada imagen queda registrada en la categoría `Imágenes Importadas`, se incrusta en el proyecto JSON al guardar y se inserta automáticamente en la capa activa.
4. Puedes sustituir el asset de cualquier objeto existente desde el panel derecho (**Sustituir Asset**) sin perder su posición ni sus keyframes.

---

## 4. Biblioteca procedural integrada

CHRONO ENGINE 2.5D incluye más de 20 piezas procedurales 2.5D organizadas por categorías (`architecture`, `streets`, `nature`, `lighting`, `characters_silhouettes`, `vehicles`, `interiors`, `industrial_war`, `sky_backgrounds`) definidas en `src/assets/ProceduralAssets.ts` y renderizadas por `src/scene/SceneObjectRenderer.ts`.
