/**
 * Contrapicado y travelling lento hacia la entrada del primer edificio.
 *
 *   npm run world -- run <worldId> scripts/world/low-angle-travelling.ts
 */
import type { ChronoWorldAPI } from "../../src/world/api";
import { buildingEntrance, lowAngleTravelling } from "../../src/world/generators";

export const label = "Contrapicado y travelling";

export default function shoot(world: ChronoWorldAPI) {
  const building = world.scene().entities.find((e) => e.kind === "building");
  if (!building) throw new Error("El mundo necesita al menos un edificio");
  const { point, direction } = buildingEntrance(world, building.id);
  return lowAngleTravelling(world, { target: point, direction });
}
