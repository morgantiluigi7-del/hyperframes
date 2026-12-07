/**
 * CHRONO WORLD film player: a clean, full-frame view of a world's shots, with
 * no editor UI. Every timeline of the scene plays together (the shot's camera
 * move, characters walking, animated lights), so what you see is the film.
 *
 * - Watching: `world-film.html?world=<id>` plays the shots one after another
 *   in real time, with a dip to black between shots.
 * - Rendering: `?capture=1` disables the clock; a script drives it frame by
 *   frame through `window.__CHRONO_FILM__` (see `scripts/world-film.mjs`), so
 *   every frame is deterministic.
 *
 * It only reads the project; it never modifies it.
 */
import * as THREE from "three";
import { WorldRenderer } from "../render/WorldRenderer";
import { RENDER_QUALITIES, type RenderQuality } from "../render/postfx";
import { evaluateTimelines } from "../timeline";
import { LocalWorldClient, ServerWorldClient, type WorldClient } from "../client";
import type { WorldProject, WorldScene } from "../schema";

export interface FilmShot {
  sceneId: string;
  cameraId: string;
  /** Timeline that moves this camera, if any. */
  timelineId: string | null;
  name: string;
  duration: number;
}

export interface TitleCard {
  title: string;
  subtitle?: string;
  /** "center" for a full title card, "lower" for a lower third. */
  layout?: "center" | "lower";
  /** 0..1 */
  opacity: number;
}

export class FilmPlayer {
  readonly renderer: WorldRenderer;
  private readonly canvas = document.createElement("canvas");
  private readonly titles = document.createElement("div");
  private readonly fade = document.createElement("div");
  private client!: WorldClient;
  private project: WorldProject | null = null;
  private sceneId = "";
  private playing = false;
  private card: TitleCard | null = null;
  private blackness = 0;
  private composite: HTMLCanvasElement | null = null;

  constructor(private readonly root: HTMLElement) {
    root.classList.add("film");
    this.canvas.className = "film-canvas";
    this.titles.className = "film-titles";
    this.fade.className = "film-fade";
    root.append(this.canvas, this.titles, this.fade);
    this.renderer = new WorldRenderer(this.canvas, { preserveDrawingBuffer: true });
    this.renderer.showHelpers = false;
    new ResizeObserver(() => this.resize()).observe(root);
    this.resize();
  }

  private resize(): void {
    const r = this.root.getBoundingClientRect();
    this.renderer.resize(Math.max(1, r.width), Math.max(1, r.height));
  }

  async init(): Promise<void> {
    this.client = (await ServerWorldClient.detect()) ?? new LocalWorldClient();
    const params = new URLSearchParams(location.search);
    const quality = RENDER_QUALITIES.find((q) => q === params.get("quality"));
    this.setQuality(quality ?? "high");
    const world = params.get("world") ?? (await this.client.list())[0]?.id;
    if (world) await this.load(world);
    (window as unknown as { __CHRONO_FILM__: FilmPlayer }).__CHRONO_FILM__ = this;
    if (!params.has("capture") && world) void this.play();
  }

  setQuality(q: RenderQuality): void {
    this.renderer.setQuality(q);
  }

  async load(worldId: string): Promise<void> {
    const { project } = await this.client.load(worldId);
    this.project = project;
    this.useScene(project.activeSceneId);
  }

  private get scene(): WorldScene {
    const s = this.project?.scenes.find((x) => x.id === this.sceneId);
    if (!s) throw new Error("No hay ningún mundo cargado");
    return s;
  }

  private useScene(sceneId: string): void {
    if (sceneId === this.sceneId && this.project) return;
    this.sceneId = sceneId;
    this.renderer.sync(this.scene);
  }

  /**
   * The film's shots: the project's first sequence if it has one, otherwise
   * every camera of the active scene that a timeline moves, in creation order.
   */
  shots(): FilmShot[] {
    const project = this.project;
    if (!project) return [];
    const seq = project.sequences[0];
    if (seq) {
      return seq.shots.map((s) => {
        const scene = project.scenes.find((x) => x.id === s.sceneId)!;
        const cam = scene.cameras.find((c) => c.id === s.cameraId);
        return {
          sceneId: s.sceneId,
          cameraId: s.cameraId,
          timelineId: s.timelineId ?? null,
          name: cam?.name ?? s.cameraId,
          duration: s.duration,
        };
      });
    }
    const scene = project.scenes.find((x) => x.id === project.activeSceneId)!;
    const out: FilmShot[] = [];
    for (const cam of scene.cameras) {
      const tl = scene.timelines.find((t) =>
        t.tracks.some((k) => k.targetType === "camera" && k.targetId === cam.id),
      );
      if (tl)
        out.push({
          sceneId: scene.id,
          cameraId: cam.id,
          timelineId: tl.id,
          name: cam.name,
          duration: tl.duration,
        });
    }
    if (!out.length && scene.activeCameraId)
      out.push({
        sceneId: scene.id,
        cameraId: scene.activeCameraId,
        timelineId: null,
        name: "Cámara activa",
        duration: 6,
      });
    return out;
  }

  /** Images and models still loading (textures from data: URIs, URLs, glTF). */
  pending(): number {
    const m = THREE.DefaultLoadingManager as unknown as {
      itemsLoaded?: number;
      itemsTotal?: number;
    };
    return Math.max(0, (m.itemsTotal ?? 0) - (m.itemsLoaded ?? 0));
  }

  /** Poses the whole scene at `time` seconds into `shot` and renders one frame. */
  frame(shot: FilmShot, time: number): void {
    this.useScene(shot.sceneId);
    const scene = this.scene;
    const own = scene.timelines.find((t) => t.id === shot.timelineId);
    // Every other timeline (walks, lights) first, the shot's own camera move last.
    const timelines = scene.timelines.filter((t) => t !== own);
    if (own) timelines.push(own);
    this.renderer.applyPose(evaluateTimelines(timelines, time));
    this.renderer.setViewCamera(shot.cameraId);
    this.renderer.setFilmTime(time);
    this.renderer.render();
  }

  /** Title overlay (drawn in the page, over the film frame). */
  title(card: TitleCard | null): void {
    this.card = card && card.opacity > 0 ? card : null;
    if (!card || card.opacity <= 0) {
      this.titles.replaceChildren();
      return;
    }
    const box = document.createElement("div");
    box.className = `film-title ${card.layout ?? "center"}`;
    box.style.opacity = String(card.opacity);
    const t = document.createElement("div");
    t.className = "t";
    t.textContent = card.title;
    box.append(t);
    if (card.subtitle) {
      const s = document.createElement("div");
      s.className = "s";
      s.textContent = card.subtitle;
      box.append(s);
    }
    this.titles.replaceChildren(box);
  }

  /** 0 = picture, 1 = black. */
  black(amount: number): void {
    this.blackness = Math.min(1, Math.max(0, amount));
    this.fade.style.opacity = String(this.blackness);
  }

  /**
   * The finished frame (picture, fade and title) as a JPEG data URL, read
   * straight from the canvas. Rendering scripts use this instead of a page
   * screenshot: it is many times faster with a software GPU.
   */
  capture(quality = 0.93): string {
    const src = this.canvas;
    const out = (this.composite ??= document.createElement("canvas"));
    if (out.width !== src.width || out.height !== src.height) {
      out.width = src.width;
      out.height = src.height;
    }
    const g = out.getContext("2d")!;
    g.globalAlpha = 1;
    g.drawImage(src, 0, 0);
    if (this.blackness > 0) {
      g.fillStyle = `rgba(0,0,0,${this.blackness})`;
      g.fillRect(0, 0, out.width, out.height);
    }
    if (this.card) drawCard(g, this.card, out.width, out.height);
    return out.toDataURL("image/jpeg", quality);
  }

  /** Real-time playback of every shot, looping. */
  async play(): Promise<void> {
    const shots = this.shots();
    if (!shots.length) return;
    this.playing = true;
    const dip = 0.4;
    while (this.playing) {
      for (const shot of shots) {
        const start = performance.now();
        this.title({
          title: this.project?.name ?? "",
          subtitle: shot.name,
          layout: "lower",
          opacity: 1,
        });
        for (;;) {
          if (!this.playing) return;
          const t = (performance.now() - start) / 1000;
          if (t > shot.duration) break;
          this.black(Math.max(1 - t / dip, 1 - (shot.duration - t) / dip, 0));
          this.title({
            title: this.project?.name ?? "",
            subtitle: shot.name,
            layout: "lower",
            opacity: Math.max(0, Math.min(1, (t - 0.3) / 0.5, (3.2 - t) / 0.5)),
          });
          this.frame(shot, t);
          await new Promise((r) => requestAnimationFrame(r));
        }
      }
    }
  }

  stop(): void {
    this.playing = false;
  }
}

/** Canvas version of the `.film-title` styles in film.css (sizes in vh/vw). */
function drawCard(g: CanvasRenderingContext2D, card: TitleCard, w: number, h: number): void {
  const vh = h / 100;
  const vw = w / 100;
  const serif = 'Georgia, "Times New Roman", serif';
  const gold = "#d6b98a";
  g.save();
  g.globalAlpha = Math.min(1, card.opacity);
  g.shadowColor = "rgba(0,0,0,0.85)";
  g.shadowBlur = 14;
  g.shadowOffsetY = 2;
  g.textBaseline = "alphabetic";
  const text = (
    str: string,
    x: number,
    y: number,
    size: number,
    spacing: number,
    color: string,
    italic = false,
  ) => {
    g.font = `${italic ? "italic " : ""}${size}px ${serif}`;
    g.letterSpacing = `${size * spacing}px`;
    g.fillStyle = color;
    g.fillText(str, x, y);
  };
  const title = card.title.toUpperCase();
  if ((card.layout ?? "center") === "center") {
    const ts = 6.2 * vh;
    const ss = 2.3 * vh;
    const sub = card.subtitle?.toUpperCase();
    const total = ts + (sub ? 2.2 * vh + ss : 0);
    let y = h / 2 - total / 2 + ts * 0.8;
    g.textAlign = "center";
    // letter-spacing adds trailing space after the last letter; shift to centre the ink
    text(title, w / 2 + (ts * 0.32) / 2, y, ts, 0.32, "#f3ead8");
    if (sub) {
      y += ts * 0.2 + 2.2 * vh + ss * 0.8;
      text(sub, w / 2 + (ss * 0.24) / 2, y, ss, 0.24, gold);
    }
  } else {
    const ts = 3.4 * vh;
    const ss = 1.9 * vh;
    const x = 6 * vw + 1.6 * vw;
    const bottom = h - 17 * vh;
    const blockH = ts * 1.2 + (card.subtitle ? 0.8 * vh + ss * 1.2 : 0);
    const top = bottom - blockH;
    g.textAlign = "left";
    text(title, x, top + ts * 0.95, ts, 0.14, "#f3ead8");
    if (card.subtitle)
      text(card.subtitle, x, top + ts * 1.2 + 0.8 * vh + ss * 0.95, ss, 0.12, gold, true);
    g.shadowColor = "transparent";
    g.fillStyle = gold;
    g.fillRect(6 * vw, top, 2, blockH);
  }
  g.restore();
}
