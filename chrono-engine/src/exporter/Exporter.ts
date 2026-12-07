import { zipSync } from "fflate";
import type { ExportOptions, ProjectData } from "../core/types";
import { buildFfmpegSequenceCommand, RESOLUTION_MAP } from "./FfmpegHelper";

export interface ExportFrameStepper {
  renderAtTime(timeSeconds: number, width: number, height: number): HTMLCanvasElement;
}

export interface ExportResult {
  format: ExportOptions["format"];
  blob?: Blob;
  filename: string;
  frameCount?: number;
  ffmpegCommand?: string;
  note?: string;
}

function triggerDownload(blob: Blob, filename: string): void {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("No se pudo codificar el fotograma PNG."));
        return;
      }
      blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)), reject);
    }, "image/png");
  });
}

function pickSupportedWebmMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? "";
}

/**
 * Handles deterministic frame export:
 * - Single PNG frame
 * - Lossless PNG sequence bundled in ZIP (via fflate)
 * - WebM video via offscreen canvas + MediaRecorder
 * - Editable JSON project
 * - Optional FFmpeg MP4 conversion helper (exports PNG sequence ZIP + exact CLI command)
 */
export class Exporter {
  async exportSinglePng(
    stepper: ExportFrameStepper,
    timeSeconds: number,
    options: ExportOptions,
  ): Promise<ExportResult> {
    const { width, height } = RESOLUTION_MAP[options.resolution];
    const canvas = stepper.renderAtTime(timeSeconds, width, height);
    const bytes = await canvasToPngBytes(canvas);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "image/png" });
    const filename = `${options.filename || "chrono_frame"}.png`;
    triggerDownload(blob, filename);
    return { format: "png_frame", blob, filename, frameCount: 1 };
  }

  exportProjectJson(project: ProjectData, filename = "chrono_project"): ExportResult {
    const json = JSON.stringify(project, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const outName = filename.endsWith(".json") ? filename : `${filename}.json`;
    triggerDownload(blob, outName);
    return { format: "json", blob, filename: outName };
  }

  async exportPngSequenceZip(
    stepper: ExportFrameStepper,
    options: ExportOptions,
    onProgress?: (progress: number, message: string) => void,
  ): Promise<ExportResult> {
    const { width, height } = RESOLUTION_MAP[options.resolution];
    const span = Math.max(0.1, options.endTime - options.startTime);
    const totalFrames = Math.max(1, Math.round(span * options.fps));
    const files: Record<string, Uint8Array> = {};

    for (let i = 0; i < totalFrames; i++) {
      const t = options.startTime + i / options.fps;
      const canvas = stepper.renderAtTime(t, width, height);
      const pngBytes = await canvasToPngBytes(canvas);
      const frameName = `frame_${String(i + 1).padStart(5, "0")}.png`;
      files[frameName] = pngBytes;

      if (onProgress) {
        onProgress(
          (i + 1) / totalFrames,
          `Renderizando PNG ${i + 1}/${totalFrames} (${width}x${height})`,
        );
      }
      // Yield briefly to keep UI responsive during heavy 4K renders
      if (i % 4 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    const ffmpegCommand = buildFfmpegSequenceCommand(
      options.fps,
      options.resolution,
      `${options.filename}.mp4`,
    );
    files["README_FFMPEG.txt"] = new TextEncoder().encode(
      `CHRONO ENGINE 2.5D — Secuencia PNG\nResolución: ${width}x${height} @ ${options.fps} FPS\n\nPara convertir a MP4 H.264 con FFmpeg:\n${ffmpegCommand}\n`,
    );

    const zipped = zipSync(files, { level: 0 });
    const blob = new Blob([zipped.buffer as ArrayBuffer], { type: "application/zip" });
    const filename = `${options.filename || "chrono_sequence"}_png_seq.zip`;
    triggerDownload(blob, filename);

    return {
      format: options.format,
      blob,
      filename,
      frameCount: totalFrames,
      ffmpegCommand,
      note:
        options.format === "mp4_ffmpeg"
          ? "Secuencia PNG exportada. Ejecuta FFmpeg localmente (o `npm run export:mp4 -- <archivo.zip>`) para generar el MP4 final."
          : undefined,
    };
  }

  async exportWebmVideo(
    stepper: ExportFrameStepper,
    options: ExportOptions,
    onProgress?: (progress: number, message: string) => void,
  ): Promise<ExportResult> {
    const mimeType = pickSupportedWebmMime();
    if (!mimeType) {
      throw new Error(
        "MediaRecorder WebM no está soportado en este navegador. Usa Secuencia PNG + FFmpeg.",
      );
    }

    const { width, height } = RESOLUTION_MAP[options.resolution];
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) {
      throw new Error("No se pudo crear contexto 2D para exportación WebM.");
    }

    const stream = exportCanvas.captureStream(options.fps);
    const bitrate = Math.round(
      (width * height >= 3840 * 2160
        ? 22_000_000
        : width * height >= 2560 * 1440
          ? 14_000_000
          : 8_500_000) * Math.max(0.4, options.quality),
    );
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    const stoppedPromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    });

    const span = Math.max(0.1, options.endTime - options.startTime);
    const totalFrames = Math.max(1, Math.round(span * options.fps));
    const frameIntervalMs = 1000 / options.fps;

    recorder.start();
    for (let i = 0; i < totalFrames; i++) {
      const t = options.startTime + i / options.fps;
      const rendered = stepper.renderAtTime(t, width, height);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(rendered, 0, 0, width, height);

      if (onProgress) {
        onProgress(
          (i + 1) / totalFrames,
          `Grabando WebM ${i + 1}/${totalFrames} (${options.fps} FPS)`,
        );
      }
      await new Promise((r) => setTimeout(r, frameIntervalMs));
    }

    recorder.stop();
    const blob = await stoppedPromise;
    const filename = `${options.filename || "chrono_video"}.webm`;
    triggerDownload(blob, filename);

    return {
      format: "webm",
      blob,
      filename,
      frameCount: totalFrames,
    };
  }
}
