import { describe, expect, it } from "vitest";
import { WorldDocument } from "../../src/world/document";
import { ChronoWorldAPI } from "../../src/world/api";
import { createEmptyProject } from "../../src/world/project";
import { ASSET_CATALOG } from "../../src/world/assets";

describe("asset library", () => {
  it("every catalogue asset can be created through the validated API", () => {
    const world = new ChronoWorldAPI(
      new WorldDocument(createEmptyProject({ id: "w", name: "Assets" })),
      { source: "ai" },
    );
    const create = {
      building: (assetId: string) => world.createBuilding({ assetId }),
      street: (assetId: string) => world.createStreet({ assetId }),
      room: (assetId: string) => world.createRoom({ assetId }),
      object: (assetId: string) => world.createObject({ assetId }),
      character: (assetId: string) => world.createCharacter({ assetId }),
    } as Record<string, (assetId: string) => string>;
    for (const asset of ASSET_CATALOG) {
      const make = create[asset.kind];
      expect(make, `kind ${asset.kind}`).toBeDefined();
      const id = make(asset.id);
      expect(world.entity(id)?.kind).toBe(asset.kind);
    }
    expect(world.scene().entities.length).toBe(ASSET_CATALOG.length);
  });
});
