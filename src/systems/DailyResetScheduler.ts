/**
 * DailyResetScheduler
 * 
 * Task 28.4: Implement daily reset scheduler
 * 
 * Manages daily reset logic for the game. Checks if a new day has started
 * (midnight boundary crossed) and performs resets:
 * - Resets DiminishingReturnsTracker play counts
 * - Resets RelationshipSystem gift fatigue counters
 * - Displays "New Day" notification on first play after reset
 * 
 * Requirements:
 * - 8.5: WHEN daily reset occurs, THE Game_System SHALL restore full Normal_Play count for all Locations
 */

import { DiminishingReturnsTracker } from './DiminishingReturnsTracker';
import { RelationshipSystem } from './RelationshipSystem';

export interface DailyResetSchedulerConfig {
  /** The DiminishingReturnsTracker instance to reset */
  diminishingReturnsTracker: DiminishingReturnsTracker;
  /** The RelationshipSystem instance to reset gift fatigue */
  relationshipSystem: RelationshipSystem;
  /** Optional callback for showing notifications to the player */
  notificationCallback?: (message: string) => void;
  /** Optional function to get the current time (for testing) */
  getCurrentTime?: () => number;
}

/**
 * DailyResetScheduler checks for day boundaries and performs system resets.
 * 
 * Usage:
 * - Call `checkAndPerformReset()` on game startup and before each mini-game session.
 * - The scheduler tracks whether the "New Day" notification has been shown.
 */
export class DailyResetScheduler {
  private diminishingReturnsTracker: DiminishingReturnsTracker;
  private relationshipSystem: RelationshipSystem;
  private notificationCallback: ((message: string) => void) | null;
  private getCurrentTime: () => number;

  /** Timestamp of the last daily reset */
  private lastDailyReset: number;

  /** Whether the "New Day" notification has been shown this day */
  private newDayNotificationShown: boolean = false;

  constructor(config: DailyResetSchedulerConfig) {
    this.diminishingReturnsTracker = config.diminishingReturnsTracker;
    this.relationshipSystem = config.relationshipSystem;
    this.notificationCallback = config.notificationCallback || null;
    this.getCurrentTime = config.getCurrentTime || (() => Date.now());
    this.lastDailyReset = this.getCurrentTime();
  }

  /**
   * Set the last daily reset timestamp (e.g., from saved data)
   * @param timestamp - The timestamp of the last daily reset
   */
  setLastDailyReset(timestamp: number): void {
    this.lastDailyReset = timestamp;
  }

  /**
   * Get the last daily reset timestamp
   * @returns The timestamp of the last daily reset
   */
  getLastDailyReset(): number {
    return this.lastDailyReset;
  }

  /**
   * Check if a new day has started since the last reset.
   * A new day starts at midnight (00:00:00) local time.
   * 
   * @returns true if a new day has started
   */
  isNewDay(): boolean {
    const now = this.getCurrentTime();
    const lastResetDate = new Date(this.lastDailyReset);
    const currentDate = new Date(now);

    // Compare calendar dates (year, month, day)
    return (
      lastResetDate.getFullYear() !== currentDate.getFullYear() ||
      lastResetDate.getMonth() !== currentDate.getMonth() ||
      lastResetDate.getDate() !== currentDate.getDate()
    );
  }

  /**
   * Check if a daily reset is needed and perform it if so.
   * This should be called on game startup and before each mini-game session.
   * 
   * Requirement 8.5: WHEN daily reset occurs, THE Game_System SHALL restore
   * full Normal_Play count for all Locations
   * 
   * @returns true if a reset was performed
   */
  checkAndPerformReset(): boolean {
    if (!this.isNewDay()) {
      return false;
    }

    this.performReset();
    return true;
  }

  /**
   * Perform the daily reset:
   * 1. Reset DiminishingReturnsTracker play counts
   * 2. Reset RelationshipSystem gift fatigue counters
   * 3. Update the last reset timestamp
   * 4. Mark that the "New Day" notification should be shown
   */
  private performReset(): void {
    // Reset diminishing returns play counts
    this.diminishingReturnsTracker.dailyReset();

    // Reset gift fatigue counters
    this.relationshipSystem.resetDailyGifts();

    // Update the reset timestamp
    this.lastDailyReset = this.getCurrentTime();

    // Mark that we need to show the notification
    this.newDayNotificationShown = false;

    console.log('[DailyResetScheduler] Daily reset performed');
  }

  /**
   * Show the "New Day" notification if it hasn't been shown yet today.
   * Call this on first player interaction after reset (e.g., entering a scene).
   * 
   * @returns true if the notification was shown
   */
  showNewDayNotification(): boolean {
    if (this.newDayNotificationShown) {
      return false;
    }

    this.newDayNotificationShown = true;

    if (this.notificationCallback) {
      this.notificationCallback('☀️ New Day! Play counts and gift limits have been reset.');
    }

    console.log('[DailyResetScheduler] New Day notification shown');
    return true;
  }

  /**
   * Check if the "New Day" notification has been shown
   * @returns true if notification was already displayed
   */
  hasShownNewDayNotification(): boolean {
    return this.newDayNotificationShown;
  }

  /**
   * Set the notification callback
   * @param callback - Function to call when showing notifications
   */
  setNotificationCallback(callback: (message: string) => void): void {
    this.notificationCallback = callback;
  }

  /**
   * Export scheduler state for saving
   * @returns Serializable scheduler state
   */
  exportData(): { lastDailyReset: number } {
    return {
      lastDailyReset: this.lastDailyReset,
    };
  }

  /**
   * Import scheduler state from saved data
   * @param data - Previously saved scheduler state
   */
  importData(data: { lastDailyReset: number }): void {
    this.lastDailyReset = data.lastDailyReset;
    // After import, check if a reset is needed (player may have been away)
    // Don't auto-reset here; let checkAndPerformReset() handle it
  }

  /**
   * Reset the scheduler to initial state (for testing or new game)
   */
  reset(): void {
    this.lastDailyReset = this.getCurrentTime();
    this.newDayNotificationShown = false;
  }
}
