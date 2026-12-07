import type { ChronoEngine } from "../core/ChronoEngine";

/**
 * Draws optional grid, rule-of-thirds cinema guides, safe frames, and camera HUD
 * on an overlay canvas above the PixiJS viewport, plus handles pointer pan/drag/zoom.
 */
export class ViewportOverlay {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private engine: ChronoEngine;

  public showGrid = false;
  public showGuides = true;
  public dragMode: "camera" | "object" = "camera";

  private isDragging = false;
  private lastX = 0;
  private lastY = 0;

  constructor(
    overlayCanvas: HTMLCanvasElement,
    interactionArea: HTMLElement,
    engine: ChronoEngine,
    onMutated: () => void,
  ) {
    this.canvas = overlayCanvas;
    this.ctx = overlayCanvas.getContext("2d");
    this.engine = engine;
    this.bindPointerEvents(interactionArea, onMutated);
  }

  private bindPointerEvents(area: HTMLElement, onMutated: () => void): void {
    area.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      this.isDragging = true;
      this.lastX = ev.clientX;
      this.lastY = ev.clientY;
      area.setPointerCapture(ev.pointerId);
    });

    area.addEventListener("pointermove", (ev) => {
      if (!this.isDragging) return;
      const dx = ev.clientX - this.lastX;
      const dy = ev.clientY - this.lastY;
      this.lastX = ev.clientX;
      this.lastY = ev.clientY;

      const scene = this.engine.activeScene;
      const rect = area.getBoundingClientRect();
      const scaleFactor = scene.width / Math.max(1, rect.width);

      if (this.dragMode === "object" && this.engine.selection.objectId) {
        const obj = scene.objects.find((o) => o.id === this.engine.selection.objectId);
        if (obj && !obj.locked) {
          obj.x += (dx * scaleFactor) / Math.max(0.2, scene.camera.zoom);
          obj.y += (dy * scaleFactor) / Math.max(0.2, scene.camera.zoom);
          this.engine.applySceneFrame(0, true);
        }
      } else {
        scene.camera.x -= (dx * scaleFactor) / Math.max(0.2, scene.camera.zoom);
        scene.camera.y -= (dy * scaleFactor) / Math.max(0.2, scene.camera.zoom);
        this.engine.applySceneFrame(0, true);
      }
      this.draw();
    });

    area.addEventListener("pointerup", (ev) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      area.releasePointerCapture(ev.pointerId);
      this.engine.recordSnapshot(this.dragMode === "object" ? "Mover Objeto" : "Mover Cámara");
      onMutated();
    });

    area.addEventListener(
      "wheel",
      (ev) => {
        ev.preventDefault();
        const scene = this.engine.activeScene;
        if (ev.shiftKey) {
          // Shift + wheel = travelling Z
          scene.camera.z = Math.max(-400, Math.min(800, scene.camera.z - ev.deltaY * 0.25));
        } else {
          const factor = ev.deltaY > 0 ? 0.94 : 1.06;
          scene.camera.zoom = Math.max(0.25, Math.min(4.0, scene.camera.zoom * factor));
        }
        this.engine.applySceneFrame(0, true);
        this.draw();
        onMutated();
      },
      { passive: false },
    );
  }

  draw(): void {
    const parent = this.canvas.parentElement;
    if (!parent || !this.ctx) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    // Compute fitted 16:9 frame inside viewport
    const scene = this.engine.activeScene;
    const aspect = scene.width / scene.height;
    let fw = w;
    let fh = w / aspect;
    if (fh > h) {
      fh = h;
      fw = h * aspect;
    }
    const fx = (w - fw) * 0.5;
    const fy = (h - fh) * 0.5;

    // Optional Grid
    if (this.showGrid) {
      ctx.strokeStyle = "rgba(180, 200, 230, 0.14)";
      ctx.lineWidth = 1;
      const step = fw / 16;
      for (let x = fx; x <= fx + fw; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, fy);
        ctx.lineTo(x, fy + fh);
        ctx.stroke();
      }
      for (let y = fy; y <= fy + fh; y += step) {
        ctx.beginPath();
        ctx.moveTo(fx, y);
        ctx.lineTo(fx + fw, y);
        ctx.stroke();
      }
    }

    // Cinema Guides (Rule of thirds + 90% Safe Frame + Center Crosshair)
    if (this.showGuides) {
      ctx.strokeStyle = "rgba(224, 159, 76, 0.25)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(fx + (fw * i) / 3, fy);
        ctx.lineTo(fx + (fw * i) / 3, fy + fh);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(fx, fy + (fh * i) / 3);
        ctx.lineTo(fx + fw, fy + (fh * i) / 3);
        ctx.stroke();
      }

      // Safe action frame (90%)
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.strokeRect(fx + fw * 0.05, fy + fh * 0.05, fw * 0.9, fh * 0.9);
      ctx.setLineDash([]);

      // Camera HUD
      ctx.fillStyle = "rgba(13, 16, 22, 0.72)";
      ctx.fillRect(fx + 10, fy + 10, 285, 22);
      ctx.fillStyle = "#e09f4c";
      ctx.font = "11px Consolas, monospace";
      const cam = scene.camera;
      ctx.fillText(
        `CAM ${cam.mode.toUpperCase()} | Z:${cam.z.toFixed(0)} | ZOOM:${cam.zoom.toFixed(2)}x`,
        fx + 18,
        fy + 25,
      );
    }
  }
}
