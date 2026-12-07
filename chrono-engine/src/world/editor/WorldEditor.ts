/**
 * CHRONO WORLD — visual editor (Mode 1).
 *
 * Works on exactly the same WorldDocument / operations / project format as the
 * AI builder (Mode 2). Every user gesture becomes a validated operation with
 * source "editor"; saving pushes those operations to the server, where they
 * merge with whatever the AI did in the meantime.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { ASSET_CATALOG, ASSET_CATEGORIES, type AssetCategory, type AssetDef } from "../assets";
import { ChronoWorldAPI } from "../api";
import { WorldDocument, type ChangeLogEntry, type TransactionResult } from "../document";
import {
  buildBunkerInterior,
  buildingEntrance,
  buildMadridStreet1919,
  lowAngleTravelling,
} from "../generators";
import type { Operation } from "../operations";
import {
  BUILDING_STYLES,
  ENVIRONMENT_PRESETS,
  LIGHT_TYPES,
  SURFACE_TEXTURES,
  WORLD_API_VERSION,
  type CameraDef,
  type Backdrop,
  type Entity,
  type ImageMode,
  type LightDef,
  type Vec3,
  type WorldProject,
  type WorldScene,
} from "../schema";
import { evaluateTimeline } from "../timeline";
import { SHOT_TYPES, lensToFov, shotInfo, type ShotType } from "../cinematography";
import { WorldRenderer, type SurfaceHit } from "../render/WorldRenderer";
import { WORLD_TEMPLATES } from "../templates";
import { RENDER_QUALITIES, type RenderQuality } from "../render/postfx";
import {
  ServerWorldClient,
  LocalWorldClient,
  type WorldClient,
  type TemplateName,
} from "../client";
import {
  button,
  checkbox,
  clear,
  colorInput,
  h,
  numberInput,
  row,
  section,
  select,
  textInput,
  toast,
  vecInput,
} from "./dom";
import { renderThumbnail } from "./thumbnails";
import { EXAMPLE_BATCHES } from "./examples";

type Selection = { type: "entity" | "camera" | "light"; id: string } | null;
type GizmoMode = "translate" | "rotate" | "scale";

const DEG = Math.PI / 180;
const round = (n: number) => Math.round(n * 1000) / 1000;
const v3 = (v: THREE.Vector3): Vec3 => [round(v.x), round(v.y), round(v.z)];

interface PreparedImage {
  uri: string;
  /** width / height */
  aspect: number;
}

/** Largest side of an image stored in a world (keeps projects light). */
const MAX_IMAGE_SIDE = 2048;

/**
 * Reads a dropped image, scales it down to at most 2048 px and re-encodes it
 * as a data: URI — PNG when it may have transparency, JPEG otherwise.
 */
async function prepareImage(file: File): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const opaque = file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name);
  const uri = opaque ? canvas.toDataURL("image/jpeg", 0.9) : canvas.toDataURL("image/png");
  return { uri, aspect: w / h };
}

function imageAspect(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img.naturalWidth / Math.max(1, img.naturalHeight));
    img.onerror = reject;
    img.src = url;
  });
}

/** Of an entity's four horizontal axes (yaw in degrees), the one facing back along the view ray. */
function facadeNormal(yawDeg: number, ray: THREE.Vector3): THREE.Vector3 {
  const yaw = (yawDeg * Math.PI) / 180;
  const front = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  if (front.dot(ray) < -0.15) return front; // the main facade, whenever it is in view
  let best = new THREE.Vector3(0, 0, 1);
  let score = Infinity;
  for (let k = 0; k < 4; k++) {
    const a = yaw + (k * Math.PI) / 2;
    const n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const d = n.dot(ray);
    if (d < score) {
      score = d;
      best = n;
    }
  }
  return best;
}

const baseName = (file: string) => file.replace(/\.[a-z0-9]+$/i, "").slice(0, 60) || "Imagen";

export class WorldEditor {
  client!: WorldClient;
  doc!: WorldDocument;
  worldId = "";
  /** Revision of the server copy this editor is based on. */
  serverRevision = 0;
  /** doc.log index of the first unsaved entry. */
  private syncedLogLength = 0;
  private sessionTag = Math.random().toString(36).slice(2, 6);
  private idCounter = 0;

  selection: Selection = null;
  multi = new Set<string>();
  renderer!: WorldRenderer;
  orbit!: OrbitControls;
  gizmo!: TransformControls;
  gizmoMode: GizmoMode = "translate";
  private keys = new Set<string>();
  private lastFrame = performance.now();
  private playing = false;
  private lastShotType: ShotType = "crane_up";
  private time = 0;
  private timelineId: string | null = null;
  private sequencePlayback: { sequenceId: string; t: number } | null = null;
  private pollTimer = 0;
  private externalChange: ChangeLogEntry | null = null;

  // DOM
  private el = {
    root: document.body as HTMLElement,
    viewport: h("div", { class: "viewport", tabindex: "0" }),
    canvas: h("canvas", { class: "viewport-canvas" }),
    left: h("aside", { class: "left" }),
    right: h("aside", { class: "right", dataset: { testid: "inspector" } }),
    bottom: h("div", { class: "bottom" }),
    toolbar: h("header", { class: "toolbar" }),
    status: h("footer", { class: "status" }),
    banner: h("div", { class: "banner hidden" }),
    viewLabel: h("div", { class: "view-label" }),
  };
  private leftTab: "library" | "scene" | "worlds" = "library";
  private bottomTab: "timeline" | "ai" | "log" = "timeline";
  private libraryFilter = "";
  private libraryCategory: AssetCategory | "all" = "all";

  constructor(private mount: HTMLElement) {}

  /* =============================== bootstrap =============================== */

  async init(): Promise<void> {
    this.buildLayout();
    this.renderer = new WorldRenderer(this.el.canvas);
    this.renderer.onAsyncChange = () => undefined;
    const storedQuality = (() => {
      try {
        return localStorage.getItem("chrono.quality");
      } catch {
        return null;
      }
    })();
    const quality = RENDER_QUALITIES.find(
      (q) => q === (new URLSearchParams(location.search).get("quality") ?? storedQuality),
    );
    if (quality) this.renderer.setQuality(quality);
    this.orbit = new OrbitControls(this.renderer.editorCamera, this.el.canvas);
    this.orbit.enableDamping = true;
    this.orbit.target.set(0, 2, 0);
    this.gizmo = new TransformControls(this.renderer.editorCamera, this.el.canvas);
    this.gizmo.setSize(0.9);
    this.renderer.three.add(this.gizmo.getHelper());
    this.gizmo.addEventListener("dragging-changed", (event) => {
      this.orbit.enabled = !event.value;
      if (!event.value) this.commitGizmo();
    });
    this.bindViewport();
    this.bindKeys();
    new ResizeObserver(() => this.resize()).observe(this.el.viewport);
    this.resize();

    const server = await ServerWorldClient.detect();
    this.client = server ?? new LocalWorldClient();
    const params = new URLSearchParams(location.search);
    const requested = params.get("world");
    const worlds = await this.client.list();
    if (requested && worlds.some((w) => w.id === requested)) await this.openWorld(requested);
    else if (worlds.length) await this.openWorld(worlds[0].id);
    else {
      const created = await this.client.create("Mi primer mundo", "empty");
      await this.openWorld(created.project.id);
    }
    if (this.client.kind === "server")
      this.pollTimer = window.setInterval(() => void this.poll(), 2500);
    requestAnimationFrame(() => this.frame());
    (window as unknown as { __CHRONO_WORLD__: WorldEditor }).__CHRONO_WORLD__ = this;
  }

  private resize(): void {
    const r = this.el.viewport.getBoundingClientRect();
    this.renderer.resize(Math.max(1, r.width), Math.max(1, r.height));
  }

  /* ============================== world I/O ============================== */

  async openWorld(id: string): Promise<void> {
    const { project, revision } = await this.client.load(id);
    this.setDocument(project, revision);
    this.worldId = id;
    const url = new URL(location.href);
    url.searchParams.set("world", id);
    history.replaceState(null, "", url);
    this.selection = null;
    this.multi.clear();
    this.timelineId = null;
    this.frameScene();
    this.refresh();
  }

  private setDocument(project: WorldProject, revision: number): void {
    this.doc = new WorldDocument(project);
    this.doc.subscribe(() => this.refresh());
    this.serverRevision = revision;
    this.syncedLogLength = 0;
    this.externalChange = null;
  }

  get dirty(): boolean {
    return this.doc.log.length > this.syncedLogLength;
  }

  async save(): Promise<boolean> {
    if (!this.dirty) {
      toast("No hay cambios que guardar", "info");
      return true;
    }
    const pending = this.doc.log.slice(this.syncedLogLength);
    const opsOnly = pending.every((e) => e.kind === "operations");
    let result;
    if (opsOnly) {
      // Preferred path: push the editor's operations. The server re-validates
      // them and merges them on top of any concurrent AI change.
      const commands = pending.flatMap((e) => e.ops.map((o) => ({ op: o.op, args: o.args })));
      const expectCreated = pending.flatMap((e) => e.created);
      result = await this.client.pushOperations(this.worldId, {
        apiVersion: WORLD_API_VERSION,
        label: `Editor: ${pending
          .map((e) => e.label)
          .slice(0, 6)
          .join(", ")}${pending.length > 6 ? "…" : ""}`,
        expectCreated,
        commands,
      });
    } else {
      result = await this.client.replace(
        this.worldId,
        this.doc.toJSON(),
        this.serverRevision,
        "Guardar desde el editor (incluye deshacer/importación)",
      );
    }
    if (!result.ok) {
      toast(`No se pudo guardar: ${result.error}`, "error", 8000);
      this.showBanner(`${result.error}`, [
        [
          "Recargar desde el servidor (descarta cambios locales)",
          () => void this.openWorld(this.worldId),
        ],
        ["Sobrescribir con mi versión", () => void this.forceOverwrite()],
      ]);
      return false;
    }
    const selection = this.selection;
    this.setDocument(result.project, result.revision);
    this.selection = selection;
    this.hideBanner();
    this.refresh();
    toast(`Guardado · revisión ${result.revision}`, "ok");
    return true;
  }

  private async forceOverwrite(): Promise<void> {
    const latest = await this.client.latest(this.worldId);
    const result = await this.client.replace(
      this.worldId,
      this.doc.toJSON(),
      latest.revision,
      "Sobrescritura desde el editor",
    );
    if (result.ok) {
      this.setDocument(result.project, result.revision);
      this.hideBanner();
      this.refresh();
      toast("Mundo sobrescrito", "ok");
    } else toast(result.error, "error");
  }

  /** Picks up AI/CLI changes made while the editor is open. */
  private async poll(): Promise<void> {
    if (!this.worldId) return;
    try {
      const latest = await this.client.latest(this.worldId);
      if (latest.revision <= this.serverRevision) return;
      if (!this.dirty) {
        const selection = this.selection;
        const { project, revision } = await this.client.load(this.worldId);
        this.setDocument(project, revision);
        this.selection = selection && this.exists(selection) ? selection : null;
        this.refresh();
        if (latest.entry)
          toast(
            `Actualizado por ${latest.entry.source === "ai" ? "la IA" : latest.entry.source}: ${latest.entry.label}`,
            "ai",
            5000,
          );
      } else if (this.externalChange?.revision !== latest.revision) {
        this.externalChange = latest.entry ?? null;
        this.showBanner(
          `El mundo ha cambiado fuera del editor (${latest.entry?.source ?? "?"}: ${latest.entry?.label ?? ""}). Al guardar se fusionarán tus cambios.`,
          [
            ["Guardar y fusionar ahora", () => void this.save()],
            ["Descartar mis cambios y recargar", () => void this.openWorld(this.worldId)],
          ],
        );
      }
    } catch {
      /* server temporarily unavailable */
    }
  }

  private exists(sel: NonNullable<Selection>): boolean {
    const scene = this.scene;
    if (sel.type === "entity") return scene.entities.some((e) => e.id === sel.id);
    if (sel.type === "camera") return scene.cameras.some((c) => c.id === sel.id);
    return scene.lights.some((l) => l.id === sel.id);
  }

  /* ============================== operations ============================== */

  get scene(): WorldScene {
    const p = this.doc.project;
    return p.scenes.find((s) => s.id === p.activeSceneId) ?? p.scenes[0];
  }

  /** Explicit ids for editor-created things so edits merge cleanly with AI work. */
  newId(prefix: string): string {
    return `${prefix}_${this.sessionTag}${++this.idCounter}`;
  }

  apply(ops: Operation | Operation[], label?: string): TransactionResult {
    const result = this.doc.apply(ops, { source: "editor", label });
    if (!result.ok) {
      toast(
        `${result.error}${result.issues.length ? ` — ${result.issues.map((i) => `${i.path}: ${i.message}`).join("; ")}` : ""}`,
        "error",
        7000,
      );
    }
    return result;
  }

  get api(): ChronoWorldAPI {
    return new ChronoWorldAPI(this.doc, { source: "editor" });
  }

  addAsset(asset: AssetDef, at?: THREE.Vector3): string | null {
    const position: Vec3 = at ? v3(at) : v3(this.orbit.target.clone().setY(0));
    if (asset.id === "hanging_lamp" && !at) position[1] = 2.8;
    const sceneId = this.scene.id;
    let op: Operation;
    switch (asset.kind) {
      case "building":
        op = {
          op: "createBuilding",
          args: { sceneId, id: this.newId("bld"), assetId: asset.id, position },
        };
        break;
      case "street":
        op = {
          op: "createStreet",
          args: { sceneId, id: this.newId("str"), assetId: asset.id, position },
        };
        break;
      case "room":
        op = {
          op: "createRoom",
          args: { sceneId, id: this.newId("room"), assetId: asset.id, position },
        };
        break;
      case "character":
        op = {
          op: "createCharacter",
          args: { sceneId, id: this.newId("chr"), assetId: asset.id, position },
        };
        break;
      case "object":
      default:
        op = {
          op: "createObject",
          args: { sceneId, id: this.newId("obj"), assetId: asset.id, position },
        };
    }
    const r = this.apply(op, `Añadir ${asset.name}`);
    if (!r.ok) return null;
    const id = r.results[0].created[0];
    this.select({ type: "entity", id });
    return id;
  }

  deleteSelection(): void {
    const sel = this.selection;
    if (!sel) return;
    if (sel.type === "entity") {
      const ids = this.multi.size > 1 ? [...this.multi] : [sel.id];
      const roots = ids.filter((id) => !ids.includes(this.entity(id)?.parentId ?? ""));
      this.apply(
        roots.map((entityId) => ({ op: "deleteEntity", args: { entityId } }) as Operation),
        "Eliminar",
      );
    } else if (sel.type === "camera")
      this.apply({ op: "deleteCamera", args: { cameraId: sel.id } });
    else this.apply({ op: "deleteLight", args: { lightId: sel.id } });
    this.select(null);
  }

  duplicateSelection(): void {
    const sel = this.selection;
    if (sel?.type !== "entity") return;
    const r = this.apply(
      { op: "duplicateEntity", args: { entityId: sel.id, offset: [2, 0, 2] } },
      "Duplicar",
    );
    if (r.ok) this.select({ type: "entity", id: r.results[0].created[0] });
  }

  groupSelection(): void {
    const ids = [...this.multi];
    if (ids.length < 2) {
      toast("Selecciona al menos dos entidades (Ctrl+clic en la escena o en el listado)", "info");
      return;
    }
    const r = this.apply(
      { op: "groupEntities", args: { entityIds: ids, name: "Grupo", id: this.newId("grp") } },
      "Agrupar",
    );
    if (r.ok) this.select({ type: "entity", id: r.results[0].created[0] });
  }

  entity(id: string): Entity | undefined {
    return this.scene.entities.find((e) => e.id === id);
  }

  undo(): void {
    if (this.doc.undo("editor")) toast("Deshecho", "info", 1500);
  }

  redo(): void {
    if (this.doc.redo("editor")) toast("Rehecho", "info", 1500);
  }

  /* ============================== selection ============================== */

  select(sel: Selection, additive = false): void {
    if (sel?.type === "entity") {
      if (additive) {
        if (this.multi.has(sel.id)) this.multi.delete(sel.id);
        else this.multi.add(sel.id);
      } else {
        this.multi.clear();
        this.multi.add(sel.id);
      }
    } else this.multi.clear();
    this.selection = sel;
    this.attachGizmo();
    this.renderLeft();
    this.renderInspector();
    this.renderBottom();
  }

  private attachGizmo(): void {
    this.gizmo.detach();
    const sel = this.selection;
    if (!sel || this.renderer.viewingCameraId) return;
    let target: THREE.Object3D | undefined;
    if (sel.type === "entity") {
      const e = this.entity(sel.id);
      if (e?.locked) return;
      target = this.renderer.objectFor(sel.id);
    } else if (sel.type === "camera") target = this.renderer.cameraGizmo(sel.id);
    else target = this.renderer.lightHelper(sel.id);
    if (!target) return;
    this.gizmo.setMode(sel.type === "entity" ? this.gizmoMode : "translate");
    this.gizmo.attach(target);
  }

  private commitGizmo(): void {
    const sel = this.selection;
    const obj = this.gizmo.object;
    if (!sel || !obj) return;
    if (sel.type === "entity") {
      const e = this.entity(sel.id);
      if (!e) return;
      this.apply(
        {
          op: "updateEntity",
          args: {
            entityId: sel.id,
            position: v3(obj.position),
            rotation: [
              round(obj.rotation.x / DEG),
              round(obj.rotation.y / DEG),
              round(obj.rotation.z / DEG),
            ],
            scale: v3(obj.scale),
          },
        },
        this.gizmoMode === "translate"
          ? `Mover ${e.name}`
          : this.gizmoMode === "rotate"
            ? `Rotar ${e.name}`
            : `Escalar ${e.name}`,
      );
    } else if (sel.type === "camera") {
      const cam = this.scene.cameras.find((c) => c.id === sel.id);
      if (!cam) return;
      const delta = obj.position.clone().sub(new THREE.Vector3(...cam.position));
      this.apply(
        {
          op: "updateCamera",
          args: {
            cameraId: cam.id,
            position: v3(obj.position),
            target: v3(new THREE.Vector3(...cam.target).add(delta)),
          },
        },
        `Mover ${cam.name}`,
      );
    } else {
      this.apply(
        { op: "updateLight", args: { lightId: sel.id, position: v3(obj.position) } },
        "Mover luz",
      );
    }
  }

  /* ============================== viewport ============================== */

  private ndc(event: { clientX: number; clientY: number }): THREE.Vector2 {
    const r = this.el.canvas.getBoundingClientRect();
    return new THREE.Vector2(
      ((event.clientX - r.left) / r.width) * 2 - 1,
      -((event.clientY - r.top) / r.height) * 2 + 1,
    );
  }

  private bindViewport(): void {
    let down: { x: number; y: number } | null = null;
    this.el.canvas.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY };
      this.el.viewport.focus();
    });
    this.el.canvas.addEventListener("pointerup", (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4 || e.button !== 0) return;
      if (this.gizmo.dragging) return;
      const hit = this.renderer.pick(this.ndc(e));
      if (!hit) return this.select(null);
      if (hit.type === "entity") {
        // Select the top-level group unless Alt is held (then the exact piece).
        let id = hit.id;
        if (!e.altKey) {
          let cursor = this.entity(id);
          while (cursor?.parentId) cursor = this.entity(cursor.parentId);
          if (cursor) id = cursor.id;
        }
        this.select({ type: "entity", id }, e.ctrlKey || e.metaKey || e.shiftKey);
      } else this.select({ type: hit.type, id: hit.id });
    });
    this.el.viewport.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
      this.el.viewport.classList.add("drop-target");
    });
    this.el.viewport.addEventListener("dragleave", (e) => {
      if (!this.el.viewport.contains(e.relatedTarget as Node | null))
        this.el.viewport.classList.remove("drop-target");
    });
    this.el.viewport.addEventListener("drop", (e) => {
      e.preventDefault();
      this.el.viewport.classList.remove("drop-target");
      const data = e.dataTransfer;
      if (!data) return;
      const assetId = data.getData("text/chrono-asset");
      const asset = ASSET_CATALOG.find((a) => a.id === assetId);
      if (asset) {
        const point = this.renderer.groundPoint(this.ndc(e));
        this.addAsset(asset, point ?? undefined);
        return;
      }
      const surface = this.renderer.surfaceAt(this.ndc(e));
      const files = [...data.files];
      if (files.length) {
        void this.dropFiles(files, surface, e.shiftKey);
        return;
      }
      // an image dragged from another browser tab or a web page
      const url = (data.getData("text/uri-list") || data.getData("text/plain"))
        .split(/\r?\n/)
        .find((l) => /^https?:\/\/\S+$/i.test(l.trim()));
      if (url) void this.dropImageUrl(url.trim(), surface, e.shiftKey);
    });
  }

  private bindKeys(): void {
    window.addEventListener("keydown", (e) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select")) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          (target as HTMLInputElement).blur();
          void this.save();
        }
        return;
      }
      const ctrl = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (ctrl && k === "z") {
        e.preventDefault();
        if (e.shiftKey) this.redo();
        else this.undo();
      } else if (ctrl && k === "y") {
        e.preventDefault();
        this.redo();
      } else if (ctrl && k === "s") {
        e.preventDefault();
        void this.save();
      } else if (ctrl && k === "d") {
        e.preventDefault();
        this.duplicateSelection();
      } else if (ctrl && k === "g") {
        e.preventDefault();
        this.groupSelection();
      } else if (k === "delete" || k === "backspace") this.deleteSelection();
      else if (k === "1") this.setGizmoMode("translate");
      else if (k === "2") this.setGizmoMode("rotate");
      else if (k === "3") this.setGizmoMode("scale");
      else if (k === "f") this.focusSelection();
      else if (k === "escape") this.select(null);
      else if (k === " ") {
        e.preventDefault();
        this.togglePlay();
      } else if (!ctrl) this.keys.add(k);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
  }

  setGizmoMode(mode: GizmoMode): void {
    this.gizmoMode = mode;
    this.attachGizmo();
    this.renderToolbar();
  }

  /** Frames the whole scene with the editor camera. */
  frameScene(): void {
    const box = new THREE.Box3();
    this.renderer.sync(this.scene);
    box.setFromObject(this.renderer.root);
    if (box.isEmpty()) box.set(new THREE.Vector3(-10, 0, -10), new THREE.Vector3(10, 4, 10));
    this.frameBox(box);
  }

  focusSelection(): void {
    const sel = this.selection;
    if (!sel) return this.frameScene();
    const obj =
      sel.type === "entity"
        ? this.renderer.objectFor(sel.id)
        : sel.type === "camera"
          ? this.renderer.cameraGizmo(sel.id)
          : this.renderer.lightHelper(sel.id);
    if (!obj) return;
    const box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty())
      box.setFromCenterAndSize(
        obj.getWorldPosition(new THREE.Vector3()),
        new THREE.Vector3(2, 2, 2),
      );
    this.frameBox(box);
  }

  private frameBox(box: THREE.Box3): void {
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const dir = this.renderer.editorCamera.position.clone().sub(this.orbit.target).normalize();
    if (dir.lengthSq() < 0.5) dir.set(1, 0.7, 1).normalize();
    this.orbit.target.copy(center);
    this.renderer.editorCamera.position
      .copy(center)
      .add(dir.multiplyScalar(Math.max(4, size * 0.9)));
    this.orbit.update();
  }

  private flyStep(dt: number): void {
    if (!this.keys.size || this.renderer.viewingCameraId) return;
    const cam = this.renderer.editorCamera;
    const speed = (this.keys.has("shift") ? 30 : 10) * dt;
    const forward = new THREE.Vector3();
    cam.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
    const move = new THREE.Vector3();
    if (this.keys.has("w") || this.keys.has("arrowup")) move.add(forward);
    if (this.keys.has("s") || this.keys.has("arrowdown")) move.sub(forward);
    if (this.keys.has("d") || this.keys.has("arrowright")) move.add(right);
    if (this.keys.has("a") || this.keys.has("arrowleft")) move.sub(right);
    if (this.keys.has("e")) move.y += 1;
    if (this.keys.has("q")) move.y -= 1;
    if (move.lengthSq() === 0) return;
    move.normalize().multiplyScalar(speed);
    cam.position.add(move);
    this.orbit.target.add(move);
  }

  private frame(): void {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.flyStep(dt);
    this.orbit.update();
    if (this.sequencePlayback) this.stepSequence(dt);
    else if (this.playing) {
      const tl = this.timeline;
      if (tl) {
        this.time += dt;
        if (this.time > tl.duration) this.time = 0;
        this.renderer.applyPose(evaluateTimeline(tl, this.time));
        this.updateTimeUi();
      }
    }
    this.renderer.setFilmTime(this.time);
    this.renderer.render();
    requestAnimationFrame(() => this.frame());
  }

  /* ============================== timeline ============================== */

  get timeline() {
    const list = this.scene.timelines;
    return list.find((t) => t.id === this.timelineId) ?? list[0];
  }

  togglePlay(): void {
    this.sequencePlayback = null;
    if (!this.timeline) return toast("La escena no tiene líneas de tiempo", "info");
    this.playing = !this.playing;
    if (!this.playing) this.renderer.clearPose();
    this.renderBottom();
  }

  private scrub(time: number): void {
    this.time = time;
    const tl = this.timeline;
    if (tl) this.renderer.applyPose(evaluateTimeline(tl, time));
    this.updateTimeUi();
  }

  private updateTimeUi(): void {
    const slider = this.el.bottom.querySelector<HTMLInputElement>(
      'input[data-testid="time-slider"]',
    );
    const label = this.el.bottom.querySelector<HTMLElement>('[data-testid="time-label"]');
    if (slider) slider.value = String(this.time);
    if (label) label.textContent = `${this.time.toFixed(2)} s`;
  }

  addKeyframe(): void {
    const sel = this.selection;
    const tl = this.timeline;
    if (!sel) return toast("Selecciona una cámara, entidad o luz", "info");
    const time = round(this.time);
    const timelineId = tl?.id ?? this.newId("tl");
    if (sel.type === "camera") {
      const c = this.scene.cameras.find((x) => x.id === sel.id)!;
      this.apply(
        {
          op: "animateCamera",
          args: {
            cameraId: c.id,
            timelineId,
            keyframes: [{ time, position: c.position, target: c.target, fov: c.fov }],
          },
        },
        `Clave de cámara @${time}s`,
      );
    } else if (sel.type === "entity") {
      const e = this.entity(sel.id)!;
      this.apply(
        {
          op: "animateEntity",
          args: {
            entityId: e.id,
            timelineId,
            keyframes: [
              {
                time,
                position: e.transform.position,
                rotation: e.transform.rotation,
                scale: e.transform.scale,
              },
            ],
          },
        },
        `Clave de ${e.name} @${time}s`,
      );
    } else {
      const l = this.scene.lights.find((x) => x.id === sel.id)!;
      this.apply(
        {
          op: "animateLight",
          args: {
            lightId: l.id,
            timelineId,
            keyframes: [{ time, position: l.position, intensity: l.intensity }],
          },
        },
        `Clave de luz @${time}s`,
      );
    }
    this.timelineId = timelineId;
  }

  playSequence(sequenceId: string): void {
    this.playing = false;
    this.sequencePlayback = { sequenceId, t: 0 };
  }

  private stepSequence(dt: number): void {
    const playback = this.sequencePlayback!;
    const seq = this.doc.project.sequences.find((q) => q.id === playback.sequenceId);
    if (!seq || !seq.shots.length) {
      this.sequencePlayback = null;
      return;
    }
    playback.t += dt;
    let t = playback.t;
    let shot = seq.shots[0];
    for (const s of seq.shots) {
      shot = s;
      if (t <= s.duration) break;
      t -= s.duration;
    }
    const total = seq.shots.reduce((n, s) => n + s.duration, 0);
    if (playback.t > total) {
      this.sequencePlayback = null;
      this.renderer.setViewCamera(null);
      this.renderer.sync(this.scene);
      this.el.viewLabel.textContent = "";
      return;
    }
    const scene = this.doc.project.scenes.find((s) => s.id === shot.sceneId);
    if (!scene) return;
    this.renderer.sync(scene);
    const tl = scene.timelines.find((x) => x.id === shot.timelineId);
    if (tl) this.renderer.applyPose(evaluateTimeline(tl, Math.min(t, tl.duration)));
    this.renderer.setViewCamera(shot.cameraId);
    this.el.viewLabel.textContent = `▶ ${seq.name} · ${scene.name} · ${shot.cameraId} · ${t.toFixed(1)} s`;
  }

  setViewThroughCamera(cameraId: string | null): void {
    this.renderer.setViewCamera(cameraId);
    this.attachGizmo();
    this.refreshViewLabel();
    this.renderToolbar();
  }

  private refreshViewLabel(): void {
    const id = this.renderer.viewingCameraId;
    const cam = id ? this.scene.cameras.find((c) => c.id === id) : null;
    this.el.viewLabel.textContent = cam ? `🎥 Vista por cámara: ${cam.name}` : "";
  }

  cameraFromView(cameraId?: string): void {
    const cam = this.renderer.editorCamera;
    const target = this.orbit.target;
    if (cameraId) {
      this.apply(
        {
          op: "updateCamera",
          args: { cameraId, position: v3(cam.position), target: v3(target), fov: round(cam.fov) },
        },
        "Cámara desde la vista",
      );
    } else {
      const r = this.apply(
        {
          op: "createCamera",
          args: {
            sceneId: this.scene.id,
            id: this.newId("cam"),
            position: v3(cam.position),
            target: v3(target),
            fov: round(cam.fov),
          },
        },
        "Nueva cámara",
      );
      if (r.ok) this.select({ type: "camera", id: r.results[0].created[0] });
    }
  }

  /* ============================== rendering UI ============================== */

  private buildLayout(): void {
    this.mount.classList.add("chrono-world");
    this.el.viewport.append(
      this.el.canvas,
      this.el.viewLabel,
      h(
        "div",
        { class: "viewport-help" },
        "Orbitar: arrastrar · Desplazar: botón derecho · Zoom: rueda · Volar: WASD/QE (Mayús = rápido) · F: enfocar · 1/2/3: mover/rotar/escalar · Alt+clic: pieza de un grupo",
      ),
    );
    this.mount.append(
      this.el.toolbar,
      this.el.banner,
      h(
        "div",
        { class: "main" },
        this.el.left,
        h("div", { class: "center" }, this.el.viewport, this.el.bottom),
        this.el.right,
      ),
      this.el.status,
    );
  }

  refresh(): void {
    if (!this.doc) return;
    if (this.selection && !this.exists(this.selection)) {
      this.selection = null;
      this.multi.clear();
    }
    if (!this.sequencePlayback) this.renderer.sync(this.scene);
    if (this.playing && this.timeline)
      this.renderer.applyPose(evaluateTimeline(this.timeline, this.time));
    this.attachGizmo();
    this.renderToolbar();
    this.renderLeft();
    this.renderInspector();
    this.renderBottom();
    this.renderStatus();
    this.refreshViewLabel();
  }

  private renderToolbar(): void {
    const t = this.el.toolbar;
    clear(t);
    const mode = (m: GizmoMode, label: string, key: string) =>
      button(label, () => this.setGizmoMode(m), {
        class: this.gizmoMode === m ? "active" : "",
        title: `${label} (${key})`,
        testId: `mode-${m}`,
      });
    const viewing = this.renderer.viewingCameraId;
    t.append(
      h(
        "div",
        { class: "brand" },
        h("strong", {}, "CHRONO WORLD"),
        h("span", {}, " · Estudio híbrido"),
      ),
      h(
        "div",
        { class: "tool-group" },
        button("💾 Guardar", () => void this.save(), {
          class: this.dirty ? "primary" : "",
          title: "Ctrl+S",
          testId: "save",
        }),
        button("↶", () => this.undo(), { title: "Deshacer (Ctrl+Z)", testId: "undo" }),
        button("↷", () => this.redo(), { title: "Rehacer (Ctrl+Y)", testId: "redo" }),
      ),
      h(
        "div",
        { class: "tool-group" },
        mode("translate", "✥ Mover", "1"),
        mode("rotate", "⟳ Rotar", "2"),
        mode("scale", "⤢ Escalar", "3"),
      ),
      h(
        "div",
        { class: "tool-group" },
        button("⧉ Duplicar", () => this.duplicateSelection(), {
          title: "Ctrl+D",
          testId: "duplicate",
        }),
        button("▣ Agrupar", () => this.groupSelection(), {
          title: "Ctrl+G (selección múltiple con Ctrl+clic)",
          testId: "group",
        }),
        button("🗑", () => this.deleteSelection(), { title: "Eliminar (Supr)", testId: "delete" }),
      ),
      h(
        "div",
        { class: "tool-group" },
        button("⌖ Encuadrar", () => this.frameScene()),
        button(
          viewing ? "🎥 Salir de cámara" : "🎥 Ver por cámara activa",
          () => this.setViewThroughCamera(viewing ? null : this.scene.activeCameraId),
          { class: viewing ? "active" : "", testId: "view-camera" },
        ),
        button("＋ Cámara desde vista", () => this.cameraFromView(), {
          testId: "camera-from-view",
        }),
        button("📦 Importar glTF", () => this.importModel(), { testId: "import-model" }),
        button("🖼 Importar imagen", () => this.importImage(), { testId: "import-image" }),
      ),
      h(
        "div",
        { class: "tool-group" },
        h("span", { class: "tool-label" }, "Calidad"),
        select<RenderQuality>(
          this.renderer.quality,
          [
            { value: "draft", label: "Borrador (rápido)" },
            { value: "high", label: "Alta (bloom + grading)" },
            { value: "cinema", label: "Cine (+ oclusión, sombras 4K)" },
          ],
          (q) => {
            this.renderer.setQuality(q);
            try {
              localStorage.setItem("chrono.quality", q);
            } catch {
              /* storage unavailable */
            }
          },
          "quality",
        ),
      ),
    );
  }

  private renderStatus(): void {
    const p = this.doc.project;
    clear(this.el.status);
    this.el.status.append(
      h(
        "span",
        { class: this.client.kind === "server" ? "badge ok" : "badge warn" },
        this.client.kind === "server"
          ? "● Servidor local (compartido con IA)"
          : "● Modo navegador (sin servidor)",
      ),
      h("span", {}, `Mundo: ${p.name} [${this.worldId}]`),
      h("span", { dataset: { testid: "revision" } }, `revisión servidor ${this.serverRevision}`),
      h(
        "span",
        { class: this.dirty ? "badge warn" : "badge", dataset: { testid: "dirty" } },
        this.dirty
          ? `${this.doc.log.length - this.syncedLogLength} cambios sin guardar`
          : "Todo guardado",
      ),
      h(
        "span",
        {},
        `${this.scene.entities.length} entidades · ${this.scene.cameras.length} cámaras · ${this.scene.lights.length} luces`,
      ),
    );
  }

  private showBanner(text: string, actions: Array<[string, () => void]>): void {
    clear(this.el.banner);
    this.el.banner.classList.remove("hidden");
    this.el.banner.append(h("span", {}, text), ...actions.map(([label, fn]) => button(label, fn)));
  }

  private hideBanner(): void {
    this.el.banner.classList.add("hidden");
  }

  /* ------------------------------ left panel ------------------------------ */

  private renderLeft(): void {
    const left = this.el.left;
    clear(left);
    const tab = (id: typeof this.leftTab, label: string) =>
      button(
        label,
        () => {
          this.leftTab = id;
          this.renderLeft();
        },
        { class: this.leftTab === id ? "tab active" : "tab", testId: `tab-${id}` },
      );
    left.append(
      h(
        "nav",
        { class: "tabs" },
        tab("library", "Biblioteca"),
        tab("scene", "Escena"),
        tab("worlds", "Mundos"),
      ),
    );
    if (this.leftTab === "library") left.append(this.renderLibrary());
    else if (this.leftTab === "scene") left.append(this.renderOutliner());
    else left.append(this.renderWorlds());
  }

  private renderLibrary(): HTMLElement {
    const wrap = h("div", { class: "library" });
    const search = h("input", {
      type: "search",
      placeholder: "Buscar asset…",
      value: this.libraryFilter,
    });
    search.addEventListener("input", () => {
      this.libraryFilter = search.value;
      grid.replaceWith((grid = this.renderLibraryGrid()));
    });
    const cats = select<AssetCategory | "all">(
      this.libraryCategory,
      [
        { value: "all", label: "Todas las categorías" },
        ...Object.entries(ASSET_CATEGORIES).map(([value, label]) => ({
          value: value as AssetCategory,
          label,
        })),
      ],
      (v) => {
        this.libraryCategory = v;
        grid.replaceWith((grid = this.renderLibraryGrid()));
      },
    );
    let grid = this.renderLibraryGrid();
    wrap.append(
      h("div", { class: "library-filters" }, search, cats),
      h(
        "p",
        { class: "hint" },
        "Arrastra un asset al visor o haz clic para colocarlo en el centro de la vista. También puedes soltar imágenes (PNG, JPG, WebP), modelos .glb/.gltf o un .chrono-world.json: una imagen sobre el suelo queda como recorte, sobre una pared como cuadro, sobre un personaje le pone cara, y con Mayús como calcomanía en el suelo.",
      ),
      grid,
    );
    return wrap;
  }

  private renderLibraryGrid(): HTMLElement {
    const grid = h("div", { class: "asset-grid" });
    const q = this.libraryFilter.toLowerCase();
    for (const asset of ASSET_CATALOG) {
      if (this.libraryCategory !== "all" && asset.category !== this.libraryCategory) continue;
      if (q && !`${asset.name} ${asset.tags.join(" ")} ${asset.id}`.toLowerCase().includes(q))
        continue;
      const img = h("img", { alt: asset.name, loading: "lazy" });
      const card = h(
        "div",
        {
          class: "asset-card",
          draggable: "true",
          title: asset.description,
          dataset: { asset: asset.id },
        },
        img,
        h("span", {}, asset.name),
      );
      card.addEventListener("dragstart", (e) =>
        e.dataTransfer?.setData("text/chrono-asset", asset.id),
      );
      card.addEventListener("click", () => this.addAsset(asset));
      grid.append(card);
      // Thumbnails are rendered with the real engine, lazily.
      requestAnimationFrame(() => {
        try {
          img.src = renderThumbnail(asset);
        } catch {
          img.alt = "⚠";
        }
      });
    }
    return grid;
  }

  private renderOutliner(): HTMLElement {
    const p = this.doc.project;
    const wrap = h("div", { class: "outliner" });
    const sceneSelect = select(
      p.activeSceneId,
      p.scenes.map((s) => ({ value: s.id, label: s.name })),
      (sceneId) => {
        this.apply({ op: "setActiveScene", args: { sceneId } });
        this.timelineId = null;
        this.frameScene();
      },
      "scene-select",
    );
    wrap.append(
      section(
        "Escenas",
        sceneSelect,
        h(
          "div",
          { class: "row-buttons" },
          button("＋ Nueva", () => {
            const name = prompt("Nombre de la escena", `Escena ${p.scenes.length + 1}`);
            if (name) this.apply({ op: "createScene", args: { name, id: this.newId("scene") } });
          }),
          button("⧉ Duplicar", () =>
            this.apply({ op: "duplicateScene", args: { sceneId: this.scene.id, activate: true } }),
          ),
          button(
            "✎",
            () => {
              const name = prompt("Nuevo nombre", this.scene.name);
              if (name) this.apply({ op: "renameScene", args: { sceneId: this.scene.id, name } });
            },
            { title: "Renombrar" },
          ),
          button(
            "🗑",
            () => {
              if (confirm(`¿Eliminar la escena "${this.scene.name}"?`))
                this.apply({ op: "deleteScene", args: { sceneId: this.scene.id } });
            },
            { title: "Eliminar escena" },
          ),
        ),
      ),
    );
    const tree = h("ul", { class: "tree", dataset: { testid: "outliner" } });
    const byParent = new Map<string | null, Entity[]>();
    for (const e of this.scene.entities) {
      const list = byParent.get(e.parentId) ?? [];
      list.push(e);
      byParent.set(e.parentId, list);
    }
    const addItems = (parent: string | null, depth: number) => {
      for (const e of byParent.get(parent) ?? []) {
        const selected = this.multi.has(e.id);
        const icon = {
          building: "🏛",
          street: "🛣",
          room: "🚪",
          terrain: "⛰",
          object: "📦",
          model: "🧊",
          character: "🧍",
          image: "🖼",
          group: "▣",
        }[e.kind];
        const item = h(
          "li",
          {
            class: `tree-item${selected ? " selected" : ""}${e.visible ? "" : " hidden-entity"}`,
            style: `padding-left:${8 + depth * 14}px`,
            dataset: { entity: e.id },
          },
          h("span", { class: "tree-label" }, `${icon} ${e.name}`),
          h("small", {}, e.id),
          button(
            e.visible ? "👁" : "◌",
            () =>
              this.apply(
                { op: "updateEntity", args: { entityId: e.id, visible: !e.visible } },
                e.visible ? "Ocultar" : "Mostrar",
              ),
            { class: "icon", title: "Visibilidad" },
          ),
        );
        item.addEventListener("click", (ev) => {
          if ((ev.target as HTMLElement).tagName === "BUTTON") return;
          this.select({ type: "entity", id: e.id }, ev.ctrlKey || ev.metaKey || ev.shiftKey);
        });
        item.addEventListener("dblclick", () => this.focusSelection());
        tree.append(item);
        addItems(e.id, depth + 1);
      }
    };
    addItems(null, 0);
    wrap.append(section(`Entidades (${this.scene.entities.length})`, tree));
    const cams = h("ul", { class: "tree" });
    for (const c of this.scene.cameras) {
      const li = h(
        "li",
        {
          class: `tree-item${this.selection?.type === "camera" && this.selection.id === c.id ? " selected" : ""}`,
          dataset: { camera: c.id },
        },
        h(
          "span",
          { class: "tree-label" },
          `🎥 ${c.name}${c.id === this.scene.activeCameraId ? " ★" : ""}`,
        ),
        h("small", {}, c.id),
      );
      li.addEventListener("click", () => this.select({ type: "camera", id: c.id }));
      cams.append(li);
    }
    const lights = h("ul", { class: "tree" });
    for (const l of this.scene.lights) {
      const li = h(
        "li",
        {
          class: `tree-item${this.selection?.type === "light" && this.selection.id === l.id ? " selected" : ""}`,
          dataset: { light: l.id },
        },
        h("span", { class: "tree-label" }, `💡 ${l.name}`),
        h("small", {}, l.type),
      );
      li.addEventListener("click", () => this.select({ type: "light", id: l.id }));
      lights.append(li);
    }
    wrap.append(
      section(
        "Cámaras",
        cams,
        button("＋ Cámara desde la vista", () => this.cameraFromView()),
      ),
      section(
        "Luces",
        lights,
        h(
          "div",
          { class: "row-buttons" },
          ...(["point", "spot", "directional"] as const).map((type) =>
            button(`＋ ${type}`, () => this.addLight(type)),
          ),
        ),
      ),
    );
    return wrap;
  }

  addLight(type: LightDef["type"]): void {
    const target = this.orbit.target;
    const r = this.apply(
      {
        op: "createLight",
        args: {
          sceneId: this.scene.id,
          id: this.newId("light"),
          type,
          position: [round(target.x), round(target.y + 4), round(target.z)],
          target: v3(target),
        },
      },
      `Nueva luz ${type}`,
    );
    if (r.ok) this.select({ type: "light", id: r.results[0].created[0] });
  }

  private renderWorlds(): HTMLElement {
    const wrap = h("div", { class: "worlds", dataset: { testid: "worlds" } });
    const list = h("ul", { class: "world-list" }, h("li", {}, "Cargando…"));
    void this.client.list().then((worlds) => {
      clear(list);
      for (const w of worlds) {
        list.append(
          h(
            "li",
            { class: w.id === this.worldId ? "current" : "", dataset: { world: w.id } },
            h(
              "div",
              {},
              h("strong", {}, w.name),
              h("small", {}, ` ${w.id} · rev ${w.revision} · ${w.entities} entidades`),
            ),
            h(
              "div",
              { class: "row-buttons" },
              button("Abrir", async () => {
                if (
                  this.dirty &&
                  !confirm("Hay cambios sin guardar. ¿Abrir otro mundo igualmente?")
                )
                  return;
                await this.openWorld(w.id);
              }),
              button(
                "⧉",
                async () => {
                  const name = prompt("Nombre de la copia", `${w.name} (copia)`);
                  if (name) {
                    await this.client.duplicate(w.id, name);
                    this.renderLeft();
                  }
                },
                { title: "Duplicar mundo" },
              ),
              button(
                "🗑",
                async () => {
                  if (w.id === this.worldId)
                    return toast("No puedes borrar el mundo abierto", "error");
                  if (confirm(`¿Eliminar el mundo "${w.name}"?`)) {
                    await this.client.remove(w.id);
                    this.renderLeft();
                  }
                },
                { title: "Eliminar mundo" },
              ),
            ),
          ),
        );
      }
    });
    const name = h("input", {
      type: "text",
      placeholder: "Nombre del mundo nuevo",
      dataset: { testid: "new-world-name" },
    });
    let template: TemplateName = "empty";
    const hint = h("p", { class: "hint" }, WORLD_TEMPLATES[0].description);
    wrap.append(
      section(
        "Nuevo mundo",
        name,
        select<TemplateName>(
          "empty",
          WORLD_TEMPLATES.map((t) => ({ value: t.id, label: t.name })),
          (v) => {
            template = v;
            hint.textContent = WORLD_TEMPLATES.find((t) => t.id === v)?.description ?? "";
          },
          "new-world-template",
        ),
        hint,
        button(
          "Crear y abrir",
          async () => {
            const created = await this.client.create(
              name.value.trim() || "Mundo sin título",
              template,
            );
            await this.openWorld(created.project.id);
            toast(`Mundo "${created.project.name}" creado`, "ok");
          },
          { testId: "create-world" },
        ),
      ),
      section("Biblioteca de mundos", list),
      section(
        "Archivo",
        h(
          "div",
          { class: "row-buttons" },
          button("⬇ Exportar .chrono-world.json", () => this.exportFile()),
          button("⬆ Importar como mundo nuevo", () => this.importFile()),
        ),
      ),
    );
    return wrap;
  }

  /* ------------------------------ inspector ------------------------------ */

  private renderInspector(): void {
    const right = this.el.right;
    clear(right);
    const sel = this.selection;
    if (sel?.type === "entity") {
      const e = this.entity(sel.id);
      if (e) right.append(...this.entityInspector(e));
    } else if (sel?.type === "camera") {
      const c = this.scene.cameras.find((x) => x.id === sel.id);
      if (c) right.append(...this.cameraInspector(c));
    } else if (sel?.type === "light") {
      const l = this.scene.lights.find((x) => x.id === sel.id);
      if (l) right.append(...this.lightInspector(l));
    } else right.append(...this.sceneInspector());
  }

  private updateEntity(
    e: Entity,
    args: Omit<Extract<Operation, { op: "updateEntity" }>["args"], "entityId">,
    label: string,
  ): void {
    this.apply({ op: "updateEntity", args: { entityId: e.id, ...args } }, label);
  }

  private entityInspector(e: Entity): HTMLElement[] {
    const t = e.transform;
    const out: HTMLElement[] = [
      h("h2", {}, e.name, h("small", {}, ` ${e.kind} · ${e.id}`)),
      section(
        "General",
        row(
          "Nombre",
          textInput(
            e.name,
            (name) => name && this.updateEntity(e, { name }, "Renombrar"),
            "entity-name",
          ),
        ),
        row(
          "Visible",
          checkbox(e.visible, (visible) => this.updateEntity(e, { visible }, "Visibilidad")),
        ),
        row(
          "Bloqueado",
          checkbox(e.locked, (locked) => this.updateEntity(e, { locked }, "Bloqueo")),
        ),
      ),
      section(
        "Transformación",
        row(
          "Posición",
          vecInput(
            t.position,
            (position) => this.updateEntity(e, { position }, `Mover ${e.name}`),
            { testId: "pos" },
          ),
        ),
        row(
          "Rotación °",
          vecInput(
            t.rotation,
            (rotation) => this.updateEntity(e, { rotation }, `Rotar ${e.name}`),
            { step: 5, testId: "rot" },
          ),
        ),
        row(
          "Escala",
          vecInput(t.scale, (scale) => this.updateEntity(e, { scale }, `Escalar ${e.name}`), {
            step: 0.1,
            testId: "scale",
          }),
        ),
        row(
          "Profundidad (Z)",
          numberInput(t.position[2], (z) =>
            this.updateEntity(
              e,
              { position: [t.position[0], t.position[1], z] },
              `Profundidad ${e.name}`,
            ),
          ),
        ),
      ),
    ];
    const params = e.params as Record<string, unknown>;
    const paramRows: HTMLElement[] = [];
    for (const [key, value] of Object.entries(params)) {
      const commit = (v: unknown) =>
        this.updateEntity(e, { params: { [key]: v } as never }, `${e.name}: ${key}`);
      if (key === "assetId" && (e.kind === "object" || e.kind === "character")) {
        paramRows.push(
          row(
            "Asset",
            select(
              String(value),
              ASSET_CATALOG.filter((a) => a.kind === e.kind).map((a) => ({
                value: a.id,
                label: a.name,
              })),
              commit,
            ),
          ),
        );
      } else if (key === "mode" && e.kind === "image")
        paramRows.push(
          row(
            "Modo",
            select(
              String(value) as ImageMode,
              [
                { value: "billboard", label: "Recorte (mira a cámara)" },
                { value: "upright", label: "Panel vertical" },
                { value: "ground", label: "Calcomanía en el suelo" },
              ],
              commit,
            ),
          ),
        );
      else if (key === "style")
        paramRows.push(row("Estilo", select(String(value), BUILDING_STYLES, commit)));
      else if (key === "surface")
        paramRows.push(
          row(
            "Superficie",
            select(
              String(value),
              e.kind === "street"
                ? (["cobblestone", "asphalt", "dirt"] as const)
                : SURFACE_TEXTURES,
              commit,
            ),
          ),
        );
      else if (key === "doors") {
        const area = h("textarea", { rows: 3 }, JSON.stringify(value));
        area.addEventListener("change", () => {
          try {
            commit(JSON.parse(area.value));
          } catch {
            toast("JSON de puertas inválido", "error");
          }
        });
        paramRows.push(row("Puertas", area));
      } else if (key === "uri" || key === "imageUri") {
        paramRows.push(row(key, h("code", { class: "uri" }, String(value).slice(0, 60) || "—")));
      } else if (typeof value === "number")
        paramRows.push(
          row(key, numberInput(value, commit, { step: Number.isInteger(value) ? 1 : 0.1 })),
        );
      else if (typeof value === "boolean") paramRows.push(row(key, checkbox(value, commit)));
      else if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value))
        paramRows.push(row(key, colorInput(value, commit)));
      else if (typeof value === "string") paramRows.push(row(key, textInput(value, commit)));
    }
    if (e.kind === "character") {
      paramRows.push(button("🖼 Usar imagen PNG/WebP…", () => this.pickCharacterImage(e)));
    }
    if (e.kind === "image") {
      paramRows.push(
        button("🖼 Cambiar imagen…", () => this.replaceImage(e), { testId: "replace-image" }),
      );
    }
    if (paramRows.length) out.push(section("Parámetros", ...paramRows));
    out.push(this.cinemaSection(e));
    const m = e.material;
    out.push(
      section(
        "Material y textura",
        row(
          "Tinte",
          colorInput(m.color, (color) => this.updateEntity(e, { material: { color } }, "Material")),
        ),
        row(
          "Textura",
          select(
            m.texture,
            SURFACE_TEXTURES,
            (texture) => this.updateEntity(e, { material: { texture } }, "Textura"),
            "material-texture",
          ),
        ),
        row(
          "Rugosidad",
          numberInput(
            m.roughness,
            (roughness) => this.updateEntity(e, { material: { roughness } }, "Material"),
            { step: 0.05, min: 0, max: 1 },
          ),
        ),
        row(
          "Metálico",
          numberInput(
            m.metalness,
            (metalness) => this.updateEntity(e, { material: { metalness } }, "Material"),
            { step: 0.05, min: 0, max: 1 },
          ),
        ),
        row(
          "Emisivo",
          colorInput(m.emissive, (emissive) =>
            this.updateEntity(
              e,
              { material: { emissive, emissiveIntensity: Math.max(m.emissiveIntensity, 1) } },
              "Material",
            ),
          ),
        ),
        row(
          "Intensidad emisiva",
          numberInput(
            m.emissiveIntensity,
            (emissiveIntensity) =>
              this.updateEntity(e, { material: { emissiveIntensity } }, "Material"),
            { step: 0.1, min: 0 },
          ),
        ),
        row(
          "Opacidad",
          numberInput(
            m.opacity,
            (opacity) => this.updateEntity(e, { material: { opacity } }, "Material"),
            { step: 0.05, min: 0, max: 1 },
          ),
        ),
      ),
      section(
        "Acciones",
        h(
          "div",
          { class: "row-buttons" },
          button("⌖ Enfocar", () => this.focusSelection()),
          button("⧉ Duplicar", () => this.duplicateSelection()),
          e.kind === "group"
            ? button("Desagrupar", () => this.apply({ op: "ungroup", args: { groupId: e.id } }))
            : null,
          e.parentId
            ? button("Sacar del grupo", () =>
                this.updateEntity(e, { parentId: null }, "Sacar del grupo"),
              )
            : null,
          button("◆ Clave de animación", () => this.addKeyframe()),
          button("🗑 Eliminar", () => this.deleteSelection(), { class: "danger" }),
        ),
      ),
    );
    return out;
  }

  /** "Planos de cine": one click creates a complete film shot (or a sequence) around the entity. */
  private cinemaSection(e: Entity): HTMLElement {
    let type: ShotType = this.lastShotType;
    let side: "left" | "right" = "right";
    let style: "epic" | "documentary" | "thriller" | "intimate" = "epic";
    const hint = h("p", { class: "hint" }, shotInfo(type).description);
    const typeSelect = select(
      type,
      SHOT_TYPES.map((s) => ({ value: s.type, label: s.label })),
      (v) => {
        type = v;
        this.lastShotType = v;
        hint.textContent = shotInfo(v).description;
      },
      "shot-type",
    );
    const others = this.scene.entities.filter((x) => x.id !== e.id && x.kind !== "group");
    let otherId = "";
    const otherSelect = select(
      "",
      [{ value: "", label: "— ninguno —" }, ...others.map((x) => ({ value: x.id, label: x.name }))],
      (v) => (otherId = v),
    );
    const shoot = () => {
      const id = this.newId("cam");
      const res = this.apply(
        {
          op: "createShot",
          args: {
            type,
            subjectId: e.id,
            id,
            side,
            makeActive: true,
            ...(otherId ? { otherId } : {}),
          },
        },
        `Plano: ${shotInfo(type).label}`,
      );
      if (res.ok) this.previewShot(id);
    };
    const sequence = () => {
      const id = this.newId("seq");
      const res = this.apply(
        {
          op: "createCinematicSequence",
          args: { id, subjectId: e.id, style, name: `${e.name} · ${style}` },
        },
        `Secuencia ${style}`,
      );
      if (res.ok) this.playSequence(id);
    };
    return section(
      "🎬 Planos de cine",
      row("Plano", typeSelect),
      hint,
      row(
        "Lado",
        select(
          side,
          [
            { value: "right", label: "Derecha" },
            { value: "left", label: "Izquierda" },
          ],
          (v) => (side = v),
        ),
      ),
      row("2º sujeto", otherSelect),
      h(
        "div",
        { class: "row-buttons" },
        button("🎬 Crear plano", shoot, { testId: "create-shot", class: "primary" }),
      ),
      row(
        "Montaje",
        select(
          style,
          [
            { value: "epic", label: "Épico (dron, grúa, subterránea…)" },
            { value: "documentary", label: "Documental" },
            { value: "thriller", label: "Thriller (holandés, vértigo…)" },
            { value: "intimate", label: "Íntimo" },
          ],
          (v) => (style = v),
        ),
      ),
      h(
        "div",
        { class: "row-buttons" },
        button("🎞 Crear secuencia y reproducir", sequence, { testId: "create-sequence" }),
      ),
    );
  }

  /** Looks through a freshly created shot camera and plays its move. */
  private previewShot(cameraId: string): void {
    const tl = this.scene.timelines.find((t) =>
      t.tracks.some((k) => k.targetType === "camera" && k.targetId === cameraId),
    );
    if (tl) this.timelineId = tl.id;
    this.time = 0;
    this.playing = true;
    this.select({ type: "camera", id: cameraId });
    this.setViewThroughCamera(cameraId);
  }

  private cameraInspector(c: CameraDef): HTMLElement[] {
    const up = (
      args: Omit<Extract<Operation, { op: "updateCamera" }>["args"], "cameraId">,
      label = "Editar cámara",
    ) => this.apply({ op: "updateCamera", args: { cameraId: c.id, ...args } }, label);
    const active = this.scene.activeCameraId === c.id;
    return [
      h("h2", {}, `🎥 ${c.name}`, h("small", {}, ` cámara · ${c.id}${active ? " · activa" : ""}`)),
      section(
        "Cámara",
        row(
          "Nombre",
          textInput(c.name, (name) => name && up({ name })),
        ),
        row(
          "Posición",
          vecInput(c.position, (position) => up({ position }), { testId: "cam-pos" }),
        ),
        row(
          "Mira a",
          vecInput(c.target, (target) => up({ target }), { testId: "cam-target" }),
        ),
        row(
          "FOV °",
          numberInput(c.fov, (fov) => up({ fov }), {
            step: 1,
            min: 5,
            max: 150,
            testId: "cam-fov",
          }),
        ),
        row(
          "Near",
          numberInput(c.near, (near) => up({ near }), { step: 0.05 }),
        ),
        row(
          "Far",
          numberInput(c.far, (far) => up({ far }), { step: 10 }),
        ),
      ),
      section(
        "Óptica de cine",
        row(
          "Objetivo (mm)",
          numberInput(
            Math.round((24 / (2 * Math.tan((c.fov * Math.PI) / 360))) * 10) / 10,
            (mm) => mm > 0 && up({ fov: Math.round(lensToFov(mm) * 100) / 100 }, "Objetivo"),
            { step: 1, min: 8, max: 600, testId: "cam-lens" },
          ),
        ),
        row(
          "Inclinación °",
          numberInput(c.roll ?? 0, (roll) => up({ roll }, "Plano holandés"), {
            step: 1,
            min: -180,
            max: 180,
            testId: "cam-roll",
          }),
        ),
        row(
          "Foco (m)",
          numberInput(c.focusDistance ?? 0, (focusDistance) => up({ focusDistance }, "Foco"), {
            step: 0.1,
            min: 0,
            testId: "cam-focus",
          }),
        ),
        row(
          "Diafragma f/",
          numberInput(c.fStop ?? 4, (fStop) => up({ fStop }, "Diafragma"), {
            step: 0.1,
            min: 0.7,
            max: 32,
          }),
        ),
        row(
          "Cámara en mano",
          numberInput(c.shake ?? 0, (shake) => up({ shake }, "Cámara en mano"), {
            step: 0.05,
            min: 0,
            max: 1,
          }),
        ),
        row(
          "Formato",
          select(
            String(c.aspect ?? 0),
            [
              { value: "0", label: "Pantalla completa" },
              { value: "2.39", label: "2.39:1 Scope" },
              { value: "2", label: "2:1 Univisium" },
              { value: "1.85", label: "1.85:1 Panorámico" },
              { value: "1.33", label: "1.33:1 Academia" },
            ],
            (a) => up({ aspect: Number(a) }, "Formato"),
          ),
        ),
        h(
          "p",
          { class: "hint" },
          "Foco 0 = todo nítido. La profundidad de campo y las bandas se ven en calidad Alta o Cine al mirar por la cámara.",
        ),
      ),
      section(
        "Acciones",
        h(
          "div",
          { class: "row-buttons" },
          button(
            active ? "★ Activa" : "☆ Hacer activa",
            () =>
              this.apply(
                { op: "setActiveCamera", args: { cameraId: c.id } },
                "Cambiar cámara activa",
              ),
            { testId: "cam-activate" },
          ),
          button("🎥 Ver por esta cámara", () =>
            this.setViewThroughCamera(this.renderer.viewingCameraId === c.id ? null : c.id),
          ),
          button("⤓ Fijar desde la vista del editor", () => this.cameraFromView(c.id), {
            testId: "cam-from-view",
          }),
          button("◆ Clave de animación", () => this.addKeyframe()),
          button("🗑 Eliminar", () => this.deleteSelection(), { class: "danger" }),
        ),
      ),
    ];
  }

  private lightInspector(l: LightDef): HTMLElement[] {
    const up = (args: Omit<Extract<Operation, { op: "updateLight" }>["args"], "lightId">) =>
      this.apply({ op: "updateLight", args: { lightId: l.id, ...args } }, "Editar luz");
    return [
      h("h2", {}, `💡 ${l.name}`, h("small", {}, ` ${l.type} · ${l.id}`)),
      section(
        "Luz",
        row(
          "Nombre",
          textInput(l.name, (name) => name && up({ name })),
        ),
        row(
          "Tipo",
          select(l.type, LIGHT_TYPES, (type) => up({ type })),
        ),
        row(
          "Color",
          colorInput(l.color, (color) => up({ color })),
        ),
        l.type === "hemisphere"
          ? row(
              "Color suelo",
              colorInput(l.groundColor, (groundColor) => up({ groundColor })),
            )
          : null,
        row(
          "Intensidad",
          numberInput(l.intensity, (intensity) => up({ intensity }), { step: 0.1, min: 0 }),
        ),
        row(
          "Posición",
          vecInput(l.position, (position) => up({ position })),
        ),
        l.type === "directional" || l.type === "spot"
          ? row(
              "Objetivo",
              vecInput(l.target, (target) => up({ target })),
            )
          : null,
        l.type === "point" || l.type === "spot"
          ? row(
              "Alcance",
              numberInput(l.distance, (distance) => up({ distance }), { step: 1, min: 0 }),
            )
          : null,
        l.type === "spot"
          ? row(
              "Ángulo °",
              numberInput(l.angle, (angle) => up({ angle }), { step: 1, min: 1, max: 89 }),
            )
          : null,
        row(
          "Sombras",
          checkbox(l.castShadow, (castShadow) => up({ castShadow })),
        ),
        row(
          "Encendida",
          checkbox(l.visible, (visible) => up({ visible })),
        ),
      ),
      section(
        "Acciones",
        h(
          "div",
          { class: "row-buttons" },
          button("◆ Clave de animación", () => this.addKeyframe()),
          button("🗑 Eliminar", () => this.deleteSelection(), { class: "danger" }),
        ),
      ),
    ];
  }

  private sceneInspector(): HTMLElement[] {
    const s = this.scene;
    const env = s.environment;
    const p = this.doc.project;
    const up = (args: Omit<Extract<Operation, { op: "setEnvironment" }>["args"], "sceneId">) =>
      this.apply({ op: "setEnvironment", args: { sceneId: s.id, ...args } }, "Entorno");
    return [
      h("h2", {}, s.name, h("small", {}, ` escena · ${s.id}`)),
      section(
        "Mundo",
        row(
          "Nombre",
          textInput(p.name, (name) => name && this.apply({ op: "setProjectInfo", args: { name } })),
        ),
        row(
          "Descripción",
          textInput(p.description, (description) =>
            this.apply({ op: "setProjectInfo", args: { description } }),
          ),
        ),
      ),
      section(
        "Entorno e iluminación global",
        row(
          "Preset",
          select(env.preset, ENVIRONMENT_PRESETS, (preset) => up({ preset }), "env-preset"),
        ),
        row(
          "Alrededores",
          select<Backdrop>(
            env.backdrop ?? "city",
            [
              { value: "city", label: "Ciudad" },
              { value: "countryside", label: "Campo" },
              { value: "coast", label: "Costa y mar" },
              { value: "none", label: "Nada" },
            ],
            (backdrop) => up({ backdrop }),
            "env-backdrop",
          ),
        ),
        row(
          "Cielo",
          colorInput(env.skyColor, (skyColor) => up({ skyColor })),
        ),
        row(
          "Horizonte",
          colorInput(env.horizonColor, (horizonColor) => up({ horizonColor })),
        ),
        row(
          "Niebla",
          colorInput(env.fogColor, (fogColor) => up({ fogColor })),
        ),
        row(
          "Densidad niebla",
          numberInput(env.fogDensity, (fogDensity) => up({ fogDensity }), {
            step: 0.001,
            min: 0,
            max: 0.2,
          }),
        ),
        row(
          "Exposición",
          numberInput(env.exposure, (exposure) => up({ exposure }), {
            step: 0.05,
            min: 0.1,
            max: 4,
          }),
        ),
        row(
          "Suelo",
          colorInput(env.groundColor, (groundColor) => up({ groundColor })),
        ),
        row(
          "Mostrar suelo",
          checkbox(env.showGround, (showGround) => up({ showGround })),
        ),
      ),
      section(
        "Consejo",
        h(
          "p",
          { class: "hint" },
          "Selecciona un objeto en el visor o en la pestaña Escena para editarlo. Ctrl+clic para selección múltiple y agrupar.",
        ),
      ),
    ];
  }

  /* ------------------------------ bottom panel ------------------------------ */

  private renderBottom(): void {
    const b = this.el.bottom;
    clear(b);
    const tab = (id: typeof this.bottomTab, label: string) =>
      button(
        label,
        () => {
          this.bottomTab = id;
          this.renderBottom();
        },
        { class: this.bottomTab === id ? "tab active" : "tab", testId: `bottom-${id}` },
      );
    b.append(
      h(
        "nav",
        { class: "tabs" },
        tab("timeline", "⏱ Animación y secuencias"),
        tab("ai", "🤖 Constructor IA"),
        tab("log", "📜 Registro de cambios"),
      ),
    );
    if (this.bottomTab === "timeline") b.append(this.renderTimeline());
    else if (this.bottomTab === "ai") b.append(this.renderAiPanel());
    else b.append(this.renderLog());
  }

  private renderTimeline(): HTMLElement {
    const s = this.scene;
    const tl = this.timeline;
    const wrap = h("div", { class: "timeline" });
    const slider = h("input", {
      type: "range",
      min: "0",
      max: String(tl?.duration ?? 10),
      step: "0.01",
      value: String(this.time),
      dataset: { testid: "time-slider" },
    });
    slider.addEventListener("input", () => this.scrub(Number(slider.value)));
    const tracks = h("div", { class: "tracks" });
    if (tl) {
      for (const track of tl.tracks) {
        const name =
          track.targetType === "camera"
            ? s.cameras.find((c) => c.id === track.targetId)?.name
            : track.targetType === "light"
              ? s.lights.find((l) => l.id === track.targetId)?.name
              : this.entity(track.targetId)?.name;
        const lane = h("div", { class: "lane" });
        for (const k of track.keyframes)
          lane.append(
            h("span", {
              class: "kf",
              style: `left:${(k.time / tl.duration) * 100}%`,
              title: `${k.time}s ${k.easing}`,
            }),
          );
        tracks.append(
          h(
            "div",
            { class: "track" },
            h("span", { class: "track-name" }, `${name ?? track.targetId} · ${track.property}`),
            lane,
          ),
        );
      }
    }
    wrap.append(
      h(
        "div",
        { class: "timeline-controls" },
        select(
          tl?.id ?? "",
          s.timelines.length
            ? s.timelines.map((t) => ({ value: t.id, label: `${t.name} (${t.duration}s)` }))
            : [{ value: "", label: "(sin líneas de tiempo)" }],
          (id) => {
            this.timelineId = id;
            this.time = 0;
            this.renderBottom();
          },
        ),
        button(this.playing ? "⏸" : "▶", () => this.togglePlay(), {
          testId: "play",
          title: "Reproducir (Espacio)",
        }),
        slider,
        h(
          "span",
          { class: "time", dataset: { testid: "time-label" } },
          `${this.time.toFixed(2)} s`,
        ),
        button("◆ Clave", () => this.addKeyframe(), {
          title: "Añade una clave para la selección en el instante actual",
        }),
        button("＋ Línea de tiempo", () => {
          const name = prompt("Nombre", "Plano");
          if (!name) return;
          const id = this.newId("tl");
          if (
            this.apply({ op: "createTimeline", args: { sceneId: s.id, id, name, duration: 10 } }).ok
          )
            this.timelineId = id;
        }),
        tl
          ? button("Duración…", () => {
              const d = Number(prompt("Duración en segundos", String(tl.duration)));
              if (d > 0)
                this.apply({ op: "updateTimeline", args: { timelineId: tl.id, duration: d } });
            })
          : null,
      ),
      tracks,
    );
    const seqs = h("div", { class: "sequences" }, h("strong", {}, "Secuencias: "));
    for (const q of this.doc.project.sequences) {
      seqs.append(button(`▶ ${q.name} (${q.shots.length} planos)`, () => this.playSequence(q.id)));
    }
    seqs.append(
      button("＋ Secuencia con todas las cámaras", () => {
        const shots = this.doc.project.scenes.flatMap((sc) =>
          sc.cameras.map((c) => ({
            sceneId: sc.id,
            cameraId: c.id,
            timelineId:
              sc.timelines.find((t) => t.tracks.some((k) => k.targetId === c.id))?.id ??
              sc.timelines[0]?.id ??
              null,
            duration: 4,
          })),
        );
        this.apply({
          op: "createSequence",
          args: {
            id: this.newId("seq"),
            name: `Secuencia ${this.doc.project.sequences.length + 1}`,
            shots,
          },
        });
      }),
    );
    wrap.append(seqs);
    return wrap;
  }

  private renderAiPanel(): HTMLElement {
    const wrap = h("div", { class: "ai-panel" });
    const area = h(
      "textarea",
      { class: "code", rows: 10, spellcheck: false, dataset: { testid: "ai-commands" } },
      JSON.stringify(EXAMPLE_BATCHES[0].batch, null, 2),
    );
    const out = h(
      "pre",
      { class: "ai-output", dataset: { testid: "ai-output" } },
      "Pega aquí un lote de comandos JSON generado por Claude (ver API_DOCUMENTATION.md) o usa una plantilla.",
    );
    const run = (dryRun: boolean) => {
      let batch: unknown;
      try {
        batch = JSON.parse(area.value);
      } catch (err) {
        out.textContent = `JSON inválido: ${(err as Error).message}`;
        return;
      }
      const r = this.doc.applyBatch(batch, { source: "ai", dryRun });
      if (!r.ok) {
        out.textContent = `✗ ${r.error}\n${r.issues.map((i) => `  · comando ${i.command} ${i.op} ${i.path}: ${i.message}`).join("\n")}`;
        out.className = "ai-output error";
      } else {
        out.textContent = `${dryRun ? "✓ Validado (simulación, sin cambios)" : "✓ Aplicado"}\n${r.results.map((x, i) => `  ${i}. ${x.op}${x.created.length ? ` → ${x.created.join(", ")}` : ""}`).join("\n")}`;
        out.className = "ai-output ok";
      }
    };
    const examples = select(
      "0",
      EXAMPLE_BATCHES.map((e, i) => ({ value: String(i), label: e.name })),
      (i) => {
        area.value = JSON.stringify(EXAMPLE_BATCHES[Number(i)].batch, null, 2);
      },
    );
    const selectedPos = (): Vec3 | null => {
      const sel = this.selection;
      if (sel?.type !== "entity") return null;
      const o = this.renderer.objectFor(sel.id);
      return o ? v3(o.getWorldPosition(new THREE.Vector3())) : null;
    };
    wrap.append(
      h(
        "div",
        { class: "ai-cols" },
        h(
          "div",
          {},
          h(
            "div",
            { class: "row-buttons" },
            examples,
            button("Validar", () => run(true), { testId: "ai-validate" }),
            button("Ejecutar como IA", () => run(false), { class: "primary", testId: "ai-run" }),
          ),
          area,
        ),
        h(
          "div",
          {},
          h("strong", {}, "Generadores (mismo API que usa Claude):"),
          h(
            "div",
            { class: "row-buttons" },
            button("🏙 Calle Madrid 1919", () =>
              this.runGenerator("Calle Madrid 1919", (api) =>
                buildMadridStreet1919(api, { origin: v3(this.orbit.target.clone().setY(0)) }),
              ),
            ),
            button("🕳 Búnker Guerra Civil", () => {
              const sceneId = this.api.createScene({
                name: "Búnker",
                environment: "interior",
                id: this.newId("scene"),
              });
              this.runGenerator("Búnker", (api) => buildBunkerInterior(api, { sceneId }));
              this.frameScene();
            }),
            button("🎥 Contrapicado + travelling al seleccionado", () => {
              const sel = this.selection;
              const e = sel?.type === "entity" ? this.entity(sel.id) : undefined;
              if (e?.kind === "building") {
                this.runGenerator("Travelling", (api) => {
                  const entrance = buildingEntrance(api, e.id);
                  return lowAngleTravelling(api, {
                    target: entrance.point,
                    direction: entrance.direction,
                    from: 9,
                    to: 3,
                  });
                });
                return;
              }
              const target = selectedPos();
              if (!target) return toast("Selecciona primero un edificio", "info");
              this.runGenerator("Travelling", (api) => lowAngleTravelling(api, { target }));
            }),
          ),
          out,
        ),
      ),
    );
    return wrap;
  }

  private runGenerator(label: string, fn: (api: ChronoWorldAPI) => unknown): void {
    try {
      fn(new ChronoWorldAPI(this.doc, { source: "ai" }));
      toast(`${label}: creado`, "ai");
    } catch (err) {
      toast(`${label}: ${(err as Error).message}`, "error", 8000);
    }
  }

  private renderLog(): HTMLElement {
    const wrap = h("div", { class: "log" });
    const list = h("ol", { class: "log-list", dataset: { testid: "log" } });
    const render = (entries: ChangeLogEntry[], pendingFrom = Infinity) => {
      clear(list);
      entries
        .slice()
        .reverse()
        .forEach((e, i) => {
          const pending = entries.length - 1 - i >= pendingFrom;
          list.append(
            h(
              "li",
              { class: pending ? "pending" : "" },
              h("span", { class: `src src-${e.source}` }, e.source),
              ` rev ${e.revision} · ${e.label}`,
              h("small", {}, ` ${e.at.slice(11, 19)}${pending ? " · sin guardar" : ""}`),
            ),
          );
        });
    };
    render(this.doc.log, this.syncedLogLength);
    wrap.append(
      h(
        "div",
        { class: "row-buttons" },
        button("Sesión actual", () => render(this.doc.log, this.syncedLogLength)),
        button("Historial completo del mundo", async () =>
          render(await this.client.log(this.worldId, 200)),
        ),
      ),
      list,
    );
    return wrap;
  }

  /* ------------------------------ files ------------------------------ */

  private exportFile(): void {
    const blob = new Blob([this.doc.serialize()], { type: "application/json" });
    const a = h("a", {
      href: URL.createObjectURL(blob),
      download: `${this.worldId}.chrono-world.json`,
    });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  private pickFile(accept: string): Promise<File | null> {
    return new Promise((resolve) => {
      const input = h("input", { type: "file", accept });
      input.addEventListener("change", () => resolve(input.files?.[0] ?? null));
      input.click();
    });
  }

  private async importFile(): Promise<void> {
    const file = await this.pickFile(".json,application/json");
    if (!file) return;
    try {
      await this.importProjectFile(file);
    } catch (err) {
      toast(`No se pudo importar: ${(err as Error).message}`, "error", 8000);
    }
  }

  private async readAsBase64(file: File): Promise<string> {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  }

  async importModel(): Promise<void> {
    const file = await this.pickFile(".glb,.gltf");
    if (file) await this.importModelFile(file);
  }

  /* --------------------------- images & drops --------------------------- */

  /**
   * Files dropped on the viewport: images become cut-outs, wall panels or
   * floor decals (or a character's picture), glTF/GLB files are imported as
   * models and a .chrono-world.json opens as a new world.
   */
  async dropFiles(files: File[], surface: SurfaceHit | null, flat: boolean): Promise<void> {
    let offset = 0;
    for (const file of files) {
      const name = file.name.toLowerCase();
      try {
        if (/\.(glb|gltf)$/.test(name)) await this.importModelFile(file, surface?.point);
        else if (name.endsWith(".json")) await this.importProjectFile(file);
        else if (file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/.test(name)) {
          const image = await prepareImage(file);
          offset += await this.placeImage(image, baseName(file.name), surface, flat, offset);
        } else toast(`Tipo de archivo no admitido: ${file.name}`, "error");
      } catch (err) {
        toast(`No se pudo usar ${file.name}: ${(err as Error).message}`, "error", 8000);
      }
    }
  }

  private async dropImageUrl(
    url: string,
    surface: SurfaceHit | null,
    flat: boolean,
  ): Promise<void> {
    try {
      const aspect = await imageAspect(url);
      const name = baseName(decodeURIComponent(new URL(url).pathname.split("/").pop() || "Imagen"));
      await this.placeImage({ uri: url, aspect }, name || "Imagen", surface, flat, 0);
    } catch {
      toast("No se pudo cargar la imagen arrastrada (el sitio puede bloquearla)", "error", 8000);
    }
  }

  /**
   * Creates the image entity for a drop. Returns the width used, so several
   * images dropped together line up side by side.
   */
  private async placeImage(
    image: PreparedImage,
    name: string,
    surface: SurfaceHit | null,
    flat: boolean,
    offset: number,
  ): Promise<number> {
    const target = surface?.entityId
      ? this.scene.entities.find((x) => x.id === surface.entityId)
      : undefined;
    if (
      !flat &&
      offset === 0 &&
      target?.kind === "character" &&
      image.uri.startsWith("data:image/")
    ) {
      this.updateEntity(target, { params: { imageUri: image.uri } }, "Imagen de personaje");
      toast(`Imagen aplicada a ${target.name}`, "ok");
      return 0;
    }
    const point = (surface?.point ?? this.orbit.target.clone().setY(0)).clone();
    let normal = surface?.normal ?? new THREE.Vector3(0, 1, 0);
    // A drop on a building above street level (a sill, a balcony, a cornice)
    // still means "hang it on this facade": use the facade facing the viewer.
    if (
      Math.abs(normal.y) >= 0.5 &&
      surface?.ray &&
      point.y > 0.8 &&
      (target?.kind === "building" || target?.kind === "room" || target?.kind === "model")
    )
      normal = facadeNormal(target.transform.rotation[1], surface.ray);
    let mode: ImageMode;
    let width: number;
    let height: number;
    let yaw = 0;
    if (flat) {
      mode = "ground";
      width = image.aspect >= 1 ? 3 : 3 * image.aspect;
      height = width / image.aspect;
      point.y += 0.005;
    } else if (Math.abs(normal.y) < 0.5) {
      // dropped on a wall: hang it flat against the surface, centred on the cursor
      mode = "upright";
      width = image.aspect >= 1 ? 2 : 2 * image.aspect;
      height = width / image.aspect;
      const n = new THREE.Vector3(normal.x, 0, normal.z).normalize();
      point.addScaledVector(n, 0.03);
      point.y = Math.max(0, point.y - height / 2);
      yaw = (Math.atan2(n.x, n.z) * 180) / Math.PI;
    } else {
      // dropped on the ground: a cut-out standing up and turning to the camera
      mode = "billboard";
      height = image.aspect < 1 ? 1.8 : 3 / image.aspect;
      width = height * image.aspect;
    }
    const right = new THREE.Vector3(
      Math.cos((yaw * Math.PI) / 180),
      0,
      -Math.sin((yaw * Math.PI) / 180),
    );
    point.addScaledVector(right, offset);
    const r = this.apply(
      {
        op: "createImage",
        args: {
          sceneId: this.scene.id,
          id: this.newId("img"),
          name,
          uri: image.uri,
          mode,
          width: round(width),
          height: round(height),
          position: v3(point),
          rotation: [0, round(yaw), 0],
        },
      },
      "Soltar imagen",
    );
    if (r.ok) this.select({ type: "entity", id: r.results[0].created[0] });
    return width + 0.4;
  }

  async importImage(): Promise<void> {
    const file = await this.pickFile("image/png,image/jpeg,image/webp,image/gif");
    if (!file) return;
    const surface: SurfaceHit = {
      point: this.orbit.target.clone().setY(0),
      normal: new THREE.Vector3(0, 1, 0),
      entityId: null,
    };
    await this.dropFiles([file], surface, false);
  }

  private async replaceImage(e: Entity): Promise<void> {
    if (e.kind !== "image") return;
    const file = await this.pickFile("image/png,image/jpeg,image/webp,image/gif");
    if (!file) return;
    const image = await prepareImage(file);
    this.updateEntity(
      e,
      { params: { uri: image.uri, height: round(e.params.width / image.aspect) } },
      "Cambiar imagen",
    );
  }

  private async importModelFile(file: File, at?: THREE.Vector3): Promise<void> {
    const isGltf = file.name.toLowerCase().endsWith(".gltf");
    const uri = `data:${isGltf ? "model/gltf+json" : "model/gltf-binary"};base64,${await this.readAsBase64(file)}`;
    const r = this.apply(
      {
        op: "importModel",
        args: {
          sceneId: this.scene.id,
          id: this.newId("mdl"),
          name: file.name.replace(/\.(glb|gltf)$/i, ""),
          uri,
          format: isGltf ? "gltf" : "glb",
          position: v3((at ?? this.orbit.target).clone().setY(at ? at.y : 0)),
        },
      },
      "Importar modelo",
    );
    if (r.ok) this.select({ type: "entity", id: r.results[0].created[0] });
  }

  private async importProjectFile(file: File): Promise<void> {
    const project = JSON.parse(await file.text()) as WorldProject;
    const created = await this.client.create(project.name ?? file.name, "empty", project);
    await this.openWorld(created.project.id);
    toast("Mundo importado", "ok");
  }

  private async pickCharacterImage(e: Entity): Promise<void> {
    const file = await this.pickFile("image/png,image/webp,image/jpeg");
    if (!file) return;
    const type = file.type || "image/png";
    this.updateEntity(
      e,
      { params: { imageUri: `data:${type};base64,${await this.readAsBase64(file)}` } },
      "Imagen de personaje",
    );
  }

  dispose(): void {
    clearInterval(this.pollTimer);
    this.renderer.dispose();
  }
}
