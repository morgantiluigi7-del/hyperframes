/**
 * WorldRenderer — draws a WorldScene with three.js.
 *
 * It is a *view*: it never modifies the project. `sync(scene)` diffs the scene
 * against what is on screen and rebuilds only the entities whose data changed.
 * Timeline playback is applied as a temporary pose (`applyPose`) on top.
 */
import * as THREE from "three";
import type { CameraDef, Entity, LightDef, WorldScene } from "../schema";
import type { EvaluatedPose } from "../timeline";
import { buildEntity, type BuiltEntity } from "./entities";
import { Atmosphere } from "./atmosphere";
import { pbr, planarUV } from "./materials";
import { Skyline, type ContentBounds, type SeaLine } from "./skyline";
import { CinemaPipeline, type LensState, type RenderQuality } from "./postfx";

const DEG = Math.PI / 180;

export interface SurfaceHit {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  entityId: string | null;
  /** Direction of the view ray that found the surface. */
  ray?: THREE.Vector3;
}

/** Shoreline from the scene's water terrains (land on the -Z side of it). */
function seaLine(scene: WorldScene): SeaLine {
  let z = Infinity;
  let far = -Infinity;
  let y = -1.2;
  for (const e of scene.entities)
    if (e.kind === "terrain" && e.params.surface === "water") {
      const [, py, pz] = e.transform.position;
      z = Math.min(z, pz - (e.params.depth / 2) * e.transform.scale[2]);
      far = Math.max(far, pz + (e.params.depth / 2) * e.transform.scale[2]);
      y = py;
    }
  if (!Number.isFinite(z)) return { z: 0, y, far: 0 };
  return { z, y, far };
}

/** Horizontal bounds (m) of the scene's own entities, so the distant city starts right beyond them. */
function contentBounds(scene: WorldScene): ContentBounds {
  const b = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 };
  for (const e of scene.entities) {
    if (e.parentId) continue;
    const [x, , z] = e.transform.position;
    let hx = 1;
    let hz = 1;
    if (e.kind === "building" || e.kind === "room" || e.kind === "terrain") {
      hx = e.params.width / 2;
      hz = e.params.depth / 2;
    } else if (e.kind === "street") {
      hx = e.params.roadWidth / 2 + e.params.sidewalkWidth;
      hz = e.params.length / 2;
    }
    const yaw = (e.transform.rotation[1] * Math.PI) / 180;
    const c = Math.abs(Math.cos(yaw));
    const s = Math.abs(Math.sin(yaw));
    const ex = (c * hx + s * hz) * e.transform.scale[0];
    const ez = (s * hx + c * hz) * e.transform.scale[2];
    b.minX = Math.min(b.minX, x - ex);
    b.maxX = Math.max(b.maxX, x + ex);
    b.minZ = Math.min(b.minZ, z - ez);
    b.maxZ = Math.max(b.maxZ, z + ez);
  }
  return b;
}
const MAX_PRACTICAL_LIGHTS = 10;

interface EntityView {
  hash: string;
  built: BuiltEntity;
  practical: THREE.PointLight[];
}

interface LightView {
  hash: string;
  light: THREE.Light;
  helper: THREE.Object3D;
}

export interface PickResult {
  type: "entity" | "camera" | "light";
  id: string;
  point: THREE.Vector3;
}

export class WorldRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly three = new THREE.Scene();
  readonly editorCamera: THREE.PerspectiveCamera;
  readonly root = new THREE.Group();
  readonly helpers = new THREE.Group();
  private entities = new Map<string, EntityView>();
  private lights = new Map<string, LightView>();
  private cameraGizmos = new Map<string, THREE.Object3D>();
  private sceneCameras = new Map<string, THREE.PerspectiveCamera>();
  private ground: THREE.Mesh;
  private readonly skyline = new Skyline();
  private current: WorldScene | null = null;
  private viewCameraId: string | null = null;
  private raycaster = new THREE.Raycaster();
  private needsSort = false;
  private atmosphere: Atmosphere;
  private pipeline: CinemaPipeline;
  showHelpers = true;
  onAsyncChange: () => void = () => undefined;

  constructor(
    readonly canvas: HTMLCanvasElement,
    opts: { preserveDrawingBuffer?: boolean } = {},
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: opts.preserveDrawingBuffer ?? true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.editorCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 5000);
    this.editorCamera.position.set(30, 22, 40);
    this.editorCamera.lookAt(0, 0, 0);
    const groundGeom = new THREE.PlaneGeometry(4000, 4000);
    groundGeom.rotateX(-Math.PI / 2);
    planarUV(groundGeom);
    this.ground = new THREE.Mesh(groundGeom, pbr("dirt", "#6f6a5e"));
    this.ground.position.y = -0.01;
    this.ground.receiveShadow = true;
    this.ground.userData.isGround = true;
    this.three.add(this.ground, this.skyline.group, this.root, this.helpers);
    this.atmosphere = new Atmosphere(this.renderer, this.three);
    this.pipeline = new CinemaPipeline(this.renderer, this.three);
    this.pipeline.setQuality("high");
  }

  /** draft = direct render; high = bloom + film grade; cinema = + ambient occlusion and 4K shadow maps. */
  setQuality(q: RenderQuality): void {
    this.pipeline.setQuality(q);
    this.renderer.setPixelRatio(q === "draft" ? 1 : Math.min(window.devicePixelRatio, 2));
    const size = this.renderer.getSize(new THREE.Vector2());
    this.pipeline.setSize(size.x, size.y);
    for (const view of this.lights.values()) {
      if (view.light instanceof THREE.DirectionalLight) {
        const s = q === "cinema" ? 4096 : q === "high" ? 2048 : 1024;
        view.light.shadow.mapSize.set(s, s);
        view.light.shadow.map?.dispose();
        view.light.shadow.map = null;
      }
    }
  }

  get quality(): RenderQuality {
    return this.pipeline.quality;
  }

  /** Timeline time: drives film grain and cloud drift deterministically. */
  setFilmTime(t: number): void {
    this.pipeline.filmTime = t;
    this.atmosphere.setTime(t);
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height, false);
    this.pipeline.setSize(width, height);
    this.editorCamera.aspect = width / Math.max(1, height);
    this.editorCamera.updateProjectionMatrix();
    for (const cam of this.sceneCameras.values()) {
      cam.aspect = this.editorCamera.aspect;
      cam.updateProjectionMatrix();
    }
  }

  /* ------------------------------ syncing ------------------------------ */

  sync(scene: WorldScene): void {
    this.current = scene;
    this.syncEnvironment(scene);
    this.syncEntities(scene.entities);
    this.syncLights(scene.lights);
    this.syncCameras(scene.cameras);
    this.applyGlow();
  }

  private syncEnvironment(scene: WorldScene): void {
    const env = scene.environment;
    const sun = scene.lights.find((l) => l.type === "directional" && l.visible);
    this.atmosphere.update(
      env,
      sun ? new THREE.Vector3(...sun.position).sub(new THREE.Vector3(...sun.target)) : null,
    );
    this.pipeline.setMood(this.atmosphere.glow, env.preset);
    // Data density is the street-level look; aerial distance haze comes from the skyline's own aerial perspective.
    this.three.fog =
      env.fogDensity > 0 ? new THREE.FogExp2(env.fogColor, env.fogDensity * 0.55) : null;
    this.renderer.toneMappingExposure = env.exposure;
    this.ground.visible = env.showGround;
    const backdrop = env.backdrop ?? "city";
    const sea = backdrop === "coast" ? seaLine(scene) : null;
    // On a coast the ground stops at the shoreline so the sea shows beyond it.
    this.ground.position.z = sea ? sea.z - 2000 : 0;
    this.skyline.layout(contentBounds(scene), backdrop, sea);
    this.skyline.update(
      env.horizonColor,
      this.atmosphere.glow,
      env.showGround && env.preset !== "interior",
    );
    this.ground.material = pbr("dirt", env.groundColor, { normalScale: 1.2 });
  }

  /** Lit windows, shop interiors and lanterns glow according to the time of day. */
  private applyGlow(): void {
    const glow = this.atmosphere.glow;
    this.root.traverse((o) => {
      const factor = o.userData.nightGlow as number | undefined;
      if (!factor) return;
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (m && m.isMeshStandardMaterial) m.emissiveIntensity = glow * factor;
    });
  }

  private entityHash(e: Entity): string {
    return JSON.stringify([e.kind, e.params, e.material]);
  }

  private syncEntities(list: Entity[]): void {
    const seen = new Set<string>();
    const nightish = this.current
      ? ["night", "dusk", "interior"].includes(this.current.environment.preset)
      : false;
    let practicalBudget = MAX_PRACTICAL_LIGHTS;
    for (const e of list) {
      seen.add(e.id);
      const hash = this.entityHash(e);
      let view = this.entities.get(e.id);
      if (!view || view.hash !== hash) {
        if (view) this.disposeEntity(view);
        const built = buildEntity(e, () => this.onAsyncChange());
        built.object.userData.entityId = e.id;
        view = { hash, built, practical: [] };
        this.entities.set(e.id, view);
        this.needsSort = true;
      }
      // Practical lights (lamps) only matter in dark scenes; capped for performance.
      for (const l of view.practical) l.parent?.remove(l);
      view.practical = [];
      if (nightish && e.visible) {
        for (const anchor of view.built.lightAnchors) {
          if (practicalBudget-- <= 0) break;
          const pl = new THREE.PointLight("#ffc77a", 6, 14, 2);
          pl.position.copy(anchor);
          view.built.object.add(pl);
          view.practical.push(pl);
        }
      }
      const o = view.built.object;
      const t = e.transform;
      o.position.set(t.position[0], t.position[1], t.position[2]);
      o.rotation.set(t.rotation[0] * DEG, t.rotation[1] * DEG, t.rotation[2] * DEG);
      o.scale.set(t.scale[0], t.scale[1], t.scale[2]);
      o.visible = e.visible;
      o.name = e.name;
    }
    for (const [id, view] of this.entities) {
      if (!seen.has(id)) {
        this.disposeEntity(view);
        this.entities.delete(id);
      }
    }
    // parenting
    for (const e of list) {
      const view = this.entities.get(e.id)!;
      const parent = e.parentId ? this.entities.get(e.parentId)?.built.object : this.root;
      const target = parent ?? this.root;
      if (view.built.object.parent !== target) target.add(view.built.object);
    }
  }

  private disposeEntity(view: EntityView): void {
    const o = view.built.object;
    // Re-home children of a rebuilt group before removing it.
    for (const child of [...o.children]) if (child.userData.entityId) this.root.add(child);
    o.parent?.remove(o);
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh && !c.userData.entityId) m.geometry.dispose();
    });
  }

  private syncLights(list: LightDef[]): void {
    const seen = new Set<string>();
    for (const def of list) {
      seen.add(def.id);
      const hash = JSON.stringify([def.type, def.castShadow]);
      let view = this.lights.get(def.id);
      if (!view || view.hash !== hash) {
        if (view) {
          this.three.remove(view.light);
          this.helpers.remove(view.helper);
        }
        const light = this.createLight(def);
        const helper = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.35),
          new THREE.MeshBasicMaterial({ color: "#ffd34d", wireframe: true }),
        );
        helper.userData.lightId = def.id;
        this.three.add(light);
        if ((light as THREE.DirectionalLight).target)
          this.three.add((light as THREE.DirectionalLight).target);
        this.helpers.add(helper);
        view = { hash, light, helper };
        this.lights.set(def.id, view);
      }
      this.updateLight(view, def);
    }
    for (const [id, view] of this.lights) {
      if (!seen.has(id)) {
        this.three.remove(view.light);
        this.helpers.remove(view.helper);
        this.lights.delete(id);
      }
    }
  }

  private createLight(def: LightDef): THREE.Light {
    switch (def.type) {
      case "directional": {
        const l = new THREE.DirectionalLight();
        l.castShadow = def.castShadow;
        const size =
          this.pipeline.quality === "cinema"
            ? 4096
            : this.pipeline.quality === "high"
              ? 2048
              : 1024;
        l.shadow.mapSize.set(size, size);
        const c = l.shadow.camera;
        c.left = -70;
        c.right = 70;
        c.top = 70;
        c.bottom = -70;
        c.near = 1;
        c.far = 300;
        l.shadow.bias = -0.0005;
        l.shadow.normalBias = 0.03;
        return l;
      }
      case "point": {
        const l = new THREE.PointLight();
        l.castShadow = def.castShadow;
        l.shadow.mapSize.set(512, 512);
        l.shadow.bias = -0.002;
        return l;
      }
      case "spot": {
        const l = new THREE.SpotLight();
        l.castShadow = def.castShadow;
        l.penumbra = 0.5;
        return l;
      }
      case "hemisphere":
        return new THREE.HemisphereLight();
      case "ambient":
      default:
        return new THREE.AmbientLight();
    }
  }

  private updateLight(view: LightView, def: LightDef): void {
    const l = view.light;
    l.color.set(def.color);
    l.intensity = def.intensity;
    l.visible = def.visible;
    l.position.set(...def.position);
    view.helper.position.set(...def.position);
    view.helper.visible = this.showHelpers && def.type !== "ambient";
    if (l instanceof THREE.HemisphereLight) l.groundColor.set(def.groundColor);
    if (l instanceof THREE.PointLight || l instanceof THREE.SpotLight) {
      l.distance = def.distance;
      l.decay = 2;
    }
    if (l instanceof THREE.SpotLight) l.angle = def.angle * DEG;
    if (l instanceof THREE.DirectionalLight || l instanceof THREE.SpotLight) {
      l.target.position.set(...def.target);
      l.target.updateMatrixWorld();
    }
  }

  private syncCameras(list: CameraDef[]): void {
    const seen = new Set<string>();
    for (const def of list) {
      seen.add(def.id);
      let cam = this.sceneCameras.get(def.id);
      if (!cam) {
        cam = new THREE.PerspectiveCamera(def.fov, this.editorCamera.aspect, def.near, def.far);
        this.sceneCameras.set(def.id, cam);
      }
      this.applyCamera(cam, def);
      let gizmo = this.cameraGizmos.get(def.id);
      if (!gizmo) {
        gizmo = this.makeCameraGizmo(def.id);
        this.cameraGizmos.set(def.id, gizmo);
        this.helpers.add(gizmo);
      }
      gizmo.position.copy(cam.position);
      gizmo.quaternion.copy(cam.quaternion);
      const active = this.current?.activeCameraId === def.id;
      ((gizmo.children[0] as THREE.LineSegments).material as THREE.LineBasicMaterial).color.set(
        active ? "#ff5a3c" : "#9fd3ff",
      );
    }
    for (const [id, gizmo] of this.cameraGizmos) {
      if (!seen.has(id)) {
        this.helpers.remove(gizmo);
        this.cameraGizmos.delete(id);
        this.sceneCameras.delete(id);
      }
    }
  }

  private makeCameraGizmo(id: string): THREE.Object3D {
    const g = new THREE.Group();
    const pts = [
      [0, 0, 0],
      [-0.6, 0.4, -1],
      [0, 0, 0],
      [0.6, 0.4, -1],
      [0, 0, 0],
      [-0.6, -0.4, -1],
      [0, 0, 0],
      [0.6, -0.4, -1],
      [-0.6, 0.4, -1],
      [0.6, 0.4, -1],
      [0.6, 0.4, -1],
      [0.6, -0.4, -1],
      [0.6, -0.4, -1],
      [-0.6, -0.4, -1],
      [-0.6, -0.4, -1],
      [-0.6, 0.4, -1],
      [-0.25, 0.5, -1],
      [0, 0.75, -1],
      [0, 0.75, -1],
      [0.25, 0.5, -1],
    ].flat();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: "#9fd3ff" })));
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.4, 0.6),
      new THREE.MeshBasicMaterial({ color: "#2b4a66", wireframe: true }),
    );
    body.position.z = 0.3;
    g.add(body);
    g.traverse((c) => (c.userData.cameraId = id));
    return g;
  }

  private applyCamera(
    cam: THREE.PerspectiveCamera,
    def: Pick<CameraDef, "position" | "target" | "fov"> & Partial<CameraDef>,
  ): void {
    cam.position.set(...def.position);
    cam.lookAt(new THREE.Vector3(...def.target));
    if (def.roll) cam.rotateZ(def.roll * DEG);
    cam.fov = def.fov;
    cam.userData.lens = {
      focusDistance: def.focusDistance,
      fStop: def.fStop,
      aspect: def.aspect,
      shake: def.shake,
    };
    if (def.near !== undefined) cam.near = def.near;
    if (def.far !== undefined) cam.far = def.far;
    cam.updateProjectionMatrix();
  }

  /* ------------------------------ playback ------------------------------ */

  /** Temporary pose from a timeline (does not touch the data). */
  applyPose(pose: EvaluatedPose): void {
    if (!this.current) return;
    for (const def of this.current.cameras) {
      const p = pose.cameras.get(def.id);
      const cam = this.sceneCameras.get(def.id);
      if (cam) this.applyCamera(cam, { ...def, ...p });
      const gizmo = this.cameraGizmos.get(def.id);
      if (gizmo && cam) {
        gizmo.position.copy(cam.position);
        gizmo.quaternion.copy(cam.quaternion);
      }
    }
    for (const e of this.current.entities) {
      const p = pose.entities.get(e.id);
      const o = this.entities.get(e.id)?.built.object;
      if (!o) continue;
      const t = { ...e.transform, ...p };
      o.position.set(...t.position);
      o.rotation.set(t.rotation[0] * DEG, t.rotation[1] * DEG, t.rotation[2] * DEG);
      o.scale.set(...t.scale);
    }
    for (const def of this.current.lights) {
      const p = pose.lights.get(def.id);
      const view = this.lights.get(def.id);
      if (view) this.updateLight(view, { ...def, ...p });
    }
  }

  /** Restores the stored (un-animated) pose. */
  clearPose(): void {
    if (this.current) this.sync(this.current);
  }

  setViewCamera(cameraId: string | null): void {
    this.viewCameraId = cameraId;
  }

  get viewingCameraId(): string | null {
    return this.viewCameraId;
  }

  activeThreeCamera(): THREE.PerspectiveCamera {
    return (this.viewCameraId && this.sceneCameras.get(this.viewCameraId)) || this.editorCamera;
  }

  sceneCamera(id: string): THREE.PerspectiveCamera | undefined {
    return this.sceneCameras.get(id);
  }

  objectFor(entityId: string): THREE.Object3D | undefined {
    return this.entities.get(entityId)?.built.object;
  }

  lightHelper(lightId: string): THREE.Object3D | undefined {
    return this.lights.get(lightId)?.helper;
  }

  cameraGizmo(cameraId: string): THREE.Object3D | undefined {
    return this.cameraGizmos.get(cameraId);
  }

  /* ------------------------------- picking ------------------------------- */

  pick(ndc: THREE.Vector2): PickResult | null {
    this.raycaster.setFromCamera(ndc, this.activeThreeCamera());
    const targets: THREE.Object3D[] = [this.root];
    if (this.showHelpers && !this.viewCameraId) targets.push(this.helpers);
    const hits = this.raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      let o: THREE.Object3D | null = hit.object;
      if (!o.visible) continue;
      while (o) {
        if (o.userData.cameraId)
          return { type: "camera", id: o.userData.cameraId as string, point: hit.point };
        if (o.userData.lightId)
          return { type: "light", id: o.userData.lightId as string, point: hit.point };
        if (o.userData.entityId)
          return { type: "entity", id: o.userData.entityId as string, point: hit.point };
        o = o.parent;
      }
    }
    return null;
  }

  /** First surface under the cursor with its world normal and owning entity (for drops). */
  surfaceAt(ndc: THREE.Vector2): SurfaceHit | null {
    this.raycaster.setFromCamera(ndc, this.activeThreeCamera());
    const hit = this.raycaster
      .intersectObjects([this.root], true)
      .find((h) => h.object.visible && !h.object.userData.isCeiling);
    if (hit) {
      const normal = hit.face
        ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
        : new THREE.Vector3(0, 1, 0);
      if (normal.dot(this.raycaster.ray.direction) > 0) normal.negate(); // double-sided faces
      let entityId: string | null = null;
      for (let o: THREE.Object3D | null = hit.object; o && !entityId; o = o.parent)
        if (o.userData.entityId) entityId = o.userData.entityId as string;
      return {
        point: hit.point.clone(),
        normal,
        entityId,
        ray: this.raycaster.ray.direction.clone(),
      };
    }
    const out = new THREE.Vector3();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    if (!this.raycaster.ray.intersectPlane(plane, out)) return null;
    return {
      point: out,
      normal: new THREE.Vector3(0, 1, 0),
      entityId: null,
      ray: this.raycaster.ray.direction.clone(),
    };
  }

  /** Point on the ground plane (y = 0) or on the first surface under the cursor. */
  groundPoint(ndc: THREE.Vector2): THREE.Vector3 | null {
    this.raycaster.setFromCamera(ndc, this.activeThreeCamera());
    const hits = this.raycaster
      .intersectObjects([this.root], true)
      .filter((h) => h.object.visible && !h.object.userData.isCeiling);
    const surface = hits.find((h) => h.face && h.face.normal.y > 0.5);
    if (surface) return surface.point;
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const out = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(plane, out);
  }

  /* ------------------------------- render ------------------------------- */

  render(): void {
    const camera = this.activeThreeCamera();
    this.helpers.visible = this.showHelpers && !this.viewCameraId;
    for (const view of this.lights.values()) view.helper.visible = this.showHelpers;
    // Hide ceilings in the free editor camera so interiors stay readable from above.
    const editorView = camera === this.editorCamera;
    // Cylindrical billboards: characters always face the camera around Y.
    const camPos = camera.getWorldPosition(new THREE.Vector3());
    for (const view of this.entities.values()) {
      view.built.object.traverse((o) => {
        if (o.userData.isCeiling)
          o.visible = !editorView || camPos.y < o.getWorldPosition(new THREE.Vector3()).y;
      });
      const bb = view.built.billboard;
      if (bb && bb.parent) {
        const pos = bb.parent.getWorldPosition(new THREE.Vector3());
        const angle = Math.atan2(camPos.x - pos.x, camPos.z - pos.z);
        const parentQuat = bb.parent.getWorldQuaternion(new THREE.Quaternion());
        const target = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
        bb.quaternion.copy(parentQuat.invert().multiply(target));
      }
    }
    if (this.needsSort) this.needsSort = false;
    const lens = (camera !== this.editorCamera ? camera.userData.lens : undefined) as
      | (LensState & { shake?: number })
      | undefined;
    this.pipeline.setLens(lens ?? {});
    // Handheld shake: deterministic (film time), applied only for this frame.
    const shake = lens?.shake ?? 0;
    const saved = shake > 0 ? { p: camera.position.clone(), q: camera.quaternion.clone() } : null;
    if (saved) {
      const t = this.pipeline.filmTime;
      const n = (a: number, b: number, c: number) =>
        Math.sin(t * a + 1.3) * 0.5 + Math.sin(t * b + 4.1) * 0.3 + Math.sin(t * c + 2.7) * 0.2;
      const amp = shake * DEG;
      camera.rotateY(n(1.7, 3.9, 7.3) * amp * 0.9);
      camera.rotateX(n(2.3, 4.7, 9.1) * amp * 0.7);
      camera.rotateZ(n(1.1, 2.9, 5.3) * amp * 0.5);
      camera.position.y += n(5.2, 9.8, 13.1) * shake * 0.012;
      camera.updateMatrixWorld();
    }
    this.pipeline.render(camera);
    if (saved) {
      camera.position.copy(saved.p);
      camera.quaternion.copy(saved.q);
      camera.updateMatrixWorld();
    }
  }

  dispose(): void {
    this.pipeline.dispose();
    this.atmosphere.dispose();
    this.renderer.dispose();
  }
}
