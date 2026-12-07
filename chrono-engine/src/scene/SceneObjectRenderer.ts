import { BlurFilter, Container, Graphics, Sprite } from "pixi.js";
import type { AssetManager } from "../assets/AssetManager";
import type { QualitySettings } from "../core/QualityProfile";
import type { LightingConfig, ProceduralStyle, SceneObjectData } from "../core/types";

function hexNum(hex: string | undefined, fallback = 0xffffff): number {
  if (!hex) return fallback;
  const parsed = parseInt(hex.replace("#", ""), 16);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export interface RenderedObjectNode {
  data: SceneObjectData;
  wrapper: Container;
  shadowGfx: Graphics;
  visualContainer: Container;
  blurFilter: BlurFilter | null;
  signature: string;
}

/**
 * Renders 2.5D scene objects (both imported PNG/JPG/WebP sprites and extruded 2.5D procedural maquette pieces)
 * with simulated projected shadows, Z-sorting, and per-object idle micro-animation.
 */
export class SceneObjectRenderer {
  private nodes = new Map<string, RenderedObjectNode>();
  private assetManager: AssetManager;

  constructor(assetManager: AssetManager) {
    this.assetManager = assetManager;
  }

  getNode(id: string): RenderedObjectNode | undefined {
    return this.nodes.get(id);
  }

  getAllNodes(): RenderedObjectNode[] {
    return Array.from(this.nodes.values());
  }

  syncObjects(
    objects: SceneObjectData[],
    getLayerContainer: (layerId: string) => Container | undefined,
    lighting: LightingConfig,
    quality: QualitySettings,
    elapsedTime: number,
  ): { visibleCount: number } {
    const incomingIds = new Set(objects.map((o) => o.id));
    let visibleCount = 0;

    // Remove deleted nodes
    for (const [id, node] of this.nodes.entries()) {
      if (!incomingIds.has(id)) {
        node.wrapper.parent?.removeChild(node.wrapper);
        node.wrapper.destroy({ children: true });
        this.nodes.delete(id);
      }
    }

    // Build map for quick parent lookup
    const byId = new Map(objects.map((o) => [o.id, o]));

    for (const obj of objects) {
      let node = this.nodes.get(obj.id);
      const signature = JSON.stringify({
        type: obj.type,
        assetId: obj.assetId,
        procedural: obj.procedural,
      });

      if (!node) {
        const wrapper = new Container();
        wrapper.label = obj.name;
        wrapper.sortableChildren = true;

        const shadowGfx = new Graphics();
        shadowGfx.zIndex = -1;
        const visualContainer = new Container();
        visualContainer.zIndex = 1;

        wrapper.addChild(shadowGfx, visualContainer);
        node = {
          data: obj,
          wrapper,
          shadowGfx,
          visualContainer,
          blurFilter: null,
          signature: "",
        };
        this.nodes.set(obj.id, node);
      }

      node.data = obj;
      node.wrapper.label = obj.name;

      // Determine parent container: either parent object's wrapper or target layer container
      let targetParent: Container | undefined;
      if (obj.parentId && byId.has(obj.parentId)) {
        targetParent = this.nodes.get(obj.parentId)?.wrapper;
      }
      if (!targetParent) {
        targetParent = getLayerContainer(obj.layerId);
      }
      if (targetParent && node.wrapper.parent !== targetParent) {
        targetParent.addChild(node.wrapper);
      }

      if (node.signature !== signature) {
        node.signature = signature;
        this.rebuildVisual(node);
      }

      // Idle motion offset
      let offsetX = 0;
      let offsetY = 0;
      let rotOffset = 0;
      if (obj.idleMotion && obj.idleMotion.type !== "none") {
        const t = elapsedTime * obj.idleMotion.speed + obj.idleMotion.phase;
        if (obj.idleMotion.type === "sway") {
          rotOffset = Math.sin(t) * 0.03 * obj.idleMotion.amplitude;
        } else if (obj.idleMotion.type === "bob") {
          offsetY = Math.sin(t) * 6 * obj.idleMotion.amplitude;
        } else if (obj.idleMotion.type === "drift") {
          offsetX = Math.sin(t * 0.6) * 14 * obj.idleMotion.amplitude;
        }
      }

      node.wrapper.visible = obj.visible;
      if (obj.visible) visibleCount++;

      node.wrapper.position.set(obj.x + offsetX, obj.y + offsetY);
      node.wrapper.scale.set(obj.scaleX, obj.scaleY);
      node.wrapper.rotation = obj.rotation + rotOffset;
      node.wrapper.alpha = Math.max(0, Math.min(1, obj.opacity));
      // Lower z = closer to camera = rendered on top
      node.wrapper.zIndex = -obj.z;

      node.visualContainer.tint = hexNum(obj.tint, 0xffffff);

      // Optional per-object blur
      if (quality.allowBlur && obj.blur > 0.1) {
        if (!node.blurFilter) {
          node.blurFilter = new BlurFilter({ strength: obj.blur, quality: 1 });
          node.visualContainer.filters = [node.blurFilter];
        } else {
          node.blurFilter.strength = obj.blur;
        }
      } else if (node.blurFilter) {
        node.visualContainer.filters = [];
        node.blurFilter.destroy();
        node.blurFilter = null;
      }

      // Update projected shadow
      this.updateShadow(node, lighting, quality);
    }

    return { visibleCount };
  }

  private updateShadow(
    node: RenderedObjectNode,
    lighting: LightingConfig,
    quality: QualitySettings,
  ): void {
    const g = node.shadowGfx;
    g.clear();
    const obj = node.data;
    if (
      !lighting.shadowsEnabled ||
      quality.shadowQuality === "off" ||
      !obj.castShadow ||
      obj.type === "ground_plane" ||
      obj.type === "group"
    ) {
      return;
    }

    const w = obj.procedural?.width ?? 160;
    const h = obj.procedural?.height ?? 180;
    const angleRad = ((lighting.shadowGlobalAngle - 90) * Math.PI) / 180;
    const skewX = Math.cos(angleRad) * 90 + obj.shadowSkew * 40;
    const alpha = Math.max(0, Math.min(0.85, lighting.shadowGlobalOpacity * obj.shadowOpacity));
    const color = hexNum(lighting.shadowColor, 0x12101a);

    g.ellipse(skewX * 0.45, 8, w * 0.52, Math.max(14, h * 0.14 * obj.shadowScaleY));
    g.fill({ color, alpha });
  }

  private rebuildVisual(node: RenderedObjectNode): void {
    const c = node.visualContainer;
    c.removeChildren().forEach((ch) => ch.destroy({ children: true }));
    const obj = node.data;

    if (obj.type === "group") {
      return;
    }

    // 1. Sprite backed by imported PNG/JPG/WebP
    if (obj.type === "sprite" && obj.assetId) {
      const tex = this.assetManager.getOrLoadTexture(obj.assetId);
      if (tex) {
        const sprite = new Sprite(tex);
        sprite.anchor.set(obj.anchorX, obj.anchorY);
        c.addChild(sprite);
        return;
      }
    }

    // 2. Procedural 2.5D maquette geometry
    const style: ProceduralStyle = obj.procedural ?? {
      primaryColor: "#b59d82",
      secondaryColor: "#756452",
      accentColor: "#36302a",
      width: 220,
      height: 300,
      depth: 50,
      floors: 3,
      columns: 3,
    };

    const g = new Graphics();
    switch (obj.type) {
      case "building_facade":
        this.drawBuildingFacade(g, style);
        break;
      case "iso_block":
        this.drawIsoBlock(g, style);
        break;
      case "ground_plane":
        this.drawGroundPlane(g, style);
        break;
      case "street_lamp":
        this.drawStreetLamp(g, style);
        break;
      case "tree":
        this.drawTree(g, style);
        break;
      case "archway":
        this.drawArchway(g, style);
        break;
      case "silhouette":
        this.drawSilhouette(g, style);
        break;
      case "prop":
      default:
        this.drawProp(g, style);
        break;
    }
    c.addChild(g);
  }

  private drawBuildingFacade(g: Graphics, s: ProceduralStyle): void {
    const w = s.width;
    const h = s.height;
    const d = s.depth ?? 60;
    const primary = hexNum(s.primaryColor, 0xc9a982);
    const secondary = hexNum(s.secondaryColor, 0x8f7456);
    const accent = hexNum(s.accentColor, 0x3b322b);
    const winColor = hexNum(s.windowColor, 0xffd185);
    const roof = hexNum(s.roofColor, 0x4b3832);

    // Anchor bottom-center: x in [-w/2, w/2], y in [-h, 0]
    const x0 = -w / 2;
    const y0 = -h;

    // 2.5D extruded side wall (depth maquette effect)
    g.poly([w / 2, y0, w / 2 + d, y0 + d * 0.35, w / 2 + d, d * 0.2, w / 2, 0]);
    g.fill({ color: secondary });

    // Front main facade
    g.rect(x0, y0, w, h);
    g.fill({ color: primary });

    // Roof / cornice
    g.poly([x0 - 8, y0, w / 2 + 8, y0, w / 2 - 14, y0 - 34, x0 + 14, y0 - 34]);
    g.fill({ color: roof });
    g.poly([
      w / 2 + 8,
      y0,
      w / 2 + d + 6,
      y0 + d * 0.35,
      w / 2 + d - 12,
      y0 + d * 0.35 - 26,
      w / 2 - 14,
      y0 - 34,
    ]);
    g.fill({ color: accent, alpha: 0.85 });

    // Ground floor stone plinth + shop arches
    const groundH = Math.min(95, h * 0.25);
    g.rect(x0, -groundH, w, groundH);
    g.fill({ color: secondary, alpha: 0.85 });

    const cols = Math.max(2, s.columns ?? 4);
    const floors = Math.max(1, s.floors ?? 3);
    const colW = w / cols;

    for (let c = 0; c < cols; c++) {
      const cx = x0 + c * colW + colW * 0.5;
      g.roundRect(cx - colW * 0.28, -groundH + 18, colW * 0.56, groundH - 18, 12);
      g.fill({ color: accent });
    }

    // Upper floor windows + iron balconies
    const upperTop = y0 + 24;
    const upperH = h - groundH - 36;
    const floorH = upperH / floors;

    for (let f = 0; f < floors; f++) {
      const fy = upperTop + f * floorH;
      // Horizontal molding band
      g.rect(x0, fy - 4, w, 4);
      g.fill({ color: secondary });

      for (let c = 0; c < cols; c++) {
        const wx = x0 + c * colW + colW * 0.26;
        const ww = colW * 0.48;
        const wh = floorH * 0.58;
        const wy = fy + floorH * 0.16;

        // Window recess
        g.rect(wx - 3, wy - 3, ww + 6, wh + 6);
        g.fill({ color: accent });
        // Lit or warm glass
        const isLit = (f * 3 + c + (s.seed ?? 1)) % 3 !== 0;
        g.rect(wx, wy, ww, wh);
        g.fill({ color: isLit ? winColor : 0x2c3442, alpha: isLit ? 0.88 : 0.92 });

        // Wrought-iron balcony railing
        g.rect(wx - 5, wy + wh - 6, ww + 10, 12);
        g.stroke({ width: 2, color: 0x1e2024 });
      }
    }
  }

  private drawIsoBlock(g: Graphics, s: ProceduralStyle): void {
    const w = s.width;
    const h = s.height;
    const d = s.depth ?? 48;
    const primary = hexNum(s.primaryColor, 0x6b706d);
    const secondary = hexNum(s.secondaryColor, 0x474b48);
    const accent = hexNum(s.accentColor, 0x1b1d1c);

    if (s.label === "mountain") {
      // Multi-peak atmospheric ridge
      g.poly([
        -w / 2,
        0,
        -w * 0.32,
        -h * 0.72,
        -w * 0.12,
        -h * 0.44,
        w * 0.08,
        -h * 0.95,
        w * 0.28,
        -h * 0.52,
        w * 0.44,
        -h * 0.76,
        w / 2,
        0,
      ]);
      g.fill({ color: primary });
      g.poly([
        w * 0.08,
        -h * 0.95,
        w * 0.28,
        -h * 0.52,
        w * 0.44,
        -h * 0.76,
        w / 2,
        0,
        w * 0.05,
        0,
      ]);
      g.fill({ color: secondary, alpha: 0.7 });
      return;
    }

    if (s.label === "sandbags") {
      for (let row = 0; row < 3; row++) {
        const count = 4 - (row % 2);
        for (let i = 0; i < count; i++) {
          const bx = -w * 0.42 + i * (w * 0.24) + (row % 2) * 16;
          const by = -20 - row * 22;
          g.roundRect(bx, by, 48, 24, 10);
          g.fill({ color: row % 2 === 0 ? primary : secondary });
          g.stroke({ width: 1.5, color: accent });
        }
      }
      return;
    }

    // Default 2.5D extruded isometric box (bunkers, crates, blocks)
    const x0 = -w / 2;
    const y0 = -h;
    // Top face
    g.poly([x0, y0, x0 + d, y0 - d * 0.45, x0 + w + d, y0 - d * 0.45, x0 + w, y0]);
    g.fill({ color: primary });
    // Right face
    g.poly([x0 + w, y0, x0 + w + d, y0 - d * 0.45, x0 + w + d, -d * 0.45, x0 + w, 0]);
    g.fill({ color: secondary });
    // Front face
    g.rect(x0, y0, w, h);
    g.fill({ color: primary, alpha: 0.92 });
    g.rect(x0, y0, w, h);
    g.stroke({ width: 2, color: accent, alpha: 0.6 });

    if (s.label === "bunker") {
      // Bunker firing slit
      g.rect(x0 + w * 0.16, y0 + h * 0.28, w * 0.68, 24);
      g.fill({ color: accent });
    }
  }

  private drawGroundPlane(g: Graphics, s: ProceduralStyle): void {
    const w = s.width;
    const h = s.height;
    const primary = hexNum(s.primaryColor, 0x4f4c49);
    const secondary = hexNum(s.secondaryColor, 0x756f68);
    const accent = hexNum(s.accentColor, 0x2c2927);

    // Trapezoidal perspective street / ground plane
    const topW = w * 0.42;
    g.poly([-topW / 2, -h, topW / 2, -h, w / 2, 0, -w / 2, 0]);
    g.fill({ color: primary });

    // Left & right raised sidewalks
    g.poly([-topW * 0.56, -h, -topW * 0.45, -h, -w * 0.34, 0, -w / 2, 0]);
    g.fill({ color: secondary });
    g.poly([topW * 0.45, -h, topW * 0.56, -h, w / 2, 0, w * 0.34, 0]);
    g.fill({ color: secondary });

    // Perspective cobble / rail lines converging toward vanishing point
    for (let i = -3; i <= 3; i++) {
      const topX = (i / 4) * topW * 0.4;
      const botX = (i / 4) * w * 0.32;
      g.moveTo(topX, -h);
      g.lineTo(botX, 0);
      g.stroke({
        width: i === -1 || i === 1 ? 2.5 : 1,
        color: accent,
        alpha: i === -1 || i === 1 ? 0.65 : 0.35,
      });
    }

    // Horizontal perspective cobble bands
    for (let r = 1; r <= 7; r++) {
      const t = Math.pow(r / 8, 1.7);
      const y = -h + t * h;
      const rowHalfW = topW * 0.5 * (1 - t) + w * 0.5 * t;
      g.moveTo(-rowHalfW, y);
      g.lineTo(rowHalfW, y);
      g.stroke({ width: 1, color: accent, alpha: 0.25 });
    }
  }

  private drawStreetLamp(g: Graphics, s: ProceduralStyle): void {
    const h = s.height;
    const post = hexNum(s.primaryColor, 0x23282e);
    const metal = hexNum(s.secondaryColor, 0x3f4752);
    const bulb = hexNum(s.accentColor, 0xffd47d);

    // Ornate base
    g.poly([-14, 0, 14, 0, 8, -36, -8, -36]);
    g.fill({ color: post });
    // Tapered shaft
    g.rect(-4, -h + 38, 8, h - 74);
    g.fill({ color: metal });
    // Crossbar & lantern frame
    g.rect(-16, -h + 40, 32, 5);
    g.fill({ color: post });
    g.poly([-14, -h + 36, 14, -h + 36, 18, -h + 10, -18, -h + 10]);
    g.fill({ color: bulb, alpha: 0.92 });
    g.poly([-20, -h + 10, 20, -h + 10, 0, -h - 8]);
    g.fill({ color: post });
  }

  private drawTree(g: Graphics, s: ProceduralStyle): void {
    const w = s.width;
    const h = s.height;
    const leafMain = hexNum(s.primaryColor, 0x6e7c44);
    const leafDark = hexNum(s.secondaryColor, 0x4c592d);
    const trunk = hexNum(s.accentColor, 0x4a3628);

    // Trunk
    g.poly([-12, 0, 12, 0, 7, -h * 0.48, -7, -h * 0.48]);
    g.fill({ color: trunk });

    // Volumetric layered canopy blobs
    g.circle(-w * 0.16, -h * 0.58, w * 0.26);
    g.fill({ color: leafDark });
    g.circle(w * 0.18, -h * 0.56, w * 0.24);
    g.fill({ color: leafDark });
    g.circle(0, -h * 0.72, w * 0.31);
    g.fill({ color: leafMain });
    g.circle(-w * 0.08, -h * 0.78, w * 0.2);
    g.fill({ color: leafMain, alpha: 0.9 });
  }

  private drawArchway(g: Graphics, s: ProceduralStyle): void {
    const w = s.width;
    const h = s.height;
    const d = s.depth ?? 60;
    const primary = hexNum(s.primaryColor, 0xcfc2ad);
    const secondary = hexNum(s.secondaryColor, 0x8f816d);
    const accent = hexNum(s.accentColor, 0x4a4339);

    const x0 = -w / 2;
    const y0 = -h;
    // Side depth
    g.poly([w / 2, y0, w / 2 + d, y0 + d * 0.3, w / 2 + d, d * 0.2, w / 2, 0]);
    g.fill({ color: secondary });

    // Left & right pillars + lintel
    const pillarW = w * 0.26;
    g.rect(x0, y0, pillarW, h);
    g.fill({ color: primary });
    g.rect(w / 2 - pillarW, y0, pillarW, h);
    g.fill({ color: primary });
    g.rect(x0 - 8, y0, w + 16, h * 0.34);
    g.fill({ color: primary });

    // Inner arch opening shadow
    g.roundRect(-w * 0.24, y0 + h * 0.32, w * 0.48, h * 0.68, 48);
    g.stroke({ width: 10, color: accent });
  }

  private drawSilhouette(g: Graphics, s: ProceduralStyle): void {
    const h = s.height;
    const dark = hexNum(s.primaryColor, 0x222126);
    const coat = hexNum(s.secondaryColor, 0x3b373d);
    const hat = hexNum(s.accentColor, 0x9c7d5c);

    // Legs
    g.rect(-10, -h * 0.42, 8, h * 0.42);
    g.fill({ color: dark });
    g.rect(3, -h * 0.42, 8, h * 0.42);
    g.fill({ color: dark });
    // Long period coat
    g.poly([-18, -h * 0.32, 18, -h * 0.32, 13, -h * 0.78, -13, -h * 0.78]);
    g.fill({ color: coat });
    // Head + brimmed hat (1919 style)
    g.circle(0, -h * 0.87, 12);
    g.fill({ color: dark });
    g.rect(-18, -h * 0.93, 36, 4);
    g.fill({ color: hat });
    g.rect(-11, -h * 1.0, 22, 11);
    g.fill({ color: dark });
  }

  private drawProp(g: Graphics, s: ProceduralStyle): void {
    const w = s.width;
    const h = s.height;
    const d = s.depth ?? 32;
    const primary = hexNum(s.primaryColor, 0xb53a2d);
    const secondary = hexNum(s.secondaryColor, 0xebd9b5);
    const accent = hexNum(s.accentColor, 0x2b2826);
    const winColor = hexNum(s.windowColor, 0xffd98a);

    if (s.label === "tram") {
      const x0 = -w / 2;
      const y0 = -h;
      // Side 2.5D depth
      g.poly([w / 2, y0 + 20, w / 2 + d, y0 + 34, w / 2 + d, -10, w / 2, -16]);
      g.fill({ color: accent });
      // Lower body
      g.roundRect(x0, -h * 0.56, w, h * 0.46, 8);
      g.fill({ color: primary });
      // Upper cabin
      g.roundRect(x0 + 12, y0 + 20, w - 24, h * 0.42, 6);
      g.fill({ color: secondary });
      // Warm windows
      for (let i = 0; i < 5; i++) {
        g.rect(x0 + 24 + i * ((w - 56) / 5), y0 + 30, 34, 38);
        g.fill({ color: winColor, alpha: 0.9 });
      }
      // Roof & pantograph
      g.roundRect(x0 + 6, y0 + 10, w - 12, 14, 6);
      g.fill({ color: accent });
      g.moveTo(-20, y0 + 10);
      g.lineTo(0, y0 - 22);
      g.lineTo(20, y0 + 10);
      g.stroke({ width: 3, color: accent });
      // Wheels
      g.circle(-w * 0.3, -10, 12);
      g.circle(w * 0.3, -10, 12);
      g.fill({ color: accent });
      return;
    }

    if (s.label === "car") {
      const x0 = -w / 2;
      g.roundRect(x0, -h * 0.58, w, h * 0.4, 10);
      g.fill({ color: primary });
      g.roundRect(x0 + 34, -h * 0.92, w * 0.55, h * 0.38, 8);
      g.fill({ color: secondary });
      g.circle(-w * 0.32, -14, 16);
      g.circle(w * 0.32, -14, 16);
      g.fill({ color: 0x181a1f });
      // Headlight
      g.circle(w * 0.48, -h * 0.38, 7);
      g.fill({ color: accent });
      return;
    }

    this.drawIsoBlock(g, s);
  }

  destroy(): void {
    for (const node of this.nodes.values()) {
      node.wrapper.destroy({ children: true });
    }
    this.nodes.clear();
  }
}
