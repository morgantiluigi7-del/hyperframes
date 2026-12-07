import { describe, expect, it } from "vitest";
import { WorldDocument } from "../../src/world/document";
import { ChronoWorldAPI, ChronoApiError } from "../../src/world/api";
import { createEmptyProject, parseProject } from "../../src/world/project";
import {
  buildBunkerInterior,
  buildMadridStreet1919,
  lowAngleTravelling,
} from "../../src/world/generators";
import { evaluateTimeline } from "../../src/world/timeline";
import { describeOperations } from "../../src/world/operations";

const fixedNow = () => "2026-01-01T00:00:00.000Z";
const newDoc = () =>
  new WorldDocument(createEmptyProject({ id: "w1", name: "Test" }), { now: fixedNow });

describe("CHRONO WORLD core", () => {
  it("creates entities through validated operations and logs the source", () => {
    const doc = newDoc();
    const api = new ChronoWorldAPI(doc, { source: "ai" });
    const b = api.createBuilding({
      assetId: "building_madrid_1919",
      position: [10, 0, 0],
      floors: 5,
    });
    const entity = api.entity(b);
    expect(entity?.kind).toBe("building");
    expect(entity?.kind === "building" && entity.params.floors).toBe(5);
    expect(doc.log.at(-1)?.source).toBe("ai");
    expect(doc.revision).toBe(1);
  });

  it("rejects invalid types, positions, unknown assets and unknown fields with precise issues", () => {
    const api = new ChronoWorldAPI(newDoc());
    const doc = api.doc;
    const bad = doc.applyBatch(
      {
        apiVersion: "1.0",
        commands: [
          { op: "createObject", args: { assetId: "nave_espacial", position: [0, 0, 1e9] } },
        ],
      },
      { source: "ai" },
    );
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.issues.map((i) => i.path)).toContain("args.position[2]");

    const unknownAsset = doc.applyBatch(
      { apiVersion: "1.0", commands: [{ op: "createObject", args: { assetId: "nave_espacial" } }] },
      { source: "ai" },
    );
    expect(unknownAsset.ok).toBe(false);
    if (!unknownAsset.ok) expect(unknownAsset.error).toMatch(/no existe en la biblioteca/);

    const typo = doc.applyBatch(
      { apiVersion: "1.0", commands: [{ op: "createBuilding", args: { flors: 3 } }] },
      { source: "ai" },
    );
    expect(typo.ok).toBe(false);
    if (!typo.ok) expect(typo.issues[0].path).toBe("args.flors");

    const wrongVersion = doc.applyBatch(
      { apiVersion: "2.0", commands: [{ op: "createScene", args: { name: "x" } }] },
      { source: "ai" },
    );
    expect(wrongVersion.ok).toBe(false);

    expect(() => api.createCharacter({ assetId: "lamp_post_1919" })).toThrow(ChronoApiError);
    expect(doc.revision).toBe(0);
  });

  it("applies batches atomically, resolves $aliases and supports undo/redo", () => {
    const doc = newDoc();
    const ok = doc.applyBatch(
      {
        apiVersion: "1.0",
        label: "Plaza",
        commands: [
          { op: "createBuilding", as: "b1", args: { position: [0, 0, 0] } },
          {
            op: "createCharacter",
            as: "c1",
            args: { assetId: "worker_1919", position: [3, 0, 3] },
          },
          { op: "groupEntities", args: { entityIds: ["$b1", "$c1"], name: "Conjunto" } },
        ],
      },
      { source: "ai" },
    );
    expect(ok.ok).toBe(true);
    expect(doc.project.scenes[0].entities).toHaveLength(3);

    const failing = doc.applyBatch(
      {
        apiVersion: "1.0",
        commands: [
          { op: "createBuilding", args: {} },
          { op: "deleteEntity", args: { entityId: "nope" } },
        ],
      },
      { source: "ai" },
    );
    expect(failing.ok).toBe(false);
    expect(doc.project.scenes[0].entities).toHaveLength(3); // nothing half-applied

    doc.undo();
    expect(doc.project.scenes[0].entities).toHaveLength(0);
    doc.redo();
    expect(doc.project.scenes[0].entities).toHaveLength(3);
  });

  it("rejects stale revisions (concurrency guard)", () => {
    const doc = newDoc();
    new ChronoWorldAPI(doc).createBuilding({});
    const stale = doc.applyBatch(
      { apiVersion: "1.0", baseRevision: 0, commands: [{ op: "createBuilding", args: {} }] },
      { source: "ai" },
    );
    expect(stale.ok).toBe(false);
  });

  it("duplicates entities, groups and whole scenes with fresh ids", () => {
    const api = new ChronoWorldAPI(newDoc());
    const a = api.createObject({ assetId: "bench" });
    const b = api.createObject({ assetId: "barrel", position: [2, 0, 0] });
    const g = api.groupEntities({ entityIds: [a, b] });
    api.duplicateEntity({ entityId: g, offset: [10, 0, 0] });
    expect(api.scene().entities).toHaveLength(6);
    const copy = api.duplicateScene({ sceneId: api.project.activeSceneId, name: "Copia" });
    const copied = api.scene(copy);
    expect(copied.entities).toHaveLength(6);
    expect(copied.entities.some((e) => api.scene().entities.some((o) => o.id === e.id))).toBe(
      false,
    );
    parseProject(api.doc.toJSON()); // integrity holds
  });

  it("generators build complete worlds in one undo step", () => {
    const api = new ChronoWorldAPI(newDoc(), { source: "ai" });
    const street = buildMadridStreet1919(api);
    expect(street.buildings.length).toBe(10);
    expect(street.walkers.length).toBe(2);
    const shot = lowAngleTravelling(api, {
      target: api.entity(street.buildings[0])!.transform.position,
    });
    const tl = api.timelines().find((t) => t.id === shot.timeline)!;
    const mid = evaluateTimeline(tl, 5).cameras.get(shot.camera);
    expect(mid?.position).toBeDefined();
    expect(api.doc.log.filter((e) => e.kind === "operations")).toHaveLength(2);

    const bunkerScene = api.createScene({ name: "Búnker", environment: "interior" });
    const bunker = buildBunkerInterior(api, { sceneId: bunkerScene });
    expect(bunker.rooms.length).toBe(2);
    api.undo();
    expect(api.scene(bunkerScene).entities).toHaveLength(0);
  });

  it("documents every operation as JSON schema", () => {
    const ops = describeOperations();
    expect(ops.map((o) => o.name)).toEqual(
      expect.arrayContaining([
        "createScene",
        "createBuilding",
        "createStreet",
        "createRoom",
        "createObject",
        "importModel",
        "createCharacter",
        "placeCharacter",
        "createCamera",
        "animateCamera",
        "createLight",
        "setEnvironment",
        "createTimeline",
        "createSequence",
      ]),
    );
    expect(ops.find((o) => o.name === "createBuilding")?.args.properties?.floors.type).toBe(
      "integer",
    );
  });
});
