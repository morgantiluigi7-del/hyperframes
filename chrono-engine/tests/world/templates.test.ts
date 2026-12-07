import { describe, expect, it } from "vitest";
import { WorldDocument } from "../../src/world/document";
import { ChronoWorldAPI } from "../../src/world/api";
import { checkProject, createEmptyProject } from "../../src/world/project";
import { TEMPLATE_IDS, WORLD_TEMPLATES, buildTemplate } from "../../src/world/templates";

describe("world templates", () => {
  it("the registry covers every template id once", () => {
    expect(WORLD_TEMPLATES.map((t) => t.id)).toEqual([...TEMPLATE_IDS]);
  });

  for (const template of WORLD_TEMPLATES) {
    it(`"${template.id}" builds a valid world in one undo step`, () => {
      const doc = new WorldDocument(createEmptyProject({ id: "w", name: template.name }));
      const world = new ChronoWorldAPI(doc, { source: "system" });
      buildTemplate(world, template.id);
      const json = JSON.parse(JSON.stringify(doc.toJSON()));
      expect(checkProject(json).issues).toEqual([]);
      if (template.id === "empty") return;
      const scene = world.scene();
      expect(scene.entities.length).toBeGreaterThan(5);
      // every asset the template uses exists in the catalogue (validated by createObject)
      expect(doc.undo()).toBeTruthy();
      expect(world.scene().entities.length).toBe(0);
    });
  }

  it("the harbour sits on a coast with water below the quay", () => {
    const doc = new WorldDocument(createEmptyProject({ id: "w", name: "Puerto" }));
    const world = new ChronoWorldAPI(doc, { source: "system" });
    buildTemplate(world, "puerto_1920");
    const scene = world.scene();
    expect(scene.environment.backdrop).toBe("coast");
    const water = scene.entities.find((e) => e.kind === "terrain" && e.params.surface === "water");
    expect(water?.transform.position[1]).toBeLessThan(0);
  });
});
