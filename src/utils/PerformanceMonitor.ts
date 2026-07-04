/**
 * PerformanceMonitor - Runtime performance tracking utility
 * Task 28.1: Optimize asset loading and performance
 *
 * Provides:
 * - FPS tracking with rolling average
 * - Frame time monitoring with spike detection
 * - Memory usage estimation (where available)
 * - Performance warnings when below 60fps target
 * - Scene transition timing
 *
 * Target: 60fps on mid-range mobile devices (2-year-old flagships)
 * Memory: < 200MB on mobile devices
 */

/** Configuration for the performance monitor */
export interface PerformanceMonitorConfig {
  /** Target FPS (default: 60) */
  targetFPS?: number;
  /** Number of frames to average for FPS calculation (default: 60) */
  sampleSize?: number;
  /** Threshold in ms above which a frame is considered a "spike" (default: 33.33ms = 30fps) */
  spikeThresholdMs?: number;
  /** Whether to log warnings automatically (default: false) */
  autoLog?: boolean;
  /** Maximum number of warnings to retain (default: 100) */
  maxWarnings?: number;
}

/** A single performance warning event */
export interface PerformanceWarning {
  timestamp: number;
  type: 'fps_drop' | 'frame_spike' | 'memory_high';
  message: string;
  value: number;
}

/** Snapshot of current performance metrics */
export interface PerformanceSnapshot {
  /** Current average FPS */
  fps: number;
  /** Average frame time in ms */
  avgFrameTimeMs: number;
  /** Worst frame time in the current sample window */
  worstFrameTimeMs: number;
  /** Number of frame spikes in the current sample window */
  spikeCount: number;
  /** Whether performance is within acceptable range (>= targetFPS) */
  isAcceptable: boolean;
  /** Estimated memory usage in MB (if available, -1 otherwise) */
  memoryMB: number;
  /** Total frames tracked since start */
  totalFrames: number;
  /** Time since monitoring started in seconds */
  uptimeSeconds: number;
}

/** Timing data for scene transitions */
export interface SceneTransitionTiming {
  fromScene: string;
  toScene: string;
  durationMs: number;
  timestamp: number;
}

/**
 * PerformanceMonitor tracks FPS, frame times, and memory to ensure
 * the game meets its 60fps target on mobile devices.
 *
 * Usage:
 *   const monitor = new PerformanceMonitor({ targetFPS: 60 });
 *   // Call each frame with delta time in ms:
 *   monitor.recordFrame(deltaMs);
 *   // Get current metrics:
 *   const snapshot = monitor.getSnapshot();
 *   // Track scene transitions:
 *   monitor.startSceneTransition('TownHubScene', 'MineScene');
 *   monitor.endSceneTransition();
 */
export class PerformanceMonitor {
  private readonly targetFPS: number;
  private readonly sampleSize: number;
  private readonly spikeThresholdMs: number;
  private readonly autoLog: boolean;
  private readonly maxWarnings: number;

  /** Rolling buffer of frame times in ms */
  private frameTimes: number[] = [];
  /** Index for circular buffer */
  private frameIndex = 0;
  /** Whether the buffer has been filled at least once */
  private bufferFilled = false;

  /** Total frames recorded since start */
  private totalFrames = 0;
  /** Timestamp when monitoring started */
  private startTime: number;

  /** Performance warnings */
  private warnings: PerformanceWarning[] = [];

  /** Scene transition tracking */
  private transitionStart: { fromScene: string; toScene: string; startTime: number } | null = null;
  private transitionHistory: SceneTransitionTiming[] = [];

  constructor(config: PerformanceMonitorConfig = {}) {
    this.targetFPS = config.targetFPS ?? 60;
    this.sampleSize = config.sampleSize ?? 60;
    this.spikeThresholdMs = config.spikeThresholdMs ?? 33.33;
    this.autoLog = config.autoLog ?? false;
    this.maxWarnings = config.maxWarnings ?? 100;
    this.startTime = Date.now();
    this.frameTimes = new Array(this.sampleSize).fill(0);
  }

  /**
   * Record a single frame's delta time.
   * Call this every frame from Phaser's update loop.
   * @param deltaMs Frame time in milliseconds
   */
  recordFrame(deltaMs: number): void {
    this.frameTimes[this.frameIndex] = deltaMs;
    this.frameIndex = (this.frameIndex + 1) % this.sampleSize;
    this.totalFrames++;

    if (this.totalFrames >= this.sampleSize) {
      this.bufferFilled = true;
    }

    // Check for frame spike
    if (deltaMs > this.spikeThresholdMs) {
      this.addWarning({
        timestamp: Date.now(),
        type: 'frame_spike',
        message: `Frame spike: ${deltaMs.toFixed(1)}ms (target: ${(1000 / this.targetFPS).toFixed(1)}ms)`,
        value: deltaMs,
      });
    }

    // Check average FPS periodically (every sampleSize frames)
    if (this.bufferFilled && this.frameIndex === 0) {
      const fps = this.calculateFPS();
      if (fps < this.targetFPS * 0.9) { // Allow 10% tolerance
        this.addWarning({
          timestamp: Date.now(),
          type: 'fps_drop',
          message: `FPS drop: ${fps.toFixed(1)} (target: ${this.targetFPS})`,
          value: fps,
        });
      }
    }
  }

  /**
   * Get a snapshot of current performance metrics.
   */
  getSnapshot(): PerformanceSnapshot {
    const count = this.bufferFilled ? this.sampleSize : this.totalFrames;
    const activeTimes = this.bufferFilled ? this.frameTimes : this.frameTimes.slice(0, this.totalFrames);

    let sum = 0;
    let worst = 0;
    let spikeCount = 0;

    for (let i = 0; i < count; i++) {
      const ft = activeTimes[i] ?? 0;
      sum += ft;
      if (ft > worst) worst = ft;
      if (ft > this.spikeThresholdMs) spikeCount++;
    }

    const avgFrameTime = count > 0 ? sum / count : 0;
    const fps = avgFrameTime > 0 ? 1000 / avgFrameTime : 0;

    return {
      fps,
      avgFrameTimeMs: avgFrameTime,
      worstFrameTimeMs: worst,
      spikeCount,
      isAcceptable: fps >= this.targetFPS * 0.9,
      memoryMB: this.getEstimatedMemoryMB(),
      totalFrames: this.totalFrames,
      uptimeSeconds: (Date.now() - this.startTime) / 1000,
    };
  }

  /**
   * Get the current average FPS based on recent frame samples.
   */
  getFPS(): number {
    return this.calculateFPS();
  }

  /**
   * Start tracking a scene transition.
   */
  startSceneTransition(fromScene: string, toScene: string): void {
    this.transitionStart = {
      fromScene,
      toScene,
      startTime: performance.now(),
    };
  }

  /**
   * End scene transition tracking and record the timing.
   */
  endSceneTransition(): SceneTransitionTiming | null {
    if (!this.transitionStart) return null;

    const timing: SceneTransitionTiming = {
      fromScene: this.transitionStart.fromScene,
      toScene: this.transitionStart.toScene,
      durationMs: performance.now() - this.transitionStart.startTime,
      timestamp: Date.now(),
    };

    this.transitionHistory.push(timing);
    // Keep last 50 transitions
    if (this.transitionHistory.length > 50) {
      this.transitionHistory.shift();
    }

    this.transitionStart = null;
    return timing;
  }

  /**
   * Get recent scene transition timings.
   */
  getTransitionHistory(): SceneTransitionTiming[] {
    return [...this.transitionHistory];
  }

  /**
   * Get average transition time in ms.
   */
  getAverageTransitionTime(): number {
    if (this.transitionHistory.length === 0) return 0;
    const total = this.transitionHistory.reduce((sum, t) => sum + t.durationMs, 0);
    return total / this.transitionHistory.length;
  }

  /**
   * Get all recorded performance warnings.
   */
  getWarnings(): PerformanceWarning[] {
    return [...this.warnings];
  }

  /**
   * Clear all warnings.
   */
  clearWarnings(): void {
    this.warnings = [];
  }

  /**
   * Reset all tracked data.
   */
  reset(): void {
    this.frameTimes = new Array(this.sampleSize).fill(0);
    this.frameIndex = 0;
    this.bufferFilled = false;
    this.totalFrames = 0;
    this.startTime = Date.now();
    this.warnings = [];
    this.transitionHistory = [];
    this.transitionStart = null;
  }

  /**
   * Check if the game is meeting its performance target.
   */
  isMeetingTarget(): boolean {
    if (!this.bufferFilled) return true; // Not enough data yet
    return this.calculateFPS() >= this.targetFPS * 0.9;
  }

  private calculateFPS(): number {
    const count = this.bufferFilled ? this.sampleSize : this.totalFrames;
    if (count === 0) return 0;

    const activeTimes = this.bufferFilled ? this.frameTimes : this.frameTimes.slice(0, this.totalFrames);
    const sum = activeTimes.reduce((s, t) => s + t, 0);
    const avgFrameTime = sum / count;

    return avgFrameTime > 0 ? 1000 / avgFrameTime : 0;
  }

  private getEstimatedMemoryMB(): number {
    // Use Performance Memory API if available (Chrome only)
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      return (performance as any).memory.usedJSHeapSize / (1024 * 1024);
    }
    return -1; // Not available
  }

  private addWarning(warning: PerformanceWarning): void {
    this.warnings.push(warning);
    if (this.warnings.length > this.maxWarnings) {
      this.warnings.shift();
    }

    if (this.autoLog) {
      console.warn(`[PerformanceMonitor] ${warning.message}`);
    }
  }
}
