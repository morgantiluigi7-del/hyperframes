import "./film.css";
import { FilmPlayer } from "./FilmPlayer";

const root = document.getElementById("film");
if (!root) throw new Error("No se encontró #film");
const player = new FilmPlayer(root);
player.init().catch((err: unknown) => {
  console.error("[CHRONO WORLD] Error al iniciar la película", err);
  root.textContent = `Error: ${err instanceof Error ? err.message : String(err)}`;
});
