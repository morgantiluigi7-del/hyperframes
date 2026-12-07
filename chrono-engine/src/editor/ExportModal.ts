import type { ChronoEngine } from "../core/ChronoEngine";
import type { ExportFormat, ExportResolutionPreset, FpsOption } from "../core/types";
import { buildFfmpegSequenceCommand, FPS_OPTIONS, RESOLUTION_MAP } from "../exporter/FfmpegHelper";

export class ExportModal {
  private engine: ChronoEngine;
  private root: HTMLElement | null = null;

  constructor(engine: ChronoEngine) {
    this.engine = engine;
  }

  open(): void {
    this.close();
    const scene = this.engine.activeScene;
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";

    const card = document.createElement("div");
    card.className = "modal-card";
    card.innerHTML = `
      <div class="section-title" style="font-size:13px;">
        <span>Exportar Escena — Producción Audiovisual</span>
        <button class="btn btn-sm" id="exp-close">✕</button>
      </div>
      <div class="field-row">
        <span class="field-label">Formato</span>
        <select id="exp-format">
          <option value="webm">Vídeo WebM (Nativo Navegador)</option>
          <option value="png_sequence">Secuencia PNG (ZIP sin pérdida)</option>
          <option value="mp4_ffmpeg">MP4 H.264 (Secuencia PNG + FFmpeg)</option>
          <option value="png_frame">Imagen PNG Individual (Fotograma actual)</option>
          <option value="json">Proyecto JSON Editable</option>
        </select>
      </div>
      <div class="field-row">
        <span class="field-label">Resolución</span>
        <select id="exp-res">
          ${(Object.keys(RESOLUTION_MAP) as ExportResolutionPreset[])
            .map((k) => `<option value="${k}">${RESOLUTION_MAP[k].label}</option>`)
            .join("")}
        </select>
      </div>
      <div class="field-row">
        <span class="field-label">FPS</span>
        <select id="exp-fps">
          ${FPS_OPTIONS.map((f) => `<option value="${f}" ${f === scene.fps ? "selected" : ""}>${f} FPS</option>`).join("")}
        </select>
      </div>
      <div class="field-row">
        <span class="field-label">Rango (seg)</span>
        <div style="display:flex;gap:6px;">
          <input type="number" id="exp-start" value="0" min="0" step="0.1" />
          <input type="number" id="exp-end" value="${scene.duration}" min="0.5" step="0.1" />
        </div>
      </div>
      <div class="field-row">
        <span class="field-label">Nombre archivo</span>
        <input type="text" id="exp-name" value="testigo_madrid_1919" />
      </div>
      <div class="field-row">
        <span class="field-label">Calidad WebM</span>
        <input type="range" id="exp-quality" min="0.4" max="1" step="0.05" value="0.9" />
      </div>
      <div id="exp-ffmpeg-note" class="code-box" style="display:none;"></div>
      <div class="progress-bar-bg"><div class="progress-bar-fill" id="exp-bar"></div></div>
      <div id="exp-status" style="font-size:11px;color:var(--text-muted);">Listo para exportar.</div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn" id="exp-cancel">Cerrar</button>
        <button class="btn btn-primary" id="exp-start-btn">Iniciar Exportación</button>
      </div>
    `;

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    this.root = backdrop;

    const formatEl = card.querySelector<HTMLSelectElement>("#exp-format")!;
    const resEl = card.querySelector<HTMLSelectElement>("#exp-res")!;
    const fpsEl = card.querySelector<HTMLSelectElement>("#exp-fps")!;
    const nameEl = card.querySelector<HTMLInputElement>("#exp-name")!;
    const noteEl = card.querySelector<HTMLDivElement>("#exp-ffmpeg-note")!;
    const statusEl = card.querySelector<HTMLDivElement>("#exp-status")!;
    const barEl = card.querySelector<HTMLDivElement>("#exp-bar")!;
    const startBtn = card.querySelector<HTMLButtonElement>("#exp-start-btn")!;

    const refreshFfmpegNote = () => {
      if (formatEl.value === "mp4_ffmpeg" || formatEl.value === "png_sequence") {
        const cmd = buildFfmpegSequenceCommand(
          Number(fpsEl.value) as FpsOption,
          resEl.value as ExportResolutionPreset,
          `${nameEl.value || "chrono_export"}.mp4`,
        );
        noteEl.style.display = "block";
        noteEl.textContent = `FFmpeg (MP4 externo opcional): ${cmd}\nTambién puedes usar: npm run export:mp4 -- <archivo_seq.zip> ${fpsEl.value}`;
      } else {
        noteEl.style.display = "none";
      }
    };

    formatEl.onchange = refreshFfmpegNote;
    resEl.onchange = refreshFfmpegNote;
    fpsEl.onchange = refreshFfmpegNote;
    nameEl.oninput = refreshFfmpegNote;

    const unsub = this.engine.bus.on("export:progress", ({ progress, message }) => {
      barEl.style.width = `${Math.round(progress * 100)}%`;
      statusEl.textContent = message;
    });

    const closeAll = () => {
      unsub();
      this.close();
    };

    card.querySelector("#exp-close")?.addEventListener("click", closeAll);
    card.querySelector("#exp-cancel")?.addEventListener("click", closeAll);

    startBtn.addEventListener("click", async () => {
      startBtn.disabled = true;
      statusEl.textContent = "Exportando fotogramas...";
      barEl.style.width = "2%";
      try {
        const result = await this.engine.runExport({
          format: formatEl.value as ExportFormat,
          resolution: resEl.value as ExportResolutionPreset,
          fps: Number(fpsEl.value) as FpsOption,
          startTime: Number(card.querySelector<HTMLInputElement>("#exp-start")!.value),
          endTime: Number(card.querySelector<HTMLInputElement>("#exp-end")!.value),
          quality: Number(card.querySelector<HTMLInputElement>("#exp-quality")!.value),
          filename: nameEl.value.trim() || "chrono_export",
        });
        barEl.style.width = "100%";
        statusEl.textContent = result.note ?? `Exportado: ${result.filename}`;
      } catch (err) {
        statusEl.textContent = `Error: ${(err as Error).message}`;
      } finally {
        startBtn.disabled = false;
      }
    });
  }

  close(): void {
    this.root?.remove();
    this.root = null;
  }
}
