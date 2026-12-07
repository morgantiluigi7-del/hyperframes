import type { CameraMode, CameraState, SceneObjectData } from "../core/types";
import type { LayerSystem } from "../layers/LayerSystem";
import { computeLayerProjection } from "./CameraMath";

export function createDefaultCameraState(): CameraState {
  return {
    x: 0,
    y: 0,
    z: 0,
    zoom: 1,
    rotation: 0,
    orbitAngle: 0,
    tilt: 0,
    fovScale: 1.0,
    mode: "cinematic",
    targetObjectId: null,
    followSmoothing: 0.14,
    dofEnabled: false,
    dofFocusZ: 240,
    dofRange: 140,
    dofBlurAmount: 3.5,
    parallaxStrength: 1.0,
  };
}

/**
 * Controls 2.5D camera state, smooth object tracking, projection modes, and per-layer parallax + DOF.
 */
export class CameraSystem {
  private smoothedX = 0;
  private smoothedY = 0;
  private smoothedZ = 0;
  private smoothedZoom = 1;
  private smoothedRotation = 0;
  private smoothedOrbit = 0;
  private smoothedTilt = 0;
  private hasSyncedOnce = false;

  resetSmoothing(camera: CameraState): void {
    this.smoothedX = camera.x;
    this.smoothedY = camera.y;
    this.smoothedZ = camera.z;
    this.smoothedZoom = camera.zoom;
    this.smoothedRotation = camera.rotation;
    this.smoothedOrbit = camera.orbitAngle;
    this.smoothedTilt = camera.tilt;
    this.hasSyncedOnce = true;
  }

  setMode(camera: CameraState, mode: CameraMode): void {
    camera.mode = mode;
    if (mode === "isometric") {
      camera.tilt = -0.15;
      camera.orbitAngle = 0.25;
    } else if (mode === "zenithal") {
      camera.tilt = -0.45;
      camera.orbitAngle = 0;
    } else if (mode === "street_level") {
      camera.tilt = 0.12;
      camera.orbitAngle = 0;
    } else {
      camera.tilt = 0;
    }
  }

  /**
   * Updates camera smoothing and projects every layer onto the Pixi stage.
   * Passing immediate=true bypasses damping (used by deterministic export and scrubbing).
   */
  update(
    camera: CameraState,
    layers: LayerSystem,
    objects: SceneObjectData[],
    viewportWidth: number,
    viewportHeight: number,
    allowBlur: boolean,
    immediate = false,
  ): void {
    // Follow target object if configured
    if (camera.targetObjectId) {
      const target = objects.find((o) => o.id === camera.targetObjectId);
      if (target) {
        camera.x = target.x;
        camera.y = target.y;
      }
    }

    if (!this.hasSyncedOnce || immediate) {
      this.resetSmoothing(camera);
    } else {
      const s = Math.max(0.02, Math.min(1, camera.followSmoothing));
      this.smoothedX += (camera.x - this.smoothedX) * s;
      this.smoothedY += (camera.y - this.smoothedY) * s;
      this.smoothedZ += (camera.z - this.smoothedZ) * s;
      this.smoothedZoom += (camera.zoom - this.smoothedZoom) * s;
      this.smoothedRotation += (camera.rotation - this.smoothedRotation) * s;
      this.smoothedOrbit += (camera.orbitAngle - this.smoothedOrbit) * s;
      this.smoothedTilt += (camera.tilt - this.smoothedTilt) * s;
    }

    const effectiveCam: CameraState = {
      ...camera,
      x: this.smoothedX,
      y: this.smoothedY,
      z: this.smoothedZ,
      zoom: Math.max(0.15, this.smoothedZoom),
      rotation: this.smoothedRotation,
      orbitAngle: this.smoothedOrbit,
      tilt: this.smoothedTilt,
    };

    for (const rt of layers.getAllRuntimes()) {
      const proj = computeLayerProjection(rt.data, effectiveCam, viewportWidth, viewportHeight);
      rt.container.position.set(proj.x, proj.y);
      rt.container.scale.set(proj.scaleX, proj.scaleY);
      rt.container.rotation = proj.rotation;

      if (allowBlur) {
        const totalBlur = Math.max(rt.data.blur, proj.dofBlur);
        layers.applyBlur(rt, totalBlur);
      } else {
        layers.applyBlur(rt, 0);
      }
    }
  }
}
