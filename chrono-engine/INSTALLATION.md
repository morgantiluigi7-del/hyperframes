# Guía de Instalación — CHRONO ENGINE 2.5D (Windows 11)

## 1. Requisitos previos

1. **Node.js 20 o superior** (probado en Node.js `v26.13.1` y npm `11.20.0`).
   - Descarga oficial: https://nodejs.org/
2. **Navegador moderno con soporte WebGL2** (Chrome, Edge, Brave o Firefox actualizados).
3. _(Opcional)_ **FFmpeg** para convertir las secuencias PNG o WebM exportadas en archivos `.mp4` listos para Premiere, DaVinci Resolve o YouTube.

---

## 2. Instalación del proyecto

Abre PowerShell o Terminal en la carpeta del proyecto:

```powershell
cd chrono-engine-2.5d
npm.cmd install
```

> **Nota sobre PowerShell en Windows 11:** Si Windows bloquea `npm.ps1` por política de ejecución (`PSSecurityException`), utiliza `npm.cmd` y `npx.cmd` o ejecuta en `cmd.exe`.

---

## 3. Ejecutar el motor y editor visual

```powershell
npm.cmd run dev
```

Vite iniciará el servidor local en `http://localhost:5173`. Abre esa dirección en tu navegador.

---

## 4. Verificación y compilación de producción

```powershell
# Comprobar tipos TypeScript
npm.cmd run typecheck

# Ejecutar pruebas automatizadas
npm.cmd test

# Generar paquete de producción en dist/
npm.cmd run build
```

Para previsualizar el build de producción:

```powershell
npm.cmd run preview
```

---

## 5. Instalación opcional de FFmpeg en Windows 11 (para exportar MP4)

La exportación de vídeo WebM, Secuencia PNG (ZIP), PNG individual y JSON funciona **100% de forma nativa en el navegador**. Para generar `.mp4` (H.264), instala FFmpeg:

### Opción recomendada (winget en Windows 11)

```powershell
winget install Gyan.FFmpeg
```

Cierra y vuelve a abrir PowerShell, y comprueba:

```powershell
ffmpeg -version
```

### Uso con el script integrado del proyecto

Una vez exportado un `.zip` de secuencia PNG o un `.webm` desde el editor:

```powershell
npm.cmd run export:mp4 -- ruta\a\testigo_madrid_1919_png_seq.zip 30 testigo_madrid_1919.mp4
```
