/** Example command batches shown in the editor's AI panel (same files Claude can send). */
import addBuildingsAndCharacters from "../../../examples/world/ai-add-two-buildings-three-characters.json";
import travelling from "../../../examples/world/low-angle-travelling.json";
import bunker from "../../../examples/world/bunker-civil-war.json";

export const EXAMPLE_BATCHES: Array<{ name: string; batch: unknown }> = [
  { name: "Dos edificios y tres personajes", batch: addBuildingsAndCharacters },
  { name: "Contrapicado + travelling lento", batch: travelling },
  { name: "Búnker de la Guerra Civil (escena nueva)", batch: bunker },
];
