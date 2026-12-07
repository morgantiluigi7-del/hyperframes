/**
 * Cinematic post-processing chain, selectable by quality:
 *
 *  - draft:  direct render (fast editing, no post).
 *  - high:   MSAA render -> bloom -> film grade (contrast, warm/cool split
 *            toning, vignette, grain, chromatic fringe) -> output.
 *  - cinema: high + ground-truth ambient occlusion (GTAO), larger shadow maps.
 *
 * Grain is driven by `filmTime` (timeline time), never by the wall clock, so
 * renders are deterministic.
 */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";

/** Bokeh depth-of-field whose depth pass ignores the sky background (it would corrupt the packed depth). */
class LensBokehPass extends BokehPass {
  constructor(
    private readonly world: THREE.Scene,
    camera: THREE.Camera,
  ) {
    super(world, camera, { focus: 10, aperture: 0.0004, maxblur: 0.01 });
  }
  override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget,
    deltaTime: number,
    maskActive: boolean,
  ): void {
    const bg = this.world.background;
    this.world.background = null;
    super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
    this.world.background = bg;
  }
}

/** Optical settings of the camera being looked through (film-camera emulation). */
export interface LensState {
  /** Metres to the focus plane; 0/undefined = everything sharp. */
  focusDistance?: number;
  fStop?: number;
  /** Target frame aspect for letterbox bars (e.g. 2.39); 0/undefined = full frame. */
  aspect?: number;
}

export type RenderQuality = "draft" | "high" | "cinema";
export const RENDER_QUALITIES: readonly RenderQuality[] = ["draft", "high", "cinema"];

const FilmGradeShader = {
  name: "ChronoFilmGrade",
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uVignette: { value: 0.32 },
    uGrain: { value: 0.035 },
    uContrast: { value: 1.06 },
    uSaturation: { value: 0.94 },
    uShadowTint: { value: new THREE.Vector3(0.96, 1.0, 1.05) },
    uHighlightTint: { value: new THREE.Vector3(1.04, 1.0, 0.94) },
    uFringe: { value: 0.00035 },
    uLetterbox: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uContrast;
    uniform float uSaturation;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uFringe;
    uniform float uLetterbox;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      // subtle lens chromatic fringe towards the corners
      vec2 off = c * r2 * uFringe * 40.0;
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;
      // linear-light grade (before tone mapping in OutputPass)
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(lum), col, uSaturation);
      float t = smoothstep(0.02, 0.6, lum);
      col *= mix(uShadowTint, uHighlightTint, t);
      col = pow(max(col, 0.0), vec3(uContrast)) * (1.0 + (uContrast - 1.0) * 0.6);
      // vignette
      col *= 1.0 - uVignette * smoothstep(0.08, 0.55, r2 * 1.6);
      // luminance-weighted film grain
      float n = hash(floor(vUv * uResolution) + fract(uTime * 24.0) * 97.0) - 0.5;
      col += n * uGrain * (0.35 + 0.65 * (1.0 - t)) * max(lum, 0.05);
      // anamorphic letterbox (pure black bars, 1px soft edge)
      float edge = 1.0 / uResolution.y;
      col *= smoothstep(uLetterbox - edge, uLetterbox + edge, vUv.y) * smoothstep(uLetterbox - edge, uLetterbox + edge, 1.0 - vUv.y);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export class CinemaPipeline {
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private gtao: GTAOPass | null = null;
  private bloom: UnrealBloomPass | null = null;
  private grade: ShaderPass | null = null;
  private bokeh: LensBokehPass | null = null;
  private lens: LensState = {};
  private size = new THREE.Vector2(1, 1);
  quality: RenderQuality = "high";
  filmTime = 0;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: THREE.Scene,
  ) {}

  setQuality(q: RenderQuality): void {
    if (q === this.quality && (this.composer || q === "draft")) return;
    this.quality = q;
    this.disposeComposer();
    if (q !== "draft") this.buildComposer();
  }

  private buildComposer(): void {
    const target = new THREE.WebGLRenderTarget(this.size.x, this.size.y, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    const composer = new EffectComposer(this.renderer, target);
    const placeholder = new THREE.PerspectiveCamera();
    this.renderPass = new RenderPass(this.scene, placeholder);
    composer.addPass(this.renderPass);
    if (this.quality === "cinema") {
      this.gtao = new GTAOPass(this.scene, placeholder, this.size.x, this.size.y);
      this.gtao.blendIntensity = 0.85;
      this.gtao.updateGtaoMaterial({
        radius: 0.6,
        distanceExponent: 1.5,
        thickness: 1.2,
        scale: 1.1,
        samples: 16,
      });
      this.gtao.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 6,
        rings: 2,
        samples: 16,
      });
      composer.addPass(this.gtao);
    }
    this.bokeh = new LensBokehPass(this.scene, placeholder);
    this.bokeh.enabled = false;
    composer.addPass(this.bokeh);
    this.bloom = new UnrealBloomPass(this.size.clone(), 0.32, 0.55, 0.92);
    composer.addPass(this.bloom);
    this.grade = new ShaderPass(FilmGradeShader);
    composer.addPass(this.grade);
    composer.addPass(new OutputPass());
    this.composer = composer;
    this.applySize();
  }

  private disposeComposer(): void {
    if (!this.composer) return;
    for (const pass of this.composer.passes) pass.dispose();
    this.composer.renderTarget1.dispose();
    this.composer.renderTarget2.dispose();
    this.composer = null;
    this.renderPass = null;
    this.gtao = null;
    this.bloom = null;
    this.grade = null;
    this.bokeh = null;
  }

  setSize(width: number, height: number): void {
    this.size.set(Math.max(1, width), Math.max(1, height));
    this.applySize();
  }

  private applySize(): void {
    if (!this.composer) return;
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(this.size.x, this.size.y);
    if (this.grade)
      (this.grade.uniforms.uResolution.value as THREE.Vector2).set(
        this.size.x * this.renderer.getPixelRatio(),
        this.size.y * this.renderer.getPixelRatio(),
      );
  }

  /** Bloom/grade adapt to the mood: stronger glow at night, softer contrast in overcast. */
  setMood(glow: number, preset: string): void {
    if (this.bloom) {
      // Thresholds are in linear HDR: only real light sources (lamps, sun glints) bloom.
      this.bloom.strength = preset === "night" ? 0.12 + glow * 0.45 : 0.12 + glow * 0.25;
      // A bright dusk sky must not bloom: only lamps and lit windows do.
      this.bloom.threshold =
        preset === "night" || preset === "interior" ? 0.9 : preset === "dusk" ? 2.2 : 2.6;
      this.bloom.radius = 0.5;
    }
    if (this.grade) {
      const u = this.grade.uniforms;
      u.uContrast.value = preset === "overcast" ? 1.02 : 1.07;
      u.uSaturation.value = preset === "night" ? 0.8 : preset === "golden_hour" ? 1.02 : 0.93;
      (u.uHighlightTint.value as THREE.Vector3).set(
        ...((preset === "night" ? [0.98, 1.0, 1.06] : [1.05, 1.0, 0.93]) as [
          number,
          number,
          number,
        ]),
      );
      (u.uShadowTint.value as THREE.Vector3).set(
        ...((preset === "golden_hour" ? [1.0, 0.98, 0.97] : [0.95, 1.0, 1.06]) as [
          number,
          number,
          number,
        ]),
      );
    }
  }

  /** Optics of the camera being looked through (pass {} for the free editor camera). */
  setLens(lens: LensState): void {
    this.lens = lens;
  }

  /** Fraction of the frame height covered by each letterbox bar. */
  private letterbox(): number {
    const target = this.lens.aspect ?? 0;
    const screen = this.size.x / this.size.y;
    return target > screen + 0.01 ? (1 - screen / target) / 2 : 0;
  }

  render(camera: THREE.Camera): void {
    const bar = this.letterbox();
    if (!this.composer || !this.renderPass) {
      // Draft: no post-processing; letterbox with a scissor so framing still matches.
      if (bar > 0) {
        const w = this.size.x;
        const h = this.size.y;
        const b = Math.round(h * bar);
        this.renderer.setScissorTest(false);
        this.renderer.setClearColor(0x000000, 1);
        this.renderer.clear();
        this.renderer.setScissor(0, b, w, h - 2 * b);
        this.renderer.setScissorTest(true);
        this.renderer.render(this.scene, camera);
        this.renderer.setScissorTest(false);
      } else this.renderer.render(this.scene, camera);
      return;
    }
    this.renderPass.camera = camera;
    if (this.gtao) this.gtao.camera = camera;
    if (this.bokeh) {
      const focus = this.lens.focusDistance ?? 0;
      const persp = camera instanceof THREE.PerspectiveCamera ? camera : null;
      this.bokeh.enabled = focus > 0 && !!persp;
      if (persp && focus > 0) {
        this.bokeh.camera = persp;
        // Thin-lens approximation: blur grows with focal length^2 / (f-number * focus distance).
        const mm = 24 / (2 * Math.tan((persp.fov * Math.PI) / 360));
        const n = this.lens.fStop ?? 4;
        const u = this.bokeh.uniforms as Record<string, THREE.IUniform<number>>;
        u.focus.value = focus;
        u.aperture.value = Math.min(
          0.03,
          (0.002 * (mm / 35) ** 2 * (2.8 / n)) / Math.max(0.3, focus),
        );
        u.maxblur.value = this.quality === "cinema" ? 0.014 : 0.01;
      }
    }
    if (this.grade) {
      this.grade.uniforms.uTime.value = this.filmTime;
      this.grade.uniforms.uLetterbox.value = bar;
    }
    this.composer.render();
  }

  dispose(): void {
    this.disposeComposer();
  }
}
