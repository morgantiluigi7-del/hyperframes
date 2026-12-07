import { Application, Container, Rectangle } from "pixi.js";
import type { QualitySettings } from "../core/QualityProfile";
import type { RendererBackend } from "../core/types";

export interface RendererInitOptions {
  mountElement: HTMLElement;
  width: number;
  height: number;
  backgroundColor: string;
  preferredBackend: RendererBackend;
  quality: QualitySettings;
}

/**
 * Wraps PixiJS v8 Application with WebGL-first initialization,
 * optional WebGPU with automatic fallback, viewport scaling, and offscreen export extraction.
 */
export class PixiRenderer {
  public app: Application;
  public worldRoot: Container;
  public overlayRoot: Container;
  private activeBackend: RendererBackend = "webgl";
  private initialized = false;
  private logicalWidth = 1920;
  private logicalHeight = 1080;

  constructor() {
    this.app = new Application();
    this.worldRoot = new Container();
    this.worldRoot.label = "ChronoWorldRoot";
    this.overlayRoot = new Container();
    this.overlayRoot.label = "ChronoOverlayRoot";
  }

  get backend(): RendererBackend {
    return this.activeBackend;
  }

  get isInitialized(): boolean {
    return this.initialized;
  }

  get canvas(): HTMLCanvasElement {
    return this.app.canvas;
  }

  get stage(): Container {
    return this.app.stage;
  }

  async init(options: RendererInitOptions): Promise<RendererBackend> {
    this.logicalWidth = options.width;
    this.logicalHeight = options.height;

    const preference: Array<"webgl" | "webgpu"> =
      options.preferredBackend === "webgpu" ? ["webgpu", "webgl"] : ["webgl"];

    try {
      await this.app.init({
        width: options.width,
        height: options.height,
        backgroundColor: options.backgroundColor,
        antialias: options.quality.antialias,
        resolution: options.quality.resolutionScale,
        autoDensity: false,
        autoStart: false,
        sharedTicker: false,
        preference,
        powerPreference: "high-performance",
        webgl: {
          preserveDrawingBuffer: true,
        },
      });
    } catch (err) {
      // Safe fallback to pure WebGL if WebGPU init throws on unsupported drivers
      console.warn("[PixiRenderer] Preferred backend failed, falling back to WebGL:", err);
      this.app = new Application();
      await this.app.init({
        width: options.width,
        height: options.height,
        backgroundColor: options.backgroundColor,
        antialias: options.quality.antialias,
        resolution: options.quality.resolutionScale,
        autoDensity: false,
        autoStart: false,
        sharedTicker: false,
        preference: "webgl",
        powerPreference: "high-performance",
        webgl: {
          preserveDrawingBuffer: true,
        },
      });
    }

    // Detect which backend actually initialized
    const rendererName = (this.app.renderer as unknown as { name?: string })?.name ?? "webgl";
    this.activeBackend = rendererName.toLowerCase().includes("gpu") ? "webgpu" : "webgl";

    this.app.stage.sortableChildren = true;
    this.worldRoot.zIndex = 0;
    this.overlayRoot.zIndex = 1000;
    this.app.stage.addChild(this.worldRoot);
    this.app.stage.addChild(this.overlayRoot);

    this.app.canvas.style.width = "100%";
    this.app.canvas.style.height = "100%";
    this.app.canvas.style.display = "block";
    this.app.canvas.style.objectFit = "contain";

    options.mountElement.innerHTML = "";
    options.mountElement.appendChild(this.app.canvas);

    this.initialized = true;
    return this.activeBackend;
  }

  setBackgroundColor(hex: string): void {
    if (!this.initialized) return;
    this.app.renderer.background.color = hex;
  }

  setLogicalSize(width: number, height: number): void {
    this.logicalWidth = width;
    this.logicalHeight = height;
    if (!this.initialized) return;
    this.app.renderer.resize(width, height);
  }

  applyQuality(quality: QualitySettings): void {
    if (!this.initialized) return;
    this.app.renderer.resolution = quality.resolutionScale;
    this.app.renderer.resize(this.logicalWidth, this.logicalHeight);
  }

  renderFrame(): void {
    if (!this.initialized) return;
    this.app.renderer.render(this.app.stage);
  }

  /**
   * Captures a single clean frame at arbitrary export resolution without editor overlays.
   */
  captureExportCanvas(
    targetWidth: number,
    targetHeight: number,
    backgroundColor: string,
  ): HTMLCanvasElement {
    const prevOverlayVisible = this.overlayRoot.visible;
    const prevWidth = this.logicalWidth;
    const prevHeight = this.logicalHeight;
    const prevResolution = this.app.renderer.resolution;

    this.overlayRoot.visible = false;

    const scaleX = targetWidth / prevWidth;
    const scaleY = targetHeight / prevHeight;
    const prevScaleX = this.worldRoot.scale.x;
    const prevScaleY = this.worldRoot.scale.y;

    try {
      this.app.renderer.resolution = 1;
      this.app.renderer.resize(targetWidth, targetHeight);
      this.worldRoot.scale.set(prevScaleX * scaleX, prevScaleY * scaleY);
      this.app.renderer.render(this.app.stage);

      const extracted = this.app.renderer.extract.canvas({
        target: this.worldRoot,
        frame: new Rectangle(0, 0, targetWidth, targetHeight),
        resolution: 1,
        clearColor: backgroundColor,
        antialias: true,
      }) as HTMLCanvasElement;

      return extracted;
    } finally {
      this.worldRoot.scale.set(prevScaleX, prevScaleY);
      this.app.renderer.resolution = prevResolution;
      this.app.renderer.resize(prevWidth, prevHeight);
      this.overlayRoot.visible = prevOverlayVisible;
      this.app.renderer.render(this.app.stage);
    }
  }

  destroy(): void {
    if (!this.initialized) return;
    this.app.destroy(true, { children: true, texture: true });
    this.initialized = false;
  }
}
