/**
 * Interior de un búnker de la Guerra Civil (sala, mobiliario, luces y soldados).
 *
 *   npm run world -- run <worldId> scripts/world/bunker.ts
 */
import type { ChronoWorldAPI } from "../../src/world/api";
import { buildBunkerInterior } from "../../src/world/generators";

export const label = "Búnker 1936";

export default function build(world: ChronoWorldAPI) {
  return buildBunkerInterior(world);
}
