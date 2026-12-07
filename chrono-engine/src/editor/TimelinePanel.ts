import { EASING_TYPES, sampleEasingCurve } from "../animation/Easing";
import type { ChronoEngine } from "../core/ChronoEngine";
import type { EasingType, FpsOption } from "../core/types";
import { FPS_OPTIONS } from "../exporter/FfmpegHelper";

export class TimelinePanel {
  private container: HTMLElement;
  private engine: ChronoEngine;
  private activeEasing: EasingType = "easeInOut";
  private playheadEl: HTMLDivElement | null = null;
  private timeReadoutEl: HTMLSpanElement | null = null;
  private playBtnEl: HTMLButtonElement | null = null;
  private onChanged: () => void;

  constructor(container: HTMLElement, engine: ChronoEngine, onChanged: () => void) {
    this.container = container;
    this.engine = engine;
    this.onChanged = onChanged;

    this.engine.bus.on("engine:tick", ({ time, playing }) => {
      this.updatePlayheadPosition(time, playing);
    });
    this.engine.bus.on("tracks:changed", () => this.render());
    this.engine.bus.on("scene:changed", () => this.render());
    this.render();
  }

  private updatePlayheadPosition(time: number, playing: boolean): void {
    const scene = this.engine.activeScene;
    if (this.playheadEl) {
      const pct = Math.max(0, Math.min(100, (time / Math.max(0.1, scene.duration)) * 100));
      this.playheadEl.style.left = `${pct}%`;
    }
    if (this.timeReadoutEl) {
      this.timeReadoutEl.textContent = `${time.toFixed(2)}s / ${scene.duration.toFixed(1)}s`;
    }
    if (this.playBtnEl) {
      this.playBtnEl.textContent = playing ? "⏸ Pausa" : "▶ Play";
    }
  }

  render(): void {
    const scene = this.engine.activeScene;
    this.container.innerHTML = "";

    // Toolbar
    const toolbar = document.createElement("div");
    toolbar.className = "timeline-toolbar";
    toolbar.innerHTML = `
      <div class="toolbar-group">
        <button class="btn btn-sm btn-primary" id="tl-play">${this.engine.clock.playing ? "⏸ Pausa" : "▶ Play"}</button>
        <button class="btn btn-sm" id="tl-stop">⏹ Stop</button>
        <button class="btn btn-sm ${this.engine.clock.loop ? "active" : ""}" id="tl-loop">🔁 Loop</button>
        <span id="tl-time" style="font-family:var(--font-mono);font-size:11px;min-width:105px;text-align:center;">
          ${this.engine.clock.currentTime.toFixed(2)}s / ${scene.duration.toFixed(1)}s
        </span>
      </div>
      <div class="toolbar-group">
        <span class="field-label">Duración (s):</span>
        <input type="number" id="tl-dur" value="${scene.duration}" min="1" max="300" step="1" style="width:58px;" />
        <span class="field-label">FPS:</span>
        <select id="tl-fps" style="width:68px;">
          ${FPS_OPTIONS.map((f) => `<option value="${f}" ${f === scene.fps ? "selected" : ""}>${f}</option>`).join("")}
        </select>
        <span class="field-label">Curva:</span>
        <select id="tl-easing" style="width:92px;">
          ${EASING_TYPES.map((e) => `<option value="${e}" ${e === this.activeEasing ? "selected" : ""}>${e}</option>`).join("")}
        </select>
        <button class="btn btn-sm" id="tl-kf-cam" title="Añadir keyframe de cámara en tiempo actual">+ KF Cámara</button>
      </div>
    `;

    this.playBtnEl = toolbar.querySelector<HTMLButtonElement>("#tl-play");
    this.timeReadoutEl = toolbar.querySelector<HTMLSpanElement>("#tl-time");

    this.playBtnEl!.onclick = () => {
      this.engine.timeline.togglePlay();
    };
    toolbar.querySelector("#tl-stop")!.addEventListener("click", () => {
      this.engine.timeline.stop();
      this.engine.applySceneFrame(0, true);
    });
    toolbar.querySelector("#tl-loop")!.addEventListener("click", () => {
      this.engine.clock.loop = !this.engine.clock.loop;
      this.render();
    });
    toolbar.querySelector<HTMLInputElement>("#tl-dur")!.onchange = (e) => {
      scene.duration = Math.max(1, Number((e.target as HTMLInputElement).value));
      this.engine.clock.duration = scene.duration;
      this.engine.recordSnapshot("Cambiar Duración");
      this.render();
    };
    toolbar.querySelector<HTMLSelectElement>("#tl-fps")!.onchange = (e) => {
      scene.fps = Number((e.target as HTMLSelectElement).value) as FpsOption;
      this.engine.clock.fps = scene.fps;
      this.engine.recordSnapshot("Cambiar FPS");
    };
    toolbar.querySelector<HTMLSelectElement>("#tl-easing")!.onchange = (e) => {
      this.activeEasing = (e.target as HTMLSelectElement).value as EasingType;
      this.render();
    };
    toolbar.querySelector("#tl-kf-cam")!.addEventListener("click", () => {
      const t = this.engine.clock.currentTime;
      const cam = scene.camera;
      this.engine.timeline.upsertKeyframe(
        scene,
        "camera",
        "camera",
        "x",
        t,
        cam.x,
        this.activeEasing,
      );
      this.engine.timeline.upsertKeyframe(
        scene,
        "camera",
        "camera",
        "y",
        t,
        cam.y,
        this.activeEasing,
      );
      this.engine.timeline.upsertKeyframe(
        scene,
        "camera",
        "camera",
        "z",
        t,
        cam.z,
        this.activeEasing,
      );
      this.engine.timeline.upsertKeyframe(
        scene,
        "camera",
        "camera",
        "zoom",
        t,
        cam.zoom,
        this.activeEasing,
      );
      this.engine.recordSnapshot("Keyframe Cámara");
    });

    // Body: track labels + lanes + curve SVG
    const body = document.createElement("div");
    body.className = "timeline-body";

    const labels = document.createElement("div");
    labels.className = "timeline-track-labels";
    const lanes = document.createElement("div");
    lanes.className = "timeline-lanes";

    // Ruler scrub area
    const ruler = document.createElement("div");
    ruler.className = "track-row";
    ruler.style.background = "#171d28";
    ruler.style.cursor = "ew-resize";
    ruler.style.position = "relative";
    ruler.innerHTML = `<span style="font-size:10px;color:var(--text-muted);">Clic o arrastra aquí para scrubbing temporal (0s → ${scene.duration}s)</span>`;

    const rulerLabel = document.createElement("div");
    rulerLabel.className = "track-row";
    rulerLabel.style.background = "#171d28";
    rulerLabel.innerHTML = `<strong style="color:var(--accent);">Pistas (${scene.tracks.length})</strong>`;
    labels.appendChild(rulerLabel);
    lanes.appendChild(ruler);

    const scrubAtEvent = (ev: MouseEvent) => {
      const rect = lanes.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
      this.engine.clock.pause();
      this.engine.timeline.seek(frac * scene.duration);
      this.engine.applySceneFrame(0, true);
      this.onChanged();
    };
    let scrubbing = false;
    ruler.addEventListener("mousedown", (e) => {
      scrubbing = true;
      scrubAtEvent(e);
    });
    window.addEventListener("mousemove", (e) => {
      if (scrubbing) scrubAtEvent(e);
    });
    window.addEventListener("mouseup", () => {
      scrubbing = false;
    });

    // Playhead vertical line
    const playhead = document.createElement("div");
    playhead.className = "playhead-line";
    const pct = Math.max(
      0,
      Math.min(100, (this.engine.clock.currentTime / Math.max(0.1, scene.duration)) * 100),
    );
    playhead.style.left = `${pct}%`;
    lanes.appendChild(playhead);
    this.playheadEl = playhead;

    // Render tracks
    scene.tracks.forEach((track) => {
      const lbl = document.createElement("div");
      lbl.className = "track-row";
      lbl.style.justifyContent = "space-between";
      const targetName =
        track.targetType === "camera"
          ? "Cámara"
          : track.targetType === "object"
            ? (scene.objects.find((o) => o.id === track.targetId)?.name ?? "Objeto")
            : track.targetType === "layer"
              ? (scene.layers.find((l) => l.id === track.targetId)?.name ?? "Capa")
              : track.targetType;
      lbl.innerHTML = `
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${targetName} · <b>${track.property}</b></span>
        <button class="btn btn-sm" style="padding:1px 5px;font-size:10px;" title="Eliminar pista">✕</button>
      `;
      lbl.querySelector("button")!.onclick = () => {
        this.engine.timeline.removeTrack(scene, track.id);
        this.engine.recordSnapshot("Eliminar Pista");
      };
      labels.appendChild(lbl);

      const lane = document.createElement("div");
      lane.className = "track-lane";
      track.keyframes.forEach((kf) => {
        const dot = document.createElement("div");
        dot.className = "kf-diamond";
        dot.style.left = `${(kf.time / Math.max(0.1, scene.duration)) * 100}%`;
        dot.title = `t=${kf.time}s | val=${kf.value.toFixed(2)} | ${kf.easing} (Clic=ir, Alt+Clic=borrar)`;
        dot.onclick = (e) => {
          e.stopPropagation();
          if (e.altKey) {
            this.engine.timeline.removeKeyframe(scene, track.id, kf.id);
            this.engine.recordSnapshot("Borrar Keyframe");
          } else {
            this.engine.clock.pause();
            this.engine.timeline.seek(kf.time);
            this.engine.applySceneFrame(0, true);
            this.onChanged();
          }
        };
        lane.appendChild(dot);
      });
      lanes.appendChild(lane);
    });

    // Curve SVG preview box
    const curveBox = document.createElement("div");
    curveBox.className = "timeline-curve-box";
    const pts = sampleEasingCurve(this.activeEasing, 20)
      .map((p) => `${(p.x * 100).toFixed(1)},${(88 - p.y * 76).toFixed(1)}`)
      .join(" ");
    curveBox.innerHTML = `
      <span style="font-size:10px;color:var(--text-muted);">Curva: ${this.activeEasing}</span>
      <svg width="110" height="96" viewBox="0 0 100 96" style="background:#0d1016;border:1px solid var(--border);border-radius:4px;">
        <polyline fill="none" stroke="#e09f4c" stroke-width="2.5" points="${pts}" />
      </svg>
    `;

    body.append(labels, lanes, curveBox);
    this.container.append(toolbar, body);
  }
}
