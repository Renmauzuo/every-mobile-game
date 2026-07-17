/**
 * QuestTracker - Event-driven quest progress tracking
 *
 * Listens to GameEventBus events and automatically tracks progress
 * toward active quest objectives. Decoupled from the tutorial overlay
 * so quests work whether or not the player goes through the tutorial.
 *
 * Supports common objective types generically:
 * - "collect X of item Y" (listens to item.acquired)
 * - "visit location Z" (listens to location.visited)
 * - "talk to NPC" (listens to npc.talked)
 * - "perform action" (listens to action.performed)
 *
 * For unusual/unique quest steps, register a custom handler.
 */

import { Quest, QuestRequirement } from '../types';
import { GameEventBus } from './GameEventBus';

// ============================================================================
// Types
// ============================================================================

/**
 * Tracked progress for a single requirement within an active quest.
 */
export interface RequirementProgress {
  requirement: QuestRequirement;
  current: number;
  target: number;
  completed: boolean;
}

/**
 * Full tracked state for one active quest.
 * Only the current stage's requirements are in `progress`.
 */
export interface TrackedQuest {
  quest: Quest;
  /** Index of the currently active stage */
  currentStageIndex: number;
  /** Progress for the current stage's requirements */
  progress: RequirementProgress[];
  /** True when ALL stages are complete */
  allComplete: boolean;
}

/**
 * Callback when a quest's progress changes.
 */
export type QuestProgressCallback = (tracked: TrackedQuest) => void;

/**
 * Callback when all requirements of a quest are satisfied.
 */
export type QuestReadyCallback = (questId: string) => void;

// ============================================================================
// QuestTracker Class
// ============================================================================

export class QuestTracker {
  /** Currently tracked quests keyed by quest ID */
  private tracked: Map<string, TrackedQuest> = new Map();

  /** Event unsubscribe functions for cleanup */
  private unsubscribers: (() => void)[] = [];

  /** External callbacks */
  private onProgress?: QuestProgressCallback;
  private onQuestReady?: QuestReadyCallback;

  constructor(options?: {
    onProgress?: QuestProgressCallback;
    onQuestReady?: QuestReadyCallback;
  }) {
    this.onProgress = options?.onProgress;
    this.onQuestReady = options?.onQuestReady;
    this.setupListeners();
  }

  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------

  /**
   * Begin tracking a quest. Initializes progress counters from current state.
   * Call this when a quest becomes active.
   *
   * @param quest - The quest to track
   * @param currentInventory - Optional: current inventory counts for resource requirements
   */
  trackQuest(quest: Quest, currentInventory?: Map<string, number>): void {
    // Find the first incomplete stage
    let startStageIndex = 0;

    const tracked: TrackedQuest = {
      quest,
      currentStageIndex: startStageIndex,
      progress: [],
      allComplete: false,
    };

    this.tracked.set(quest.id, tracked);

    // Initialize progress for the first stage, advancing past any
    // stages that are already complete (e.g. player already has items)
    this.initializeStageProgress(tracked, currentInventory);

    // Immediately notify if already complete
    if (tracked.allComplete && this.onQuestReady) {
      this.onQuestReady(quest.id);
    }
  }

  /**
   * Initialize (or re-initialize) progress for the current stage of a tracked quest.
   * Automatically advances past stages that are already complete.
   */
  private initializeStageProgress(tracked: TrackedQuest, currentInventory?: Map<string, number>): void {
    while (tracked.currentStageIndex < tracked.quest.stages.length) {
      const stage = tracked.quest.stages[tracked.currentStageIndex]!;
      const progress = stage.map((req) => this.buildRequirementProgress(req, currentInventory));
      tracked.progress = progress;

      // Check if this stage is already fully complete
      const stageComplete = progress.every((p) => p.completed);
      if (stageComplete) {
        // Advance to next stage
        tracked.currentStageIndex++;
      } else {
        // This is the active stage
        break;
      }
    }

    // If we've passed all stages, quest is complete
    if (tracked.currentStageIndex >= tracked.quest.stages.length) {
      tracked.allComplete = true;
      tracked.progress = [];
    }
  }

  private buildRequirementProgress(req: QuestRequirement, currentInventory?: Map<string, number>): RequirementProgress {
    let current = 0;
    let target = 1;

    if (req.type === 'resource') {
      target = req.quantity ?? 1;
      if (currentInventory && req.resourceId) {
        current = Math.min(currentInventory.get(req.resourceId) ?? 0, target);
      }
    } else if (req.type === 'action') {
      target = 1;
    } else if (req.type === 'relationship') {
      target = req.relationshipLevel ?? 1;
    } else if (req.type === 'collection') {
      target = req.quantity ?? 1;
    } else if (req.type === 'craft') {
      target = 1;
      // Soft-lock prevention: if output item already owned, auto-complete
      if (currentInventory && req.outputItemId) {
        const owned = currentInventory.get(req.outputItemId) ?? 0;
        if (owned > 0) {
          current = 1;
        }
      }
    }

    return { requirement: req, current, target, completed: current >= target };
  }

  /**
   * Stop tracking a quest (e.g. when completed or abandoned).
   */
  untrackQuest(questId: string): void {
    this.tracked.delete(questId);
  }

  /**
   * Get tracked progress for a specific quest.
   */
  getTracked(questId: string): TrackedQuest | undefined {
    return this.tracked.get(questId);
  }

  /**
   * Get all currently tracked quests.
   */
  getAllTracked(): TrackedQuest[] {
    return Array.from(this.tracked.values());
  }

  /**
   * Manually set progress for a requirement (for custom/unique steps).
   */
  setProgress(questId: string, requirementIndex: number, current: number): void {
    const tracked = this.tracked.get(questId);
    if (!tracked || requirementIndex >= tracked.progress.length) return;

    const prog = tracked.progress[requirementIndex]!;
    prog.current = Math.min(current, prog.target);
    prog.completed = prog.current >= prog.target;

    this.checkStageAdvancement(tracked);
  }

  /**
   * Clean up all listeners. Call when the QuestTracker is no longer needed.
   */
  destroy(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    this.tracked.clear();
  }

  /**
   * Export tracked quest progress for saving.
   * Includes stage index and current stage progress counts.
   */
  exportProgress(): Record<string, { stageIndex: number; counts: number[] }> {
    const result: Record<string, { stageIndex: number; counts: number[] }> = {};
    for (const [questId, tracked] of this.tracked) {
      result[questId] = {
        stageIndex: tracked.currentStageIndex,
        counts: tracked.progress.map((p) => p.current),
      };
    }
    return result;
  }

  /**
   * Import saved progress into tracked quests.
   * Must be called after trackQuest for each quest.
   */
  importProgress(data: Record<string, { stageIndex: number; counts: number[] }>): void {
    for (const [questId, saved] of Object.entries(data)) {
      const tracked = this.tracked.get(questId);
      if (!tracked) continue;

      // Advance to the saved stage
      tracked.currentStageIndex = saved.stageIndex;
      if (tracked.currentStageIndex >= tracked.quest.stages.length) {
        tracked.allComplete = true;
        tracked.progress = [];
        continue;
      }

      // Rebuild progress for the current stage
      const stage = tracked.quest.stages[tracked.currentStageIndex]!;
      tracked.progress = stage.map((req) => this.buildRequirementProgress(req));

      // Apply saved counts
      for (let i = 0; i < saved.counts.length && i < tracked.progress.length; i++) {
        const prog = tracked.progress[i]!;
        prog.current = Math.min(saved.counts[i]!, prog.target);
        prog.completed = prog.current >= prog.target;
      }
    }
  }

  // --------------------------------------------------------------------------
  // Private
  // --------------------------------------------------------------------------

  private setupListeners(): void {
    // Item acquired → update resource requirements
    this.unsubscribers.push(
      GameEventBus.on('item.acquired', (payload) => {
        this.handleItemAcquired(payload.itemId, payload.quantity);
      })
    );

    // Location visited → update action requirements for "visit" quests
    this.unsubscribers.push(
      GameEventBus.on('location.visited', (payload) => {
        this.handleLocationVisited(payload.locationId);
      })
    );

    // NPC talked → update action requirements for "talk" quests
    this.unsubscribers.push(
      GameEventBus.on('npc.talked', (payload) => {
        this.handleNpcTalked(payload.npcId);
      })
    );

    // Generic action → update action requirements
    this.unsubscribers.push(
      GameEventBus.on('action.performed', (payload) => {
        this.handleActionPerformed(payload.actionId);
      })
    );

    // Craft completed → update craft requirements
    this.unsubscribers.push(
      GameEventBus.on('craft.completed', (payload) => {
        this.handleCraftCompleted(payload.recipeId, payload.outputItemId);
      })
    );
  }

  private handleItemAcquired(itemId: string, quantity: number): void {
    for (const tracked of this.tracked.values()) {
      if (tracked.allComplete) continue;

      let changed = false;
      for (const prog of tracked.progress) {
        if (prog.completed) continue;
        if (prog.requirement.type === 'resource' && prog.requirement.resourceId === itemId) {
          prog.current = Math.min(prog.current + quantity, prog.target);
          prog.completed = prog.current >= prog.target;
          changed = true;
        }
      }

      if (changed) {
        this.checkStageAdvancement(tracked);
      }
    }
  }

  private handleLocationVisited(locationId: string): void {
    for (const tracked of this.tracked.values()) {
      if (tracked.allComplete) continue;

      let changed = false;
      for (const prog of tracked.progress) {
        if (prog.completed) continue;
        if (prog.requirement.type === 'action') {
          const actionId = prog.requirement.actionId ?? '';
          if (
            actionId === `visit_${locationId}` ||
            actionId.includes(locationId)
          ) {
            prog.current = prog.target;
            prog.completed = true;
            changed = true;
          }
        }
      }

      if (changed) {
        this.checkStageAdvancement(tracked);
      }
    }
  }

  private handleNpcTalked(npcId: string): void {
    for (const tracked of this.tracked.values()) {
      if (tracked.allComplete) continue;

      let changed = false;
      for (const prog of tracked.progress) {
        if (prog.completed) continue;
        if (prog.requirement.type === 'action') {
          const actionId = prog.requirement.actionId ?? '';
          if (actionId === `talk_${npcId}` || actionId.includes(npcId)) {
            prog.current = prog.target;
            prog.completed = true;
            changed = true;
          }
        }
      }

      if (changed) {
        this.checkStageAdvancement(tracked);
      }
    }
  }

  private handleActionPerformed(actionId: string): void {
    for (const tracked of this.tracked.values()) {
      if (tracked.allComplete) continue;

      let changed = false;
      for (const prog of tracked.progress) {
        if (prog.completed) continue;
        if (prog.requirement.type === 'action' && prog.requirement.actionId === actionId) {
          prog.current = prog.target;
          prog.completed = true;
          changed = true;
        }
      }

      if (changed) {
        this.checkStageAdvancement(tracked);
      }
    }
  }

  private handleCraftCompleted(recipeId: string, outputItemId: string): void {
    for (const tracked of this.tracked.values()) {
      if (tracked.allComplete) continue;

      let changed = false;
      for (const prog of tracked.progress) {
        if (prog.completed) continue;
        if (prog.requirement.type === 'craft') {
          if (
            prog.requirement.recipeId === recipeId ||
            prog.requirement.outputItemId === outputItemId
          ) {
            prog.current = prog.target;
            prog.completed = true;
            changed = true;
          }
        }
      }

      if (changed) {
        this.checkStageAdvancement(tracked);
      }
    }
  }

  /**
   * Check if the current stage is complete. If so, advance to the next stage.
   * Notifies progress callback either way.
   */
  private checkStageAdvancement(tracked: TrackedQuest): void {
    const stageComplete = tracked.progress.every((p) => p.completed);

    if (stageComplete) {
      // Advance to next stage
      tracked.currentStageIndex++;
      if (tracked.currentStageIndex >= tracked.quest.stages.length) {
        // All stages done
        tracked.allComplete = true;
        tracked.progress = [];
      } else {
        // Initialize next stage's progress
        const nextStage = tracked.quest.stages[tracked.currentStageIndex]!;
        tracked.progress = nextStage.map((req) => this.buildRequirementProgress(req));
      }
    }

    this.notifyProgress(tracked);
  }

  private notifyProgress(tracked: TrackedQuest): void {
    if (this.onProgress) {
      this.onProgress(tracked);
    }
    if (tracked.allComplete && this.onQuestReady) {
      this.onQuestReady(tracked.quest.id);
    }
  }
}
