import { Texture } from "pixi.js";
import type { AssetCategory, AssetItem } from "../core/types";
import { BUILTIN_ASSETS } from "./ProceduralAssets";

const ALLOWED_IMAGE_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

/**
 * Manages the categorized asset library, lazy GPU texture caching, and PNG/JPG/WebP imports.
 */
export class AssetManager {
  private assets = new Map<string, AssetItem>();
  private textureCache = new Map<string, Texture>();

  constructor(initialAssets?: AssetItem[]) {
    this.resetToDefaults(initialAssets);
  }

  resetToDefaults(extraAssets?: AssetItem[]): void {
    this.assets.clear();
    for (const item of BUILTIN_ASSETS) {
      this.assets.set(item.id, structuredClone(item));
    }
    if (extraAssets) {
      for (const item of extraAssets) {
        this.assets.set(item.id, structuredClone(item));
      }
    }
  }

  getAll(): AssetItem[] {
    return Array.from(this.assets.values());
  }

  getByCategory(category: AssetCategory): AssetItem[] {
    return this.getAll().filter((a) => a.category === category);
  }

  getById(id: string): AssetItem | undefined {
    return this.assets.get(id);
  }

  registerAsset(asset: AssetItem): void {
    this.assets.set(asset.id, asset);
  }

  /**
   * Imports an image file (PNG, JPG, WebP with alpha) into the asset library as an embedded DataURL.
   */
  async importImageFile(file: File, category: AssetCategory = "imported"): Promise<AssetItem> {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      throw new Error(`Formato no soportado (${file.type || file.name}). Usa PNG, JPG o WebP.`);
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("No se pudo leer el archivo de imagen."));
      reader.readAsDataURL(file);
    });

    const dims = await this.measureImageDataUrl(dataUrl);
    const cleanName = file.name.replace(/\.[^.]+$/, "");
    const id = `asset_img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const asset: AssetItem = {
      id,
      name: cleanName,
      category,
      source: "image",
      mimeType: file.type as AssetItem["mimeType"],
      dataUrl,
      width: dims.width,
      height: dims.height,
      defaultType: "sprite",
      tags: ["importado", category],
    };

    this.assets.set(id, asset);
    return asset;
  }

  private measureImageDataUrl(dataUrl: string): Promise<{ width: number; height: number }> {
    return new Promise((resolve) => {
      if (typeof Image === "undefined") {
        resolve({ width: 256, height: 256 });
        return;
      }
      const img = new Image();
      img.onload = () =>
        resolve({ width: img.naturalWidth || 256, height: img.naturalHeight || 256 });
      img.onerror = () => resolve({ width: 256, height: 256 });
      img.src = dataUrl;
    });
  }

  /**
   * Lazy-loads and caches PixiJS textures on demand.
   */
  getOrLoadTexture(assetId: string): Texture | null {
    const cached = this.textureCache.get(assetId);
    if (cached) return cached;

    const item = this.assets.get(assetId);
    if (!item || !item.dataUrl) return null;

    const img = new Image();
    img.src = item.dataUrl;
    const texture = Texture.from(img);
    this.textureCache.set(assetId, texture);
    return texture;
  }

  getTextureCount(): number {
    return this.textureCache.size;
  }

  clearUnusedTextures(activeAssetIds: Set<string>): number {
    let freed = 0;
    for (const [id, tex] of this.textureCache.entries()) {
      if (!activeAssetIds.has(id)) {
        tex.destroy(true);
        this.textureCache.delete(id);
        freed++;
      }
    }
    return freed;
  }

  exportCustomAssets(): AssetItem[] {
    const builtinIds = new Set(BUILTIN_ASSETS.map((b) => b.id));
    return this.getAll().filter((a) => !builtinIds.has(a.id));
  }

  disposeAll(): void {
    for (const tex of this.textureCache.values()) {
      tex.destroy(true);
    }
    this.textureCache.clear();
  }
}
