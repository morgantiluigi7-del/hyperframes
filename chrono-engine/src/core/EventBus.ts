/**
 * Lightweight strongly-typed EventBus for decoupled module communication.
 */

export interface EngineEvents {
  "engine:ready": { backend: "webgl" | "webgpu" };
  "engine:tick": { time: number; dt: number; playing: boolean };
  "engine:metrics": {
    fps: number;
    frameTimeMs: number;
    objectCount: number;
    visibleObjectCount: number;
    particleCount: number;
    textureCount: number;
  };
  "scene:changed": { sceneId: string };
  "scene:updated": { reason: string };
  "selection:changed": { objectId: string | null; layerId: string | null };
  "timeline:seek": { time: number };
  "timeline:playstate": { playing: boolean };
  "tracks:changed": undefined;
  "assets:changed": undefined;
  "history:changed": { canUndo: boolean; canRedo: boolean };
  "export:progress": { progress: number; message: string };
  "project:saved": { timestamp: string; auto: boolean };
  "quality:changed": { mode: "low" | "medium" | "high" };
}

type Handler<T> = (payload: T) => void;

export class EventBus {
  private listeners = new Map<keyof EngineEvents, Set<Handler<unknown>>>();

  on<K extends keyof EngineEvents>(event: K, handler: Handler<EngineEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as Handler<unknown>);
    return () => this.off(event, handler);
  }

  off<K extends keyof EngineEvents>(event: K, handler: Handler<EngineEvents[K]>): void {
    const set = this.listeners.get(event);
    if (set) {
      set.delete(handler as Handler<unknown>);
    }
  }

  emit<K extends keyof EngineEvents>(event: K, payload: EngineEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[EventBus] Error in listener for "${String(event)}":`, err);
      }
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
