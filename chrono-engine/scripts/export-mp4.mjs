#!/usr/bin/env node
/**
 * Optional local MP4 converter for CHRONO ENGINE 2.5D using external FFmpeg.
 * Usage:
 *   npm run export:mp4 -- path/to/chrono_sequence_png_seq.zip [fps] [output.mp4]
 *   npm run export:mp4 -- path/to/chrono_video.webm [fps] [output.mp4]
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join, resolve } from "node:path";
import { unzipSync } from "fflate";

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Uso: npm run export:mp4 -- <archivo.zip|archivo.webm> [fps=30] [salida.mp4]");
  process.exit(1);
}

const inputPath = resolve(args[0]);
const fps = Number(args[1] ?? 30);
const outPath = resolve(args[2] ?? `${basename(inputPath, extname(inputPath))}.mp4`);

if (!existsSync(inputPath)) {
  console.error(`Archivo no encontrado: ${inputPath}`);
  process.exit(1);
}

// Check if ffmpeg exists
const check = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
if (check.error || check.status !== 0) {
  console.error("ERROR: FFmpeg no está instalado o no se encuentra en el PATH del sistema.");
  console.error(
    "Consulta EXPORT_GUIDE.md para instalar FFmpeg en Windows 11 (winget install Gyan.FFmpeg).",
  );
  process.exit(2);
}

const ext = extname(inputPath).toLowerCase();
if (ext === ".webm") {
  console.log(`Convirtiendo WebM -> MP4 (${outPath})...`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      inputPath,
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "16",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      outPath,
    ],
    { stdio: "inherit" },
  );
  console.log(`MP4 generado con éxito: ${outPath}`);
} else if (ext === ".zip") {
  const tempDir = mkdtempSync(join(tmpdir(), "chrono-mp4-"));
  try {
    mkdirSync(tempDir, { recursive: true });
    const zipBytes = readFileSync(inputPath);
    const extracted = unzipSync(new Uint8Array(zipBytes));
    for (const [name, data] of Object.entries(extracted)) {
      if (name.endsWith(".png")) {
        writeFileSync(join(tempDir, name), data);
      }
    }
    console.log(`Convirtiendo secuencia PNG @ ${fps} FPS -> MP4 (${outPath})...`);
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-framerate",
        String(fps),
        "-i",
        join(tempDir, "frame_%05d.png"),
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-crf",
        "16",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        outPath,
      ],
      { stdio: "inherit" },
    );
    console.log(`MP4 generado con éxito: ${outPath}`);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
} else {
  console.error(`Extensión no soportada: ${ext}. Usa .zip (secuencia PNG) o .webm.`);
  process.exit(1);
}
