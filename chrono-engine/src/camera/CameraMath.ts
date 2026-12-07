import type { CameraMode, CameraState, LayerData } from "../core/types";

export interface ProjectedLayerTransform {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  dofBlur: number;
}

const MODE_CONFIGS: Record<
  CameraMode,
  {
    verticalScale: number;
    horizonBias: number;
    fovMultiplier: number;
    orbitWeight: number;
  }
> = {
  cinematic: { verticalScale: 1.0, horizonBias: 0, fovMultiplier: 1.0, orbitWeight: 1.0 },
  isometric: { verticalScale: 0.86, horizonBias: -45, fovMultiplier: 0.45, orbitWeight: 1.35 },
  lateral: { verticalScale: 1.0, horizonBias: 0, fovMultiplier: 0.65, orbitWeight: 0.6 },
  zenithal: { verticalScale: 0.68, horizonBias: -140, fovMultiplier: 0.3, orbitWeight: 0.4 },
  street_level: { verticalScale: 1.04, horizonBias: 70, fovMultiplier: 1.35, orbitWeight: 1.15 },
};

/**
 * Computes 2.5D perspective and parallax transform for a layer given the active camera state
 * and viewport dimensions. Pure function for deterministic testing and export accuracy.
 */
export function computeLayerProjection(
  layer: LayerData,
  camera: CameraState,
  viewportWidth: number,
  viewportHeight: number,
): ProjectedLayerTransform {
  const modeCfg = MODE_CONFIGS[camera.mode] ?? MODE_CONFIGS.cinematic;
  const centerX = viewportWidth * 0.5;
  const centerY = viewportHeight * 0.5 + modeCfg.horizonBias + camera.tilt * 140;

  // Sky / lighting / atmosphere overlays stay locked or nearly locked to screen
  if (layer.category === "lighting" || layer.category === "atmosphere") {
    return {
      x: centerX + layer.x,
      y: viewportHeight * 0.5 + layer.y,
      scaleX: layer.scaleX,
      scaleY: layer.scaleY,
      rotation: layer.rotation,
      dofBlur: 0,
    };
  }

  // Depth distance relative to camera Z travelling position
  const referenceZ = 220;
  const effectiveDepth = Math.max(35, layer.z - camera.z * 0.85 * modeCfg.fovMultiplier);
  const perspectiveRatio = Math.pow(
    referenceZ / effectiveDepth,
    0.38 * camera.fovScale * modeCfg.fovMultiplier,
  );

  // Parallax displacement scales inversely with depth and respects layer.parallaxSpeed
  const parallaxFactor = layer.parallaxSpeed * camera.parallaxStrength;
  const orbitShift = (layer.z - camera.dofFocusZ) * camera.orbitAngle * 0.28 * modeCfg.orbitWeight;

  const camOffsetX = -camera.x * parallaxFactor + orbitShift;
  const camOffsetY = -camera.y * parallaxFactor * modeCfg.verticalScale;

  const zoomScale = camera.zoom * perspectiveRatio;
  const finalScaleX = layer.scaleX * zoomScale;
  const finalScaleY = layer.scaleY * zoomScale * modeCfg.verticalScale;

  // Apply camera rotation around viewport center
  const cosR = Math.cos(camera.rotation);
  const sinR = Math.sin(camera.rotation);
  const relX = (layer.x + camOffsetX) * zoomScale;
  const relY = (layer.y + camOffsetY) * zoomScale * modeCfg.verticalScale;

  const rotatedX = relX * cosR - relY * sinR;
  const rotatedY = relX * sinR + relY * cosR;

  // Simulated Depth of Field (DOF)
  let dofBlur = 0;
  if (camera.dofEnabled && camera.dofBlurAmount > 0 && layer.category !== "sky") {
    const distFromFocus = Math.abs(layer.z - camera.dofFocusZ);
    if (distFromFocus > camera.dofRange) {
      const excess = (distFromFocus - camera.dofRange) / 300;
      dofBlur = Math.min(camera.dofBlurAmount, excess * camera.dofBlurAmount);
    }
  }

  return {
    x: centerX + rotatedX,
    y: centerY + rotatedY,
    scaleX: finalScaleX,
    scaleY: finalScaleY,
    rotation: layer.rotation + camera.rotation,
    dofBlur,
  };
}
