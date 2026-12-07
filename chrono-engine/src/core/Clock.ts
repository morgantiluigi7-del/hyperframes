/**
 * Engine clock supporting both real-time playback and deterministic frame stepping for export.
 */

export class Clock {
  private _currentTime = 0;
  private _duration = 12;
  private _fps = 30;
  private _playing = false;
  private _loop = true;
  private _playbackRate = 1;

  // FPS monitoring
  private frameAccumulator = 0;
  private frameCounter = 0;
  private _measuredFps = 60;
  private _lastFrameMs = 16.6;

  get currentTime(): number {
    return this._currentTime;
  }

  get duration(): number {
    return this._duration;
  }

  set duration(val: number) {
    this._duration = Math.max(0.5, val);
    if (this._currentTime > this._duration) {
      this._currentTime = this._duration;
    }
  }

  get fps(): number {
    return this._fps;
  }

  set fps(val: number) {
    this._fps = Math.max(1, val);
  }

  get playing(): boolean {
    return this._playing;
  }

  get loop(): boolean {
    return this._loop;
  }

  set loop(val: boolean) {
    this._loop = val;
  }

  get playbackRate(): number {
    return this._playbackRate;
  }

  set playbackRate(val: number) {
    this._playbackRate = Math.max(0.1, Math.min(4, val));
  }

  get measuredFps(): number {
    return this._measuredFps;
  }

  get lastFrameMs(): number {
    return this._lastFrameMs;
  }

  play(): void {
    this._playing = true;
  }

  pause(): void {
    this._playing = false;
  }

  stop(): void {
    this._playing = false;
    this._currentTime = 0;
  }

  seek(timeSeconds: number): void {
    this._currentTime = Math.max(0, Math.min(this._duration, timeSeconds));
  }

  /**
   * Advances real-time clock. Returns delta time in seconds.
   */
  tick(rawDeltaMs: number): number {
    const clampedMs = Math.min(rawDeltaMs, 100); // prevent huge spikes on tab switch
    this._lastFrameMs = rawDeltaMs;

    this.frameAccumulator += rawDeltaMs;
    this.frameCounter += 1;
    if (this.frameAccumulator >= 500) {
      this._measuredFps = Math.round((this.frameCounter * 1000) / this.frameAccumulator);
      this.frameAccumulator = 0;
      this.frameCounter = 0;
    }

    const dt = (clampedMs / 1000) * this._playbackRate;
    if (this._playing) {
      this._currentTime += dt;
      if (this._currentTime >= this._duration) {
        if (this._loop) {
          this._currentTime = this._currentTime % this._duration;
        } else {
          this._currentTime = this._duration;
          this._playing = false;
        }
      }
    }
    return dt;
  }

  /**
   * Deterministic step for offline export rendering.
   */
  stepFrame(frameIndex: number, fps: number): number {
    const t = Math.min(this._duration, frameIndex / fps);
    this._currentTime = t;
    return 1 / fps;
  }
}
