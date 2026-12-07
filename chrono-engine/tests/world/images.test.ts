import { describe, expect, it } from "vitest";
import { WorldDocument } from "../../src/world/document";
import { ChronoWorldAPI } from "../../src/world/api";
import { checkProject, createEmptyProject } from "../../src/world/project";

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

function world() {
  const doc = new WorldDocument(createEmptyProject({ id: "w", name: "Imágenes" }));
  return { doc, api: new ChronoWorldAPI(doc, { source: "ai" }) };
}

describe("image entities", () => {
  it("createImage places a cut-out with sensible defaults", () => {
    const { doc, api } = world();
    const id = api.createImage({ uri: PNG, position: [1, 0, 2] });
    const e = api.entity(id);
    expect(e?.kind).toBe("image");
    if (e?.kind !== "image") return;
    expect(e.params).toEqual({ uri: PNG, width: 2, height: 2, mode: "billboard" });
    expect(checkProject(JSON.parse(doc.serialize())).issues).toEqual([]);
  });

  it("accepts the three modes and local or remote paths", () => {
    const { api } = world();
    for (const [uri, mode] of [
      ["/images/cartel.png", "upright"],
      ["images/suelo.jpg", "ground"],
      ["https://example.org/foto.webp", "billboard"],
    ] as const) {
      const id = api.createImage({ uri, mode, width: 3, height: 1.5, position: [0, 0, 0] });
      expect(api.entity(id)?.kind).toBe("image");
    }
  });

  it("rejects anything that is not an image URI", () => {
    const { api } = world();
    for (const uri of [
      "javascript:alert(1)",
      "data:text/html;base64,PGI+",
      "file:///etc/passwd",
      "",
    ])
      expect(() => api.createImage({ uri, position: [0, 0, 0] })).toThrow();
  });

  it("updateEntity checks params against the entity's own schema", () => {
    const { api } = world();
    const img = api.createImage({ uri: PNG, position: [0, 0, 0] });
    api.updateEntity({ entityId: img, params: { width: 0.4, mode: "ground" } });
    const e = api.entity(img);
    expect(e?.kind === "image" && e.params.mode).toBe("ground");
    // a 0.4 m wide building is not valid, even though images may be that small
    const b = api.createBuilding({ assetId: "building_modest", position: [10, 0, 0] });
    expect(() => api.updateEntity({ entityId: b, params: { width: 0.4 } })).toThrow();
    expect(() => api.updateEntity({ entityId: img, params: { uri: "javascript:x" } })).toThrow();
  });

  it("an image can be the subject of a cinematic shot", () => {
    const { api } = world();
    const img = api.createImage({
      uri: PNG,
      mode: "upright",
      width: 4,
      height: 3,
      position: [0, 0, 0],
    });
    const cam = api.createShot({ type: "dolly_in", subjectId: img });
    expect(api.project.scenes[0].cameras.some((c) => c.id === cam)).toBe(true);
  });
});
