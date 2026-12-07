/**
 * Core data models and contracts for CHRONO ENGINE 2.5D.
 * Designed for serialization, deterministic animation, and modular extension.
 */

export type RendererBackend = "webgl" | "webgpu";
export type QualityMode = "low" | "medium" | "high";

export type LayerCategory =
  | "sky"
  | "far"
  | "midground"
  | "street"
  | "foreground"
  | "animated"
  | "lighting"
  | "atmosphere";

export interface LayerData {
  id: string;
  name: string;
  category: LayerCategory;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  z: number; // Depth value: higher = closer or further depending on convention; here 0 = camera plane, positive = deeper into scene (0..2000)
  opacity: number; // 0..1
  parallaxSpeed: number; // 0 = static sky, 1 = world space, >1 = foreground speed
  rotation: number; // radians
  blur: number; // optional blur in px (0 = off)
  visible: boolean;
  locked: boolean;
  renderOrder: number;
  cacheAsStatic: boolean;
}

export type ObjectPrimitiveType =
  | "sprite"
  | "building_facade"
  | "iso_block"
  | "ground_plane"
  | "street_lamp"
  | "tree"
  | "archway"
  | "prop"
  | "silhouette"
  | "group";

export interface ProceduralStyle {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  windowColor?: string;
  roofColor?: string;
  width: number;
  height: number;
  depth?: number; // Extrusion depth for 2.5D perspective/isometric blocks
  floors?: number;
  columns?: number;
  seed?: number;
  castShadow?: boolean;
  shadowLength?: number;
  shadowAngle?: number;
  label?: string;
}

export interface SceneObjectData {
  id: string;
  name: string;
  layerId: string;
  parentId?: string | null;
  type: ObjectPrimitiveType;
  assetId?: string; // Reference to AssetManager entry
  x: number;
  y: number;
  z: number; // Local depth for Z-sorting & occlusion inside layer
  scaleX: number;
  scaleY: number;
  rotation: number; // radians
  opacity: number;
  tint: string; // Hex color '#ffffff'
  anchorX: number;
  anchorY: number;
  visible: boolean;
  locked: boolean;
  blur: number;
  castShadow: boolean;
  shadowOpacity: number;
  shadowSkew: number;
  shadowScaleY: number;
  emissiveLight?: {
    enabled: boolean;
    color: string;
    radius: number;
    intensity: number;
    offsetX: number;
    offsetY: number;
  };
  procedural?: ProceduralStyle;
  tags: string[];
  /** Optional simple idle animation */
  idleMotion?: {
    type: "none" | "sway" | "bob" | "flicker" | "drift";
    amplitude: number;
    speed: number;
    phase: number;
  };
}

export type CameraMode = "cinematic" | "isometric" | "lateral" | "zenithal" | "street_level";

export interface CameraState {
  x: number;
  y: number;
  z: number; // Travelling / dolly forward-backward depth (-500..1500)
  zoom: number; // 0.2..5.0
  rotation: number; // radians
  orbitAngle: number; // simulated orbital yaw (-1..1)
  tilt: number; // simulated vertical pitch (-1..1)
  fovScale: number; // perspective strength for 2.5D projection (0.1..2.0)
  mode: CameraMode;
  targetObjectId: string | null;
  followSmoothing: number; // 0.01..1.0
  dofEnabled: boolean;
  dofFocusZ: number;
  dofRange: number;
  dofBlurAmount: number;
  parallaxStrength: number; // 0..2
}

export type LightType = "directional" | "point" | "interior_warm" | "night_cool" | "rim";

export interface LightSourceData {
  id: string;
  name: string;
  type: LightType;
  x: number;
  y: number;
  z: number;
  color: string;
  intensity: number; // 0..3
  radius: number; // for point/warm/cool
  angle: number; // radians for directional/rim
  enabled: boolean;
  flicker?: number; // 0..1 for gas lamps/candles
}

export interface LightingConfig {
  ambientColor: string;
  ambientIntensity: number; // 0..1
  sunAngle: number; // degrees 0..360
  sunColor: string;
  sunIntensity: number; // 0..2
  timeOfDay: number; // 0..24 hours (cycle day/night)
  dayNightAutoCycle: boolean;
  dayNightSpeed: number; // hours per second
  shadowsEnabled: boolean;
  shadowColor: string;
  shadowGlobalOpacity: number;
  shadowGlobalAngle: number; // degrees
  gradientOverlayTop: string;
  gradientOverlayBottom: string;
  gradientOpacity: number;
  vignetteIntensity: number; // 0..1
  vignetteRadius: number; // 0.2..1.5
  maskLightingEnabled: boolean;
  lights: LightSourceData[];
}

export type AtmosphereEffectType =
  | "fog"
  | "dust"
  | "smoke"
  | "rain"
  | "snow"
  | "particles"
  | "light_rays"
  | "clouds"
  | "leaves"
  | "wind"
  | "atmospheric_blur"
  | "film_grain"
  | "vignette";

export interface AtmosphereEffectConfig {
  type: AtmosphereEffectType;
  enabled: boolean;
  intensity: number; // 0..1
  speed: number; // 0..5
  size: number; // 0.1..4
  density: number; // 0..1
  opacity: number; // 0..1
  color: string;
  direction?: number; // degrees
}

export type AtmosphereConfig = Record<AtmosphereEffectType, AtmosphereEffectConfig>;

export type EasingType = "linear" | "easeIn" | "easeOut" | "easeInOut" | "cubic" | "smooth";

export type AnimationTargetType = "camera" | "object" | "layer" | "lighting" | "atmosphere";

export interface Keyframe {
  id: string;
  time: number; // seconds
  value: number;
  easing: EasingType;
}

export interface KeyframeTrack {
  id: string;
  targetType: AnimationTargetType;
  targetId: string; // 'camera', object.id, layer.id, 'lighting', or effect type
  property: string; // e.g., 'x', 'y', 'z', 'zoom', 'opacity', 'scaleX', 'rotation', 'sunIntensity', 'intensity'
  keyframes: Keyframe[];
  enabled: boolean;
}

export type AssetCategory =
  | "architecture"
  | "streets"
  | "nature"
  | "lighting"
  | "characters_silhouettes"
  | "vehicles"
  | "interiors"
  | "industrial_war"
  | "sky_backgrounds"
  | "imported";

export interface AssetItem {
  id: string;
  name: string;
  category: AssetCategory;
  source: "procedural" | "image";
  mimeType?: "image/png" | "image/jpeg" | "image/webp" | "image/svg+xml";
  dataUrl?: string; // Embedded data URL for portable project JSON
  width: number;
  height: number;
  defaultType: ObjectPrimitiveType;
  procedural?: ProceduralStyle;
  tags: string[];
}

export type ScenarioPresetType =
  | "historical_city"
  | "ancient_street"
  | "metro_station"
  | "bunker"
  | "trenches"
  | "building_exterior"
  | "interior_room"
  | "forest"
  | "mountains"
  | "battlefield"
  | "harbor"
  | "factory"
  | "monument"
  | "urban_plaza";

export type CameraPresetType =
  | "establishing_shot"
  | "slow_cinematic_push"
  | "street_tracking"
  | "aerial_reveal"
  | "dramatic_zoom"
  | "historical_reconstruction"
  | "interior_exploration";

export interface SceneData {
  id: string;
  name: string;
  description: string;
  duration: number; // seconds
  fps: 24 | 25 | 30 | 50 | 60;
  width: number;
  height: number;
  backgroundColor: string;
  layers: LayerData[];
  objects: SceneObjectData[];
  camera: CameraState;
  lighting: LightingConfig;
  atmosphere: AtmosphereConfig;
  tracks: KeyframeTrack[];
}

export interface ProjectData {
  version: string;
  name: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  activeSceneId: string;
  scenes: SceneData[];
  assets: AssetItem[];
  qualityMode: QualityMode;
  preferredBackend: RendererBackend;
}

export type ExportFormat = "webm" | "png_sequence" | "png_frame" | "json" | "mp4_ffmpeg";

export type ExportResolutionPreset = "1920x1080" | "1080x1920" | "2560x1440" | "3840x2160";

export type FpsOption = 24 | 25 | 30 | 50 | 60;

export interface ExportOptions {
  format: ExportFormat;
  resolution: ExportResolutionPreset;
  fps: FpsOption;
  startTime: number;
  endTime: number;
  quality: number; // 0.1..1.0
  filename: string;
}

export interface PerformanceMetrics {
  fps: number;
  frameTimeMs: number;
  backend: RendererBackend;
  qualityMode: QualityMode;
  objectCount: number;
  visibleObjectCount: number;
  particleCount: number;
  textureCount: number;
  memoryMbEstimate: number;
}
