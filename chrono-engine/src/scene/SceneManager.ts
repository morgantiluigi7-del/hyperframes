import type {
  AssetItem,
  LayerCategory,
  LayerData,
  SceneData,
  SceneObjectData,
} from "../core/types";
import { createObject, nextId } from "./ScenarioBuilder";

/**
 * Manages scenes, object CRUD, grouping, duplication, copy/paste clipboard, and asset replacement.
 */
export class SceneManager {
  private scenes: SceneData[] = [];
  private activeSceneId: string;
  private clipboardObject: SceneObjectData | null = null;

  constructor(initialScenes: SceneData[], activeSceneId?: string) {
    this.scenes = initialScenes;
    this.activeSceneId = activeSceneId ?? initialScenes[0]?.id ?? "";
  }

  getScenes(): SceneData[] {
    return this.scenes;
  }

  getActiveScene(): SceneData {
    const found = this.scenes.find((s) => s.id === this.activeSceneId);
    if (found) return found;
    if (this.scenes.length > 0) {
      this.activeSceneId = this.scenes[0].id;
      return this.scenes[0];
    }
    throw new Error("No hay escenas disponibles en el proyecto.");
  }

  setActiveScene(sceneId: string): SceneData {
    const found = this.scenes.find((s) => s.id === sceneId);
    if (!found) {
      throw new Error(`Escena no encontrada: ${sceneId}`);
    }
    this.activeSceneId = sceneId;
    return found;
  }

  addScene(scene: SceneData, makeActive = true): SceneData {
    this.scenes.push(scene);
    if (makeActive) {
      this.activeSceneId = scene.id;
    }
    return scene;
  }

  replaceActiveSceneData(sceneData: SceneData): void {
    const idx = this.scenes.findIndex((s) => s.id === this.activeSceneId);
    if (idx >= 0) {
      this.scenes[idx] = sceneData;
      this.activeSceneId = sceneData.id;
    } else {
      this.scenes.push(sceneData);
      this.activeSceneId = sceneData.id;
    }
  }

  duplicateActiveScene(): SceneData {
    const src = this.getActiveScene();
    const copy = structuredClone(src);
    copy.id = nextId("scene");
    copy.name = `${src.name} (Copia)`;
    this.scenes.push(copy);
    this.activeSceneId = copy.id;
    return copy;
  }

  deleteScene(sceneId: string): void {
    if (this.scenes.length <= 1) return;
    this.scenes = this.scenes.filter((s) => s.id !== sceneId);
    if (this.activeSceneId === sceneId) {
      this.activeSceneId = this.scenes[0].id;
    }
  }

  addLayer(name: string, category: LayerCategory, z = 250, parallaxSpeed = 0.7): LayerData {
    const scene = this.getActiveScene();
    const layer: LayerData = {
      id: nextId("layer"),
      name,
      category,
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      z,
      opacity: 1,
      parallaxSpeed,
      rotation: 0,
      blur: 0,
      visible: true,
      locked: false,
      renderOrder: scene.layers.length,
      cacheAsStatic: false,
    };
    scene.layers.push(layer);
    return layer;
  }

  addObjectFromAsset(asset: AssetItem, layerId?: string, x = 0, y = 260): SceneObjectData {
    const scene = this.getActiveScene();
    const targetLayerId =
      layerId ?? scene.layers.find((l) => l.category === "midground")?.id ?? scene.layers[0].id;

    const obj = createObject({
      name: asset.name,
      layerId: targetLayerId,
      type: asset.defaultType,
      assetId: asset.id,
      x,
      y,
      z: 100,
      procedural: asset.procedural ? structuredClone(asset.procedural) : undefined,
      tags: [...asset.tags],
    });
    scene.objects.push(obj);
    return obj;
  }

  duplicateObject(objectId: string): SceneObjectData | null {
    const scene = this.getActiveScene();
    const src = scene.objects.find((o) => o.id === objectId);
    if (!src) return null;
    const copy = structuredClone(src);
    copy.id = nextId("obj");
    copy.name = `${src.name} (Copia)`;
    copy.x += 40;
    copy.y += 20;
    scene.objects.push(copy);
    return copy;
  }

  copyObject(objectId: string): boolean {
    const scene = this.getActiveScene();
    const src = scene.objects.find((o) => o.id === objectId);
    if (!src) return false;
    this.clipboardObject = structuredClone(src);
    return true;
  }

  pasteObject(): SceneObjectData | null {
    if (!this.clipboardObject) return null;
    const scene = this.getActiveScene();
    const pasted = structuredClone(this.clipboardObject);
    pasted.id = nextId("obj");
    pasted.name = `${pasted.name} (Pegado)`;
    pasted.x += 45;
    pasted.y += 25;
    scene.objects.push(pasted);
    return pasted;
  }

  groupObjects(objectIds: string[], groupName = "Grupo 2.5D"): SceneObjectData | null {
    const scene = this.getActiveScene();
    const targets = scene.objects.filter((o) => objectIds.includes(o.id));
    if (targets.length === 0) return null;

    const avgX = targets.reduce((acc, o) => acc + o.x, 0) / targets.length;
    const avgY = targets.reduce((acc, o) => acc + o.y, 0) / targets.length;
    const group = createObject({
      name: groupName,
      layerId: targets[0].layerId,
      type: "group",
      x: avgX,
      y: avgY,
      z: targets[0].z,
      castShadow: false,
    });
    scene.objects.push(group);

    for (const child of targets) {
      child.parentId = group.id;
      child.x -= avgX;
      child.y -= avgY;
    }
    return group;
  }

  replaceObjectAsset(objectId: string, newAsset: AssetItem): boolean {
    const scene = this.getActiveScene();
    const obj = scene.objects.find((o) => o.id === objectId);
    if (!obj) return false;
    obj.assetId = newAsset.id;
    obj.type = newAsset.defaultType;
    obj.procedural = newAsset.procedural ? structuredClone(newAsset.procedural) : undefined;
    return true;
  }

  deleteObject(objectId: string): boolean {
    const scene = this.getActiveScene();
    const before = scene.objects.length;
    scene.objects = scene.objects.filter((o) => o.id !== objectId && o.parentId !== objectId);
    scene.tracks = scene.tracks.filter(
      (t) => !(t.targetType === "object" && t.targetId === objectId),
    );
    return scene.objects.length !== before;
  }
}
