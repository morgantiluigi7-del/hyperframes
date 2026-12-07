/**
 * Procedural canvas textures (browser only). Deterministic: every texture is
 * generated from a seeded PRNG, so the same world always looks the same.
 */
import * as THREE from "three";
import { seededRandom } from "../generators";
import type { BuildingParams, SurfaceTexture } from "../schema";

const cache = new Map<string, THREE.Texture>();

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");
  return [c, ctx];
}

function toTexture(c: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function shade(hex: string, amount: number): string {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amount);
  return `#${c.getHexString()}`;
}

/** Tileable surface texture; 1 tile ≈ `SURFACE_TILE_METRES` metres. */
export const SURFACE_TILE_METRES: Record<SurfaceTexture, number> = {
  none: 4,
  plaster: 4,
  brick: 2,
  stone: 3,
  cobblestone: 2,
  asphalt: 4,
  concrete: 3,
  wood: 2,
  dirt: 6,
  grass: 6,
  metal: 2,
  water: 8,
};

export function surfaceTexture(kind: SurfaceTexture, base: string): THREE.Texture {
  const key = `surface:${kind}:${base}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(256, 256);
  const rand = seededRandom(kind.length * 97 + base.length);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const noise = (count: number, size: number, spread: number) => {
    for (let i = 0; i < count; i++) {
      g.fillStyle = shade(base, (rand() - 0.5) * spread);
      g.globalAlpha = 0.35;
      g.fillRect(rand() * 256, rand() * 256, size * rand() + 1, size * rand() + 1);
    }
    g.globalAlpha = 1;
  };
  switch (kind) {
    case "cobblestone": {
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const x = col * 32 + (row % 2) * 16;
          const y = row * 32;
          g.fillStyle = shade(base, (rand() - 0.5) * 0.12);
          g.beginPath();
          g.roundRect((x % 256) + 2, y + 2, 28, 28, 8);
          g.fill();
          if (x + 32 > 256) {
            g.beginPath();
            g.roundRect(x - 256 + 2, y + 2, 28, 28, 8);
            g.fill();
          }
        }
      }
      g.strokeStyle = shade(base, -0.18);
      g.globalAlpha = 0.5;
      g.lineWidth = 2;
      for (let row = 0; row <= 8; row++) {
        g.beginPath();
        g.moveTo(0, row * 32);
        g.lineTo(256, row * 32);
        g.stroke();
      }
      g.globalAlpha = 1;
      noise(500, 3, 0.15);
      break;
    }
    case "brick": {
      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 5; col++) {
          g.fillStyle = shade(base, (rand() - 0.5) * 0.12);
          g.fillRect(col * 64 + (row % 2) * 32 - 32 + 2, row * 16 + 2, 60, 12);
          g.fillRect(col * 64 + (row % 2) * 32 + 256 - 32 + 2, row * 16 + 2, 60, 12);
        }
      }
      noise(300, 2, 0.2);
      break;
    }
    case "stone": {
      for (let row = 0; row < 6; row++) {
        let x = -rand() * 40;
        while (x < 256) {
          const w = 40 + rand() * 50;
          g.fillStyle = shade(base, (rand() - 0.5) * 0.1);
          g.fillRect(x + 2, row * 43 + 2, w - 4, 39);
          x += w;
        }
      }
      noise(400, 3, 0.12);
      break;
    }
    case "wood": {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = shade(base, (rand() - 0.5) * 0.14);
        g.fillRect(0, i * 32 + 1, 256, 30);
        g.strokeStyle = shade(base, -0.15);
        g.globalAlpha = 0.25;
        for (let k = 0; k < 6; k++) {
          g.beginPath();
          const y = i * 32 + 4 + rand() * 24;
          g.moveTo(0, y);
          g.bezierCurveTo(80, y + 3, 170, y - 3, 256, y);
          g.stroke();
        }
        g.globalAlpha = 1;
      }
      break;
    }
    case "concrete":
      noise(1600, 3, 0.12);
      g.strokeStyle = shade(base, -0.12);
      g.globalAlpha = 0.4;
      g.strokeRect(0, 0, 256, 128);
      g.strokeRect(0, 128, 256, 128);
      g.globalAlpha = 1;
      break;
    case "asphalt":
      noise(3000, 2, 0.2);
      break;
    case "dirt":
      noise(2000, 4, 0.22);
      break;
    case "grass":
      for (let i = 0; i < 3000; i++) {
        g.strokeStyle = shade(base, (rand() - 0.4) * 0.25);
        g.beginPath();
        const x = rand() * 256;
        const y = rand() * 256;
        g.moveTo(x, y);
        g.lineTo(x + (rand() - 0.5) * 3, y - 4 - rand() * 4);
        g.stroke();
      }
      break;
    case "metal":
      noise(800, 6, 0.1);
      g.strokeStyle = shade(base, 0.1);
      for (let i = 0; i < 4; i++) g.strokeRect(i * 64 + 1, 1, 62, 254);
      break;
    case "plaster":
    case "none":
    default:
      noise(1200, 4, 0.08);
  }
  const t = toTexture(c);
  cache.set(key, t);
  return t;
}

/** The front facade of a building: windows, balconies, shopfront and sign painted in. */
export function facadeTexture(
  p: BuildingParams,
  face: "front" | "side",
  widthMetres: number,
): THREE.Texture {
  const key = `facade:${face}:${widthMetres.toFixed(2)}:${JSON.stringify(p)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const pxPerM = 32;
  const height = p.floors * p.floorHeight + 1.2;
  const W = Math.min(2048, Math.max(64, Math.round(widthMetres * pxPerM)));
  const H = Math.min(2048, Math.max(64, Math.round(height * pxPerM)));
  const sx = W / widthMetres;
  const sy = H / height;
  const [c, g] = canvas(W, H);
  const rand = seededRandom(p.seed + (face === "side" ? 7 : 0));
  const wall =
    p.style === "industrial"
      ? surfaceTexture("brick", p.facadeColor)
      : p.style === "bunker_block"
        ? surfaceTexture("concrete", p.facadeColor)
        : surfaceTexture(p.style === "classical" ? "stone" : "plaster", p.facadeColor);
  const pattern = g.createPattern(wall.image as HTMLCanvasElement, "repeat");
  g.fillStyle = pattern ?? p.facadeColor;
  g.fillRect(0, 0, W, H);
  const y = (metresFromBottom: number) => H - metresFromBottom * sy;

  // cornice + parapet band
  g.fillStyle = p.trimColor;
  g.fillRect(0, 0, W, 1.2 * sy * 0.6);
  g.fillStyle = shade(p.trimColor, -0.2);
  g.fillRect(0, 1.2 * sy * 0.6, W, 4);

  if (p.style === "bunker_block") {
    // gun slits
    g.fillStyle = p.windowColor;
    const slits = Math.max(1, Math.floor(widthMetres / 3));
    for (let i = 0; i < slits; i++) {
      const cx = ((i + 0.5) * widthMetres) / slits;
      g.fillRect((cx - 0.6) * sx, y(p.floorHeight * 0.65), 1.2 * sx, 0.25 * sy);
    }
  } else {
    const bayWidth = p.style === "industrial" ? 4 : p.style === "modest" ? 2.6 : 3;
    const bays = Math.max(1, Math.floor(widthMetres / bayWidth));
    const effectiveBays = face === "side" ? Math.max(1, Math.floor(bays / 2)) : bays;
    for (let floor = 0; floor < p.floors; floor++) {
      const base = floor * p.floorHeight;
      // string course between floors
      if (floor > 0 && p.style !== "modest") {
        g.fillStyle = shade(p.trimColor, -0.05);
        g.fillRect(0, y(base) - 3, W, 5);
      }
      const isShop = floor === 0 && p.shopfront && face === "front";
      for (let b = 0; b < effectiveBays; b++) {
        const cx = ((b + 0.5) * widthMetres) / effectiveBays;
        if (isShop) {
          const w = (widthMetres / effectiveBays) * 0.72;
          g.fillStyle = shade(p.trimColor, -0.35);
          g.fillRect(
            (cx - w / 2 - 0.12) * sx,
            y(base + p.floorHeight * 0.8),
            (w + 0.24) * sx,
            p.floorHeight * 0.8 * sy,
          );
          g.fillStyle = shade(p.windowColor, 0.08);
          g.fillRect(
            (cx - w / 2) * sx,
            y(base + p.floorHeight * 0.75),
            w * sx,
            p.floorHeight * 0.75 * sy,
          );
          g.strokeStyle = shade(p.trimColor, -0.4);
          g.lineWidth = 2;
          g.strokeRect(
            (cx - w / 2) * sx,
            y(base + p.floorHeight * 0.75),
            w * sx,
            p.floorHeight * 0.75 * sy,
          );
          continue;
        }
        const ww = p.style === "industrial" ? 2.6 : 1.1;
        const wh =
          p.style === "industrial"
            ? p.floorHeight * 0.6
            : p.floorHeight * (floor === 0 ? 0.55 : 0.62);
        const wy = base + (p.floorHeight - wh) * (floor === 0 ? 0.6 : 0.45);
        // frame
        g.fillStyle = p.trimColor;
        g.fillRect(
          (cx - ww / 2 - 0.12) * sx,
          y(wy + wh + 0.25),
          (ww + 0.24) * sx,
          (wh + 0.35) * sy,
        );
        // glass with a little variation (some lit, some shuttered)
        const r = rand();
        g.fillStyle = r < 0.2 ? "#5a4632" : r < 0.32 ? "#e8c27a" : p.windowColor;
        g.fillRect((cx - ww / 2) * sx, y(wy + wh), ww * sx, wh * sy);
        g.strokeStyle = shade(p.trimColor, -0.25);
        g.lineWidth = Math.max(1, sx * 0.05);
        g.beginPath();
        g.moveTo(cx * sx, y(wy + wh));
        g.lineTo(cx * sx, y(wy));
        g.moveTo((cx - ww / 2) * sx, y(wy + wh * 0.62));
        g.lineTo((cx + ww / 2) * sx, y(wy + wh * 0.62));
        g.stroke();
        // pediment over windows for classical styles
        if ((p.style === "madrid_1919" || p.style === "classical") && floor > 0) {
          g.fillStyle = shade(p.trimColor, 0.03);
          g.fillRect((cx - ww / 2 - 0.25) * sx, y(wy + wh + 0.45), (ww + 0.5) * sx, 0.18 * sy);
        }
      }
    }
    if (p.shopfront && face === "front" && p.shopSign) {
      g.fillStyle = "#2a1d14";
      const sw = Math.min(widthMetres * 0.8, p.shopSign.length * 0.5 + 1);
      const sh = 0.55;
      g.fillRect((widthMetres / 2 - sw / 2) * sx, y(p.floorHeight * 0.95), sw * sx, sh * sy);
      g.fillStyle = "#e9c66a";
      g.font = `bold ${Math.round(sh * sy * 0.62)}px Georgia, serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(p.shopSign, (widthMetres / 2) * sx, y(p.floorHeight * 0.95 - sh / 2));
    }
  }
  // soft grime at street level
  const grime = g.createLinearGradient(0, H, 0, H - 1.5 * sy);
  grime.addColorStop(0, "rgba(40,30,20,0.35)");
  grime.addColorStop(1, "rgba(40,30,20,0)");
  g.fillStyle = grime;
  g.fillRect(0, H - 1.5 * sy, W, 1.5 * sy);
  const t = toTexture(c, false);
  cache.set(key, t);
  return t;
}

export function skyTexture(top: string, horizon: string): THREE.Texture {
  const key = `sky:${top}:${horizon}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(4, 256);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(0.75, horizon);
  grad.addColorStop(1, horizon);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const t = toTexture(c, false);
  cache.set(key, t);
  return t;
}

export function labelTexture(text: string, color: string, bg: string): THREE.Texture {
  const key = `label:${text}:${color}:${bg}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(256, 160);
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 160);
  g.strokeStyle = shade(bg, -0.3);
  g.lineWidth = 6;
  g.strokeRect(3, 3, 250, 154);
  g.fillStyle = color;
  g.font = "bold 28px Georgia, serif";
  g.textAlign = "center";
  g.fillText(text, 128, 90);
  const t = toTexture(c, false);
  cache.set(key, t);
  return t;
}

/** A detailed map texture (for map tables and wall maps). */
export function mapTexture(): THREE.Texture {
  const hit = cache.get("map");
  if (hit) return hit;
  const [c, g] = canvas(512, 360);
  const rand = seededRandom(1936);
  g.fillStyle = "#e4d6b0";
  g.fillRect(0, 0, 512, 360);
  g.strokeStyle = "#7d9bb0";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, 220);
  g.bezierCurveTo(140, 160, 260, 300, 512, 210);
  g.stroke();
  g.strokeStyle = "#a58c62";
  g.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    g.ellipse(
      120 + rand() * 300,
      60 + rand() * 240,
      30 + rand() * 50,
      18 + rand() * 30,
      rand() * 3,
      0,
      Math.PI * 2,
    );
    g.stroke();
  }
  g.strokeStyle = "#555";
  g.globalAlpha = 0.3;
  for (let x = 0; x < 512; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 360);
    g.stroke();
  }
  for (let y = 0; y < 360; y += 64) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(512, y);
    g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? "#a32020" : "#204aa3";
    const x = 80 + rand() * 360;
    const y = 50 + rand() * 260;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 16, y + 6);
    g.lineTo(x, y + 12);
    g.fill();
  }
  g.strokeStyle = "#a32020";
  g.lineWidth = 3;
  g.setLineDash([10, 6]);
  g.beginPath();
  g.moveTo(90, 300);
  g.bezierCurveTo(200, 230, 260, 160, 420, 90);
  g.stroke();
  const t = toTexture(c, false);
  cache.set("map", t);
  return t;
}
