/**
 * Monta un rodaje completo sobre el mundo: un plano de grúa, una cámara
 * subterránea, un seguimiento y una secuencia épica.
 *
 *   npm run world -- run <worldId> scripts/world/cinematic-sequence.ts
 */
import type { ChronoWorldAPI } from "../../src/world/api";

export const label = "Rodaje cinematográfico";

export default function shoot(world: ChronoWorldAPI) {
  const scene = world.scene();
  const building = scene.entities.find((e) => e.kind === "building");
  const walker = scene.entities.find((e) => e.kind === "character");
  if (!building)
    throw new Error("El mundo necesita al menos un edificio (prueba la plantilla madrid_1919)");
  const cameras = [
    world.createShot({
      type: "crane_down",
      subjectId: building.id,
      name: "Grúa: de los tejados a la calle",
    }),
    world.createShot({ type: "worms_eye", subjectId: building.id, lens: 14 }),
    world.createShot({ type: "drone", subjectId: building.id, duration: 12 }),
  ];
  if (walker)
    cameras.push(world.createShot({ type: "tracking", subjectId: walker.id, side: "left" }));
  const sequence = world.createCinematicSequence({
    subjectId: building.id,
    style: "epic",
    name: "Apertura épica",
  });
  return { cameras, sequence };
}
