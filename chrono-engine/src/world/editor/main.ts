import "./styles.css";
import { WorldEditor } from "./WorldEditor";

const root = document.getElementById("world-app");
if (!root) throw new Error("No se encontró #world-app");
const editor = new WorldEditor(root);
editor.init().catch((err: unknown) => {
  console.error("[CHRONO WORLD] Error al iniciar el editor", err);
  root.textContent = `Error al iniciar el editor: ${err instanceof Error ? err.message : String(err)}`;
});
