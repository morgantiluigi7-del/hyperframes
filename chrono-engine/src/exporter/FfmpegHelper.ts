import type { ExportResolutionPreset, FpsOption } from "../core/types";

export const RESOLUTION_MAP: Record<
  ExportResolutionPreset,
  { width: number; height: number; label: string }
> = {
  "1920x1080": { width: 1920, height: 1080, label: "Full HD Horizontal (1920x1080)" },
  "1080x1920": { width: 1080, height: 1920, label: "Shorts / Reels Vertical (1080x1920)" },
  "2560x1440": { width: 2560, height: 1440, label: "2K QHD (2560x1440)" },
  "3840x2160": { width: 3840, height: 2160, label: "4K UHD (3840x2160)" },
};

export const FPS_OPTIONS: FpsOption[] = [24, 25, 30, 50, 60];

export function buildFfmpegSequenceCommand(
  fps: FpsOption,
  resolution: ExportResolutionPreset,
  outputFilename = "chrono_export.mp4",
): string {
  const { width, height } = RESOLUTION_MAP[resolution];
  const safeName = outputFilename.endsWith(".mp4") ? outputFilename : `${outputFilename}.mp4`;
  return `ffmpeg -y -framerate ${fps} -i frame_%05d.png -vf "scale=${width}:${height}:flags=lanczos" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart "${safeName}"`;
}

export function buildFfmpegWebmToMp4Command(
  inputWebm = "chrono_export.webm",
  outputMp4 = "chrono_export.mp4",
): string {
  return `ffmpeg -y -i "${inputWebm}" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart "${outputMp4}"`;
}
