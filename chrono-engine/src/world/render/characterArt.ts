/**
 * Painted 2D characters (1910s–1930s Spain) at 256×640 px: shaded volumes
 * (light from the upper left, rim light on the right), cloth folds, seams,
 * buttons, faces with eyes, brows, nose and mouth, period hats and kit.
 * Variation (moustache, hair colour, skin tone, pose) comes from the asset id
 * and tint, so a crowd of the same asset still looks varied when tinted.
 */
import * as THREE from "three";
import { seededRandom } from "../generators";

type Ctx = CanvasRenderingContext2D;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function shade(hex: string, amount: number): string {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amount);
  return `#${c.getHexString()}`;
}

/** Horizontal gradient: lit left side, core, shadow, thin rim light on the right. */
function volume(g: Ctx, x0: number, x1: number, base: string): CanvasGradient {
  const grad = g.createLinearGradient(x0, 0, x1, 0);
  grad.addColorStop(0, shade(base, 0.07));
  grad.addColorStop(0.35, base);
  grad.addColorStop(0.82, shade(base, -0.12));
  grad.addColorStop(0.95, shade(base, -0.16));
  grad.addColorStop(1, shade(base, 0.02));
  return grad;
}

function poly(
  g: Ctx,
  pts: Array<[number, number]>,
  fill: string | CanvasGradient,
  stroke = "rgba(0,0,0,0.35)",
): void {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = stroke;
  g.lineWidth = 1.5;
  g.stroke();
}

function line(g: Ctx, pts: Array<[number, number]>, color: string, width = 1.5): void {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  g.stroke();
}

function ellipse(
  g: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
  rot = 0,
): void {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}

interface Look {
  coat: string;
  skin: string;
  hair: string;
  moustache: boolean;
  armSwing: number;
}

function head(g: Ctx, cx: number, cy: number, look: Look, female: boolean, child: boolean): void {
  const r = child ? 36 : 33;
  // neck
  poly(
    g,
    [
      [cx - 11, cy + 26],
      [cx + 11, cy + 26],
      [cx + 12, cy + 44],
      [cx - 12, cy + 44],
    ],
    volume(g, cx - 12, cx + 12, shade(look.skin, -0.06)),
    "rgba(0,0,0,0)",
  );
  // hair behind
  if (female) ellipse(g, cx + 2, cy + 6, r + 4, r + 10, shade(look.hair, -0.05));
  // face
  const face = g.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, r + 6);
  face.addColorStop(0, shade(look.skin, 0.06));
  face.addColorStop(0.7, look.skin);
  face.addColorStop(1, shade(look.skin, -0.14));
  ellipse(g, cx, cy, r * 0.86, r, face);
  // ear
  ellipse(g, cx + r * 0.84, cy + 2, 6, 10, shade(look.skin, -0.08));
  // hair line
  g.save();
  g.beginPath();
  g.ellipse(cx, cy, r * 0.86, r, 0, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = look.hair;
  g.fillRect(cx - r, cy - r - 4, r * 2, female ? r * 0.75 : r * 0.55);
  g.restore();
  // eyes, brows, nose, mouth (three-quarter view, light from the left)
  for (const dx of [-11, 10]) {
    ellipse(g, cx + dx, cy + 2, 4.2, 2.6, "#f1ebe0");
    ellipse(g, cx + dx + 0.8, cy + 2, 2.2, 2.4, "#2a1d15");
    line(
      g,
      [
        [cx + dx - 6, cy - 7],
        [cx + dx + 5, cy - 8],
      ],
      shade(look.hair, -0.05),
      2.4,
    );
  }
  line(
    g,
    [
      [cx + 1, cy + 3],
      [cx + 4, cy + 14],
      [cx - 1, cy + 16],
    ],
    shade(look.skin, -0.2),
    1.8,
  );
  if (look.moustache && !female && !child) {
    poly(
      g,
      [
        [cx - 11, cy + 20],
        [cx + 11, cy + 20],
        [cx + 8, cy + 24],
        [cx, cy + 22],
        [cx - 8, cy + 24],
      ],
      shade(look.hair, -0.08),
      "rgba(0,0,0,0)",
    );
  }
  line(
    g,
    [
      [cx - 6, cy + 26],
      [cx + 6, cy + 26],
    ],
    female ? "#9a4a44" : shade(look.skin, -0.25),
    female ? 2.6 : 1.6,
  );
  // cheek warmth
  ellipse(g, cx - 14, cy + 14, 7, 5, "rgba(200,90,80,0.12)");
}

/** Draws a character into a 256x640 canvas. The plane is 1:2.5 (w:h). */
export function paintCharacter(g: Ctx, assetId: string, color: string): void {
  const rand = seededRandom(hashString(assetId + color));
  const female = assetId.startsWith("woman");
  const child = assetId.startsWith("child");
  const soldier = assetId.startsWith("soldier");
  const officer = assetId.startsWith("officer");
  const worker = assetId.startsWith("worker");
  const skins = ["#e2b58f", "#d9a982", "#c99470", "#e8c19f", "#b98564"];
  const hairs = ["#2b1d14", "#3d2a1c", "#1c1714", "#5a4030", "#7b6a5a"];
  const look: Look = {
    coat: color,
    skin: skins[Math.floor(rand() * skins.length)],
    hair: hairs[Math.floor(rand() * hairs.length)],
    moustache: rand() < 0.6,
    armSwing: (rand() - 0.5) * 0.25,
  };
  const cx = 128;
  const W = 256;
  g.clearRect(0, 0, W, 640);
  const dark = "#1d1b19";

  // proportions (child: bigger head relative to body)
  const headY = child ? 100 : 92;
  const shoulderY = child ? 158 : 150;
  const waistY = child ? 330 : 360;
  const hemY = female ? 590 : child ? 420 : 400;
  const footY = 618;

  /* ---- legs / skirt ---- */
  if (female) {
    const skirt = shade(color, -0.04);
    poly(
      g,
      [
        [cx - 44, waistY - 30],
        [cx + 44, waistY - 30],
        [cx + 66, hemY],
        [cx - 66, hemY],
      ],
      volume(g, cx - 66, cx + 66, skirt),
    );
    for (const x of [-30, -8, 16, 38])
      line(
        g,
        [
          [cx + x * 0.6, waistY - 10],
          [cx + x, hemY - 4],
        ],
        "rgba(0,0,0,0.18)",
        2,
      );
    line(
      g,
      [
        [cx - 66, hemY - 6],
        [cx + 66, hemY - 6],
      ],
      "rgba(255,255,255,0.12)",
      2,
    );
    // ankles and boots
    poly(
      g,
      [
        [cx - 30, hemY],
        [cx - 12, hemY],
        [cx - 12, footY - 6],
        [cx - 30, footY - 6],
      ],
      "#3a2e28",
    );
    poly(
      g,
      [
        [cx + 10, hemY],
        [cx + 28, hemY],
        [cx + 28, footY - 6],
        [cx + 10, footY - 6],
      ],
      "#3a2e28",
    );
    ellipse(g, cx - 24, footY - 2, 16, 7, dark);
    ellipse(g, cx + 22, footY - 2, 16, 7, dark);
  } else {
    const trousers =
      soldier || officer ? shade(color, -0.03) : worker ? color : child ? "#4a4238" : "#2f2c29";
    const legTop = waistY - 10;
    const legBottom = child ? hemY : footY - 12;
    poly(
      g,
      [
        [cx - 40, legTop],
        [cx - 2, legTop],
        [cx - 6, legBottom],
        [cx - 36, legBottom],
      ],
      volume(g, cx - 40, cx - 2, trousers),
    );
    poly(
      g,
      [
        [cx + 2, legTop],
        [cx + 40, legTop],
        [cx + 36, legBottom],
        [cx + 6, legBottom],
      ],
      volume(g, cx + 2, cx + 40, shade(trousers, -0.03)),
    );
    line(
      g,
      [
        [cx - 21, legTop + 20],
        [cx - 21, legBottom - 6],
      ],
      "rgba(255,255,255,0.08)",
      2,
    );
    line(
      g,
      [
        [cx + 21, legTop + 20],
        [cx + 21, legBottom - 6],
      ],
      "rgba(0,0,0,0.2)",
      2,
    );
    if (child) {
      // socks and bare knees
      poly(
        g,
        [
          [cx - 32, hemY],
          [cx - 10, hemY],
          [cx - 11, footY - 8],
          [cx - 31, footY - 8],
        ],
        look.skin,
        "rgba(0,0,0,0.2)",
      );
      poly(
        g,
        [
          [cx + 10, hemY],
          [cx + 32, hemY],
          [cx + 31, footY - 8],
          [cx + 11, footY - 8],
        ],
        shade(look.skin, -0.05),
        "rgba(0,0,0,0.2)",
      );
      poly(
        g,
        [
          [cx - 32, footY - 70],
          [cx - 10, footY - 70],
          [cx - 11, footY - 8],
          [cx - 31, footY - 8],
        ],
        "#d8d0bf",
      );
      poly(
        g,
        [
          [cx + 10, footY - 70],
          [cx + 32, footY - 70],
          [cx + 31, footY - 8],
          [cx + 11, footY - 8],
        ],
        "#cfc6b4",
      );
    }
    if (soldier) {
      // puttees
      for (const x0 of [cx - 36, cx + 6])
        for (let y = footY - 120; y < footY - 14; y += 9)
          line(
            g,
            [
              [x0, y],
              [x0 + 30, y + 5],
            ],
            "rgba(0,0,0,0.25)",
            2,
          );
    }
    if (officer) {
      poly(
        g,
        [
          [cx - 38, footY - 150],
          [cx - 4, footY - 150],
          [cx - 6, footY - 8],
          [cx - 36, footY - 8],
        ],
        volume(g, cx - 38, cx - 4, "#2a1f17"),
      );
      poly(
        g,
        [
          [cx + 4, footY - 150],
          [cx + 38, footY - 150],
          [cx + 36, footY - 8],
          [cx + 6, footY - 8],
        ],
        volume(g, cx + 4, cx + 38, "#241a13"),
      );
    }
    // shoes with a highlight
    ellipse(g, cx - 24, footY - 4, 22, 9, dark);
    ellipse(g, cx + 24, footY - 4, 22, 9, dark);
    ellipse(g, cx - 30, footY - 8, 7, 2.5, "rgba(255,255,255,0.22)");
  }

  /* ---- torso ---- */
  const coat = color;
  const coatBottom = female
    ? waistY - 20
    : soldier || officer
      ? waistY + 40
      : worker
        ? waistY + 10
        : child
          ? waistY + 10
          : waistY + 70;
  const torso: Array<[number, number]> = [
    [cx - 46, shoulderY],
    [cx + 46, shoulderY],
    [cx + 50, shoulderY + 30],
    [cx + 44, coatBottom],
    [cx - 44, coatBottom],
    [cx - 50, shoulderY + 30],
  ];
  poly(g, torso, volume(g, cx - 50, cx + 50, coat));
  if (female) {
    // blouse and shawl
    poly(
      g,
      [
        [cx - 20, shoulderY],
        [cx + 20, shoulderY],
        [cx + 10, shoulderY + 60],
        [cx - 10, shoulderY + 60],
      ],
      "#efe6d4",
    );
    poly(
      g,
      [
        [cx - 52, shoulderY + 4],
        [cx + 52, shoulderY + 4],
        [cx + 30, shoulderY + 90],
        [cx, shoulderY + 120],
        [cx - 30, shoulderY + 90],
      ],
      volume(g, cx - 52, cx + 52, shade(color, 0.08)),
    );
    for (let k = -3; k <= 3; k++)
      line(
        g,
        [
          [cx + k * 9, shoulderY + 96 + Math.abs(k) * -6],
          [cx + k * 10, shoulderY + 112 - Math.abs(k) * 7],
        ],
        "rgba(255,255,255,0.18)",
        1.5,
      );
    // handbag
    poly(
      g,
      [
        [cx + 48, waistY - 10],
        [cx + 76, waistY - 10],
        [cx + 80, waistY + 30],
        [cx + 44, waistY + 30],
      ],
      "#3a2620",
    );
    line(
      g,
      [
        [cx + 52, waistY - 10],
        [cx + 60, waistY - 30],
        [cx + 70, waistY - 10],
      ],
      "#2a1a14",
      2,
    );
  } else if (worker) {
    // overall bib and straps over a shirt
    poly(
      g,
      [
        [cx - 30, shoulderY + 50],
        [cx + 30, shoulderY + 50],
        [cx + 34, coatBottom],
        [cx - 34, coatBottom],
      ],
      volume(g, cx - 34, cx + 34, shade(color, -0.05)),
    );
    line(
      g,
      [
        [cx - 26, shoulderY + 50],
        [cx - 34, shoulderY],
      ],
      shade(color, -0.12),
      6,
    );
    line(
      g,
      [
        [cx + 26, shoulderY + 50],
        [cx + 34, shoulderY],
      ],
      shade(color, -0.12),
      6,
    );
    ellipse(g, cx - 24, shoulderY + 56, 3, 3, "#c9b27a");
    ellipse(g, cx + 24, shoulderY + 56, 3, 3, "#c9b27a");
    poly(
      g,
      [
        [cx - 14, shoulderY + 80],
        [cx + 14, shoulderY + 80],
        [cx + 14, shoulderY + 108],
        [cx - 14, shoulderY + 108],
      ],
      shade(color, -0.1),
    );
  } else {
    // lapels, shirt, tie and buttons
    poly(
      g,
      [
        [cx - 16, shoulderY],
        [cx + 16, shoulderY],
        [cx + 4, shoulderY + 70],
        [cx - 4, shoulderY + 70],
      ],
      "#ece6d8",
    );
    if (!soldier)
      poly(
        g,
        [
          [cx - 5, shoulderY + 6],
          [cx + 5, shoulderY + 6],
          [cx + 4, shoulderY + 62],
          [cx, shoulderY + 70],
          [cx - 4, shoulderY + 62],
        ],
        officer ? "#3a3526" : "#5a2524",
      );
    poly(
      g,
      [
        [cx - 18, shoulderY],
        [cx - 4, shoulderY + 80],
        [cx - 30, shoulderY + 40],
      ],
      shade(coat, -0.08),
    );
    poly(
      g,
      [
        [cx + 18, shoulderY],
        [cx + 4, shoulderY + 80],
        [cx + 30, shoulderY + 40],
      ],
      shade(coat, -0.12),
    );
    for (let k = 0; k < (soldier || officer ? 4 : 3); k++) {
      ellipse(
        g,
        cx + 6,
        shoulderY + 96 + k * 34,
        3.5,
        3.5,
        soldier || officer ? "#b89a52" : shade(coat, -0.3),
      );
    }
    // pockets
    line(
      g,
      [
        [cx - 38, waistY + 10],
        [cx - 14, waistY + 10],
      ],
      "rgba(0,0,0,0.3)",
      2,
    );
    line(
      g,
      [
        [cx + 14, waistY + 10],
        [cx + 38, waistY + 10],
      ],
      "rgba(0,0,0,0.3)",
      2,
    );
    if (!child)
      line(
        g,
        [
          [cx - 40, shoulderY + 70],
          [cx - 22, shoulderY + 70],
        ],
        "rgba(0,0,0,0.3)",
        2,
      );
    // fold lines
    line(
      g,
      [
        [cx - 30, waistY - 40],
        [cx - 22, waistY + 20],
      ],
      "rgba(0,0,0,0.14)",
      2,
    );
    line(
      g,
      [
        [cx + 34, waistY - 30],
        [cx + 28, waistY + 30],
      ],
      "rgba(0,0,0,0.18)",
      2,
    );
  }
  if (soldier || officer) {
    // belt, buckle, pouches / cross-strap
    poly(
      g,
      [
        [cx - 46, waistY - 6],
        [cx + 46, waistY - 6],
        [cx + 46, waistY + 8],
        [cx - 46, waistY + 8],
      ],
      "#3b2a1a",
    );
    poly(
      g,
      [
        [cx - 8, waistY - 8],
        [cx + 8, waistY - 8],
        [cx + 8, waistY + 10],
        [cx - 8, waistY + 10],
      ],
      "#b89a52",
    );
    if (soldier) {
      for (const x of [-38, -22, 18, 34])
        poly(
          g,
          [
            [cx + x - 7, waistY - 4],
            [cx + x + 7, waistY - 4],
            [cx + x + 7, waistY + 20],
            [cx + x - 7, waistY + 20],
          ],
          "#4a3622",
        );
    }
    line(
      g,
      [
        [cx - 40, shoulderY + 4],
        [cx + 40, waistY - 6],
      ],
      "#3b2a1a",
      6,
    );
  }

  /* ---- arms ---- */
  const sleeve = female ? shade(color, 0.08) : coat;
  const armLen = child ? 150 : 175;
  const arm = (side: number, swing: number) => {
    const sx = cx + side * 48;
    const ex = sx + side * 8 + swing * 120;
    const ey = shoulderY + armLen;
    poly(
      g,
      [
        [sx - 13, shoulderY + 6],
        [sx + 13, shoulderY + 6],
        [ex + 12, ey],
        [ex - 12, ey],
      ],
      volume(
        g,
        Math.min(sx, ex) - 13,
        Math.max(sx, ex) + 13,
        side < 0 ? sleeve : shade(sleeve, -0.08),
      ),
    );
    if (worker)
      poly(
        g,
        [
          [ex - 12, ey - 40],
          [ex + 12, ey - 40],
          [ex + 11, ey],
          [ex - 11, ey],
        ],
        look.skin,
      );
    line(
      g,
      [
        [sx + side * 2, shoulderY + 60],
        [ex - side * 2, ey - 30],
      ],
      "rgba(0,0,0,0.15)",
      2,
    );
    // cuff and hand
    if (!worker)
      poly(
        g,
        [
          [ex - 12, ey - 10],
          [ex + 12, ey - 10],
          [ex + 12, ey],
          [ex - 12, ey],
        ],
        shade(sleeve, -0.1),
      );
    ellipse(g, ex, ey + 12, 10, 14, volume(g, ex - 10, ex + 10, look.skin));
  };
  arm(-1, look.armSwing);
  arm(1, -look.armSwing);
  if (soldier) {
    // rifle over the shoulder with a sling
    g.save();
    g.translate(cx + 60, shoulderY - 40);
    g.rotate(0.16);
    poly(
      g,
      [
        [-5, 0],
        [5, 0],
        [6, 230],
        [-6, 230],
      ],
      "#2c2a28",
    );
    poly(
      g,
      [
        [-9, 150],
        [9, 150],
        [12, 300],
        [-10, 300],
      ],
      volume(g, -10, 12, "#5a3b22"),
    );
    line(
      g,
      [
        [-10, 40],
        [-30, 220],
      ],
      "#3b2a1a",
      3,
    );
    g.restore();
  }
  if (!female && !soldier && !officer && !worker && !child && rand() < 0.5) {
    // walking cane
    line(
      g,
      [
        [cx - 56 + look.armSwing * 120, shoulderY + armLen + 20],
        [cx - 70, footY - 2],
      ],
      "#3a2616",
      4,
    );
  }

  /* ---- head and hats ---- */
  head(g, cx, headY, look, female, child);
  const hatY = headY - 30;
  if (soldier) {
    const helmet = g.createRadialGradient(cx - 14, hatY - 8, 4, cx, hatY, 52);
    helmet.addColorStop(0, "#6a6f4a");
    helmet.addColorStop(1, "#33361f");
    g.beginPath();
    g.ellipse(cx, hatY + 6, 44, 34, 0, Math.PI, 0);
    g.fillStyle = helmet;
    g.fill();
    poly(
      g,
      [
        [cx - 52, hatY + 4],
        [cx + 52, hatY + 4],
        [cx + 48, hatY + 12],
        [cx - 48, hatY + 12],
      ],
      "#2b2d1a",
    );
    line(
      g,
      [
        [cx - 30, headY + 10],
        [cx - 26, headY + 34],
        [cx + 26, headY + 34],
        [cx + 30, headY + 10],
      ],
      "#3b2a1a",
      2,
    );
  } else if (officer) {
    poly(
      g,
      [
        [cx - 38, hatY - 20],
        [cx + 40, hatY - 24],
        [cx + 34, hatY + 6],
        [cx - 34, hatY + 6],
      ],
      volume(g, cx - 40, cx + 40, shade(color, -0.05)),
    );
    poly(
      g,
      [
        [cx - 36, hatY - 2],
        [cx + 36, hatY - 2],
        [cx + 36, hatY + 8],
        [cx - 36, hatY + 8],
      ],
      "#5a2224",
    );
    poly(
      g,
      [
        [cx - 34, hatY + 8],
        [cx + 30, hatY + 8],
        [cx + 44, hatY + 18],
        [cx - 20, hatY + 18],
      ],
      "#141312",
    );
    ellipse(g, cx, hatY - 10, 6, 6, "#c9a34e");
  } else if (female) {
    // cloche with ribbon
    const cloche = g.createRadialGradient(cx - 10, hatY - 10, 4, cx, hatY, 50);
    cloche.addColorStop(0, "#6a4050");
    cloche.addColorStop(1, "#3a2230");
    g.beginPath();
    g.ellipse(cx, hatY + 8, 42, 36, 0, Math.PI, 0);
    g.fillStyle = cloche;
    g.fill();
    poly(
      g,
      [
        [cx - 50, hatY + 6],
        [cx + 50, hatY + 6],
        [cx + 42, hatY + 16],
        [cx - 42, hatY + 16],
      ],
      "#2e1a26",
    );
    poly(
      g,
      [
        [cx - 42, hatY - 4],
        [cx + 42, hatY - 4],
        [cx + 42, hatY + 4],
        [cx - 42, hatY + 4],
      ],
      "#a8505a",
    );
    ellipse(g, cx + 30, hatY - 2, 8, 6, "#e8d9b0");
  } else if (worker || child) {
    // flat cap
    poly(
      g,
      [
        [cx - 40, hatY - 8],
        [cx + 36, hatY - 12],
        [cx + 42, hatY + 6],
        [cx - 38, hatY + 8],
      ],
      volume(g, cx - 40, cx + 42, worker ? "#3b3632" : "#4a4038"),
    );
    poly(
      g,
      [
        [cx - 6, hatY + 2],
        [cx + 58, hatY + 4],
        [cx + 50, hatY + 12],
        [cx - 4, hatY + 10],
      ],
      "#25211e",
    );
    line(
      g,
      [
        [cx - 30, hatY - 4],
        [cx + 30, hatY - 8],
      ],
      "rgba(255,255,255,0.1)",
      2,
    );
  } else if (rand() < 0.5) {
    // bowler
    const crown = g.createRadialGradient(cx - 12, hatY - 22, 3, cx, hatY - 10, 40);
    crown.addColorStop(0, "#4a4642");
    crown.addColorStop(1, "#151413");
    g.beginPath();
    g.ellipse(cx, hatY, 32, 34, 0, Math.PI, 0);
    g.fillStyle = crown;
    g.fill();
    ellipse(g, cx, hatY + 2, 48, 9, "#121110");
    poly(
      g,
      [
        [cx - 32, hatY - 6],
        [cx + 32, hatY - 6],
        [cx + 32, hatY],
        [cx - 32, hatY],
      ],
      "#2a2522",
    );
  } else {
    // straw boater
    poly(
      g,
      [
        [cx - 34, hatY - 26],
        [cx + 34, hatY - 26],
        [cx + 34, hatY + 2],
        [cx - 34, hatY + 2],
      ],
      volume(g, cx - 34, cx + 34, "#d9c08a"),
    );
    poly(
      g,
      [
        [cx - 34, hatY - 10],
        [cx + 34, hatY - 10],
        [cx + 34, hatY + 2],
        [cx - 34, hatY + 2],
      ],
      "#2a2a36",
    );
    ellipse(g, cx, hatY + 4, 52, 9, "#cdb27a");
    for (let k = -30; k < 30; k += 6)
      line(
        g,
        [
          [cx + k, hatY - 24],
          [cx + k + 3, hatY - 12],
        ],
        "rgba(120,90,40,0.35)",
        1,
      );
  }

  /* ---- global soft outline for readability against busy backgrounds ---- */
  const img = g.getImageData(0, 0, W, 640);
  const d = img.data;
  const out = new Uint8ClampedArray(d);
  for (let y = 1; y < 639; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = (y * W + x) * 4;
      if (d[i + 3] > 0) continue;
      const near = d[i + 3 - 4] || d[i + 3 + 4] || d[i + 3 - W * 4] || d[i + 3 + W * 4];
      if (near) {
        out[i] = 20;
        out[i + 1] = 18;
        out[i + 2] = 16;
        out[i + 3] = 150;
      }
    }
  }
  img.data.set(out);
  g.putImageData(img, 0, 0);
}
