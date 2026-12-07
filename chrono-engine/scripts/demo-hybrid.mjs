#!/usr/bin/env node
/**
 * DEMOSTRACIÓN OBLIGATORIA — estudio híbrido editor visual + IA.
 *
 *   npm run world:demo            (requiere Chromium + Playwright)
 *
 * Arranca un servidor CHRONO WORLD aislado y el editor (Vite), y en un
 * navegador real:
 *   1. construye a mano una calle 3D en el editor visual
 *   2. guarda el proyecto
 *   3. usa el modo IA (CLI, igual que Claude Code) para añadir 2 edificios y 3 personajes
 *   4. abre el resultado en el editor visual
 *   5. mueve uno de los personajes
 *   6. cambia la cámara
 *   7. guarda de nuevo
 *   8. comprueba que ambos modos conservan todos los cambios (editor, IA, disco y reinicio)
 *
 * Deja capturas y un informe en demo-output/.
 */
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(ROOT, "demo-output");
const WORLDS = resolve(OUT, "worlds");
const PORT = Number(process.env.DEMO_SERVER_PORT ?? 4399);
const WEB_PORT = Number(process.env.DEMO_WEB_PORT ?? 5199);
const TOKEN = randomBytes(16).toString("hex");
const env = {
  ...process.env,
  CHRONO_PORT: String(PORT),
  CHRONO_TOKEN: TOKEN,
  CHRONO_WORLDS_DIR: WORLDS,
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(WORLDS, { recursive: true });

const report = [];
const children = [];
let step = 0;

function log(line) {
  console.log(line);
  report.push(line);
}

function check(condition, message) {
  if (!condition) throw new Error(`COMPROBACIÓN FALLIDA: ${message}`);
  log(`   ✔ ${message}`);
}

function start(cmd, args, name) {
  const child = spawn(cmd, args, { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on(
    "data",
    (d) => process.env.DEMO_VERBOSE && process.stdout.write(`[${name}] ${d}`),
  );
  child.stderr.on(
    "data",
    (d) => process.env.DEMO_VERBOSE && process.stderr.write(`[${name}] ${d}`),
  );
  children.push(child);
  return child;
}

async function waitFor(url, headers = {}) {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(url, { headers });
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`No responde: ${url}`);
}

async function api(method, path, body) {
  const res = await fetch(`http://127.0.0.1:${PORT}/api${path}`, {
    method,
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

function cli(...args) {
  return execFileSync(
    process.execPath,
    [resolve(ROOT, "node_modules/tsx/dist/cli.mjs"), "scripts/world-cli.ts", ...args],
    { cwd: ROOT, env, encoding: "utf8" },
  );
}

const findBy = (scene, pred) => scene.entities.find(pred);
const near = (a, b, eps = 1e-3) => Math.abs(a - b) < eps;

async function main() {
  log(`# Demostración CHRONO WORLD — estudio híbrido editor + IA\n`);
  start(
    process.execPath,
    [resolve(ROOT, "node_modules/tsx/dist/cli.mjs"), "server/main.ts"],
    "server",
  );
  await waitFor(`http://127.0.0.1:${PORT}/api/health`);
  start(
    process.execPath,
    [resolve(ROOT, "node_modules/vite/bin/vite.js"), "--port", String(WEB_PORT), "--strictPort"],
    "vite",
  );
  await waitFor(`http://127.0.0.1:${WEB_PORT}/world-editor.html`);
  log(`Servidor en 127.0.0.1:${PORT} (token aleatorio), editor en 127.0.0.1:${WEB_PORT}\n`);

  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  const shot = async (name) => {
    await page.waitForTimeout(900);
    const file = `${String(step).padStart(2, "0")}-${name}.png`;
    await page.screenshot({ path: resolve(OUT, file) });
    log(`   📸 demo-output/${file}`);
  };
  const editorProject = () => page.evaluate(() => window.__CHRONO_WORLD__.doc.toJSON());
  const editorState = () =>
    page.evaluate(() => ({
      dirty: window.__CHRONO_WORLD__.dirty,
      revision: window.__CHRONO_WORLD__.serverRevision,
      worldId: window.__CHRONO_WORLD__.worldId,
    }));
  const setVec = async (prefix, values) => {
    for (const [i, axis] of ["x", "y", "z"].entries()) {
      const input = page.locator(`[data-testid="${prefix}-${axis}"]`);
      await input.fill(String(values[i]));
      await input.press("Enter");
      await input.evaluate((el) => el.blur());
      await page.waitForTimeout(150);
    }
  };
  const addFromLibrary = async (assetId) => {
    await page.click("[data-testid=tab-library]");
    await page.click(`.asset-card[data-asset="${assetId}"]`);
    await page.waitForTimeout(300);
  };

  await page.goto(`http://127.0.0.1:${WEB_PORT}/world-editor.html`);
  await page.waitForFunction(() => window.__CHRONO_WORLD__?.doc);

  /* 1 ─────────────────────────────────────────────── */
  step = 1;
  log(`## 1. Construir manualmente una calle tridimensional (editor visual)`);
  await page.click("[data-testid=tab-worlds]");
  await page.fill("[data-testid=new-world-name]", "Demo calle 1919");
  await page.click("[data-testid=create-world]");
  await page.waitForFunction(() => window.__CHRONO_WORLD__.worldId === "demo-calle-1919");
  const worldId = "demo-calle-1919";
  await addFromLibrary("street_cobblestone");
  await addFromLibrary("lamp_post_1919");
  await setVec("pos", [-5.6, 0.25, -12]);
  // second lamp placed with real drag & drop from the asset library into the 3D viewport
  await page.click("[data-testid=tab-library]");
  await page.dragAndDrop('.asset-card[data-asset="lamp_post_1919"]', ".viewport-canvas", {
    targetPosition: { x: 700, y: 330 },
  });
  await page.waitForTimeout(300);
  await setVec("pos", [5.6, 0.25, 12]);
  await addFromLibrary("bench");
  await setVec("pos", [6.6, 0.25, -2]);
  await setVec("rot", [0, -90, 0]);
  await addFromLibrary("kiosk");
  await setVec("pos", [-6.4, 0.25, 6]);
  await page.evaluate(() => window.__CHRONO_WORLD__.select(null));
  await page.selectOption("[data-testid=env-preset]", "golden_hour");
  await page.evaluate(() => window.__CHRONO_WORLD__.frameScene());
  let p = await editorProject();
  let s = p.scenes[0];
  check(
    s.entities.filter((e) => e.kind === "street").length === 1,
    "la calle adoquinada existe en el editor",
  );
  check(
    s.entities.filter((e) => e.params.assetId === "lamp_post_1919").length === 2,
    "dos farolas colocadas (una por clic, otra arrastrando al visor)",
  );
  check(
    s.entities.some((e) => e.params.assetId === "bench") &&
      s.entities.some((e) => e.params.assetId === "kiosk"),
    "banco y quiosco colocados",
  );
  await shot("calle-manual");

  /* 2 ─────────────────────────────────────────────── */
  step = 2;
  log(`\n## 2. Guardar el proyecto`);
  await page.click("[data-testid=save]");
  await page.waitForFunction(() => !window.__CHRONO_WORLD__.dirty);
  const saved = await api("GET", `/worlds/${worldId}`);
  check(
    saved.project.scenes[0].entities.length === 5,
    `el servidor tiene las 5 entidades manuales (revisión ${saved.revision})`,
  );
  const manualIds = s.entities.map((e) => e.id);
  check(
    manualIds.every((id) => saved.project.scenes[0].entities.some((e) => e.id === id)),
    "mismos ids en editor y servidor",
  );
  await shot("guardado");

  /* 3 ─────────────────────────────────────────────── */
  step = 3;
  log(`\n## 3. Modo IA: añadir dos edificios y tres personajes (CLI → API validada)`);
  const aiOut = cli("apply", worldId, "examples/world/ai-add-two-buildings-three-characters.json");
  log(
    aiOut
      .trim()
      .split("\n")
      .map((l) => `    ${l}`)
      .join("\n"),
  );
  const afterAi = await api("GET", `/worlds/${worldId}`);
  s = afterAi.project.scenes[0];
  check(s.entities.filter((e) => e.kind === "building").length === 2, "la IA creó 2 edificios");
  check(s.entities.filter((e) => e.kind === "character").length === 3, "la IA creó 3 personajes");
  check(
    manualIds.every((id) => s.entities.some((e) => e.id === id)),
    "la IA conservó la calle manual intacta",
  );
  const invalid = cli(
    "apply",
    worldId,
    "examples/world/ai-add-two-buildings-three-characters.json",
    "--dry-run",
  );
  check(invalid.includes("✓"), "validación en simulación (--dry-run) sin efectos");

  /* 4 ─────────────────────────────────────────────── */
  step = 4;
  log(`\n## 4. Abrir el resultado en el editor visual`);
  await page.waitForFunction(
    (rev) => window.__CHRONO_WORLD__.serverRevision >= rev,
    afterAi.revision,
    { timeout: 15000 },
  );
  log(
    `   ✔ el editor abierto detectó el cambio de la IA automáticamente (revisión ${afterAi.revision})`,
  );
  await page.goto(`http://127.0.0.1:${WEB_PORT}/world-editor.html?world=${worldId}`);
  await page.waitForFunction(() => window.__CHRONO_WORLD__?.doc);
  p = await editorProject();
  check(
    p.scenes[0].entities.length === 10,
    "al reabrir, el editor muestra 5 entidades manuales + 5 de la IA",
  );
  await page.evaluate(() => window.__CHRONO_WORLD__.frameScene());
  await shot("abierto-en-editor");

  /* 5 ─────────────────────────────────────────────── */
  step = 5;
  log(`\n## 5. Mover uno de los personajes (inspector del editor)`);
  await page.click("[data-testid=tab-scene]");
  const ramon = findBy(p.scenes[0], (e) => e.name === "Don Ramón");
  await page.click(`.tree-item[data-entity="${ramon.id}"]`);
  await setVec("pos", [-2.5, 0, 4.5]);
  p = await editorProject();
  const movedRamon = findBy(p.scenes[0], (e) => e.id === ramon.id);
  check(
    near(movedRamon.transform.position[0], -2.5) && near(movedRamon.transform.position[2], 4.5),
    `Don Ramón movido de [${ramon.transform.position}] a [${movedRamon.transform.position}]`,
  );
  await page.evaluate(() => window.__CHRONO_WORLD__.focusSelection());
  await shot("personaje-movido");

  /* 6 ─────────────────────────────────────────────── */
  step = 6;
  log(`\n## 6. Cambiar la cámara`);
  const camId = p.scenes[0].activeCameraId;
  await page.click(`.tree-item[data-camera="${camId}"]`);
  await setVec("cam-pos", [9, 1.7, 18]);
  await setVec("cam-target", [-4, 3, -6]);
  const fov = page.locator("[data-testid=cam-fov]");
  await fov.fill("32");
  await fov.press("Enter");
  await fov.evaluate((el) => el.blur());
  await page.waitForTimeout(200);
  p = await editorProject();
  const cam = p.scenes[0].cameras.find((c) => c.id === camId);
  check(
    cam.fov === 32 && cam.position[0] === 9 && cam.target[2] === -6,
    `cámara "${cam.name}" en [${cam.position}] mirando a [${cam.target}] con FOV ${cam.fov}`,
  );
  await page.click("[data-testid=view-camera]");
  await shot("nueva-camara");
  await page.click("[data-testid=view-camera]");

  /* 7 ─────────────────────────────────────────────── */
  step = 7;
  log(`\n## 7. Guardar de nuevo`);
  await page.click("[data-testid=save]");
  await page.waitForFunction(() => !window.__CHRONO_WORLD__.dirty);
  const st = await editorState();
  check(!st.dirty, `guardado sin conflictos (revisión ${st.revision})`);

  /* 8 ─────────────────────────────────────────────── */
  step = 8;
  log(`\n## 8. Comprobar que ambos modos conservan todos los cambios`);
  const fin = await api("GET", `/worlds/${worldId}`);
  s = fin.project.scenes[0];
  const verify = (label, scene) => {
    check(
      manualIds.every((id) => scene.entities.some((e) => e.id === id)),
      `${label}: calle, farolas, banco y quiosco manuales presentes`,
    );
    check(
      scene.entities.filter((e) => e.kind === "building" && e.tags.includes("ia")).length === 2,
      `${label}: los 2 edificios de la IA presentes`,
    );
    check(
      scene.entities.filter((e) => e.kind === "character").length === 3,
      `${label}: los 3 personajes de la IA presentes`,
    );
    const r = scene.entities.find((e) => e.id === ramon.id);
    check(
      near(r.transform.position[0], -2.5) && near(r.transform.position[2], 4.5),
      `${label}: el personaje conserva la posición movida en el editor`,
    );
    const c = scene.cameras.find((x) => x.id === camId);
    check(
      c.fov === 32 && c.position[0] === 9 && scene.activeCameraId === camId,
      `${label}: la cámara conserva el cambio del editor`,
    );
  };
  verify("Servidor (API HTTP)", s);

  // The AI (Mode 2) reads the editor's result through its own channel and edits it again.
  const shown = cli("show", worldId);
  check(
    shown.includes("Don Ramón") && shown.includes("[-2.50, 0.00, 4.50]"),
    "la IA (CLI `show`) ve el personaje en la posición fijada en el editor",
  );
  const obrero = s.entities.find((e) => e.name === "Obrero");
  const followUp = resolve(OUT, "ai-follow-up.json");
  writeFileSync(
    followUp,
    JSON.stringify(
      {
        apiVersion: "1.0",
        label: "IA: el obrero cruza la calle",
        commands: [
          {
            op: "placeCharacter",
            args: { entityId: obrero.id, position: [3.8, 0, 9], facing: -90 },
          },
        ],
      },
      null,
      2,
    ),
  );
  cli("apply", worldId, followUp);
  await page.waitForFunction(
    (id) =>
      window.__CHRONO_WORLD__.doc.project.scenes[0].entities.find((e) => e.id === id)?.transform
        .position[0] === 3.8,
    obrero.id,
    { timeout: 15000 },
  );
  p = await editorProject();
  verify("Editor tras la segunda edición de la IA", p.scenes[0]);
  check(
    p.scenes[0].entities.find((e) => e.id === obrero.id).transform.position[0] === 3.8,
    "el editor recibió el nuevo cambio de la IA sin perder los suyos",
  );

  // Persistence: restart the server and read straight from disk.
  for (const c of children.splice(0, 1)) c.kill();
  await new Promise((r) => setTimeout(r, 400));
  const disk = JSON.parse(readFileSync(resolve(WORLDS, `${worldId}.chrono-world.json`), "utf8"));
  verify("Archivo en disco", disk.scenes[0]);
  start(
    process.execPath,
    [resolve(ROOT, "node_modules/tsx/dist/cli.mjs"), "server/main.ts"],
    "server",
  );
  await waitFor(`http://127.0.0.1:${PORT}/api/health`);
  verify("Servidor reiniciado", (await api("GET", `/worlds/${worldId}`)).project.scenes[0]);

  const history = (await api("GET", `/worlds/${worldId}/log?limit=50`)).log;
  log("\n   Registro de cambios del mundo:");
  for (const e of history) log(`     #${e.seq} rev ${e.revision} [${e.source}] ${e.label}`);
  check(
    history.some((e) => e.source === "editor") && history.some((e) => e.source === "ai"),
    "el registro atribuye cada cambio a su origen (editor / ia)",
  );

  // Undo also works across modes.
  const undo = await api("POST", `/worlds/${worldId}/undo`, {});
  const afterUndo = (await api("GET", `/worlds/${worldId}`)).project.scenes[0];
  check(
    undo.ok && afterUndo.entities.find((e) => e.id === obrero.id).transform.position[0] !== 3.8,
    `deshacer revierte el último cambio de la IA ("${undo.entry.label}")`,
  );
  await api("POST", `/worlds/${worldId}/redo`, {});

  await page.goto(`http://127.0.0.1:${WEB_PORT}/world-editor.html?world=${worldId}`);
  await page.waitForFunction(() => window.__CHRONO_WORLD__?.doc);
  await page.evaluate(() => window.__CHRONO_WORLD__.frameScene());
  await page.click("[data-testid=bottom-log]");
  await shot("resultado-final");
  check(
    errors.length === 0,
    `sin errores de JavaScript en el navegador${errors.length ? `: ${errors.join(" | ")}` : ""}`,
  );

  await browser.close();
  log(
    `\n**RESULTADO: la demostración completa ha funcionado.** Mundo final: demo-output/worlds/${worldId}.chrono-world.json`,
  );
}

main()
  .then(() => {
    writeFileSync(resolve(OUT, "REPORT.md"), `${report.join("\n")}\n`);
  })
  .catch((err) => {
    log(`\n✗ ${err.stack ?? err}`);
    writeFileSync(resolve(OUT, "REPORT.md"), `${report.join("\n")}\n`);
    process.exitCode = 1;
  })
  .finally(() => {
    for (const c of children) c.kill();
    setTimeout(() => process.exit(process.exitCode ?? 0), 300);
  });
