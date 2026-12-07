/**
 * Sky and image-based lighting.
 *
 * Outdoor presets (day, golden hour, dusk, overcast) use a physical
 * atmosphere (Rayleigh + Mie scattering, procedural clouds) aimed at the scene
 * sun; night and interior use a painted gradient with stars. Whatever the sky,
 * it is pre-filtered into a PMREM environment map so every PBR surface —
 * glass, iron, wet setts, zinc — reflects the right sky.
 */
import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import type { Environment } from "../schema";
import { seededRandom } from "../generators";

interface SkySettings {
  turbidity: number;
  rayleigh: number;
  mie: number;
  mieG: number;
  clouds: number;
  envIntensity: number;
  background: number;
  glow: number;
}

const SETTINGS: Record<Environment["preset"], SkySettings | null> = {
  day: {
    turbidity: 3.2,
    rayleigh: 1.1,
    mie: 0.004,
    mieG: 0.8,
    clouds: 0.35,
    envIntensity: 0.16,
    background: 0.42,
    glow: 0,
  },
  golden_hour: {
    turbidity: 6,
    rayleigh: 2.6,
    mie: 0.006,
    mieG: 0.86,
    clouds: 0.3,
    envIntensity: 0.16,
    background: 0.5,
    glow: 0.15,
  },
  dusk: {
    turbidity: 8,
    rayleigh: 3.4,
    mie: 0.008,
    mieG: 0.9,
    clouds: 0.4,
    envIntensity: 0.12,
    background: 0.6,
    glow: 0.7,
  },
  overcast: {
    turbidity: 14,
    rayleigh: 0.6,
    mie: 0.02,
    mieG: 0.7,
    clouds: 0.95,
    envIntensity: 0.2,
    background: 0.55,
    glow: 0.12,
  },
  night: null,
  interior: null,
};

/** Brightness multiplier for windows, lanterns and shops by preset. */
export function nightGlowFor(preset: Environment["preset"]): number {
  if (preset === "night") return 1;
  if (preset === "interior") return 0.5;
  return SETTINGS[preset]?.glow ?? 0;
}

function starTexture(top: string, horizon: string): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, top);
  grad.addColorStop(0.5, top);
  grad.addColorStop(1, horizon);
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 512);
  const rand = seededRandom(1919);
  for (let i = 0; i < 900; i++) {
    const y = rand() * 240;
    const a = 0.25 + rand() * 0.75 * (1 - y / 260);
    g.fillStyle = `rgba(255,${235 + Math.floor(rand() * 20)},${210 + Math.floor(rand() * 45)},${a})`;
    const s = rand() < 0.05 ? 2 : 1;
    g.fillRect(rand() * 1024, y, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

export class Atmosphere {
  private sky = new Sky();
  private skyScene = new THREE.Scene();
  private cubeTarget = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
  private cubeCamera = new THREE.CubeCamera(1, 3000, this.cubeTarget);
  private pmrem: THREE.PMREMGenerator;
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private gradient: THREE.Texture | null = null;
  private key = "";
  /** Night-glow level of the current environment (0..1). */
  glow = 0;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: THREE.Scene,
  ) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.sky.scale.setScalar(2000);
    this.sky.material.uniforms.showSunDisc.value = 0;
    this.skyScene.add(this.sky);
  }

  /** Updates the sky for the environment and the sun direction (light position). */
  update(env: Environment, sunPosition: THREE.Vector3 | null): void {
    const sun = (sunPosition ?? new THREE.Vector3(40, 60, 25)).clone().normalize();
    const key = JSON.stringify([
      env.preset,
      env.skyColor,
      env.horizonColor,
      sun.toArray().map((v) => v.toFixed(3)),
    ]);
    this.glow = nightGlowFor(env.preset);
    if (key === this.key) return;
    this.key = key;
    const s = SETTINGS[env.preset];
    this.envTarget?.dispose();
    if (s) {
      const u = this.sky.material.uniforms;
      u.turbidity.value = s.turbidity;
      u.rayleigh.value = s.rayleigh;
      u.mieCoefficient.value = s.mie;
      u.mieDirectionalG.value = s.mieG;
      u.cloudCoverage.value = s.clouds;
      u.cloudDensity.value = env.preset === "overcast" ? 0.85 : 0.45;
      u.sunPosition.value.copy(sun);
      // Bake the (HDR, very bright) atmosphere into a cube map once, then show
      // and light with it at calibrated intensities.
      this.cubeCamera.update(this.renderer, this.skyScene);
      this.scene.background = this.cubeTarget.texture;
      this.scene.backgroundIntensity = s.background;
      this.envTarget = this.pmrem.fromCubemap(this.cubeTarget.texture);
      this.scene.environmentIntensity = s.envIntensity;
    } else {
      this.gradient?.dispose();
      this.gradient = starTexture(env.skyColor, env.horizonColor);
      this.scene.background = this.gradient;
      this.scene.backgroundIntensity = 1;
      this.envTarget = this.pmrem.fromEquirectangular(this.gradient);
      this.scene.environmentIntensity = env.preset === "night" ? 0.5 : 0.35;
    }
    this.scene.environment = this.envTarget.texture;
  }

  /** Sets the cloud drift (deterministic: driven by timeline time). */
  setTime(t: number): void {
    // Clouds are baked with the sky; re-bake only on large jumps to keep frames cheap.
    const u = this.sky.material.uniforms;
    if (Math.abs(u.time.value - t) < 2) return;
    u.time.value = t;
    if (this.scene.background === this.cubeTarget.texture)
      this.cubeCamera.update(this.renderer, this.skyScene);
  }

  dispose(): void {
    this.envTarget?.dispose();
    this.cubeTarget.dispose();
    this.pmrem.dispose();
  }
}
