/**
 * Calle de Madrid en 1919 con edificios, tranvía, farolas, arbolado y paseantes.
 *
 *   npm run world -- run <worldId> scripts/world/madrid-street.ts
 */
import type { ChronoWorldAPI } from "../../src/world/api";
import { buildMadridStreet1919 } from "../../src/world/generators";

export const label = "Calle de Madrid 1919";

export default function build(world: ChronoWorldAPI) {
  return buildMadridStreet1919(world);
}
