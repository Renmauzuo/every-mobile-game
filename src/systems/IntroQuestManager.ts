/**
 * IntroQuestManager - Activates and manages the introductory quest chain
 * independently of the tutorial overlay system.
 *
 * Whether a player goes through the tutorial or skips it, they still get
 * the intro quests (Tool Trouble → Getting Started → Meet Neighbors).
 * The tutorial overlay provides hand-holding guidance; the quests provide
 * the actual objectives and rewards.
 *
 * This is a SINGLETON that persists across scene transitions. Scenes
 * attach/detach their HUD callbacks via setHudCallback().
 *
 * This manager:
 * 1. Activates Tool Trouble immediately on new game (or load with no quest progress)
 * 2. Listens for quest completion events and chains to the next quest
 * 3. Integrates with QuestTracker for event-based progress tracking
 * 4. Provides the QuestHUD with data to display
 */

import { Quest } from '../types';
import {
  TUTORIAL_QUEST_CHAIN,
  TUTORIAL_QUEST_PROGRESSION,
} from '../data/quests/tutorialQuests';
import { QuestSystem } from './QuestSystem';
import { QuestTracker, TrackedQuest } from './QuestTracker';
import { GameEventBus } from './GameEventBus';

// ============================================================================
// IntroQuestManager (Singleton)
// ============================================================================

export class IntroQuestManager {
  private static instance: IntroQuestManager | null = null;

  private questSystem: QuestSystem;
  private questTracker: QuestTracker;
  private completedQuestIds: Set<string>;
  private onHudUpdate?: (tracked: TrackedQuest[]) => void;
  private questCompletedUnsub?: () => void;

  private constructor(options: {
    questSystem: QuestSystem;
    completedQuestIds?: string[];
    currentInventory?: Map<string, number>;
  }) {
    this.questSystem = options.questSystem;
    this.completedQuestIds = new Set(options.completedQuestIds ?? []);

    // Create QuestTracker with callbacks
    this.questTracker = new QuestTracker({
      onProgress: () => this.notifyHud(),
      onQuestReady: (questId) => this.handleQuestReady(questId),
    });

    // Listen for quest.completed events to chain quests
    this.questCompletedUnsub = GameEventBus.on('quest.completed', (payload) => {
      this.onQuestCompleted(payload.questId);
    });

    // Initialize: register intro quests and activate the right ones
    this.initializeQuests(options.currentInventory);
  }

  // --------------------------------------------------------------------------
  // Singleton Access
  // --------------------------------------------------------------------------

  /**
   * Get or create the singleton instance.
   * On first call, initializes with the provided options.
   * On subsequent calls, returns the existing instance (options are ignored).
   */
  static getInstance(options?: {
    questSystem: QuestSystem;
    completedQuestIds?: string[];
    currentInventory?: Map<string, number>;
  }): IntroQuestManager {
    if (!IntroQuestManager.instance) {
      if (!options) {
        throw new Error('[IntroQuestManager] Must provide options on first initialization');
      }
      IntroQuestManager.instance = new IntroQuestManager(options);
    }
    return IntroQuestManager.instance;
  }

  /**
   * Reset the singleton (for new game or testing).
   */
  static reset(): void {
    if (IntroQuestManager.instance) {
      IntroQuestManager.instance.destroy();
      IntroQuestManager.instance = null;
    }
  }

  /**
   * Check if the singleton has been initialized.
   */
  static isInitialized(): boolean {
    return IntroQuestManager.instance !== null;
  }

  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------

  /**
   * Attach a HUD update callback (called by scenes when they create their QuestHUD).
   * Returns an unsubscribe function for cleanup.
   */
  setHudCallback(callback: (tracked: TrackedQuest[]) => void): () => void {
    this.onHudUpdate = callback;
    // Immediately notify with current state
    callback(this.questTracker.getAllTracked());
    return () => {
      if (this.onHudUpdate === callback) {
        this.onHudUpdate = undefined;
      }
    };
  }

  /**
   * Get all currently tracked quests (for HUD display).
   */
  getTrackedQuests(): TrackedQuest[] {
    return this.questTracker.getAllTracked();
  }

  /**
   * Get the QuestTracker instance (for save/load of progress).
   */
  getTracker(): QuestTracker {
    return this.questTracker;
  }

  /**
   * Manually mark a quest as completed (e.g., called by QuestSystem after
   * it processes the turn-in). Chains to the next quest automatically.
   */
  markCompleted(questId: string): void {
    this.completedQuestIds.add(questId);
    this.questTracker.untrackQuest(questId);
    GameEventBus.emit('quest.completed', { questId });
  }

  /**
   * Clean up listeners and tracker.
   */
  destroy(): void {
    this.questTracker.destroy();
    if (this.questCompletedUnsub) {
      this.questCompletedUnsub();
    }
    this.onHudUpdate = undefined;
  }

  // --------------------------------------------------------------------------
  // Private
  // --------------------------------------------------------------------------

  private initializeQuests(currentInventory?: Map<string, number>): void {
    // Register all intro quests in the QuestSystem if not already there
    for (const quest of TUTORIAL_QUEST_CHAIN) {
      if (!this.questSystem.hasQuest(quest.id)) {
        this.questSystem.addQuest(quest);
      }
    }

    // Determine which quest should currently be active
    // Walk the chain and find the first uncompleted quest
    for (const quest of TUTORIAL_QUEST_CHAIN) {
      if (this.completedQuestIds.has(quest.id)) {
        // Already completed — make sure QuestSystem reflects that
        const systemQuest = this.questSystem.getQuest(quest.id);
        if (systemQuest && systemQuest.status !== 'completed') {
          systemQuest.status = 'completed';
        }
        continue;
      }

      // This is the next quest to activate
      this.activateQuest(quest, currentInventory);
      break;
    }
  }

  private activateQuest(quest: Quest, currentInventory?: Map<string, number>): void {
    const systemQuest = this.questSystem.getQuest(quest.id);
    if (systemQuest) {
      if (systemQuest.status === 'locked') {
        systemQuest.status = 'available';
      }
      if (systemQuest.status === 'available') {
        this.questSystem.startQuest(quest.id);
      }
    }

    // Begin tracking progress via events
    this.questTracker.trackQuest(quest, currentInventory);
    GameEventBus.emit('quest.started', { questId: quest.id });
    this.notifyHud();
  }

  private onQuestCompleted(questId: string): void {
    this.completedQuestIds.add(questId);
    this.questTracker.untrackQuest(questId);

    // Check if there's a next quest to chain
    const nextQuestIds = TUTORIAL_QUEST_PROGRESSION[questId];
    if (!nextQuestIds || nextQuestIds.length === 0) {
      this.notifyHud();
      return;
    }

    // Activate the first quest in the chain that's part of the intro sequence
    for (const nextId of nextQuestIds) {
      const nextQuest = TUTORIAL_QUEST_CHAIN.find((q) => q.id === nextId);
      if (nextQuest && !this.completedQuestIds.has(nextId)) {
        this.activateQuest(nextQuest);
        return;
      }
    }

    this.notifyHud();
  }

  private handleQuestReady(questId: string): void {
    // A quest's requirements are all satisfied.
    // The QuestSystem still handles actual completion (resource deduction, rewards).
    // This is just a signal that the player can turn it in.
    if (__DEV__) {
      console.log(`[IntroQuestManager] Quest ready to complete: ${questId}`);
    }
  }

  private notifyHud(): void {
    if (this.onHudUpdate) {
      this.onHudUpdate(this.questTracker.getAllTracked());
    }
  }
}
