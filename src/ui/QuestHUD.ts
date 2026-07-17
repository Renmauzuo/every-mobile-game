/**
 * QuestHUD - Displays active quest progress on the left side of the screen
 *
 * Renders below the day/time indicator (top-left) showing:
 * - "Active Quests:" header
 * - Quest title (bold)
 * - Progress for each requirement (e.g. "Gather 2 Copper Ore: 1/2")
 *
 * Updates reactively when QuestTracker progress changes.
 */

import Phaser from 'phaser';
import { TrackedQuest, RequirementProgress } from '../systems/QuestTracker';

// ============================================================================
// Configuration
// ============================================================================

const HUD_CONFIG = {
  /** X position (left margin) */
  X: 20,
  /** Y position (below day/time display — day at 15, time at 35, so start at ~60) */
  START_Y: 60,
  /** Spacing between quest blocks */
  QUEST_SPACING: 8,
  /** Spacing between lines within a quest */
  LINE_SPACING: 4,
  /** Max width before wrapping */
  MAX_WIDTH: 200,
  /** Font sizes */
  HEADER_SIZE: '12px',
  TITLE_SIZE: '12px',
  PROGRESS_SIZE: '11px',
  /** Colors */
  HEADER_COLOR: '#d4a574',
  TITLE_COLOR: '#f4e4c1',
  PROGRESS_COLOR: '#a8d8a8',
  PROGRESS_COMPLETE_COLOR: '#7ddf7d',
} as const;

// ============================================================================
// QuestHUD Class
// ============================================================================

export class QuestHUD {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private trackedQuests: TrackedQuest[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(900);
    this.render();
  }

  /**
   * Update the HUD with current tracked quest state.
   * Call this whenever quest progress changes.
   */
  update(trackedQuests: TrackedQuest[]): void {
    this.trackedQuests = trackedQuests;
    this.render();
  }

  /**
   * Destroy the HUD container and clean up.
   */
  destroy(): void {
    this.container.destroy(true);
  }

  /**
   * Show/hide the HUD.
   */
  setVisible(visible: boolean): void {
    this.container.setVisible(visible);
  }

  // --------------------------------------------------------------------------
  // Rendering
  // --------------------------------------------------------------------------

  private render(): void {
    // Clear existing content
    this.container.removeAll(true);

    if (this.trackedQuests.length === 0) return;

    let y: number = HUD_CONFIG.START_Y;

    // Header
    const header = this.scene.add.text(HUD_CONFIG.X, y, 'Active Quests:', {
      fontFamily: 'Arial',
      fontSize: HUD_CONFIG.HEADER_SIZE,
      color: HUD_CONFIG.HEADER_COLOR,
      fontStyle: 'bold',
    });
    this.container.add(header);
    y += parseInt(HUD_CONFIG.HEADER_SIZE) + HUD_CONFIG.LINE_SPACING + 2;

    // Each quest
    for (const tracked of this.trackedQuests) {
      y = this.renderQuest(tracked, y);
      y += HUD_CONFIG.QUEST_SPACING;
    }
  }

  private renderQuest(tracked: TrackedQuest, startY: number): number {
    let y = startY;

    // Quest title
    const title = this.scene.add.text(HUD_CONFIG.X, y, tracked.quest.title, {
      fontFamily: 'Arial',
      fontSize: HUD_CONFIG.TITLE_SIZE,
      color: HUD_CONFIG.TITLE_COLOR,
      fontStyle: 'bold',
      wordWrap: { width: HUD_CONFIG.MAX_WIDTH },
    });
    this.container.add(title);
    y += title.height + HUD_CONFIG.LINE_SPACING;

    // Each requirement's progress
    for (const prog of tracked.progress) {
      const label = this.formatProgress(prog);
      const isComplete = prog.completed;

      const progressText = this.scene.add.text(HUD_CONFIG.X + 8, y, label, {
        fontFamily: 'Arial',
        fontSize: HUD_CONFIG.PROGRESS_SIZE,
        color: isComplete ? HUD_CONFIG.PROGRESS_COMPLETE_COLOR : HUD_CONFIG.PROGRESS_COLOR,
        wordWrap: { width: HUD_CONFIG.MAX_WIDTH - 8 },
      });
      this.container.add(progressText);
      y += progressText.height + HUD_CONFIG.LINE_SPACING;
    }

    return y;
  }

  private formatProgress(prog: RequirementProgress): string {
    const req = prog.requirement;

    switch (req.type) {
      case 'resource': {
        const name = this.formatItemName(req.resourceId ?? 'unknown');
        const checkmark = prog.completed ? '✓ ' : '';
        return `${checkmark}${name}: ${prog.current}/${prog.target}`;
      }
      case 'action': {
        const actionLabel = this.formatActionName(req.actionId ?? 'unknown');
        const checkmark = prog.completed ? '✓ ' : '';
        return `${checkmark}${actionLabel}`;
      }
      case 'relationship': {
        const npcName = this.formatNpcName(req.npcId ?? 'unknown');
        const checkmark = prog.completed ? '✓ ' : '';
        return `${checkmark}Befriend ${npcName}: Lv${prog.current}/${prog.target}`;
      }
      case 'collection': {
        const collName = this.formatItemName(req.collectionId ?? 'unknown');
        const checkmark = prog.completed ? '✓ ' : '';
        return `${checkmark}${collName}: ${prog.current}/${prog.target}`;
      }
      case 'craft': {
        const craftName = this.formatItemName(req.outputItemId ?? req.recipeId ?? 'unknown');
        const checkmark = prog.completed ? '✓ ' : '';
        return `${checkmark}Craft ${craftName}`;
      }
      default:
        return `${prog.current}/${prog.target}`;
    }
  }

  /**
   * Convert item IDs like "copper_ore" to "Copper Ore"
   */
  private formatItemName(id: string): string {
    return id
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  /**
   * Convert action IDs to readable labels
   */
  private formatActionName(actionId: string): string {
    // Handle "visit_library_or_fishing_dock" style actions
    if (actionId.startsWith('visit_')) {
      const locations = actionId
        .replace('visit_', '')
        .split('_or_')
        .map((loc) => this.formatItemName(loc));
      return `Visit ${locations.join(' or ')}`;
    }
    if (actionId.startsWith('talk_')) {
      return `Talk to ${this.formatItemName(actionId.replace('talk_', ''))}`;
    }
    return this.formatItemName(actionId);
  }

  /**
   * Convert NPC IDs like "bjorn_blacksmith" to "Bjorn"
   */
  private formatNpcName(npcId: string): string {
    const name = npcId.split('_')[0] ?? npcId;
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
}
