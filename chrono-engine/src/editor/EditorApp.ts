import { ChronoEngine } from "../core/ChronoEngine";
import type { CameraMode, ProjectData, QualityMode } from "../core/types";
import { createMadrid1919DemoScene } from "../demos/Madrid1919Demo";
import { ExportModal } from "./ExportModal";
import { InspectorPanel } from "./InspectorPanel";
import { LeftSidebar } from "./LeftSidebar";
import { TimelinePanel } from "./TimelinePanel";
import { ViewportOverlay } from "./ViewportOverlay";

export class EditorApp {
  public readonly engine: ChronoEngine;
  private root: HTMLElement;
  private leftSidebar!: LeftSidebar;
  private inspector!: InspectorPanel;
  private timelinePanel!: TimelinePanel;
  private viewportOverlay!: ViewportOverlay;
  private exportModal: ExportModal;

  private metricsPillEl!: HTMLSpanElement;
  private undoBtn!: HTMLButtonElement;
  private redoBtn!: HTMLButtonElement;

  constructor(root: HTMLElement) {
    this.root = root;
    // Restore autosave only if valid, otherwise boot directly into Madrid 1919 cinematic demo
    this.engine = new ChronoEngine();
    this.exportModal = new ExportModal(this.engine);
  }

  async init(): Promise<void> {
    this.root.innerHTML = `
      <div class="studio-shell">
        <header class="studio-header">
          <div class="brand-group">
            <span class="brand-badge">CHRONO 2.5D</span>
            <input type="text" class="project-name-input" id="hdr-proj-name" value="${this.engine.projectName}" />
            <button class="btn btn-sm" id="hdr-demo" title="Cargar Demo Madrid 1919">Madrid 1919</button>
            <button class="btn btn-sm" id="hdr-save" title="Guardar Proyecto JSON (Ctrl+S)">Guardar</button>
            <button class="btn btn-sm" id="hdr-load" title="Abrir Proyecto JSON">Abrir</button>
            <input type="file" id="hdr-file-in" accept=".json,application/json" style="display:none;" />
          </div>
          <div class="toolbar-group">
            <button class="btn btn-sm" id="hdr-undo" title="Deshacer (Ctrl+Z)">↶ Deshacer</button>
            <button class="btn btn-sm" id="hdr-redo" title="Rehacer (Ctrl+Y)">↷ Rehacer</button>
            <button class="btn btn-sm" id="hdr-copy" title="Copiar objeto (Ctrl+C)">Copiar</button>
            <button class="btn btn-sm" id="hdr-paste" title="Pegar objeto (Ctrl+V)">Pegar</button>
            <select id="hdr-quality" title="Modo de Calidad / Rendimiento" style="width:98px;">
              <option value="low">Calidad Baja</option>
              <option value="medium" selected>Calidad Media</option>
              <option value="high">Calidad Alta</option>
            </select>
            <span class="metrics-pill" id="hdr-metrics">-- FPS | WebGL</span>
            <button class="btn btn-primary" id="hdr-export">Exportar Vídeo</button>
          </div>
        </header>

        <aside class="panel left-panel" id="left-sidebar"></aside>

        <main class="viewport-area">
          <div class="viewport-topbar">
            <div class="toolbar-group">
              <button class="btn btn-sm active" id="vp-drag-cam">✋ Mover Cámara</button>
              <button class="btn btn-sm" id="vp-drag-obj">⌖ Mover Objeto</button>
              <button class="btn btn-sm active" id="vp-guides">⊞ Guías</button>
              <button class="btn btn-sm" id="vp-grid">▦ Rejilla</button>
            </div>
            <div class="toolbar-group">
              <span class="field-label">Vista rápida:</span>
              <button class="btn btn-sm vp-mode" data-mode="cinematic">Cine</button>
              <button class="btn btn-sm vp-mode" data-mode="isometric">Isométrica</button>
              <button class="btn btn-sm vp-mode" data-mode="street_level">Calle</button>
              <button class="btn btn-sm vp-mode" data-mode="zenithal">Cenital</button>
            </div>
          </div>
          <div class="viewport-canvas-wrap" id="vp-wrap">
            <div class="viewport-mount" id="vp-mount"></div>
            <canvas class="viewport-overlay-canvas" id="vp-overlay"></canvas>
          </div>
        </main>

        <aside class="panel right-panel" id="right-inspector"></aside>
        <section class="timeline-panel" id="bottom-timeline"></section>
      </div>
    `;

    this.metricsPillEl = this.root.querySelector("#hdr-metrics")!;
    this.undoBtn = this.root.querySelector("#hdr-undo")!;
    this.redoBtn = this.root.querySelector("#hdr-redo")!;

    const mount = this.root.querySelector<HTMLElement>("#vp-mount")!;
    await this.engine.mount(mount, "webgl");

    const overlayCanvas = this.root.querySelector<HTMLCanvasElement>("#vp-overlay")!;
    const wrap = this.root.querySelector<HTMLElement>("#vp-wrap")!;

    const refreshAllPanels = () => {
      this.leftSidebar.render();
      this.inspector.render();
      this.viewportOverlay.draw();
    };

    this.viewportOverlay = new ViewportOverlay(overlayCanvas, wrap, this.engine, () => {
      this.inspector.render();
    });
    this.leftSidebar = new LeftSidebar(
      this.root.querySelector("#left-sidebar")!,
      this.engine,
      refreshAllPanels,
    );
    this.inspector = new InspectorPanel(
      this.root.querySelector("#right-inspector")!,
      this.engine,
      refreshAllPanels,
    );
    this.timelinePanel = new TimelinePanel(
      this.root.querySelector("#bottom-timeline")!,
      this.engine,
      () => {
        this.inspector.render();
        this.viewportOverlay.draw();
      },
    );

    this.bindHeaderActions(refreshAllPanels);
    this.bindViewportActions();
    this.bindEngineEvents(refreshAllPanels);
    this.bindKeyboardShortcuts(refreshAllPanels);

    this.viewportOverlay.draw();
    window.addEventListener("resize", () => this.viewportOverlay.draw());
  }

  private bindHeaderActions(refreshAll: () => void): void {
    const nameInput = this.root.querySelector<HTMLInputElement>("#hdr-proj-name")!;
    nameInput.onchange = () => {
      this.engine.projectName = nameInput.value;
    };

    this.root.querySelector("#hdr-demo")!.addEventListener("click", () => {
      const demo = createMadrid1919DemoScene();
      this.engine.sceneManager.addScene(demo, true);
      this.engine.selectObject(null);
      this.engine.clock.seek(0);
      this.engine.applySceneFrame(0, true);
      this.engine.recordSnapshot("Cargar Demo Madrid 1919");
      refreshAll();
      this.timelinePanel.render();
    });

    this.root.querySelector("#hdr-save")!.addEventListener("click", () => {
      this.engine.saveToLocalStorage(false);
      this.engine.exporter.exportProjectJson(
        this.engine.toProjectData(),
        this.engine.projectName.replace(/\s+/g, "_").toLowerCase(),
      );
    });

    const fileIn = this.root.querySelector<HTMLInputElement>("#hdr-file-in")!;
    this.root.querySelector("#hdr-load")!.addEventListener("click", () => fileIn.click());
    fileIn.onchange = async () => {
      const file = fileIn.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const project = JSON.parse(text) as ProjectData;
        this.engine.loadProjectData(project, true);
        nameInput.value = this.engine.projectName;
        refreshAll();
        this.timelinePanel.render();
      } catch (err) {
        alert(`No se pudo cargar el proyecto: ${(err as Error).message}`);
      }
    };

    this.undoBtn.onclick = () => {
      if (this.engine.undo()) {
        refreshAll();
        this.timelinePanel.render();
      }
    };
    this.redoBtn.onclick = () => {
      if (this.engine.redo()) {
        refreshAll();
        this.timelinePanel.render();
      }
    };

    this.root.querySelector("#hdr-copy")!.addEventListener("click", () => {
      if (this.engine.selection.objectId) {
        this.engine.sceneManager.copyObject(this.engine.selection.objectId);
      }
    });
    this.root.querySelector("#hdr-paste")!.addEventListener("click", () => {
      const pasted = this.engine.sceneManager.pasteObject();
      if (pasted) {
        this.engine.selectObject(pasted.id);
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot("Pegar Objeto");
        refreshAll();
      }
    });

    const qualSel = this.root.querySelector<HTMLSelectElement>("#hdr-quality")!;
    qualSel.onchange = () => {
      this.engine.setQualityMode(qualSel.value as QualityMode);
    };

    this.root.querySelector("#hdr-export")!.addEventListener("click", () => {
      this.exportModal.open();
    });
  }

  private bindViewportActions(): void {
    const camBtn = this.root.querySelector<HTMLButtonElement>("#vp-drag-cam")!;
    const objBtn = this.root.querySelector<HTMLButtonElement>("#vp-drag-obj")!;
    const guidesBtn = this.root.querySelector<HTMLButtonElement>("#vp-guides")!;
    const gridBtn = this.root.querySelector<HTMLButtonElement>("#vp-grid")!;

    camBtn.onclick = () => {
      this.viewportOverlay.dragMode = "camera";
      camBtn.classList.add("active");
      objBtn.classList.remove("active");
    };
    objBtn.onclick = () => {
      this.viewportOverlay.dragMode = "object";
      objBtn.classList.add("active");
      camBtn.classList.remove("active");
    };
    guidesBtn.onclick = () => {
      this.viewportOverlay.showGuides = !this.viewportOverlay.showGuides;
      guidesBtn.classList.toggle("active", this.viewportOverlay.showGuides);
      this.viewportOverlay.draw();
    };
    gridBtn.onclick = () => {
      this.viewportOverlay.showGrid = !this.viewportOverlay.showGrid;
      gridBtn.classList.toggle("active", this.viewportOverlay.showGrid);
      this.viewportOverlay.draw();
    };

    this.root.querySelectorAll<HTMLButtonElement>(".vp-mode").forEach((btn) => {
      btn.onclick = () => {
        const mode = btn.dataset.mode as CameraMode;
        this.engine.cameraSystem.setMode(this.engine.activeScene.camera, mode);
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot(`Vista ${mode}`);
        this.inspector.render();
        this.viewportOverlay.draw();
      };
    });
  }

  private bindEngineEvents(refreshAll: () => void): void {
    this.engine.bus.on("engine:metrics", (m) => {
      this.metricsPillEl.textContent = `${m.fps} FPS | ${m.frameTimeMs}ms | ${this.engine.renderer.backend.toUpperCase()}`;
    });
    this.engine.bus.on("history:changed", ({ canUndo, canRedo }) => {
      this.undoBtn.disabled = !canUndo;
      this.redoBtn.disabled = !canRedo;
    });
    this.engine.bus.on("selection:changed", () => {
      this.inspector.render();
    });
    this.engine.bus.on("engine:tick", () => {
      this.viewportOverlay.draw();
    });
    this.engine.bus.on("scene:changed", () => {
      refreshAll();
    });
  }

  private bindKeyboardShortcuts(refreshAll: () => void): void {
    window.addEventListener("keydown", (ev) => {
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")
      ) {
        return;
      }

      if (ev.code === "Space") {
        ev.preventDefault();
        this.engine.timeline.togglePlay();
      } else if (ev.ctrlKey && ev.key.toLowerCase() === "z") {
        ev.preventDefault();
        if (this.engine.undo()) {
          refreshAll();
          this.timelinePanel.render();
        }
      } else if (ev.ctrlKey && ev.key.toLowerCase() === "y") {
        ev.preventDefault();
        if (this.engine.redo()) {
          refreshAll();
          this.timelinePanel.render();
        }
      } else if (ev.ctrlKey && ev.key.toLowerCase() === "c" && this.engine.selection.objectId) {
        this.engine.sceneManager.copyObject(this.engine.selection.objectId);
      } else if (ev.ctrlKey && ev.key.toLowerCase() === "v") {
        const pasted = this.engine.sceneManager.pasteObject();
        if (pasted) {
          this.engine.selectObject(pasted.id);
          this.engine.applySceneFrame(0, true);
          this.engine.recordSnapshot("Pegar Objeto");
          refreshAll();
        }
      } else if (ev.ctrlKey && ev.key.toLowerCase() === "s") {
        ev.preventDefault();
        this.engine.saveToLocalStorage(false);
      }
    });
  }
}
