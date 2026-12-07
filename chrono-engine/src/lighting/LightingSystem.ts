import { Container, Sprite, Texture } from "pixi.js";
import type { QualitySettings } from "../core/QualityProfile";
import type { LightingConfig, LightSourceData } from "../core/types";

export function createDefaultLightingConfig(): LightingConfig {
  return {
    ambientColor: "#2d3548",
    ambientIntensity: 0.78,
    sunAngle: 38,
    sunColor: "#ffcf8b",
    sunIntensity: 0.9,
    timeOfDay: 17.5, // Late golden afternoon
    dayNightAutoCycle: false,
    dayNightSpeed: 0.5,
    shadowsEnabled: true,
    shadowColor: "#12101a",
    shadowGlobalOpacity: 0.42,
    shadowGlobalAngle: 28,
    gradientOverlayTop: "#1b263b",
    gradientOverlayBottom: "#e09f5a",
    gradientOpacity: 0.18,
    vignetteIntensity: 0.38,
    vignetteRadius: 0.85,
    maskLightingEnabled: true,
    lights: [],
  };
}

/**
 * Evaluates ambient color, ambient brightness, sun color, and sun intensity for a 0..24h cycle.
 */
export function evaluateDayNightCycle(hour: number): {
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunAngle: number;
} {
  const h = ((hour % 24) + 24) % 24;
  // Dawn 6, Noon 12, Dusk 18, Midnight 0/24
  const sunElevation = Math.sin(((h - 6) / 12) * Math.PI); // +1 at noon, -1 at midnight
  const daylight = Math.max(0, sunElevation);

  if (h >= 5.5 && h < 8.5) {
    // Dawn
    return {
      ambientColor: "#5c4b68",
      ambientIntensity: 0.55 + daylight * 0.35,
      sunColor: "#ff9d6c",
      sunIntensity: 0.45 + daylight * 0.55,
      sunAngle: 18 + (h - 5.5) * 14,
    };
  }
  if (h >= 8.5 && h < 16.0) {
    // Day
    return {
      ambientColor: "#6d7a8f",
      ambientIntensity: 0.88 + daylight * 0.12,
      sunColor: "#fff1d6",
      sunIntensity: 0.85 + daylight * 0.35,
      sunAngle: 60 + ((h - 8.5) / 7.5) * 55,
    };
  }
  if (h >= 16.0 && h < 19.5) {
    // Golden hour / Dusk
    const t = (h - 16.0) / 3.5;
    return {
      ambientColor: t < 0.6 ? "#54424e" : "#2f2c44",
      ambientIntensity: 0.82 - t * 0.38,
      sunColor: t < 0.6 ? "#ffc371" : "#ff7b54",
      sunIntensity: 1.0 - t * 0.55,
      sunAngle: 115 + t * 50,
    };
  }
  // Night
  return {
    ambientColor: "#1b243b",
    ambientIntensity: 0.34,
    sunColor: "#7b9acc",
    sunIntensity: 0.18,
    sunAngle: 220,
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16) || 0;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

/**
 * Lightweight 2.5D Lighting System:
 * - Offscreen low-res Canvas2D lightmap (multiply) for ambient + mask-based cutouts
 * - Additive glow sprites for point, warm interior, cool night, and rim lights
 * - Directional sun wash & vertical lighting gradients
 * - Cinematic vignette
 */
export class LightingSystem {
  private container: Container;
  private lightmapCanvas: HTMLCanvasElement;
  private lightmapCtx: CanvasRenderingContext2D | null;
  private lightmapTexture: Texture | null = null;
  private lightmapSprite: Sprite | null = null;

  private gradientCanvas: HTMLCanvasElement;
  private gradientCtx: CanvasRenderingContext2D | null;
  private gradientTexture: Texture | null = null;
  private gradientSprite: Sprite | null = null;

  private glowContainer: Container;
  private glowTexture: Texture | null = null;
  private glowSprites = new Map<string, Sprite>();

  private sunWashSprite: Sprite | null = null;
  private vignetteCanvas: HTMLCanvasElement;
  private vignetteTexture: Texture | null = null;
  private vignetteSprite: Sprite | null = null;
  private lastVignetteKey = "";
  private lastGradientKey = "";

  private elapsed = 0;

  constructor(lightingLayerContainer: Container) {
    this.container = lightingLayerContainer;

    this.lightmapCanvas = document.createElement("canvas");
    this.lightmapCanvas.width = 256;
    this.lightmapCanvas.height = 144;
    this.lightmapCtx = this.lightmapCanvas.getContext("2d");

    this.gradientCanvas = document.createElement("canvas");
    this.gradientCanvas.width = 32;
    this.gradientCanvas.height = 256;
    this.gradientCtx = this.gradientCanvas.getContext("2d");

    this.vignetteCanvas = document.createElement("canvas");
    this.vignetteCanvas.width = 256;
    this.vignetteCanvas.height = 144;

    this.glowContainer = new Container();
    this.glowContainer.label = "AdditiveLights";

    this.initSprites();
  }

  private initSprites(): void {
    if (!this.lightmapCtx || typeof document === "undefined") return;

    this.lightmapTexture = Texture.from(this.lightmapCanvas);
    this.lightmapSprite = new Sprite(this.lightmapTexture);
    this.lightmapSprite.anchor.set(0.5);
    this.lightmapSprite.blendMode = "multiply";
    this.container.addChild(this.lightmapSprite);

    this.gradientTexture = Texture.from(this.gradientCanvas);
    this.gradientSprite = new Sprite(this.gradientTexture);
    this.gradientSprite.anchor.set(0.5);
    this.gradientSprite.blendMode = "screen";
    this.container.addChild(this.gradientSprite);

    this.container.addChild(this.glowContainer);

    this.vignetteTexture = Texture.from(this.vignetteCanvas);
    this.vignetteSprite = new Sprite(this.vignetteTexture);
    this.vignetteSprite.anchor.set(0.5);
    this.container.addChild(this.vignetteSprite);

    // Pre-generate shared radial glow texture
    const gCanvas = document.createElement("canvas");
    gCanvas.width = 128;
    gCanvas.height = 128;
    const gCtx = gCanvas.getContext("2d");
    if (gCtx) {
      const grad = gCtx.createRadialGradient(64, 64, 2, 64, 64, 64);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.35, "rgba(255,255,255,0.48)");
      grad.addColorStop(0.7, "rgba(255,255,255,0.12)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      gCtx.fillStyle = grad;
      gCtx.fillRect(0, 0, 128, 128);
      this.glowTexture = Texture.from(gCanvas);
      this.sunWashSprite = new Sprite(this.glowTexture);
      this.sunWashSprite.anchor.set(0.5);
      this.sunWashSprite.blendMode = "screen";
      this.container.addChildAt(this.sunWashSprite, 2);
    }
  }

  setContainer(newContainer: Container): void {
    if (this.container === newContainer) return;
    this.container = newContainer;
    if (this.lightmapSprite) this.container.addChild(this.lightmapSprite);
    if (this.gradientSprite) this.container.addChild(this.gradientSprite);
    if (this.sunWashSprite) this.container.addChild(this.sunWashSprite);
    this.container.addChild(this.glowContainer);
    if (this.vignetteSprite) this.container.addChild(this.vignetteSprite);
  }

  update(
    config: LightingConfig,
    dt: number,
    viewportWidth: number,
    viewportHeight: number,
    quality: QualitySettings,
    cameraOffset: { x: number; y: number; zoom: number },
  ): void {
    this.elapsed += dt;

    if (config.dayNightAutoCycle) {
      config.timeOfDay = (config.timeOfDay + dt * config.dayNightSpeed) % 24;
      const cyc = evaluateDayNightCycle(config.timeOfDay);
      config.ambientColor = cyc.ambientColor;
      config.ambientIntensity = cyc.ambientIntensity;
      config.sunColor = cyc.sunColor;
      config.sunIntensity = cyc.sunIntensity;
      config.sunAngle = cyc.sunAngle;
    }

    // 1. Lightmap + Mask-based lighting
    this.updateLightmap(config, viewportWidth, viewportHeight, quality, cameraOffset);

    // 2. Vertical atmosphere gradient overlay
    this.updateGradientOverlay(config, viewportWidth, viewportHeight);

    // 3. Directional Sun beam / wash
    this.updateSunWash(config, viewportWidth, viewportHeight);

    // 4. Additive point / interior / cool night / rim lights
    this.updateAdditiveLights(config.lights, cameraOffset, dt);

    // 5. Vignette
    this.updateVignette(config, viewportWidth, viewportHeight);
  }

  private updateLightmap(
    config: LightingConfig,
    width: number,
    height: number,
    quality: QualitySettings,
    cam: { x: number; y: number; zoom: number },
  ): void {
    if (!this.lightmapCtx || !this.lightmapSprite || !this.lightmapTexture) return;

    const w = this.lightmapCanvas.width;
    const h = this.lightmapCanvas.height;
    const ctx = this.lightmapCtx;

    // Base ambient fill: brighter ambientIntensity means closer to white in multiply mode
    const darkness = Math.max(0, Math.min(0.92, 1 - config.ambientIntensity));
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    if (darkness > 0.02) {
      ctx.fillStyle = hexToRgba(config.ambientColor, darkness);
      ctx.fillRect(0, 0, w, h);
    }

    // Mask-based cutouts for enabled lights when allowed by quality
    if (config.maskLightingEnabled && quality.allowDynamicMasks) {
      ctx.globalCompositeOperation = "lighter";
      for (const light of config.lights) {
        if (!light.enabled) continue;
        const screenX = ((light.x - cam.x) * cam.zoom + width * 0.5) * (w / width);
        const screenY = ((light.y - cam.y) * cam.zoom + height * 0.5) * (h / height);
        const r = Math.max(12, light.radius * cam.zoom * (w / width));

        const grad = ctx.createRadialGradient(screenX, screenY, 1, screenX, screenY, r);
        const strength = Math.min(0.9, light.intensity * 0.55);
        grad.addColorStop(0, hexToRgba(light.color, strength));
        grad.addColorStop(0.55, hexToRgba(light.color, strength * 0.35));
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(screenX, screenY, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.lightmapTexture.source.update();
    this.lightmapSprite.width = width;
    this.lightmapSprite.height = height;
    this.lightmapSprite.position.set(0, 0);
  }

  private updateGradientOverlay(config: LightingConfig, width: number, height: number): void {
    if (!this.gradientCtx || !this.gradientSprite || !this.gradientTexture) return;
    this.gradientSprite.visible = config.gradientOpacity > 0.01;
    if (!this.gradientSprite.visible) return;

    const key = `${config.gradientOverlayTop}_${config.gradientOverlayBottom}`;
    if (key !== this.lastGradientKey) {
      this.lastGradientKey = key;
      const g = this.gradientCtx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, config.gradientOverlayTop);
      g.addColorStop(1, config.gradientOverlayBottom);
      this.gradientCtx.clearRect(0, 0, 32, 256);
      this.gradientCtx.fillStyle = g;
      this.gradientCtx.fillRect(0, 0, 32, 256);
      this.gradientTexture.source.update();
    }

    this.gradientSprite.alpha = Math.max(0, Math.min(1, config.gradientOpacity));
    this.gradientSprite.width = width;
    this.gradientSprite.height = height;
    this.gradientSprite.position.set(0, 0);
  }

  private updateSunWash(config: LightingConfig, width: number, height: number): void {
    if (!this.sunWashSprite) return;
    this.sunWashSprite.visible = config.sunIntensity > 0.02;
    if (!this.sunWashSprite.visible) return;

    const rad = (config.sunAngle * Math.PI) / 180;
    const sunX = Math.cos(rad) * (width * 0.36);
    const sunY = -Math.abs(Math.sin(rad)) * (height * 0.34) - height * 0.06;

    const colorNum = parseInt(config.sunColor.replace("#", ""), 16) || 0xffcf8b;
    this.sunWashSprite.position.set(sunX, sunY);
    this.sunWashSprite.width = width * 1.15;
    this.sunWashSprite.height = width * 1.15;
    this.sunWashSprite.tint = colorNum;
    this.sunWashSprite.alpha = Math.min(0.45, config.sunIntensity * 0.28);
  }

  private updateAdditiveLights(
    lights: LightSourceData[],
    cam: { x: number; y: number; zoom: number },
    _dt: number,
  ): void {
    if (!this.glowTexture) return;
    const activeIds = new Set<string>();

    for (const light of lights) {
      if (!light.enabled) continue;
      activeIds.add(light.id);

      let sprite = this.glowSprites.get(light.id);
      if (!sprite) {
        sprite = new Sprite(this.glowTexture);
        sprite.anchor.set(0.5);
        sprite.blendMode = "add";
        this.glowSprites.set(light.id, sprite);
        this.glowContainer.addChild(sprite);
      }

      const flickerMod =
        light.flicker && light.flicker > 0
          ? 1 + Math.sin(this.elapsed * 9.5 + light.x * 0.1) * 0.12 * light.flicker
          : 1;

      const x = (light.x - cam.x) * cam.zoom;
      const y = (light.y - cam.y) * cam.zoom;
      const diameter = Math.max(24, light.radius * 2 * cam.zoom);

      sprite.position.set(x, y);
      sprite.width = diameter;
      sprite.height = light.type === "rim" ? diameter * 0.55 : diameter;
      sprite.rotation = light.type === "rim" ? light.angle : 0;
      sprite.tint = parseInt(light.color.replace("#", ""), 16) || 0xffd08a;
      sprite.alpha = Math.max(0, Math.min(1, light.intensity * 0.45 * flickerMod));
    }

    for (const [id, sprite] of this.glowSprites.entries()) {
      if (!activeIds.has(id)) {
        this.glowContainer.removeChild(sprite);
        sprite.destroy();
        this.glowSprites.delete(id);
      }
    }
  }

  private updateVignette(config: LightingConfig, width: number, height: number): void {
    if (!this.vignetteSprite || !this.vignetteTexture) return;
    this.vignetteSprite.visible = config.vignetteIntensity > 0.01;
    if (!this.vignetteSprite.visible) return;

    const key = `${config.vignetteIntensity.toFixed(2)}_${config.vignetteRadius.toFixed(2)}`;
    if (key !== this.lastVignetteKey) {
      this.lastVignetteKey = key;
      const ctx = this.vignetteCanvas.getContext("2d");
      if (ctx) {
        const w = this.vignetteCanvas.width;
        const h = this.vignetteCanvas.height;
        ctx.clearRect(0, 0, w, h);
        const innerR = Math.max(10, w * 0.25 * config.vignetteRadius);
        const outerR = Math.max(innerR + 20, w * 0.68);
        const grad = ctx.createRadialGradient(w / 2, h / 2, innerR, w / 2, h / 2, outerR);
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(1, `rgba(6,7,12,${Math.min(0.95, config.vignetteIntensity).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        this.vignetteTexture.source.update();
      }
    }

    this.vignetteSprite.width = width;
    this.vignetteSprite.height = height;
    this.vignetteSprite.position.set(0, 0);
  }

  destroy(): void {
    this.lightmapTexture?.destroy(true);
    this.gradientTexture?.destroy(true);
    this.vignetteTexture?.destroy(true);
    this.glowTexture?.destroy(true);
    this.glowSprites.clear();
  }
}
