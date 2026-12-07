# Guía de Exportación — CHRONO ENGINE 2.5D

## 1. Formatos disponibles

| Formato                    | Tipo                   | Dependencias                       | Uso recomendado                                                         |
| -------------------------- | ---------------------- | ---------------------------------- | ----------------------------------------------------------------------- |
| **WebM**                   | Vídeo                  | Nativo navegador (`MediaRecorder`) | Previsualización rápida y edición ligera                                |
| **Secuencia PNG (ZIP)**    | Fotogramas sin pérdida | Nativo navegador (`fflate`)        | Máxima calidad para DaVinci Resolve / Premiere / After Effects / FFmpeg |
| **Imagen PNG individual**  | Fotograma único        | Nativo navegador                   | Miniaturas de YouTube, storyboards, fondos                              |
| **Proyecto JSON editable** | Archivo de proyecto    | Nativo navegador                   | Respaldo, control de versiones, continuación futura                     |
| **MP4 H.264 (vía FFmpeg)** | Vídeo broadcast        | FFmpeg externo opcional            | Publicación directa en YouTube / edición universal                      |

---

## 2. Resoluciones y FPS soportados

- **Resoluciones**:
  - `1920x1080` (Full HD 16:9 — Documentales YouTube)
  - `1080x1920` (Vertical 9:16 — YouTube Shorts / Reels)
  - `2560x1440` (2K QHD)
  - `3840x2160` (4K UHD)
- **FPS**: `24`, `25`, `30`, `50`, `60`.

---

## 3. Sincronización de animaciones durante la exportación

Tanto la **Secuencia PNG** como el **WebM** avanzan el reloj del motor de manera determinista fotograma a fotograma (`t = startTime + i / fps`), desactivan las guías/rejilla de edición y evalúan todos los `KeyframeTrack` antes de capturar la salida en `PixiRenderer.captureExportCanvas(...)`.

---

## 4. Conversión a MP4 con FFmpeg (Opcional)

> El navegador web estándar no codifica H.264/MP4 de forma garantizada en todos los equipos Windows sin dependencias externas. Por ello, CHRONO ENGINE 2.5D ofrece una integración transparente con **FFmpeg**.

1. Exporta desde el modal **Exportar Vídeo** usando **Secuencia PNG (ZIP)** o **MP4 H.264 (Secuencia PNG + FFmpeg)**.
2. Se descargará un archivo `*_png_seq.zip` con los fotogramas `frame_00001.png`, `frame_00002.png`, etc., y un `README_FFMPEG.txt` con el comando exacto.
3. Ejecuta el helper del proyecto:

```powershell
npm.cmd run export:mp4 -- Descargas\testigo_madrid_1919_png_seq.zip 30 madrid_1919.mp4
```

O ejecuta FFmpeg manualmente tras descomprimir el ZIP:

```bash
ffmpeg -y -framerate 30 -i frame_%05d.png -vf "scale=1920:1080:flags=lanczos" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart "madrid_1919.mp4"
```
