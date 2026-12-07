import { BlurFilter, Container } from "pixi.js";
import type { LayerCategory, LayerData } from "../core/types";

export interface LayerRuntime {
  data: LayerData;
  container: Container;
  blurFilter: BlurFilter | null;
  dirtyCache: boolean;
}

export const DEFAULT_LAYER_PRESETS: Array<{
  name: string;
  category: LayerCategory;
  z: number;
  parallaxSpeed: number;
  renderOrder: number;
}> = [
  { name: "Cielo y Fondo", category: "sky", z: 1000, parallaxSpeed: 0.04, renderOrder: 0 },
  {
    name: "Montañas / Edificios Lejanos",
    category: "far",
    z: 680,
    parallaxSpeed: 0.22,
    renderOrder: 1,
  },
  { name: "Calles y Terreno", category: "street", z: 260, parallaxSpeed: 0.85, renderOrder: 2 },
  {
    name: "Arquitectura Plano Medio",
    category: "midground",
    z: 240,
    parallaxSpeed: 0.58,
    renderOrder: 3,
  },
  { name: "Elementos Animados", category: "animated", z: 150, parallaxSpeed: 0.92, renderOrder: 4 },
  {
    name: "Objetos Primer Plano",
    category: "foreground",
    z: 55,
    parallaxSpeed: 1.28,
    renderOrder: 5,
  },
  { name: "Iluminación", category: "lighting", z: 40, parallaxSpeed: 1.0, renderOrder: 6 },
  {
    name: "Efectos Atmosféricos",
    category: "atmosphere",
    z: 20,
    parallaxSpeed: 1.0,
    renderOrder: 7,
  },
];

export function createDefaultLayers(): LayerData[] {
  return DEFAULT_LAYER_PRESETS.map((preset, index) => ({
    id: `layer_${preset.category}_${index + 1}`,
    name: preset.name,
    category: preset.category,
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    z: preset.z,
    opacity: 1,
    parallaxSpeed: preset.parallaxSpeed,
    rotation: 0,
    blur: 0,
    visible: true,
    locked: false,
    renderOrder: preset.renderOrder,
    cacheAsStatic: preset.category === "sky" || preset.category === "far",
  }));
}

/**
 * Manages hierarchical 2.5D composition layers, Z-sorting, static texture caching, and optional per-layer blur.
 */
export class LayerSystem {
  private rootContainer: Container;
  private runtimes = new Map<string, LayerRuntime>();

  constructor(rootContainer: Container) {
    this.rootContainer = rootContainer;
    this.rootContainer.sortableChildren = true;
  }

  syncLayers(layers: LayerData[], allowBlur: boolean, autoCacheStatic: boolean): void {
    const incomingIds = new Set(layers.map((l) => l.id));

    // Remove deleted layers
    for (const [id, rt] of this.runtimes.entries()) {
      if (!incomingIds.has(id)) {
        this.rootContainer.removeChild(rt.container);
        rt.container.destroy({ children: true });
        this.runtimes.delete(id);
      }
    }

    // Create or update layers
    for (const layerData of layers) {
      let rt = this.runtimes.get(layerData.id);
      if (!rt) {
        const container = new Container();
        container.label = layerData.name;
        container.sortableChildren = true;
        rt = {
          data: layerData,
          container,
          blurFilter: null,
          dirtyCache: true,
        };
        this.runtimes.set(layerData.id, rt);
        this.rootContainer.addChild(container);
      } else {
        rt.data = layerData;
        rt.container.label = layerData.name;
      }

      rt.container.visible = layerData.visible;
      rt.container.alpha = Math.max(0, Math.min(1, layerData.opacity));
      rt.container.zIndex = layerData.renderOrder * 1000 - layerData.z * 0.01;

      const shouldCache =
        autoCacheStatic && layerData.cacheAsStatic && layerData.category !== "animated";
      if (rt.container.isCachedAsTexture !== shouldCache) {
        try {
          rt.container.cacheAsTexture(shouldCache);
        } catch {
          // Ignore if container is empty or not yet bound
        }
      }

      this.applyBlur(rt, allowBlur ? layerData.blur : 0);
    }

    this.rootContainer.sortChildren();
  }

  applyBlur(rt: LayerRuntime, blurAmount: number): void {
    if (blurAmount > 0.1) {
      if (!rt.blurFilter) {
        rt.blurFilter = new BlurFilter({ strength: blurAmount, quality: 2 });
        rt.container.filters = [rt.blurFilter];
      } else {
        rt.blurFilter.strength = blurAmount;
      }
    } else if (rt.blurFilter) {
      rt.container.filters = [];
      rt.blurFilter.destroy();
      rt.blurFilter = null;
    }
  }

  getLayerContainer(layerId: string): Container | undefined {
    return this.runtimes.get(layerId)?.container;
  }

  getRuntime(layerId: string): LayerRuntime | undefined {
    return this.runtimes.get(layerId);
  }

  getAllRuntimes(): LayerRuntime[] {
    return Array.from(this.runtimes.values()).sort(
      (a, b) => a.data.renderOrder - b.data.renderOrder,
    );
  }

  markLayerDirty(layerId: string): void {
    const rt = this.runtimes.get(layerId);
    if (rt) {
      rt.dirtyCache = true;
      if (rt.container.isCachedAsTexture) {
        rt.container.updateCacheTexture();
      }
    }
  }

  /**
   * Ensures child display objects within a layer are sorted by Z-depth for accurate occlusion.
   */
  sortLayerChildren(layerId: string): void {
    const rt = this.runtimes.get(layerId);
    if (rt) {
      rt.container.sortChildren();
    }
  }

  clear(): void {
    for (const rt of this.runtimes.values()) {
      this.rootContainer.removeChild(rt.container);
      rt.container.destroy({ children: true });
    }
    this.runtimes.clear();
  }
}
