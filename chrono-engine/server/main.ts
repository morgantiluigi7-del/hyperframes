/**
 * Starts the CHRONO WORLD local server:  npm run world:server
 *
 * Env: CHRONO_PORT (4317), CHRONO_HOST (127.0.0.1), CHRONO_WORLDS_DIR (worlds), CHRONO_TOKEN.
 */
import { DEFAULT_PORT, createWorldServer, listen, loadOrCreateToken } from "./http";
import { WorldStore } from "./store";

const host = process.env.CHRONO_HOST ?? "127.0.0.1";
const port = Number(process.env.CHRONO_PORT ?? DEFAULT_PORT);
const store = new WorldStore();
const token = loadOrCreateToken();

if (host !== "127.0.0.1" && host !== "localhost" && host !== "::1") {
  console.warn(
    `⚠  CHRONO_HOST=${host}: el servidor será accesible desde otras máquinas. Protege el token.`,
  );
}

const server = createWorldServer({ store, token });
listen(server, port, host).then((actual) => {
  console.log(`CHRONO WORLD server en http://${host}:${actual}/api  (mundos: ${store.root})`);
  console.log("Token: .chrono/token (cabecera Authorization: Bearer <token>)");
});
