/**
 * DialogueController - Bridge between Phaser scenes and DialogueManager
 *
 * Orchestrates the full dialogue flow:
 * 1. Loads NPC dialogue via DialogueManager
 * 2. Selects the first valid node based on game state
 * 3. Launches DialogueScene overlay with the node
 * 4. Handles choice selection, advancing, and closing
 * 5. Updates display on next node or closes conversation
 *
 * Requirements covered:
 * - 26.1: Load dialogue data on demand
 * - 26.11: Navigate choices and advance conversation
 * - 26.12: Auto-advance and close on conversation end
 *
 * Task 20.2: Integrate DialogueManager with DialogueScene
 */

import Phaser from 'phaser';
import { SCENE_KEYS } from '../utils/constants';
import { DialogueManager } from './DialogueManager';
import { GameEventBus } from './GameEventBus';
import type { DialogueNode, DialogueChoice } from '../types';
import type { DialogueSceneData } from '../scenes/DialogueScene';

/**
 * NPC metadata used when launching dialogue
 */
export interface NPCDialogueInfo {
  npcId: string;
  npcName: string;
  portraitKey?: string;
  npcLevel?: number;
}

/**
 * DialogueController handles the lifecycle of an NPC conversation.
 * Instantiate per-scene and call startDialogue() to begin an interaction.
 */
export class DialogueController {
  private scene: Phaser.Scene;
  private dialogueManager: DialogueManager;
  private currentNpc: NPCDialogueInfo | null = null;
  private isActive: boolean = false;

  /** Callback fired when dialogue closes (optional) */
  public onDialogueEnd?: () => void;

  constructor(scene: Phaser.Scene, dialogueManager: DialogueManager) {
    this.scene = scene;
    this.dialogueManager = dialogueManager;
  }

  /**
   * Start a dialogue interaction with an NPC.
   * Loads dialogue data, selects the best node, and launches DialogueScene.
   *
   * @param npc - NPC metadata (id, name, portrait)
   */
  async startDialogue(npc: NPCDialogueInfo): Promise<void> {
    if (this.isActive) {
      if (__DEV__) console.warn('[DialogueController] Dialogue already active, ignoring startDialogue');
      return;
    }

    this.currentNpc = npc;
    this.isActive = true;

    // Emit event for quest tracking
    GameEventBus.emit('npc.talked', { npcId: npc.npcId });

    try {
      // Load NPC dialogue data (cached if already loaded)
      await this.dialogueManager.loadDialogue(npc.npcId);

      // Get the first valid node based on current game state
      const startNode = this.dialogueManager.startDialogue();

      // Get available choices filtered by conditions
      const availableChoices = this.dialogueManager.getAvailableChoices();

      // Launch DialogueScene overlay
      this.launchDialogueScene(startNode, availableChoices);
    } catch (error) {
      console.error(`[DialogueController] Failed to start dialogue with ${npc.npcId}:`, error);
      this.isActive = false;
      this.currentNpc = null;
    }
  }

  /**
   * Launch (or restart) the DialogueScene overlay with the given node
   */
  private launchDialogueScene(node: DialogueNode, availableChoices: DialogueChoice[]): void {
    if (!this.currentNpc) return;

    const sceneData: DialogueSceneData = {
      npcId: this.currentNpc.npcId,
      npcName: this.currentNpc.npcName,
      npcLevel: this.currentNpc.npcLevel,
      portraitKey: this.currentNpc.portraitKey,
      node,
      availableChoices,
      onChoice: (choiceIndex: number) => this.handleChoice(choiceIndex),
      onAdvance: () => this.handleAdvance(),
      onClose: () => this.handleClose(),
    };

    // If DialogueScene is already running, update the node directly
    const dialogueScene = this.scene.scene.get(SCENE_KEYS.DIALOGUE) as any;
    if (dialogueScene && this.scene.scene.isActive(SCENE_KEYS.DIALOGUE)) {
      // Scene is active - update the displayed node in place
      dialogueScene.updateNode(node);
    } else {
      // Launch the overlay scene fresh
      this.scene.scene.launch(SCENE_KEYS.DIALOGUE, sceneData);
    }
  }

  /**
   * Handle player selecting a dialogue choice
   */
  private handleChoice(choiceIndex: number): void {
    if (!this.isActive) return;

    // Call DialogueManager to process the choice (applies effects, transitions)
    const nextNode = this.dialogueManager.selectChoice(choiceIndex);

    if (nextNode) {
      // Get available choices for the new node
      const availableChoices = this.dialogueManager.getAvailableChoices();
      this.updateDialogueScene(nextNode, availableChoices);
    } else {
      // Conversation ended
      this.closeDialogue();
    }
  }

  /**
   * Handle auto-advance (tap to continue on nodes without choices)
   */
  private handleAdvance(): void {
    if (!this.isActive) return;

    // Advance to next node via DialogueManager (applies effects)
    const nextNode = this.dialogueManager.advanceDialogue();

    if (nextNode) {
      // Get available choices for the new node
      const availableChoices = this.dialogueManager.getAvailableChoices();
      this.updateDialogueScene(nextNode, availableChoices);
    } else {
      // Conversation ended
      this.closeDialogue();
    }
  }

  /**
   * Handle dialogue scene close (user dismissed or conversation ended)
   */
  private handleClose(): void {
    this.isActive = false;
    this.currentNpc = null;

    if (this.onDialogueEnd) {
      this.onDialogueEnd();
    }
  }

  /**
   * Update the running DialogueScene with a new node
   */
  private updateDialogueScene(node: DialogueNode, availableChoices: DialogueChoice[]): void {
    const dialogueScene = this.scene.scene.get(SCENE_KEYS.DIALOGUE) as any;

    if (dialogueScene && this.scene.scene.isActive(SCENE_KEYS.DIALOGUE)) {
      // Update the scene's data for callbacks
      dialogueScene.dialogueData = {
        ...dialogueScene.dialogueData,
        node,
        dialogueNode: node,
        availableChoices,
        onChoice: (choiceIndex: number) => this.handleChoice(choiceIndex),
        onAdvance: () => this.handleAdvance(),
        onClose: () => this.handleClose(),
      };
      // Display the new node
      dialogueScene.displayNode(node);
    }
  }

  /**
   * Programmatically close the dialogue
   */
  private closeDialogue(): void {
    const dialogueScene = this.scene.scene.get(SCENE_KEYS.DIALOGUE) as any;

    if (dialogueScene && this.scene.scene.isActive(SCENE_KEYS.DIALOGUE)) {
      dialogueScene.closeDialogue();
    } else {
      // Scene already stopped, just clean up state
      this.handleClose();
    }
  }

  /**
   * Check if dialogue is currently active
   */
  isDialogueActive(): boolean {
    return this.isActive;
  }
}
