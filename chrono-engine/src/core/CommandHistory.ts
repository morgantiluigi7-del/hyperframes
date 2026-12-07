import type { SceneData } from "./types";

/**
 * Snapshot-based Undo/Redo stack scoped to SceneData edits.
 * Compact, reliable, and immune to partial-mutation bugs.
 */
export class CommandHistory {
  private undoStack: Array<{ label: string; snapshot: string }> = [];
  private redoStack: Array<{ label: string; snapshot: string }> = [];
  private maxEntries: number;

  constructor(maxEntries = 60) {
    this.maxEntries = maxEntries;
  }

  push(label: string, scene: SceneData): void {
    const serialized = JSON.stringify(scene);
    const last = this.undoStack[this.undoStack.length - 1];
    if (last && last.snapshot === serialized) {
      return;
    }
    this.undoStack.push({ label, snapshot: serialized });
    if (this.undoStack.length > this.maxEntries) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  canUndo(): boolean {
    return this.undoStack.length > 1;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(): { label: string; scene: SceneData } | null {
    if (!this.canUndo()) return null;
    const current = this.undoStack.pop()!;
    this.redoStack.push(current);
    const prev = this.undoStack[this.undoStack.length - 1];
    return {
      label: prev.label,
      scene: JSON.parse(prev.snapshot) as SceneData,
    };
  }

  redo(): { label: string; scene: SceneData } | null {
    if (!this.canRedo()) return null;
    const next = this.redoStack.pop()!;
    this.undoStack.push(next);
    return {
      label: next.label,
      scene: JSON.parse(next.snapshot) as SceneData,
    };
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }
}
