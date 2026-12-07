#!/usr/bin/env node
/**
 * Renders CHRONO WORLD shots to an MP4 film, frame by frame (deterministic).
 *
 *   npm run world:reel                      # the demo reel: every template world + drag-and-drop
 *   npm run world:film -- --worlds madrid-1919,puerto
 *   npm run world:film -- --templates puerto_1920,trinchera_1916 --seconds 6
 *
 * Options: --worlds a,b (existing worlds, needs the server running: npm run world:server)
 *          --templates a,b  --seconds 4 (max per shot)  --fps 24  --size 1280x720
 *          --quality draft|high|cinema  --out demo-output/chrono-world-reel.mp4  --no-drop
 *
 * Without --worlds it starts its own isolated server and editor (127.0.0.1 only),
 * builds each template world, and for the reel drops real image files onto
 * the editor's viewport to show drag-and-drop. Requires Chromium + Playwright
 * and ffmpeg (libx264).
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/* ------------------------------- options ------------------------------- */
const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
};
const flag = (name) => argv.includes(`--${name}`);
const REEL_TEMPLATES = [
  "plaza_monumental",
  "madrid_1919",
  "pueblo_castellano",
  "puerto_1920",
  "trinchera_1916",
  "barrio_industrial",
  "madrid_noche",
  "bunker",
];
const worldsArg = opt("worlds", "");
const templates = opt("templates", worldsArg ? "" : REEL_TEMPLATES.join(","))
  .split(",")
  .filter(Boolean);
const SECONDS = Number(opt("seconds", "4"));
const FPS = Number(opt("fps", "24"));
const [W, H] = opt("size", "1280x720").split("x").map(Number);
const QUALITY = opt("quality", "high");
const OUT = resolve(ROOT, opt("out", "demo-output/chrono-world-reel.mp4"));
const DROP = !worldsArg && !flag("no-drop") && templates.includes("madrid_1919");
const DIP = 0.4; // seconds of fade from/to black at each cut

/* ------------------------------ processes ------------------------------ */
const kids = [];
function start(cmd, args, env) {
  const child = spawn(cmd, args, {
    cwd: ROOT,
    env,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stderr.on("data", (d) => process.env.DEBUG && process.stderr.write(d));
  kids.push(child);
  return child;
}
function stopAll() {
  for (const k of kids) {
    try {
      process.kill(-k.pid, "SIGTERM");
    } catch {
      /* already gone */
    }
  }
}
process.on("SIGINT", () => {
  stopAll();
  process.exit(130);
});
async function waitFor(url, headers = {}) {
  for (let i = 0; i < 300; i++) {
    try {
      if ((await fetch(url, { headers })).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`No responde: ${url}`);
}

let server; // { url, token }
let web; // vite base url
if (worldsArg) {
  const port = Number(process.env.CHRONO_PORT ?? 4317);
  const tokenFile = resolve(ROOT, ".chrono/token");
  const token =
    process.env.CHRONO_TOKEN ??
    (existsSync(tokenFile) ? readFileSync(tokenFile, "utf8").trim() : "");
  server = { url: `http://127.0.0.1:${port}`, token };
  const webPort = 5187;
  start("npx", ["vite", "--port", String(webPort), "--strictPort"], {
    ...process.env,
    CHRONO_PORT: String(port),
  });
  web = `http://127.0.0.1:${webPort}`;
} else {
  const port = 4391;
  const webPort = 5191;
  const token = randomBytes(16).toString("hex");
  const dir = resolve(ROOT, "demo-output/film-worlds");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const env = {
    ...process.env,
    CHRONO_PORT: String(port),
    CHRONO_TOKEN: token,
    CHRONO_WORLDS_DIR: dir,
  };
  start("npx", ["tsx", "server/main.ts"], env);
  start("npx", ["vite", "--port", String(webPort), "--strictPort"], env);
  server = { url: `http://127.0.0.1:${port}`, token };
  web = `http://127.0.0.1:${webPort}`;
}
const api = async (method, path, body) => {
  const res = await fetch(`${server.url}/api${path}`, {
    method,
    headers: {
      authorization: `Bearer ${server.token}`,
      "content-type": "application/json",
      "x-chrono-source": "script",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`${method} ${path}: ${data.error ?? res.status}`);
  return data;
};

/* ------------------------------- the film ------------------------------- */
const t0 = Date.now();
mkdirSync(dirname(OUT), { recursive: true });
const ffmpeg = spawn(
  "ffmpeg",
  [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "image2pipe",
    "-framerate",
    String(FPS),
    "-c:v",
    "mjpeg",
    "-i",
    "-",
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "17",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    OUT,
  ],
  { stdio: ["pipe", "inherit", "inherit"] },
);
const ffmpegDone = new Promise((res, rej) =>
  ffmpeg.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}`)))),
);
let frames = 0;
const timing = { capture: 0 };
async function emit(page) {
  const ts = Date.now();
  const url = await page.evaluate(() => window.__CHRONO_FILM__.capture(0.93));
  const jpg = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
  timing.capture += Date.now() - ts;
  if (!ffmpeg.stdin.write(jpg)) await new Promise((r) => ffmpeg.stdin.once("drain", r));
  frames++;
}

try {
  await waitFor(`${server.url}/api/health`);
  await waitFor(`${web}/world-film.html`);
  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  // 1) the worlds
  const reel = []; // { id, name, description, cameraIds?, label? }
  const described = new Map();
  for (const id of worldsArg.split(",").filter(Boolean)) reel.push({ id });
  for (const template of templates) {
    const name =
      {
        plaza_monumental: "Plaza monumental",
        madrid_1919: "Madrid, 1919",
        pueblo_castellano: "Pueblo castellano",
        puerto_1920: "El puerto, 1920",
        trinchera_1916: "El frente, 1916",
        barrio_industrial: "Barrio industrial",
        madrid_noche: "Madrid de noche",
        bunker: "El búnker",
      }[template] ?? template;
    const created = await api("POST", "/worlds", { name, template });
    const id = created.project?.id ?? created.id;
    reel.push({ id, template, name });
    described.set(id, created.project?.description ?? "");
    console.log(`· mundo ${id} (${template})`);
  }

  // 2) drag-and-drop, for real, in the editor
  if (DROP) {
    const madrid = reel.find((r) => r.template === "madrid_1919");
    const dropWorld = await api("POST", `/worlds/${madrid.id}/duplicate`, {
      name: "Madrid, tus imágenes",
    });
    const dropId = dropWorld.project?.id ?? dropWorld.id;
    const editor = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    editor.on("pageerror", (e) => errors.push(String(e)));
    await editor.goto(`${web}/world-editor.html?world=${dropId}&quality=draft`);
    await editor.waitForFunction(() => window.__CHRONO_WORLD__?.scene, null, { timeout: 180000 });
    await editor.waitForTimeout(1500);
    await editor.evaluate(dropImagesInEditor);
    await editor.waitForFunction(
      () =>
        window.__CHRONO_WORLD__.scene.entities.filter((e) => e.kind === "image").length >= 3 &&
        window.__CHRONO_WORLD__.scene.entities.some(
          (e) => e.kind === "character" && e.params.imageUri,
        ),
      null,
      { timeout: 30000 },
    );
    const shots = await editor.evaluate(async () => {
      const ed = window.__CHRONO_WORLD__;
      const images = ed.scene.entities.filter((e) => e.kind === "image");
      const poster = images.find((e) => e.params.mode === "upright");
      const figure = images.find((e) => e.params.mode === "billboard");
      const a = ed.api.createShot({
        type: "dolly_in",
        subjectId: poster.id,
        duration: 6,
        makeActive: false,
      });
      const b = ed.api.createShot({ type: "arc", subjectId: figure.id, duration: 8 });
      await ed.save();
      return [a, b];
    });
    await editor.close();
    reel.push({
      id: dropId,
      name: "Arrastra tus imágenes",
      cameraIds: shots,
      label: "Recortes, carteles y calcomanías: suelta un PNG o un JPG en el visor",
    });
    console.log(`· arrastrar y soltar: 3 imágenes y la cara de un personaje en ${dropId}`);
  }

  // 3) render
  const shotCount = { n: 0 };
  for (let w = 0; w < reel.length; w++) {
    const item = reel[w];
    await page.goto(`${web}/world-film.html?world=${item.id}&capture=1&quality=${QUALITY}`);
    await page.waitForFunction(() => window.__CHRONO_FILM__, null, { timeout: 180000 });
    await page
      .waitForFunction(() => window.__CHRONO_FILM__.pending() === 0, null, { timeout: 60000 })
      .catch(() => {});
    const info = await page.evaluate(() => {
      const f = window.__CHRONO_FILM__;
      return { shots: f.shots(), name: f.project?.name, description: f.project?.description };
    });
    let shots = info.shots;
    if (item.cameraIds)
      shots = item.cameraIds.map((id) => shots.find((s) => s.cameraId === id)).filter(Boolean);
    const title = item.name ?? info.name;
    const subtitle = item.label ?? (described.get(item.id) || info.description || "");
    // warm-up: compile shaders and upload textures for every shot before recording
    for (const shot of shots) await page.evaluate((s) => window.__CHRONO_FILM__.frame(s, 0), shot);
    await page.waitForTimeout(800);
    for (let s = 0; s < shots.length; s++) {
      const shot = shots[s];
      const length = Math.min(SECONDS, shot.duration);
      // start a little into slow shots so the move is already alive
      const offset = Math.max(0, Math.min(shot.duration - length, shot.duration * 0.15));
      const n = Math.round(length * FPS);
      const first = w === 0 && s === 0;
      const last = w === reel.length - 1 && s === shots.length - 1;
      for (let i = 0; i < n; i++) {
        const t = i / FPS;
        const fadeIn = first ? 1 - t / 1.2 : 1 - t / DIP;
        const fadeOut = last ? 1 - (length - t) / 1.2 : 1 - (length - t) / DIP;
        let card = null;
        if (first)
          card = {
            title: "Chrono World",
            subtitle: "Mundos 3D · editor visual + IA · cine",
            layout: "center",
            opacity: Math.max(0, Math.min(1, (t - 0.4) / 0.6, (length - 0.6 - t) / 0.6)),
          };
        else if (s === 0)
          card = {
            title,
            subtitle,
            layout: "lower",
            opacity: Math.max(0, Math.min(1, (t - 0.35) / 0.4, (length - 0.5 - t) / 0.4)),
          };
        await page.evaluate(
          ({ shot, time, black, card }) => {
            const f = window.__CHRONO_FILM__;
            f.black(black);
            f.title(card);
            f.frame(shot, time);
          },
          { shot, time: offset + t, black: Math.max(0, fadeIn, fadeOut), card },
        );
        await emit(page);
      }
      shotCount.n++;
      const secs = ((Date.now() - t0) / 1000).toFixed(0);
      console.log(`  ▸ ${title} — ${shot.name} (${n} fotogramas, ${secs}s)`);
      if (process.env.FILM_TIMING)
        console.log("    captura ms/fotograma", (timing.capture / frames).toFixed(0));
    }
  }

  // 4) closing card on black
  for (let i = 0; i < Math.round(3.5 * FPS); i++) {
    const t = i / FPS;
    await page.evaluate(
      (card) => {
        const f = window.__CHRONO_FILM__;
        f.black(1);
        f.title(card);
      },
      {
        title: "Chrono World",
        subtitle: "9 mundos · 20 tipos de plano · un solo formato para el editor y la IA",
        layout: "center",
        opacity: Math.max(0, Math.min(1, t / 0.6, (3.3 - t) / 0.6)),
      },
    );
    await emit(page);
  }
  ffmpeg.stdin.end();
  await ffmpegDone;
  await browser.close();
  console.log(
    `\n✓ ${OUT}\n  ${frames} fotogramas (${(frames / FPS).toFixed(1)} s a ${FPS} fps, ${W}×${H}), ${shotCount.n} planos, ${((Date.now() - t0) / 60000).toFixed(1)} min`,
  );
  if (errors.length) console.log("Errores de página:", errors.slice(0, 5));
} catch (err) {
  ffmpeg.stdin.end();
  console.error(err);
  process.exitCode = 1;
} finally {
  stopAll();
}

/* ------------------------- runs inside the editor ------------------------- */
/** Paints two images, drops them (and a decal, and a face) on the viewport like a person would. */
async function dropImagesInEditor() {
  const ed = window.__CHRONO_WORLD__;
  const V = ed.renderer.editorCamera.position.constructor;
  ed.renderer.setViewCamera(null);
  ed.renderer.editorCamera.position.set(0, 3, 22);
  ed.orbit.target.set(0, 1.5, 0);
  ed.orbit.update();
  await new Promise((r) => setTimeout(r, 300));

  // a 1919 cinema poster (opaque JPEG)
  const p = document.createElement("canvas");
  p.width = 640;
  p.height = 960;
  const g = p.getContext("2d");
  const bg = g.createLinearGradient(0, 0, 0, 960);
  bg.addColorStop(0, "#1d2b3a");
  bg.addColorStop(1, "#0d141c");
  g.fillStyle = bg;
  g.fillRect(0, 0, 640, 960);
  g.save();
  g.translate(320, 430);
  for (let k = 0; k < 24; k++) {
    g.rotate(Math.PI / 12);
    g.fillStyle = k % 2 ? "rgba(214,185,138,0.16)" : "rgba(214,185,138,0.05)";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-60, -700);
    g.lineTo(60, -700);
    g.fill();
  }
  g.restore();
  g.fillStyle = "#c8a46a";
  g.beginPath();
  g.arc(320, 430, 120, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1d2b3a";
  g.beginPath();
  g.arc(320, 430, 96, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#d6b98a";
  g.lineWidth = 10;
  g.strokeRect(24, 24, 592, 912);
  g.lineWidth = 2;
  g.strokeRect(44, 44, 552, 872);
  g.fillStyle = "#e9dcc0";
  g.textAlign = "center";
  g.font = "bold 46px Georgia, serif";
  g.fillText("GRAN CINEMA", 320, 130);
  g.font = "28px Georgia, serif";
  g.fillText("— ESTRENO —", 320, 180);
  g.font = "bold 78px Georgia, serif";
  g.fillStyle = "#e0b45c";
  g.fillText("CHRONO", 320, 700);
  g.fillText("WORLD", 320, 785);
  g.font = "26px Georgia, serif";
  g.fillStyle = "#e9dcc0";
  g.fillText("MADRID · MCMXIX", 320, 860);
  const poster = await new Promise((r) => p.toBlob(r, "image/jpeg", 0.92));

  // a painted cut-out: a lady with a parasol, transparent background
  const c = document.createElement("canvas");
  c.width = 400;
  c.height = 900;
  const f = c.getContext("2d");
  f.fillStyle = "#e8dcc4";
  f.beginPath();
  f.ellipse(200, 165, 230, 70, 0, Math.PI, 0);
  f.fill();
  f.strokeStyle = "#6b4a2f";
  f.lineWidth = 6;
  f.beginPath();
  f.moveTo(200, 100);
  f.lineTo(230, 520);
  f.stroke();
  f.fillStyle = "#7a2a35";
  f.beginPath();
  f.moveTo(150, 360);
  f.lineTo(250, 360);
  f.lineTo(330, 880);
  f.lineTo(70, 880);
  f.closePath();
  f.fill();
  f.fillStyle = "#5a1d27";
  f.fillRect(140, 250, 120, 130);
  f.fillStyle = "#e9c9a8";
  f.beginPath();
  f.arc(200, 215, 42, 0, Math.PI * 2);
  f.fill();
  f.fillStyle = "#2b211c";
  f.beginPath();
  f.ellipse(200, 180, 78, 20, 0, 0, Math.PI * 2);
  f.fill();
  f.fillRect(165, 140, 70, 42);
  const figure = await new Promise((r) => c.toBlob(r, "image/png"));

  const vp = document.querySelector(".viewport");
  const rect = document.querySelector(".viewport-canvas").getBoundingClientRect();
  const at = (x, y, z) => {
    const v = new V(x, y, z).project(ed.renderer.editorCamera);
    return [rect.left + ((v.x + 1) / 2) * rect.width, rect.top + ((1 - v.y) / 2) * rect.height];
  };
  const drop = async (file, [x, y], shiftKey = false) => {
    const dt = new DataTransfer();
    dt.items.add(file);
    vp.dispatchEvent(
      new DragEvent("dragover", {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        dataTransfer: dt,
      }),
    );
    vp.dispatchEvent(
      new DragEvent("drop", {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        dataTransfer: dt,
        shiftKey,
      }),
    );
    await new Promise((r) => setTimeout(r, 1200));
  };
  await drop(new File([poster], "cartel-gran-cinema.jpg", { type: "image/jpeg" }), at(-8, 2.6, 4));
  await drop(new File([figure], "dama-con-sombrilla.png", { type: "image/png" }), at(1.2, 0, 9));
  await drop(
    new File([poster], "cartel-en-el-suelo.jpg", { type: "image/jpeg" }),
    at(2.5, 0, 14),
    true,
  );
  const walker = ed.scene.entities.find((e) => e.kind === "character");
  const wp = walker.transform.position;
  await drop(
    new File([figure], "nueva-cara.png", { type: "image/png" }),
    at(wp[0], wp[1] + 1.1, wp[2]),
  );
  return true;
}
