/**
 * MobileLifecycleManager - Handles mobile app lifecycle events
 *
 * Listens for both native Capacitor App plugin events (pause/resume) and
 * web visibilitychange events (already emitted by main.ts as game-background
 * / game-foreground). Triggers SaveSystem.save() when the app is paused and
 * restores game state when resumed.
 *
 * Requirements covered:
 * - 16.4: Handle mobile platform lifecycle events (pause, resume, background)
 * - 16.5: Save current Save_State within 2 seconds when backgrounded
 */

import { SaveSystem } from './SaveSystem';

/**
 * Callback that provides the current game state for saving.
 * The consumer must return a serializable SaveData-compatible object.
 */
export type GetSaveDataFn = () => any;

/**
 * Callback invoked when the app resumes from background.
 */
export type OnResumeFn = () => void;

export interface MobileLifecycleManagerConfig {
  /** Phaser game instance — used to listen for game events and pause/resume scenes */
  game: Phaser.Game;
  /** SaveSystem instance to persist state */
  saveSystem: SaveSystem;
  /** Callback that returns the current game state to persist */
  getSaveData: GetSaveDataFn;
  /** Optional callback invoked on resume */
  onResume?: OnResumeFn;
}

/**
 * MobileLifecycleManager coordinates auto-saving on app background and
 * resuming gameplay when the app returns to the foreground.
 *
 * It handles:
 * - Native Capacitor App plugin pause/resume (iOS/Android)
 * - Web visibilitychange via Phaser game events (game-background / game-foreground)
 */
export class MobileLifecycleManager {
  private game: Phaser.Game;
  private saveSystem: SaveSystem;
  private getSaveData: GetSaveDataFn;
  private onResume?: OnResumeFn;
  private capacitorCleanup: (() => void) | null = null;
  private isPaused = false;

  constructor(config: MobileLifecycleManagerConfig) {
    this.game = config.game;
    this.saveSystem = config.saveSystem;
    this.getSaveData = config.getSaveData;
    this.onResume = config.onResume;

    this.setupWebListeners();
    this.setupCapacitorListeners();
  }

  /**
   * Listen for Phaser game-level events already emitted by main.ts
   * (via document visibilitychange).
   */
  private setupWebListeners(): void {
    this.game.events.on('game-background', this.handlePause, this);
    this.game.events.on('game-foreground', this.handleResume, this);
  }

  /**
   * Set up native Capacitor App plugin listeners for iOS/Android lifecycle.
   * These fire in addition to the web visibility events and provide more
   * reliable pause/resume signals on native platforms.
   */
  private async setupCapacitorListeners(): Promise<void> {
    try {
      // Dynamically import to avoid errors when running in a pure web context
      const { App } = await import('@capacitor/app');

      const pauseListener = await App.addListener('pause', () => {
        this.handlePause();
      });

      const resumeListener = await App.addListener('resume', () => {
        this.handleResume();
      });

      this.capacitorCleanup = () => {
        pauseListener.remove();
        resumeListener.remove();
      };

      if (__DEV__) console.log('[MobileLifecycleManager] Capacitor App listeners registered');
    } catch {
      // Not running in a Capacitor environment (web-only) — fine to ignore
      if (__DEV__) console.log('[MobileLifecycleManager] Capacitor App plugin not available, using web events only');
    }
  }

  /**
   * Handle app pause / background event.
   * Triggers an immediate save (< 2 second target per Requirement 16.5).
   */
  private handlePause = (): void => {
    if (this.isPaused) return; // Deduplicate (Capacitor + web may both fire)
    this.isPaused = true;

    if (__DEV__) console.log('[MobileLifecycleManager] App paused — saving state');

    const saveData = this.getSaveData();
    if (saveData) {
      // Use saveImmediately for fastest possible persistence
      this.saveSystem.saveImmediately(saveData).catch((err) => {
        console.error('[MobileLifecycleManager] Save on pause failed:', err);
      });
    }

    // Pause all active Phaser scenes to freeze gameplay
    this.game.scene.getScenes(true).forEach((scene) => {
      if (scene.scene.isActive()) {
        scene.scene.pause();
      }
    });
  };

  /**
   * Handle app resume / foreground event.
   * Resumes paused scenes and invokes optional onResume callback.
   */
  private handleResume = (): void => {
    if (!this.isPaused) return; // Only resume if we were actually paused
    this.isPaused = false;

    if (__DEV__) console.log('[MobileLifecycleManager] App resumed — restoring gameplay');

    // Resume all scenes that were paused
    this.game.scene.getScenes(false).forEach((scene) => {
      if (scene.scene.isPaused()) {
        scene.scene.resume();
      }
    });

    // Invoke user-defined resume callback (e.g. refresh timers, sync state)
    if (this.onResume) {
      this.onResume();
    }
  };

  /**
   * Returns whether the app is currently in a paused/background state.
   */
  getIsPaused(): boolean {
    return this.isPaused;
  }

  /**
   * Clean up all listeners. Call when the game is being destroyed.
   */
  destroy(): void {
    this.game.events.off('game-background', this.handlePause, this);
    this.game.events.off('game-foreground', this.handleResume, this);

    if (this.capacitorCleanup) {
      this.capacitorCleanup();
      this.capacitorCleanup = null;
    }

    if (__DEV__) console.log('[MobileLifecycleManager] Destroyed');
  }
}
