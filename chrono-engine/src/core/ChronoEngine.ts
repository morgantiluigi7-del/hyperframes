import { AnimationSystem } from "../animation/AnimationSystem";
import { AssetManager } from "../assets/AssetManager";
import { AtmosphereSystem } from "../atmosphere/AtmosphereSystem";
import { CameraSystem } from "../camera/CameraSystem";
import { createMadrid1919DemoScene } from "../demos/Madrid1919Demo";
import { Exporter, type ExportResult } from "../exporter/Exporter";
import { LayerSystem } from "../layers/LayerSystem";
import { LightingSystem } from "../lighting/LightingSystem";
import { PixiRenderer } from "../renderer/PixiRenderer";
import { SceneManager } from "../scene/SceneManager";
import { SceneObjectRenderer } from "../scene/SceneObjectRenderer";
import { TimelineController } from "../timeline/TimelineController";
import { Clock } from "./Clock";
import { CommandHistory } from "./CommandHistory";
import { EventBus } from "./EventBus";
import { getQualitySettings, type QualitySettings } from "./QualityProfile";
import type {
  ExportOptions,
  PerformanceMetrics,
  ProjectData,
  QualityMode,
  RendererBackend,
  SceneData,
} from "./types";

const AUTOSAVE_KEY = "chrono_engine_25d_autosave_v1";

export class ChronoEngine {
  public readonly bus = new EventBus();
  public readonly clock = new Clock();
  public readonly renderer = new PixiRenderer();
  public readonly history = new CommandHistory(60);
  public readonly assetManager = new AssetManager();
  public readonly animation = new AnimationSystem();
  public readonly timeline = new TimelineController(this.clock, this.bus);
  public readonly exporter = new Exporter();

  public layerSystem!: LayerSystem;
  public cameraSystem = new CameraSystem();
  public lightingSystem!: LightingSystem;
  public atmosphereSystem!: AtmosphereSystem;
  public objectRenderer!: SceneObjectRenderer;
  public sceneManager!: SceneManager;

  private projectMeta: Omit<ProjectData, "scenes" | "assets" | "activeSceneId"> = {
    version: "1.0.0",
    name: "Testigo del Pasado — Madrid 1919",
    author: "Testigo del Pasado",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    qualityMode: "medium",
    preferredBackend: "webgl",
  };

  private qualitySettings: QualitySettings = getQualitySettings("medium");
  private selectedObjectId: string | null = null;
  private selectedLayerId: string | null = null;
  private rafId = 0;
  private lastPerfTimestamp = 0;
  private autosaveTimer = 0;
  private metricsTimer = 0;
  private visibleObjectCount = 0;

  constructor(initialProject?: ProjectData) {
    if (initialProject) {
      this.loadProjectData(initialProject, false);
    } else {
      const demoScene = createMadrid1919DemoScene();
      this.sceneManager = new SceneManager([demoScene], demoScene.id);
      this.clock.duration = demoScene.duration;
      this.clock.fps = demoScene.fps;
      this.history.push("Escena Inicial", demoScene);
    }
  }

  get activeScene(): SceneData {
    return this.sceneManager.getActiveScene();
  }

  get quality(): QualitySettings {
    return this.qualitySettings;
  }

  get selection(): { objectId: string | null; layerId: string | null } {
    return { objectId: this.selectedObjectId, layerId: this.selectedLayerId };
  }

  get projectName(): string {
    return this.projectMeta.name;
  }

  set projectName(val: string) {
    this.projectMeta.name = val;
  }

  async mount(
    containerEl: HTMLElement,
    preferredBackend: RendererBackend = "webgl",
  ): Promise<RendererBackend> {
    this.projectMeta.preferredBackend = preferredBackend;
    const scene = this.activeScene;
    const backend = await this.renderer.init({
      mountElement: containerEl,
      width: scene.width,
      height: scene.height,
      backgroundColor: scene.backgroundColor,
      preferredBackend,
      quality: this.qualitySettings,
    });

    this.layerSystem = new LayerSystem(this.renderer.worldRoot);
    this.objectRenderer = new SceneObjectRenderer(this.assetManager);

    // Sync initial layers so lighting and atmosphere containers exist
    this.layerSystem.syncLayers(
      scene.layers,
      this.qualitySettings.allowBlur,
      this.qualitySettings.autoCacheStaticLayers,
    );

    const lightingContainer =
      this.layerSystem.getLayerContainer(
        scene.layers.find((l) => l.category === "lighting")?.id ?? scene.layers[0].id,
      ) ?? this.renderer.worldRoot;

    const atmosphereContainer =
      this.layerSystem.getLayerContainer(
        scene.layers.find((l) => l.category === "atmosphere")?.id ?? scene.layers[0].id,
      ) ?? this.renderer.worldRoot;

    this.lightingSystem = new LightingSystem(lightingContainer);
    this.atmosphereSystem = new AtmosphereSystem(atmosphereContainer);

    this.applySceneFrame(0, true);
    this.startLoop();
    this.bus.emit("engine:ready", { backend });
    return backend;
  }

  private startLoop(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lastPerfTimestamp = performance.now();

    const step = (now: number) => {
      const rawMs = Math.max(0, now - this.lastPerfTimestamp);
      this.lastPerfTimestamp = now;

      const dt = this.clock.tick(rawMs);
      this.applySceneFrame(dt, !this.clock.playing);

      this.autosaveTimer += dt;
      if (this.autosaveTimer >= 15) {
        this.autosaveTimer = 0;
        this.saveToLocalStorage(true);
      }

      this.metricsTimer += rawMs;
      if (this.metricsTimer >= 400) {
        this.metricsTimer = 0;
        const m = this.getPerformanceMetrics();
        this.bus.emit("engine:metrics", m);
      }

      this.bus.emit("engine:tick", {
        time: this.clock.currentTime,
        dt,
        playing: this.clock.playing,
      });

      this.rafId = requestAnimationFrame(step);
    };

    this.rafId = requestAnimationFrame(step);
  }

  /**
   * Evaluates animation tracks, updates objects, camera, lighting, and atmosphere, then renders.
   */
  applySceneFrame(dt: number, immediateCamera = false): void {
    const scene = this.activeScene;
    this.clock.duration = scene.duration;
    this.clock.fps = scene.fps;

    if (this.renderer.isInitialized) {
      this.renderer.setBackgroundColor(scene.backgroundColor);
    }

    // 1. Evaluate KeyframeTracks
    this.animation.applyAtTime(scene, this.clock.currentTime);

    if (!this.renderer.isInitialized) return;

    // 2. Sync Layers & Z-order
    this.layerSystem.syncLayers(
      scene.layers,
      this.qualitySettings.allowBlur,
      this.qualitySettings.autoCacheStaticLayers,
    );

    const lightLayer = scene.layers.find((l) => l.category === "lighting");
    const atmoLayer = scene.layers.find((l) => l.category === "atmosphere");
    if (lightLayer) {
      const lc = this.layerSystem.getLayerContainer(lightLayer.id);
      if (lc) this.lightingSystem.setContainer(lc);
    }
    if (atmoLayer) {
      const ac = this.layerSystem.getLayerContainer(atmoLayer.id);
      if (ac) this.atmosphereSystem.setContainer(ac);
    }

    // 3. Sync SceneObjects + shadows + Z-sorting inside layers
    const { visibleCount } = this.objectRenderer.syncObjects(
      scene.objects,
      (layerId) => this.layerSystem.getLayerContainer(layerId),
      scene.lighting,
      this.qualitySettings,
      this.clock.currentTime,
    );
    this.visibleObjectCount = visibleCount;

    for (const layer of scene.layers) {
      this.layerSystem.sortLayerChildren(layer.id);
    }

    // 4. Update Camera 2.5D Projection
    this.cameraSystem.update(
      scene.camera,
      this.layerSystem,
      scene.objects,
      scene.width,
      scene.height,
      this.qualitySettings.allowBlur,
      immediateCamera,
    );

    // 5. Update Lighting
    this.lightingSystem.update(
      scene.lighting,
      dt,
      scene.width,
      scene.height,
      this.qualitySettings,
      { x: scene.camera.x, y: scene.camera.y, zoom: scene.camera.zoom },
    );

    // 6. Update Atmosphere
    this.atmosphereSystem.update(
      scene.atmosphere,
      dt,
      scene.width,
      scene.height,
      this.qualitySettings,
      this.renderer.worldRoot,
    );

    // 7. Render frame
    this.renderer.renderFrame();
  }

  selectObject(objectId: string | null): void {
    this.selectedObjectId = objectId;
    if (objectId) {
      const obj = this.activeScene.objects.find((o) => o.id === objectId);
      this.selectedLayerId = obj?.layerId ?? this.selectedLayerId;
    }
    this.bus.emit("selection:changed", {
      objectId: this.selectedObjectId,
      layerId: this.selectedLayerId,
    });
  }

  selectLayer(layerId: string | null): void {
    this.selectedLayerId = layerId;
    this.selectedObjectId = null;
    this.bus.emit("selection:changed", {
      objectId: null,
      layerId: this.selectedLayerId,
    });
  }

  recordSnapshot(label: string): void {
    this.history.push(label, this.activeScene);
    this.bus.emit("history:changed", {
      canUndo: this.history.canUndo(),
      canRedo: this.history.canRedo(),
    });
    this.bus.emit("scene:updated", { reason: label });
  }

  undo(): boolean {
    const entry = this.history.undo();
    if (!entry) return false;
    this.sceneManager.replaceActiveSceneData(entry.scene);
    this.applySceneFrame(0, true);
    this.bus.emit("history:changed", {
      canUndo: this.history.canUndo(),
      canRedo: this.history.canRedo(),
    });
    this.bus.emit("scene:changed", { sceneId: entry.scene.id });
    return true;
  }

  redo(): boolean {
    const entry = this.history.redo();
    if (!entry) return false;
    this.sceneManager.replaceActiveSceneData(entry.scene);
    this.applySceneFrame(0, true);
    this.bus.emit("history:changed", {
      canUndo: this.history.canUndo(),
      canRedo: this.history.canRedo(),
    });
    this.bus.emit("scene:changed", { sceneId: entry.scene.id });
    return true;
  }

  setQualityMode(mode: QualityMode): void {
    this.projectMeta.qualityMode = mode;
    this.qualitySettings = getQualitySettings(mode);
    this.renderer.applyQuality(this.qualitySettings);
    this.applySceneFrame(0, true);
    this.bus.emit("quality:changed", { mode });
  }

  getPerformanceMetrics(): PerformanceMetrics {
    const textureCount = this.assetManager.getTextureCount();
    const particleCount = this.atmosphereSystem?.activeParticleCount ?? 0;
    const objectCount = this.activeScene.objects.length;
    const perfMem = (performance as unknown as { memory?: { usedJSHeapSize?: number } }).memory
      ?.usedJSHeapSize;
    const memoryMbEstimate = perfMem
      ? Math.round(perfMem / (1024 * 1024))
      : Math.round(24 + textureCount * 1.4 + objectCount * 0.25 + particleCount * 0.02);

    return {
      fps: this.clock.measuredFps,
      frameTimeMs: Number(this.clock.lastFrameMs.toFixed(1)),
      backend: this.renderer.backend,
      qualityMode: this.qualitySettings.mode,
      objectCount,
      visibleObjectCount: this.visibleObjectCount,
      particleCount,
      textureCount,
      memoryMbEstimate,
    };
  }

  toProjectData(): ProjectData {
    this.projectMeta.updatedAt = new Date().toISOString();
    return {
      ...this.projectMeta,
      activeSceneId: this.activeScene.id,
      scenes: structuredClone(this.sceneManager.getScenes()),
      assets: this.assetManager.exportCustomAssets(),
    };
  }

  loadProjectData(project: ProjectData, pushHistory = true): void {
    this.projectMeta = {
      version: project.version || "1.0.0",
      name: project.name || "Proyecto Chrono",
      author: project.author || "Testigo del Pasado",
      createdAt: project.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      qualityMode: project.qualityMode || "medium",
      preferredBackend: project.preferredBackend || "webgl",
    };
    this.qualitySettings = getQualitySettings(this.projectMeta.qualityMode);
    this.assetManager.resetToDefaults(project.assets);
    this.sceneManager = new SceneManager(project.scenes, project.activeSceneId);

    const active = this.activeScene;
    this.clock.duration = active.duration;
    this.clock.fps = active.fps;
    this.clock.seek(0);

    if (pushHistory) {
      this.history.clear();
      this.history.push("Proyecto Cargado", active);
    }

    if (this.renderer.isInitialized) {
      this.renderer.applyQuality(this.qualitySettings);
      this.applySceneFrame(0, true);
    }
    this.bus.emit("scene:changed", { sceneId: active.id });
    this.bus.emit("assets:changed", undefined);
  }

  saveToLocalStorage(auto = false): boolean {
    if (typeof localStorage === "undefined") return false;
    try {
      const data = this.toProjectData();
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data));
      this.bus.emit("project:saved", { timestamp: data.updatedAt, auto });
      return true;
    } catch (err) {
      console.warn("[ChronoEngine] Autosave fallido:", err);
      return false;
    }
  }

  static loadFromLocalStorage(): ProjectData | null {
    if (typeof localStorage === "undefined") return null;
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as ProjectData;
    } catch {
      return null;
    }
  }

  async runExport(options: ExportOptions): Promise<ExportResult> {
    const wasPlaying = this.clock.playing;
    this.clock.pause();
    const prevTime = this.clock.currentTime;

    const stepper = {
      renderAtTime: (timeSeconds: number, width: number, height: number): HTMLCanvasElement => {
        const dt = 1 / options.fps;
        this.clock.seek(timeSeconds);
        this.applySceneFrame(dt, true);
        return this.renderer.captureExportCanvas(width, height, this.activeScene.backgroundColor);
      },
    };

    try {
      const onProgress = (progress: number, message: string) => {
        this.bus.emit("export:progress", { progress, message });
      };

      if (options.format === "png_frame") {
        return await this.exporter.exportSinglePng(stepper, prevTime, options);
      }
      if (options.format === "json") {
        return this.exporter.exportProjectJson(this.toProjectData(), options.filename);
      }
      if (options.format === "png_sequence" || options.format === "mp4_ffmpeg") {
        return await this.exporter.exportPngSequenceZip(stepper, options, onProgress);
      }
      return await this.exporter.exportWebmVideo(stepper, options, onProgress);
    } finally {
      this.clock.seek(prevTime);
      this.applySceneFrame(0, true);
      if (wasPlaying) this.clock.play();
    }
  }

  destroy(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lightingSystem?.destroy();
    this.atmosphereSystem?.destroy();
    this.objectRenderer?.destroy();
    this.assetManager.disposeAll();
    this.renderer.destroy();
    this.bus.clear();
  }
}
