import { BlurFilter, Container, Graphics, Sprite, Texture } from "pixi.js";
import type { QualitySettings } from "../core/QualityProfile";
import type { AtmosphereConfig, AtmosphereEffectConfig, AtmosphereEffectType } from "../core/types";

function makeEffect(
  type: AtmosphereEffectType,
  enabled: boolean,
  overrides: Partial<AtmosphereEffectConfig> = {},
): AtmosphereEffectConfig {
  return {
    type,
    enabled,
    intensity: 0.5,
    speed: 1.0,
    size: 1.0,
    density: 0.5,
    opacity: 0.5,
    color: "#ffffff",
    direction: 15,
    ...overrides,
  };
}

export function createDefaultAtmosphereConfig(): AtmosphereConfig {
  return {
    fog: makeEffect("fog", true, {
      intensity: 0.36,
      speed: 0.45,
      size: 1.4,
      density: 0.45,
      opacity: 0.32,
      color: "#e6d8c3",
    }),
    dust: makeEffect("dust", true, {
      intensity: 0.45,
      speed: 0.55,
      size: 1.1,
      density: 0.45,
      opacity: 0.48,
      color: "#ffe5b8",
    }),
    smoke: makeEffect("smoke", false, {
      intensity: 0.5,
      speed: 0.65,
      size: 1.4,
      density: 0.4,
      opacity: 0.38,
      color: "#b4b8c2",
    }),
    rain: makeEffect("rain", false, {
      intensity: 0.6,
      speed: 2.2,
      size: 1.0,
      density: 0.65,
      opacity: 0.52,
      color: "#bdd6f2",
      direction: 12,
    }),
    snow: makeEffect("snow", false, {
      intensity: 0.5,
      speed: 0.7,
      size: 1.0,
      density: 0.5,
      opacity: 0.72,
      color: "#f0f6ff",
    }),
    particles: makeEffect("particles", false, {
      intensity: 0.5,
      speed: 0.8,
      size: 1.0,
      density: 0.5,
      opacity: 0.6,
      color: "#ffb56b",
    }),
    light_rays: makeEffect("light_rays", true, {
      intensity: 0.42,
      speed: 0.25,
      size: 1.2,
      density: 0.45,
      opacity: 0.26,
      color: "#ffd99e",
      direction: 32,
    }),
    clouds: makeEffect("clouds", true, {
      intensity: 0.4,
      speed: 0.25,
      size: 1.3,
      density: 0.4,
      opacity: 0.32,
      color: "#f2e6d8",
    }),
    leaves: makeEffect("leaves", false, {
      intensity: 0.45,
      speed: 1.0,
      size: 1.0,
      density: 0.35,
      opacity: 0.75,
      color: "#b8763e",
      direction: 25,
    }),
    wind: makeEffect("wind", true, {
      intensity: 0.25,
      speed: 1.0,
      size: 1.0,
      density: 0.3,
      opacity: 0.16,
      color: "#eef4ff",
      direction: 8,
    }),
    atmospheric_blur: makeEffect("atmospheric_blur", false, {
      intensity: 0.25,
      speed: 0,
      size: 1.0,
      density: 0.5,
      opacity: 0.5,
      color: "#ffffff",
    }),
    film_grain: makeEffect("film_grain", true, {
      intensity: 0.22,
      speed: 1.5,
      size: 1.0,
      density: 0.5,
      opacity: 0.12,
      color: "#ffffff",
    }),
    vignette: makeEffect("vignette", true, {
      intensity: 0.35,
      speed: 0,
      size: 1.0,
      density: 0.5,
      opacity: 0.45,
      color: "#07080d",
    }),
  };
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  kind: "dust" | "smoke" | "rain" | "snow" | "particles" | "leaves";
  sprite: Sprite;
}

/**
 * Modular, pooled 2.5D Atmospheric Effects System.
 * Supports 13 independent effects with intensity, speed, size, density, and opacity controls.
 */
export class AtmosphereSystem {
  private container: Container;
  private cloudLayer = new Container();
  private fogLayer = new Container();
  private rayLayer = new Container();
  private particleLayer = new Container();
  private windLayer = new Graphics();
  private vignetteOverlay = new Graphics();

  private fogSprites: Sprite[] = [];
  private cloudSprites: Sprite[] = [];
  private raySprites: Sprite[] = [];
  private particles: Particle[] = [];
  private grainSprite: Sprite | null = null;
  private grainTexture: Texture | null = null;

  private softCircleTex: Texture | null = null;
  private puffTex: Texture | null = null;
  private streakTex: Texture | null = null;
  private leafTex: Texture | null = null;
  private rayTex: Texture | null = null;

  private worldBlurFilter: BlurFilter | null = null;
  private elapsed = 0;

  constructor(atmosphereContainer: Container) {
    this.container = atmosphereContainer;
    this.cloudLayer.label = "Clouds";
    this.fogLayer.label = "Fog";
    this.rayLayer.label = "LightRays";
    this.particleLayer.label = "Particles";
    this.windLayer.label = "WindStreaks";
    this.vignetteOverlay.label = "AtmoVignette";

    this.initTextures();
    this.attachLayers();
  }

  private attachLayers(): void {
    this.container.addChild(
      this.cloudLayer,
      this.fogLayer,
      this.rayLayer,
      this.particleLayer,
      this.windLayer,
      this.vignetteOverlay,
    );
    if (this.grainSprite) {
      this.container.addChild(this.grainSprite);
    }
  }

  setContainer(newContainer: Container): void {
    if (this.container === newContainer) return;
    this.container = newContainer;
    this.attachLayers();
  }

  private initTextures(): void {
    if (typeof document === "undefined") return;

    // 1. Soft circle (dust, snow, embers)
    const c1 = document.createElement("canvas");
    c1.width = 32;
    c1.height = 32;
    const x1 = c1.getContext("2d");
    if (x1) {
      const g = x1.createRadialGradient(16, 16, 1, 16, 16, 15);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.5, "rgba(255,255,255,0.45)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x1.fillStyle = g;
      x1.fillRect(0, 0, 32, 32);
      this.softCircleTex = Texture.from(c1);
    }

    // 2. Volumetric puff (fog, clouds, smoke)
    const c2 = document.createElement("canvas");
    c2.width = 256;
    c2.height = 128;
    const x2 = c2.getContext("2d");
    if (x2) {
      const puffs = [
        [75, 68, 56],
        [128, 56, 62],
        [182, 70, 52],
        [110, 76, 48],
      ];
      for (const [px, py, pr] of puffs) {
        const g = x2.createRadialGradient(px, py, 6, px, py, pr);
        g.addColorStop(0, "rgba(255,255,255,0.42)");
        g.addColorStop(0.6, "rgba(255,255,255,0.16)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x2.fillStyle = g;
        x2.beginPath();
        x2.arc(px, py, pr, 0, Math.PI * 2);
        x2.fill();
      }
      this.puffTex = Texture.from(c2);
    }

    // 3. Rain streak
    const c3 = document.createElement("canvas");
    c3.width = 6;
    c3.height = 48;
    const x3 = c3.getContext("2d");
    if (x3) {
      const g = x3.createLinearGradient(0, 0, 0, 48);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,255,0.85)");
      g.addColorStop(1, "rgba(255,255,255,0.1)");
      x3.fillStyle = g;
      x3.fillRect(2, 0, 2, 48);
      this.streakTex = Texture.from(c3);
    }

    // 4. Leaf silhouette
    const c4 = document.createElement("canvas");
    c4.width = 24;
    c4.height = 24;
    const x4 = c4.getContext("2d");
    if (x4) {
      x4.fillStyle = "#ffffff";
      x4.beginPath();
      x4.ellipse(12, 12, 9, 4.5, 0.3, 0, Math.PI * 2);
      x4.fill();
      this.leafTex = Texture.from(c4);
    }

    // 5. Light ray beam
    const c5 = document.createElement("canvas");
    c5.width = 160;
    c5.height = 512;
    const x5 = c5.getContext("2d");
    if (x5) {
      const g = x5.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "rgba(255,255,255,0.55)");
      g.addColorStop(0.6, "rgba(255,255,255,0.18)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x5.fillStyle = g;
      x5.beginPath();
      x5.moveTo(58, 0);
      x5.lineTo(102, 0);
      x5.lineTo(156, 512);
      x5.lineTo(4, 512);
      x5.closePath();
      x5.fill();
      this.rayTex = Texture.from(c5);
    }

    // 6. Film grain noise tile
    const c6 = document.createElement("canvas");
    c6.width = 256;
    c6.height = 256;
    const x6 = c6.getContext("2d");
    if (x6) {
      const img = x6.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 48;
      }
      x6.putImageData(img, 0, 0);
      this.grainTexture = Texture.from(c6);
      this.grainSprite = new Sprite(this.grainTexture);
      this.grainSprite.anchor.set(0.5);
      this.grainSprite.blendMode = "overlay";
    }
  }

  get activeParticleCount(): number {
    return this.particles.length;
  }

  update(
    config: AtmosphereConfig,
    dt: number,
    viewportWidth: number,
    viewportHeight: number,
    quality: QualitySettings,
    worldRootForBlur?: Container,
  ): void {
    this.elapsed += dt;
    const windBias = config.wind.enabled ? config.wind.intensity * config.wind.speed * 45 : 0;

    this.updateClouds(config.clouds, windBias, dt, viewportWidth, viewportHeight);
    this.updateFog(config.fog, windBias, dt, viewportWidth, viewportHeight);
    this.updateLightRays(config.light_rays, quality, viewportWidth, viewportHeight);
    this.updateParticles(config, windBias, dt, viewportWidth, viewportHeight, quality.maxParticles);
    this.updateWindStreaks(config.wind, viewportWidth, viewportHeight);
    this.updateFilmGrain(config.film_grain, quality, viewportWidth, viewportHeight);
    this.updateVignette(config.vignette, viewportWidth, viewportHeight);
    this.updateAtmosphericBlur(config.atmospheric_blur, quality, worldRootForBlur);
  }

  private updateClouds(
    cfg: AtmosphereEffectConfig,
    windBias: number,
    dt: number,
    width: number,
    height: number,
  ): void {
    this.cloudLayer.visible = cfg.enabled && cfg.opacity > 0.01;
    if (!this.cloudLayer.visible || !this.puffTex) return;

    const targetCount = Math.max(2, Math.round(cfg.density * 8));
    while (this.cloudSprites.length < targetCount) {
      const s = new Sprite(this.puffTex);
      s.anchor.set(0.5);
      s.position.set(
        (Math.random() - 0.5) * width * 1.2,
        -height * 0.34 + Math.random() * height * 0.2,
      );
      this.cloudSprites.push(s);
      this.cloudLayer.addChild(s);
    }
    while (this.cloudSprites.length > targetCount) {
      const s = this.cloudSprites.pop()!;
      this.cloudLayer.removeChild(s);
      s.destroy();
    }

    const tint = parseInt(cfg.color.replace("#", ""), 16) || 0xffffff;
    for (let i = 0; i < this.cloudSprites.length; i++) {
      const s = this.cloudSprites[i];
      s.tint = tint;
      s.alpha = cfg.opacity * cfg.intensity;
      s.scale.set(2.4 * cfg.size + (i % 3) * 0.7, 1.1 * cfg.size);
      s.x += (18 * cfg.speed + windBias * 0.35) * dt * (0.7 + (i % 3) * 0.25);
      if (s.x > width * 0.75) {
        s.x = -width * 0.75;
      }
    }
  }

  private updateFog(
    cfg: AtmosphereEffectConfig,
    windBias: number,
    dt: number,
    width: number,
    height: number,
  ): void {
    this.fogLayer.visible = cfg.enabled && cfg.opacity > 0.01;
    if (!this.fogLayer.visible || !this.puffTex) return;

    const targetCount = Math.max(3, Math.round(cfg.density * 10));
    while (this.fogSprites.length < targetCount) {
      const s = new Sprite(this.puffTex);
      s.anchor.set(0.5);
      s.position.set(
        (Math.random() - 0.5) * width * 1.3,
        height * 0.1 + Math.random() * height * 0.38,
      );
      this.fogSprites.push(s);
      this.fogLayer.addChild(s);
    }
    while (this.fogSprites.length > targetCount) {
      const s = this.fogSprites.pop()!;
      this.fogLayer.removeChild(s);
      s.destroy();
    }

    const tint = parseInt(cfg.color.replace("#", ""), 16) || 0xe6d8c3;
    for (let i = 0; i < this.fogSprites.length; i++) {
      const s = this.fogSprites[i];
      s.tint = tint;
      s.alpha = cfg.opacity * cfg.intensity * 0.75;
      s.scale.set(3.2 * cfg.size + (i % 2) * 1.1, 1.45 * cfg.size);
      const dir = i % 2 === 0 ? 1 : -0.6;
      s.x += (22 * cfg.speed * dir + windBias * 0.45) * dt;
      if (s.x > width * 0.8) s.x = -width * 0.8;
      if (s.x < -width * 0.8) s.x = width * 0.8;
    }
  }

  private updateLightRays(
    cfg: AtmosphereEffectConfig,
    quality: QualitySettings,
    width: number,
    height: number,
  ): void {
    this.rayLayer.visible = cfg.enabled && quality.allowGodRays && cfg.opacity > 0.01;
    if (!this.rayLayer.visible || !this.rayTex) return;

    const targetCount = Math.max(2, Math.round(cfg.density * 6));
    while (this.raySprites.length < targetCount) {
      const s = new Sprite(this.rayTex);
      s.anchor.set(0.5, 0);
      s.blendMode = "add";
      this.raySprites.push(s);
      this.rayLayer.addChild(s);
    }
    while (this.raySprites.length > targetCount) {
      const s = this.raySprites.pop()!;
      this.rayLayer.removeChild(s);
      s.destroy();
    }

    const tint = parseInt(cfg.color.replace("#", ""), 16) || 0xffd99e;
    const angleRad = (((cfg.direction ?? 30) - 90) * Math.PI) / 180;
    for (let i = 0; i < this.raySprites.length; i++) {
      const s = this.raySprites[i];
      const frac = (i + 0.5) / this.raySprites.length - 0.5;
      s.x = frac * width * 0.85 + Math.sin(this.elapsed * cfg.speed * 0.4 + i) * 35;
      s.y = -height * 0.55;
      s.rotation = angleRad * 0.38;
      s.scale.set((1.1 + (i % 2) * 0.4) * cfg.size, 2.2);
      s.tint = tint;
      const shimmer = 0.78 + 0.22 * Math.sin(this.elapsed * cfg.speed * 1.4 + i * 1.7);
      s.alpha = cfg.opacity * cfg.intensity * shimmer;
    }
  }

  private updateParticles(
    config: AtmosphereConfig,
    windBias: number,
    dt: number,
    width: number,
    height: number,
    maxTotalParticles: number,
  ): void {
    const activeKinds: Array<{
      kind: Particle["kind"];
      cfg: AtmosphereEffectConfig;
      tex: Texture | null;
    }> = [
      { kind: "dust", cfg: config.dust, tex: this.softCircleTex },
      { kind: "smoke", cfg: config.smoke, tex: this.puffTex },
      { kind: "rain", cfg: config.rain, tex: this.streakTex },
      { kind: "snow", cfg: config.snow, tex: this.softCircleTex },
      { kind: "particles", cfg: config.particles, tex: this.softCircleTex },
      { kind: "leaves", cfg: config.leaves, tex: this.leafTex },
    ];

    // Desired counts per kind scaled to quality budget
    const enabledKinds = activeKinds.filter((k) => k.cfg.enabled && k.tex && k.cfg.density > 0.01);
    const totalWeight = enabledKinds.reduce((acc, k) => acc + k.cfg.density, 0) || 1;
    const budgetScale = Math.min(1, maxTotalParticles / Math.max(1, enabledKinds.length * 90));

    const desiredByKind = new Map<Particle["kind"], number>();
    for (const item of activeKinds) {
      if (!item.cfg.enabled || !item.tex) {
        desiredByKind.set(item.kind, 0);
      } else {
        const base = item.kind === "rain" ? 140 : item.kind === "smoke" ? 28 : 65;
        const count = Math.min(
          Math.floor((maxTotalParticles * item.cfg.density) / totalWeight),
          Math.round(base * item.cfg.density * budgetScale + 4),
        );
        desiredByKind.set(item.kind, count);
      }
    }

    // Prune excess particles
    const currentByKind = new Map<Particle["kind"], number>();
    const kept: Particle[] = [];
    for (const p of this.particles) {
      const cnt = currentByKind.get(p.kind) ?? 0;
      const desired = desiredByKind.get(p.kind) ?? 0;
      if (cnt < desired) {
        currentByKind.set(p.kind, cnt + 1);
        kept.push(p);
      } else {
        this.particleLayer.removeChild(p.sprite);
        p.sprite.destroy();
      }
    }
    this.particles = kept;

    // Spawn missing particles
    for (const item of activeKinds) {
      const desired = desiredByKind.get(item.kind) ?? 0;
      let cnt = currentByKind.get(item.kind) ?? 0;
      while (cnt < desired && item.tex) {
        const sprite = new Sprite(item.tex);
        sprite.anchor.set(0.5);
        this.particleLayer.addChild(sprite);
        const p: Particle = {
          x: (Math.random() - 0.5) * width,
          y: (Math.random() - 0.5) * height,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 14,
          size: 0.5 + Math.random() * 0.9,
          alpha: 0.4 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2,
          kind: item.kind,
          sprite,
        };
        this.particles.push(p);
        cnt++;
      }
    }

    // Update simulation
    const halfW = width * 0.55;
    const halfH = height * 0.55;

    for (const p of this.particles) {
      const cfg = config[p.kind];
      const tint = parseInt(cfg.color.replace("#", ""), 16) || 0xffffff;
      p.sprite.tint = tint;

      if (p.kind === "rain") {
        const angleRad = ((cfg.direction ?? 12) * Math.PI) / 180;
        const spd = 650 * cfg.speed;
        p.x += (Math.sin(angleRad) * spd + windBias * 2) * dt;
        p.y += Math.cos(angleRad) * spd * dt;
        p.sprite.rotation = -angleRad;
        p.sprite.scale.set(0.9 * cfg.size, 1.3 * cfg.size);
      } else if (p.kind === "snow") {
        p.x += (Math.sin(this.elapsed * 1.4 + p.phase) * 24 + windBias * 0.8) * dt * cfg.speed;
        p.y += (55 + p.size * 25) * cfg.speed * dt;
        p.sprite.scale.set(0.22 * p.size * cfg.size);
      } else if (p.kind === "smoke") {
        p.x += (Math.sin(this.elapsed * 0.8 + p.phase) * 14 + windBias * 0.5) * dt * cfg.speed;
        p.y -= (28 + p.size * 18) * cfg.speed * dt;
        p.sprite.scale.set(0.75 * p.size * cfg.size);
      } else if (p.kind === "leaves") {
        p.x += (48 * cfg.speed + windBias * 1.4) * dt;
        p.y += (28 + Math.sin(this.elapsed * 2.5 + p.phase) * 22) * cfg.speed * dt;
        p.sprite.rotation = this.elapsed * 2.2 * cfg.speed + p.phase;
        p.sprite.scale.set(0.75 * p.size * cfg.size);
      } else if (p.kind === "dust") {
        p.x += (Math.sin(this.elapsed * 0.6 + p.phase) * 14 + windBias * 0.25) * dt * cfg.speed;
        p.y += Math.cos(this.elapsed * 0.45 + p.phase) * 10 * dt * cfg.speed;
        p.sprite.scale.set(0.18 * p.size * cfg.size);
      } else {
        // Generic particles / embers
        p.x += (p.vx + windBias * 0.4) * dt * cfg.speed;
        p.y -= (18 + p.size * 15) * dt * cfg.speed;
        p.sprite.scale.set(0.24 * p.size * cfg.size);
      }

      if (p.x > halfW) p.x = -halfW;
      if (p.x < -halfW) p.x = halfW;
      if (p.y > halfH) p.y = -halfH;
      if (p.y < -halfH) p.y = halfH;

      p.sprite.position.set(p.x, p.y);
      p.sprite.alpha = Math.max(0, Math.min(1, p.alpha * cfg.opacity * cfg.intensity));
    }
  }

  private updateWindStreaks(cfg: AtmosphereEffectConfig, width: number, height: number): void {
    this.windLayer.clear();
    if (!cfg.enabled || cfg.opacity <= 0.01 || cfg.intensity <= 0.01) return;

    const count = Math.max(2, Math.round(cfg.density * 8));
    const color = parseInt(cfg.color.replace("#", ""), 16) || 0xeef4ff;
    for (let i = 0; i < count; i++) {
      const progress = (this.elapsed * 0.45 * cfg.speed + i * 0.29) % 1;
      const x = -width * 0.6 + progress * width * 1.2;
      const y = ((i * 197) % height) - height * 0.5;
      const len = 120 * cfg.size;
      this.windLayer.moveTo(x, y);
      this.windLayer.lineTo(x + len, y + Math.sin(this.elapsed + i) * 6);
      this.windLayer.stroke({ width: 1.5, color, alpha: cfg.opacity * cfg.intensity * 0.4 });
    }
  }

  private updateFilmGrain(
    cfg: AtmosphereEffectConfig,
    quality: QualitySettings,
    width: number,
    height: number,
  ): void {
    if (!this.grainSprite) return;
    this.grainSprite.visible = cfg.enabled && quality.allowFilmGrain && cfg.opacity > 0.01;
    if (!this.grainSprite.visible) return;

    this.grainSprite.width = width * 1.15;
    this.grainSprite.height = height * 1.15;
    this.grainSprite.alpha = Math.min(0.45, cfg.opacity * cfg.intensity);
    // Jitter offset slightly per frame for organic analog grain
    const jitter = Math.floor(this.elapsed * 24 * cfg.speed);
    this.grainSprite.position.set(((jitter * 37) % 24) - 12, ((jitter * 53) % 24) - 12);
  }

  private updateVignette(cfg: AtmosphereEffectConfig, width: number, height: number): void {
    this.vignetteOverlay.clear();
    if (!cfg.enabled || cfg.opacity <= 0.01 || cfg.intensity <= 0.01) return;

    const color = parseInt(cfg.color.replace("#", ""), 16) || 0x07080d;
    const thickness = 56 * cfg.size;
    const alpha = Math.min(0.7, cfg.opacity * cfg.intensity * 0.55);
    this.vignetteOverlay.rect(-width * 0.5, -height * 0.5, width, height);
    this.vignetteOverlay.stroke({ width: thickness, color, alpha });
  }

  private updateAtmosphericBlur(
    cfg: AtmosphereEffectConfig,
    quality: QualitySettings,
    worldRoot?: Container,
  ): void {
    if (!worldRoot) return;
    const shouldBlur = cfg.enabled && quality.allowBlur && cfg.intensity > 0.02;
    if (shouldBlur) {
      if (!this.worldBlurFilter) {
        this.worldBlurFilter = new BlurFilter({ strength: cfg.intensity * 2.5, quality: 1 });
        worldRoot.filters = [this.worldBlurFilter];
      } else {
        this.worldBlurFilter.strength = cfg.intensity * 2.5 * cfg.size;
      }
    } else if (this.worldBlurFilter) {
      worldRoot.filters = [];
      this.worldBlurFilter.destroy();
      this.worldBlurFilter = null;
    }
  }

  destroy(): void {
    this.softCircleTex?.destroy(true);
    this.puffTex?.destroy(true);
    this.streakTex?.destroy(true);
    this.leafTex?.destroy(true);
    this.rayTex?.destroy(true);
    this.grainTexture?.destroy(true);
    this.particles = [];
  }
}
