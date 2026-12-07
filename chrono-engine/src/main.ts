import "./editor/styles.css";
import { EditorApp } from "./editor/EditorApp";

async function bootstrap(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) {
    throw new Error("No se encontró el contenedor #app.");
  }

  const editor = new EditorApp(root);
  await editor.init();

  // Expose debug handle for automated inspection & Claude Code extension workflows
  (window as unknown as { __CHRONO_ENGINE__?: unknown }).__CHRONO_ENGINE__ = editor.engine;
}

bootstrap().catch((err) => {
  console.error("[CHRONO ENGINE 2.5D] Error fatal al inicializar:", err);
});
