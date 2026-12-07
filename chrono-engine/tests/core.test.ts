import { describe, expect, it } from "vitest";
import { Clock } from "../src/core/Clock";
import { CommandHistory } from "../src/core/CommandHistory";
import { EventBus } from "../src/core/EventBus";
import { getQualitySettings } from "../src/core/QualityProfile";
import { createMadrid1919DemoScene } from "../src/demos/Madrid1919Demo";

describe("Core Engine Systems", () => {
  it("Clock handles real-time ticking, looping, and deterministic frame stepping", () => {
    const clock = new Clock();
    clock.duration = 10;
    clock.fps = 25;
    clock.loop = false;
    clock.play();

    clock.tick(50); // 0.05s
    expect(clock.currentTime).toBeCloseTo(0.05, 4);

    clock.stepFrame(50, 25); // 50 / 25 = 2.0s
    expect(clock.currentTime).toBeCloseTo(2.0, 4);

    clock.seek(9.98);
    clock.tick(50);
    expect(clock.currentTime).toBe(10);
    expect(clock.playing).toBe(false);
  });

  it("CommandHistory supports Undo and Redo cleanly", () => {
    const history = new CommandHistory(20);
    const scene = createMadrid1919DemoScene();
    history.push("Init", scene);

    scene.camera.z = 100;
    history.push("Move Z", scene);
    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(false);

    const undone = history.undo();
    expect(undone?.scene.camera.z).toBe(-35);
    expect(history.canRedo()).toBe(true);

    const redone = history.redo();
    expect(redone?.scene.camera.z).toBe(100);
  });

  it("QualityProfile scales particle budget and expensive effects per tier", () => {
    const low = getQualitySettings("low");
    const med = getQualitySettings("medium");
    const high = getQualitySettings("high");

    expect(low.maxParticles).toBeLessThan(med.maxParticles);
    expect(med.maxParticles).toBeLessThan(high.maxParticles);
    expect(low.allowGodRays).toBe(false);
    expect(high.allowGodRays).toBe(true);
  });

  it("EventBus dispatches and unsubscribes properly", () => {
    const bus = new EventBus();
    let count = 0;
    const unsub = bus.on("timeline:seek", ({ time }) => {
      count += time;
    });
    bus.emit("timeline:seek", { time: 3 });
    unsub();
    bus.emit("timeline:seek", { time: 5 });
    expect(count).toBe(3);
  });
});
