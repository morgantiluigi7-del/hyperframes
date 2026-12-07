/**
 * CINEMATOGRAPHY — a library of film shots planned as pure functions.
 *
 * Every shot is computed from the subject (an entity or a point): its ground
 * position, height, footprint radius and facing. The result is a camera
 * (lens, depth of field, roll, letterbox, handheld shake) plus densely
 * sampled keyframes interpolated with Catmull-Rom splines, so moves are
 * silky and fully deterministic. The `createShot` and `createCinematicSequence`
 * operations wrap this module, so editor, AI agents and scripts all share it.
 *
 * Shot vocabulary (Spanish names in the UI):
 *   establishing      plano general de situación (wide, slow push)
 *   crane_up          grúa ascendente (boom rises and pulls back, tilt down)
 *   crane_down        grúa descendente (from the rooftops down to eye level)
 *   worms_eye         cámara subterránea (lens at ground level, extreme low angle)
 *   low_tracking      travelling rasante (lateral, 45 cm above the ground)
 *   dolly_in          travelling de acercamiento
 *   pull_back         travelling de retroceso con revelación
 *   truck             travelling lateral
 *   arc               arco / órbita alrededor del sujeto
 *   drone             vuelo de dron (descending approach from the sky)
 *   tracking          seguimiento de un personaje animado
 *   dolly_zoom        efecto vértigo (dolly in + zoom out)
 *   handheld          cámara en mano (documentary shake)
 *   top_down          plano cenital con giro
 *   over_shoulder     plano sobre el hombro
 *   rack_focus        cambio de foco (foreground → subject)
 *   dutch             plano holandés (tilted horizon)
 *   whip_pan          barrido rápido entre dos puntos
 *   steadicam         steadicam caminando hacia el sujeto
 *   close_up          primer plano con poca profundidad de campo
 */
import type { Entity, Keyframe, Vec3, WorldScene } from "./schema";
import { ASSET_CATALOG } from "./assets";

export type ShotType =
  | "establishing"
  | "crane_up"
  | "crane_down"
  | "worms_eye"
  | "low_tracking"
  | "dolly_in"
  | "pull_back"
  | "truck"
  | "arc"
  | "drone"
  | "tracking"
  | "dolly_zoom"
  | "handheld"
  | "top_down"
  | "over_shoulder"
  | "rack_focus"
  | "dutch"
  | "whip_pan"
  | "steadicam"
  | "close_up";

export interface ShotInfo {
  type: ShotType;
  label: string;
  description: string;
  lens: number;
  duration: number;
  fStop: number;
}

export const SHOT_TYPES: readonly ShotInfo[] = [
  {
    type: "establishing",
    label: "Plano general de situación",
    description: "Gran angular alto y lejano con un empuje lento: sitúa al espectador.",
    lens: 24,
    duration: 8,
    fStop: 8,
  },
  {
    type: "crane_up",
    label: "Grúa ascendente",
    description:
      "El brazo de la grúa sube y retrocede desde la altura de los ojos hasta los tejados.",
    lens: 28,
    duration: 9,
    fStop: 5.6,
  },
  {
    type: "crane_down",
    label: "Grúa descendente",
    description:
      "Desde los tejados la grúa baja hasta la altura de los ojos y termina en el sujeto.",
    lens: 28,
    duration: 9,
    fStop: 5.6,
  },
  {
    type: "worms_eye",
    label: "Cámara subterránea",
    description: "Objetivo a ras de suelo, contrapicado extremo: el sujeto domina el encuadre.",
    lens: 16,
    duration: 7,
    fStop: 4,
  },
  {
    type: "low_tracking",
    label: "Travelling rasante",
    description: "Travelling lateral a 45 cm del suelo con gran angular.",
    lens: 24,
    duration: 8,
    fStop: 4,
  },
  {
    type: "dolly_in",
    label: "Travelling de acercamiento",
    description: "La cámara avanza hacia el sujeto; el foco le sigue.",
    lens: 35,
    duration: 7,
    fStop: 2.8,
  },
  {
    type: "pull_back",
    label: "Retroceso con revelación",
    description: "Empieza cerca del sujeto y retrocede subiendo para revelar el entorno.",
    lens: 28,
    duration: 9,
    fStop: 4,
  },
  {
    type: "truck",
    label: "Travelling lateral",
    description: "Desplazamiento paralelo a la fachada o al sujeto.",
    lens: 35,
    duration: 8,
    fStop: 4,
  },
  {
    type: "arc",
    label: "Arco / órbita",
    description: "La cámara gira 120° alrededor del sujeto mientras sube ligeramente.",
    lens: 35,
    duration: 10,
    fStop: 4,
  },
  {
    type: "drone",
    label: "Vuelo de dron",
    description: "Aproximación aérea descendente desde el cielo hasta el sujeto.",
    lens: 24,
    duration: 10,
    fStop: 11,
  },
  {
    type: "tracking",
    label: "Seguimiento",
    description: "Sigue a un personaje animado por su línea de tiempo, desde un lateral.",
    lens: 35,
    duration: 10,
    fStop: 2.8,
  },
  {
    type: "dolly_zoom",
    label: "Efecto vértigo",
    description: "Dolly hacia el sujeto mientras el zoom se abre: el fondo se deforma.",
    lens: 70,
    duration: 5,
    fStop: 5.6,
  },
  {
    type: "handheld",
    label: "Cámara en mano",
    description: "Movimiento documental con vibración natural.",
    lens: 35,
    duration: 7,
    fStop: 2.8,
  },
  {
    type: "top_down",
    label: "Plano cenital",
    description: "Vista vertical desde arriba con un giro lento y descenso.",
    lens: 35,
    duration: 9,
    fStop: 8,
  },
  {
    type: "over_shoulder",
    label: "Sobre el hombro",
    description: "Detrás del hombro del sujeto mirando a otro personaje u objeto.",
    lens: 50,
    duration: 6,
    fStop: 2,
  },
  {
    type: "rack_focus",
    label: "Cambio de foco",
    description: "Cámara fija; el foco pasa del primer término al sujeto.",
    lens: 85,
    duration: 6,
    fStop: 1.4,
  },
  {
    type: "dutch",
    label: "Plano holandés",
    description: "Horizonte inclinado que transmite tensión, con empuje lento.",
    lens: 28,
    duration: 6,
    fStop: 4,
  },
  {
    type: "whip_pan",
    label: "Barrido",
    description: "Panorámica rapidísima desde otro punto hasta el sujeto.",
    lens: 35,
    duration: 4,
    fStop: 5.6,
  },
  {
    type: "steadicam",
    label: "Steadicam",
    description: "Caminando hacia el sujeto con un balanceo suave.",
    lens: 28,
    duration: 9,
    fStop: 4,
  },
  {
    type: "close_up",
    label: "Primer plano",
    description: "Teleobjetivo con poca profundidad de campo y empuje muy lento.",
    lens: 85,
    duration: 6,
    fStop: 1.8,
  },
];

export const SHOT_TYPE_IDS: readonly ShotType[] = SHOT_TYPES.map((s) => s.type);

export function shotInfo(type: ShotType): ShotInfo {
  return SHOT_TYPES.find((s) => s.type === type)!;
}

/** Vertical field of view (degrees) of a lens in mm on a 35 mm full-frame sensor (24 mm high). */
export function lensToFov(mm: number): number {
  return (2 * Math.atan(24 / (2 * mm)) * 180) / Math.PI;
}

/* ------------------------------- vectors ------------------------------- */

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: Vec3): Vec3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const round = (v: Vec3): Vec3 => [
  Math.round(v[0] * 1000) / 1000,
  Math.round(v[1] * 1000) / 1000,
  Math.round(v[2] * 1000) / 1000,
];
/** Ease in-out with a long, gentle acceleration (camera operators' "S" curve). */
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/* ------------------------------- subject ------------------------------- */

export interface Subject {
  /** Point on the ground under the subject (front centre for buildings). */
  base: Vec3;
  /** Height of the subject in metres. */
  height: number;
  /** Footprint radius (half of the largest horizontal size). */
  radius: number;
  /** Unit horizontal vector the subject faces (towards the viewer). */
  forward: Vec3;
  /** Unit horizontal vector to the subject's right when seen from the front. */
  right: Vec3;
}

function yawVector(deg: number): Vec3 {
  const r = (deg * Math.PI) / 180;
  return [Math.sin(r), 0, Math.cos(r)];
}

/** World position and yaw of an entity, following its parent chain. */
function worldPlacement(scene: WorldScene, e: Entity): { position: Vec3; yaw: number } {
  let position: Vec3 = [...e.transform.position];
  let yaw = e.transform.rotation[1];
  let parentId = e.parentId;
  let guard = 0;
  while (parentId && guard++ < 64) {
    const parent = scene.entities.find((p) => p.id === parentId);
    if (!parent) break;
    const r = (parent.transform.rotation[1] * Math.PI) / 180;
    const [x, y, z] = position;
    position = [x * Math.cos(r) + z * Math.sin(r), y, -x * Math.sin(r) + z * Math.cos(r)];
    position = add(
      [
        position[0] * parent.transform.scale[0],
        position[1] * parent.transform.scale[1],
        position[2] * parent.transform.scale[2],
      ],
      parent.transform.position,
    );
    yaw += parent.transform.rotation[1];
    parentId = parent.parentId;
  }
  return { position, yaw };
}

export function subjectOf(scene: WorldScene, entityId: string): Subject | null {
  const e = scene.entities.find((x) => x.id === entityId);
  if (!e) return null;
  const { position, yaw } = worldPlacement(scene, e);
  const forward = yawVector(yaw);
  const right: Vec3 = [forward[2], 0, -forward[0]];
  const s = e.transform.scale;
  let height = 2;
  let radius = 1;
  let base = position;
  switch (e.kind) {
    case "building": {
      const p = e.params;
      height = (p.floors * p.floorHeight + 2) * s[1];
      radius = (Math.max(p.width, p.depth) / 2) * Math.max(s[0], s[2]);
      base = add(position, mul(forward, (p.depth / 2) * s[2])); // front facade
      break;
    }
    case "street":
      height = 6;
      radius = e.params.length / 2;
      break;
    case "room":
      height = e.params.height;
      radius = Math.max(e.params.width, e.params.depth) / 2;
      break;
    case "terrain":
      height = 2;
      radius = Math.max(e.params.width, e.params.depth) / 2;
      break;
    case "character":
      height = e.params.height * s[1];
      radius = 0.4;
      break;
    case "image":
      height = (e.params.mode === "ground" ? 0.5 : e.params.height) * s[1];
      radius = (e.params.width / 2) * Math.max(s[0], s[2]);
      break;
    case "object": {
      const asset = ASSET_CATALOG.find((a) => a.id === e.params.assetId);
      const size = asset?.size ?? [1, 1, 1];
      height = size[1] * s[1];
      radius = (Math.max(size[0], size[2]) / 2) * Math.max(s[0], s[2]);
      break;
    }
    default:
      break;
  }
  return { base, height: Math.max(0.3, height), radius: Math.max(0.2, radius), forward, right };
}

export function subjectAtPoint(point: Vec3, height = 2): Subject {
  return { base: point, height, radius: 1, forward: [0, 0, 1], right: [1, 0, 0] };
}

/* ------------------------------ planning ------------------------------ */

export interface ShotOptions {
  duration?: number;
  /** Lens focal length in mm (overrides the shot's default lens). */
  lens?: number;
  /** f-number for depth of field (overrides the default). */
  fStop?: number;
  /** -1 = left of the subject, 1 = right. */
  side?: -1 | 1;
  /** 0.5 = gentler, 1 = default, 2 = bigger move. */
  intensity?: number;
  /** Letterbox aspect (default 2.39 scope). 0 = full frame. */
  aspect?: number;
  /** Rotates the whole move around the subject's vertical axis (degrees); used to find a clear angle. */
  swing?: number;
}

export interface CameraSample {
  time: number;
  position: Vec3;
  target: Vec3;
  fov: number;
  roll: number;
  focusDistance: number;
}

export interface PlannedShot {
  type: ShotType;
  label: string;
  duration: number;
  camera: {
    position: Vec3;
    target: Vec3;
    fov: number;
    roll: number;
    focusDistance: number;
    fStop: number;
    shake: number;
    aspect: number;
  };
  samples: CameraSample[];
}

interface Pose {
  position: Vec3;
  target: Vec3;
  fov?: number;
  roll?: number;
  /** Point to keep in focus (defaults to target). */
  focus?: Vec3;
}

/**
 * Plans a shot. `secondary` is an optional second subject (the one looked at
 * in over-the-shoulder, the whip-pan origin, the foreground in a rack focus).
 * `path` is an optional sampled subject trajectory (for tracking shots).
 */
export function planShot(
  type: ShotType,
  subject: Subject,
  opts: ShotOptions = {},
  secondary?: Subject | null,
  path?: (t: number) => Vec3,
): PlannedShot {
  const info = shotInfo(type);
  const duration = opts.duration ?? info.duration;
  const k = opts.intensity ?? 1;
  const side = opts.side ?? 1;
  const baseFov = lensToFov(opts.lens ?? info.lens);
  const fStop = opts.fStop ?? info.fStop;
  const { base, height: h, radius: r, forward: f, right } = subject;
  const eye = Math.min(1.6, h * 0.9);
  const center = add(base, [0, h * 0.5, 0]);
  /** A point in front of the subject: `d` metres out, `y` up, `x` to its right. */
  const front = (d: number, y: number, x = 0): Vec3 =>
    add(add(add(base, mul(f, d)), mul(right, x)), [0, y, 0]);
  const head = add(base, [0, h * 0.92, 0]);
  const look = (y: number): Vec3 => add(base, [0, y, 0]);
  let shake = 0;
  let pose: (u: number, t: number) => Pose;

  switch (type) {
    case "establishing": {
      const d = Math.max(3 * r, 24) * k;
      pose = (u) => ({
        position: front(
          lerp(d, d * 0.82, u),
          lerp(h * 0.35 + 6, h * 0.3 + 5, u),
          side * lerp(-0.35, -0.25, u) * d,
        ),
        target: lerpV(look(h * 0.45), center, u * 0.3),
      });
      break;
    }
    case "crane_up":
    case "crane_down": {
      const boom = Math.min(24, Math.max(7, h * 0.85)) * k;
      const th0 = (-12 * Math.PI) / 180;
      const th1 = (58 * Math.PI) / 180;
      const startDist = r * 0.2 + 4.5;
      const pivotDist = startDist + boom * Math.cos(th0);
      const pivotY = 1.1 - boom * Math.sin(th0);
      const pivot = front(pivotDist, pivotY, side * 1.5);
      const toSubject = norm(sub([base[0], 0, base[2]], [pivot[0], 0, pivot[2]]));
      pose = (u) => {
        const v = type === "crane_up" ? u : 1 - u;
        const th = lerp(th0, th1, v);
        const swing = lerp(-0.12, 0.1, v) * side;
        const dir: Vec3 = [
          toSubject[0] * Math.cos(swing) - toSubject[2] * Math.sin(swing),
          0,
          toSubject[0] * Math.sin(swing) + toSubject[2] * Math.cos(swing),
        ];
        const position = add(add(pivot, mul(dir, boom * Math.cos(th))), [
          0,
          boom * Math.sin(th),
          0,
        ]);
        return {
          position,
          target: look(lerp(Math.min(1.7, h * 0.6), h * 0.55, v)),
          fov: lerp(baseFov, baseFov * 1.08, v),
        };
      };
      break;
    }
    case "worms_eye": {
      const d = (r * 0.25 + 2.6) * k;
      pose = (u) => ({
        position: front(lerp(d, d - 1.4 * k, u), 0.09, side * 0.25),
        target: look(h * lerp(0.62, 0.7, u)),
        roll: lerp(0, -3 * side, u),
        focus: look(h * 0.3),
      });
      break;
    }
    case "low_tracking": {
      const d = r * 0.3 + 5;
      const span = (r + 4) * k;
      pose = (u) => {
        const x = side * lerp(-span, span, u);
        return {
          position: front(d, 0.45, x),
          target: look(Math.min(h * 0.5, 4)),
          focus: front(0, Math.min(h * 0.4, 3), x * 0.2),
        };
      };
      break;
    }
    case "dolly_in": {
      pose = (u) => ({
        position: front(lerp(r * 0.3 + 14 * k, r * 0.3 + 4.5, u), eye + 0.1, side * 0.4),
        target: look(Math.min(eye, h * 0.6)),
      });
      break;
    }
    case "pull_back": {
      pose = (u) => ({
        position: front(
          lerp(r * 0.2 + 2.6, r * 0.2 + 24 * k, u),
          lerp(eye, 4.5 + h * 0.15, u),
          side * lerp(0.3, 3, u),
        ),
        target: look(lerp(Math.min(eye, h * 0.7), h * 0.4, u)),
      });
      break;
    }
    case "truck": {
      const d = r * 0.3 + 8;
      const span = (r + 6) * k;
      pose = (u) => {
        const x = side * lerp(-span, span, u);
        return {
          position: front(d, eye + 0.2, x),
          target: front(0, Math.min(h * 0.45, 3.5), x * 0.55),
        };
      };
      break;
    }
    case "arc": {
      const R = r + 8;
      pose = (u) => {
        const a = side * lerp(-1.05, 1.05, u) * k;
        const dir = add(mul(f, Math.cos(a)), mul(right, Math.sin(a)));
        return {
          position: add(add(base, mul(dir, R)), [0, lerp(2.2, 4.5, u), 0]),
          target: look(Math.min(h * 0.45, 4)),
        };
      };
      break;
    }
    case "drone": {
      pose = (u) => {
        const d = lerp(r + 70 * k, r + 10, u);
        return {
          position: front(d, lerp(h + 40 * k, h * 0.55 + 4, u), side * lerp(-25, 0, u)),
          target: look(lerp(0, h * 0.5, u)),
          roll: lerp(4 * side, 0, u),
        };
      };
      break;
    }
    case "tracking": {
      const pathAt = path ?? ((t: number) => add(base, mul(right, (t / duration - 0.5) * 8)));
      pose = (_u, t) => {
        const p = pathAt(t);
        const ahead = pathAt(Math.min(duration, t + 0.5));
        const motion = sub(ahead, p);
        const dir = len(motion) > 1e-3 ? norm([motion[0], 0, motion[2]]) : f;
        const lateral: Vec3 = [dir[2] * side, 0, -dir[0] * side];
        return {
          position: add(add(p, mul(lateral, 3.6 * k)), add(mul(dir, -1.2), [0, 1.55, 0])),
          target: add(add(p, [0, Math.min(1.45, h * 0.8), 0]), mul(dir, 1.4)),
          focus: add(p, [0, 1.2, 0]),
        };
      };
      break;
    }
    case "dolly_zoom": {
      const d0 = r * 0.3 + 16 * k;
      const d1 = r * 0.3 + 4;
      const fov0 = Math.min(baseFov, 22);
      const half = Math.tan((fov0 * Math.PI) / 360) * d0;
      pose = (u) => {
        const d = lerp(d0, d1, u);
        return {
          position: front(d, eye, 0),
          target: look(Math.min(eye, h * 0.6)),
          fov: (2 * Math.atan(half / d) * 180) / Math.PI,
        };
      };
      break;
    }
    case "handheld": {
      shake = 0.55 * k;
      pose = (u) => ({
        position: front(lerp(r * 0.2 + 4.2, r * 0.2 + 3.4, u), 1.62, side * 1.3),
        target: look(Math.min(eye, h * 0.7)),
      });
      break;
    }
    case "top_down": {
      const top = Math.max(h, r) * 2.2 + 14;
      pose = (u) => ({
        position: add(look(lerp(top, top * 0.72, u)), mul(f, 0.4)),
        target: look(0),
        roll: side * lerp(0, 28, u) * k,
      });
      break;
    }
    case "over_shoulder": {
      const other = secondary
        ? add(secondary.base, [0, secondary.height * 0.9, 0])
        : front(10, eye);
      const toOther = norm(sub([other[0], 0, other[2]], [base[0], 0, base[2]]));
      const shoulderSide: Vec3 = [toOther[2] * side, 0, -toOther[0] * side];
      pose = (u) => ({
        position: add(
          add(head, mul(toOther, lerp(-1.05, -0.85, u))),
          add(mul(shoulderSide, 0.42), [0, 0.06, 0]),
        ),
        target: other,
        focus: other,
      });
      break;
    }
    case "rack_focus": {
      const near = secondary
        ? add(secondary.base, [0, secondary.height * 0.8, 0])
        : front(r * 0.2 + 2.2, eye * 0.9, side * 0.5);
      const pos = front(r * 0.2 + 3.2 + (secondary ? 3 : 0), Math.min(eye, h * 0.75), side * 1.1);
      const subj = look(Math.min(eye, h * 0.7));
      pose = (u) => ({
        position: pos,
        target: lerpV(subj, near, 0.12),
        focus: u < 0.35 ? near : u > 0.65 ? subj : lerpV(near, subj, ease((u - 0.35) / 0.3)),
      });
      break;
    }
    case "dutch": {
      pose = (u) => ({
        position: front(lerp(r * 0.3 + 8 * k, r * 0.3 + 6, u), 1.2, side * 1.8),
        target: look(Math.min(h * 0.55, 5)),
        roll: side * lerp(12, 17, u),
      });
      break;
    }
    case "whip_pan": {
      const from = secondary
        ? add(secondary.base, [0, secondary.height * 0.6, 0])
        : front(6, eye, -side * 16);
      const to = look(Math.min(eye, h * 0.6));
      const pos = front(r * 0.3 + 8, eye, side * 2);
      pose = (u) => {
        const w = u < 0.4 ? 0 : u > 0.56 ? 1 : ease((u - 0.4) / 0.16);
        const dirA = norm(sub(from, pos));
        const dirB = norm(sub(to, pos));
        const dir = norm(lerpV(dirA, dirB, w));
        return {
          position: pos,
          target: add(pos, mul(dir, len(sub(to, pos)))),
          focus: w < 0.5 ? from : to,
        };
      };
      break;
    }
    case "steadicam": {
      pose = (u, t) => {
        const step = Math.sin(t * Math.PI * 2 * 0.9);
        return {
          position: front(
            lerp(r * 0.3 + 18 * k, r * 0.3 + 3.2, u),
            1.55 + step * 0.025,
            side * 0.35 + Math.sin(t * 1.3) * 0.12,
          ),
          target: look(Math.min(eye, h * 0.65)),
          roll: Math.sin(t * 0.9) * 0.8,
        };
      };
      break;
    }
    case "close_up":
    default: {
      const tall = h > 3;
      const subj = tall ? look(Math.min(2.2, h * 0.3)) : head;
      const frameH = tall ? 2.4 : Math.min(0.75, h * 0.45);
      const d = frameH / (2 * Math.tan((baseFov * Math.PI) / 360));
      pose = (u) => ({
        position: add(add(subj, mul(f, lerp(d * 1.12, d * 0.97, u))), mul(right, side * d * 0.18)),
        target: subj,
      });
      break;
    }
  }

  const steps = Math.max(10, Math.min(120, Math.round(duration * 4)));
  const samples: CameraSample[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (duration * i) / steps;
    const p = pose(ease(i / steps), t);
    if (opts.swing) {
      const rot = (v: Vec3): Vec3 => {
        const a = (opts.swing! * Math.PI) / 180;
        const dx = v[0] - base[0];
        const dz = v[2] - base[2];
        return [
          base[0] + dx * Math.cos(a) + dz * Math.sin(a),
          v[1],
          base[2] - dx * Math.sin(a) + dz * Math.cos(a),
        ];
      };
      p.position = rot(p.position);
      p.target = rot(p.target);
      if (p.focus) p.focus = rot(p.focus);
    }
    const focusPoint = p.focus ?? p.target;
    samples.push({
      time: Math.round(t * 1000) / 1000,
      position: round(p.position),
      target: round(p.target),
      fov: Math.round(Math.max(5, Math.min(150, p.fov ?? baseFov)) * 100) / 100,
      roll: Math.round((p.roll ?? 0) * 100) / 100,
      focusDistance: Math.round(len(sub(focusPoint, p.position)) * 100) / 100,
    });
  }
  const first = samples[0];
  return {
    type,
    label: info.label,
    duration,
    camera: {
      position: first.position,
      target: first.target,
      fov: first.fov,
      roll: first.roll,
      focusDistance: first.focusDistance,
      fStop,
      shake,
      aspect: opts.aspect ?? 2.39,
    },
    samples,
  };
}

/** Converts samples to keyframes per property (only properties that actually change get a track). */
export function shotKeyframes(
  plan: PlannedShot,
): Record<"position" | "target" | "fov" | "roll" | "focusDistance", Keyframe[]> {
  const out = {
    position: [] as Keyframe[],
    target: [] as Keyframe[],
    fov: [] as Keyframe[],
    roll: [] as Keyframe[],
    focusDistance: [] as Keyframe[],
  };
  for (const s of plan.samples) {
    out.position.push({ time: s.time, value: s.position, easing: "spline" });
    out.target.push({ time: s.time, value: s.target, easing: "spline" });
    out.fov.push({ time: s.time, value: s.fov, easing: "spline" });
    out.roll.push({ time: s.time, value: s.roll, easing: "spline" });
    out.focusDistance.push({ time: s.time, value: s.focusDistance, easing: "spline" });
  }
  const constant = (list: Keyframe[]) =>
    list.every((k) => JSON.stringify(k.value) === JSON.stringify(list[0].value));
  for (const key of Object.keys(out) as Array<keyof typeof out>)
    if (constant(out[key])) out[key] = [];
  return out;
}

/** Montage presets for `createCinematicSequence`. */
export const SEQUENCE_PRESETS: Record<
  "epic" | "documentary" | "thriller" | "intimate",
  ShotType[]
> = {
  epic: ["drone", "crane_down", "worms_eye", "truck", "dolly_in", "pull_back"],
  documentary: ["establishing", "handheld", "truck", "close_up", "arc"],
  thriller: ["dutch", "worms_eye", "rack_focus", "dolly_zoom", "handheld", "whip_pan"],
  intimate: ["steadicam", "close_up", "rack_focus", "arc", "crane_up"],
};

/* ------------------------- obstruction avoidance ------------------------- */

export interface Box {
  min: Vec3;
  max: Vec3;
}

/** World-space boxes of everything a camera could bump into or be blocked by. */
export function obstaclesOf(scene: WorldScene, exclude: ReadonlySet<string>): Box[] {
  const boxes: Box[] = [];
  const footprint = (pos: Vec3, yaw: number, hx: number, hz: number, y0: number, y1: number) => {
    const r = (yaw * Math.PI) / 180;
    const c = Math.abs(Math.cos(r));
    const s = Math.abs(Math.sin(r));
    const ex = c * hx + s * hz;
    const ez = s * hx + c * hz;
    boxes.push({
      min: [pos[0] - ex, pos[1] + y0, pos[2] - ez],
      max: [pos[0] + ex, pos[1] + y1, pos[2] + ez],
    });
  };
  for (const e of scene.entities) {
    if (exclude.has(e.id) || !e.visible || (e.parentId && exclude.has(e.parentId))) continue;
    const { position, yaw } = worldPlacement(scene, e);
    const sc = e.transform.scale;
    if (e.kind === "building") {
      const p = e.params;
      footprint(
        position,
        yaw,
        (p.width / 2) * sc[0],
        (p.depth / 2) * sc[2],
        0,
        (p.floors * p.floorHeight + 2) * sc[1],
      );
    } else if (e.kind === "object") {
      const asset = ASSET_CATALOG.find((a) => a.id === e.params.assetId);
      if (!asset) continue;
      const [sx, sy, sz] = [asset.size[0] * sc[0], asset.size[1] * sc[1], asset.size[2] * sc[2]];
      if (asset.category === "nature") {
        footprint(position, yaw, 0.25, 0.25, 0, sy * 0.45); // trunk
        footprint(position, yaw, sx * 0.4, sz * 0.4, sy * 0.45, sy); // canopy
      } else footprint(position, yaw, sx / 2, sz / 2, 0, sy);
    } else if (e.kind === "character") {
      footprint(position, yaw, 0.25, 0.25, 0, e.params.height * sc[1]);
    } else if (e.kind === "image" && e.params.mode === "upright") {
      footprint(position, yaw, (e.params.width / 2) * sc[0], 0.05, 0, e.params.height * sc[1]);
    }
  }
  return boxes;
}

function inside(p: Vec3, b: Box, pad: number): boolean {
  return (
    p[0] > b.min[0] - pad &&
    p[0] < b.max[0] + pad &&
    p[1] > b.min[1] - pad &&
    p[1] < b.max[1] + pad &&
    p[2] > b.min[2] - pad &&
    p[2] < b.max[2] + pad
  );
}

/** Slab test: does the segment a→b cross the box? */
function segmentHits(a: Vec3, b: Vec3, box: Box): boolean {
  let t0 = 0;
  let t1 = 1;
  for (let i = 0; i < 3; i++) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) {
      if (a[i] < box.min[i] || a[i] > box.max[i]) return false;
      continue;
    }
    let near = (box.min[i] - a[i]) / d;
    let far = (box.max[i] - a[i]) / d;
    if (near > far) [near, far] = [far, near];
    t0 = Math.max(t0, near);
    t1 = Math.min(t1, far);
    if (t0 > t1) return false;
  }
  return true;
}

/** How badly a planned move is obstructed: camera inside geometry (heavy) or subject hidden (light). */
export function obstructionPenalty(plan: PlannedShot, boxes: readonly Box[]): number {
  let penalty = 0;
  for (const s of plan.samples) {
    if (boxes.some((b) => inside(s.position, b, 0.25))) {
      penalty += 5;
      continue;
    }
    const dir = sub(s.target, s.position);
    const dist = len(dir);
    const reach = Math.min(dist, s.focusDistance || dist) * 0.9;
    const end = add(s.position, mul(dir, reach / (dist || 1)));
    if (boxes.some((b) => segmentHits(s.position, end, b))) penalty += 1;
  }
  return penalty / plan.samples.length;
}

/**
 * Plans the shot and, if the camera would pass through scenery or lose sight
 * of the subject, tries the other side of the axis, nearby angles and
 * shorter/longer moves, keeping the clearest one (ties favour the request).
 */
export function planClearShot(
  type: ShotType,
  subject: Subject,
  opts: ShotOptions,
  boxes: readonly Box[],
  secondary?: Subject | null,
  path?: (t: number) => Vec3,
  fixed: { side?: boolean; intensity?: boolean } = {},
): PlannedShot {
  const first = planShot(type, subject, opts, secondary, path);
  if (!boxes.length || type === "tracking" || obstructionPenalty(first, boxes) === 0) return first;
  const k = opts.intensity ?? 1;
  const sides: Array<-1 | 1> = fixed.side
    ? [opts.side ?? 1]
    : [opts.side ?? 1, -(opts.side ?? 1) as -1 | 1];
  const intensities = fixed.intensity ? [k] : [k, k * 0.7, k * 1.35];
  let best = first;
  let bestScore = Infinity;
  for (const side of sides) {
    for (const swing of [0, 20, -20, 40, -40, 65, -65]) {
      for (const intensity of intensities) {
        const plan = planShot(type, subject, { ...opts, side, swing, intensity }, secondary, path);
        const score =
          obstructionPenalty(plan, boxes) * 10 +
          Math.abs(swing) / 130 +
          (intensity === k ? 0 : 0.2) +
          (side === (opts.side ?? 1) ? 0 : 0.3);
        if (score < bestScore) {
          best = plan;
          bestScore = score;
        }
      }
    }
  }
  return best;
}
