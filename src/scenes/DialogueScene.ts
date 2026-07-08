/**
 * DialogueScene - NPC Conversation Overlay
 *
 * Runs as an overlay scene on top of location scenes to display NPC dialogue.
 * Renders a dialogue box with text (typewriter effect), NPC character portrait,
 * and player choice buttons.
 *
 * Requirements covered:
 * - 25.1: Dialogue content stored in JSON, loaded and displayed per NPC
 * - 25.2: Dialogue_Manager loads files on demand, caches recently used dialogues
 *
 * Usage:
 *   // From any scene, launch the dialogue overlay:
 *   this.scene.launch(SCENE_KEYS.DIALOGUE, {
 *     npcId: 'bjorn',
 *     npcName: 'Bjorn',
 *     portraitKey: 'bjorn_neutral',
 *     dialogueNode: { id, text, characterPortrait, choices, ... },
 *     onChoice: (choiceIndex: number) => void,
 *     onClose: () => void,
 *   });
 */

import Phaser from 'phaser';
import { SCENE_KEYS } from '../utils/constants';
import type { DialogueNode, DialogueChoice } from '../types';
import { registerRestartOnResize } from '../utils/responsiveResize';

// ============================================================================
// Configuration
// ============================================================================

/** Layout constants for the dialogue UI */
const DIALOGUE_CONFIG = {
  /** Padding from screen edges */
  PADDING: 20,
  /** Height of the dialogue box area (bottom portion of screen) */
  BOX_HEIGHT: 220,
  /** Corner radius for dialogue box */
  BORDER_RADIUS: 12,
  /** Portrait dimensions */
  PORTRAIT_SIZE: 100,
  /** Typewriter speed in ms per character */
  TYPEWRITER_SPEED: 30,
  /** Overlay background alpha */
  OVERLAY_ALPHA: 0.3,
  /** Max visible choices at once */
  MAX_CHOICES_VISIBLE: 4,
} as const;

/** Colors for dialogue UI elements */
const DIALOGUE_COLORS = {
  BOX_BG: 0x1a1a2e,
  BOX_BORDER: 0xf4e4c1,
  PORTRAIT_BG: 0x2a2a4a,
  PORTRAIT_BORDER: 0xf4e4c1,
  TEXT: '#f4e4c1',
  NPC_NAME: '#ffd700',
  CHOICE_BG: 0x2a3f5f,
  CHOICE_BG_HOVER: 0x3a5f8f,
  CHOICE_BORDER: 0x6d9eeb,
  CHOICE_TEXT: '#ffffff',
  CONTINUE_HINT: '#888888',
} as const;

// ============================================================================
// Init Data Interface
// ============================================================================

/**
 * Data passed when launching the DialogueScene overlay
 * 
 * Supports two modes:
 * 1. Direct mode (legacy): Pass dialogueNode + onChoice/onClose/onAdvance callbacks
 * 2. Integrated mode: Pass npcId and dialogueManager reference; scene auto-manages flow
 */
export interface DialogueSceneData {
  /** NPC identifier */
  npcId?: string;
  /** NPC display name */
  npcName: string;
  /** NPC relationship level (optional, for display) */
  npcLevel?: number;
  /** Asset key for portrait (fallback: generates placeholder) */
  portraitKey?: string;
  /** The dialogue node to display (alias: dialogueNode) */
  node?: DialogueNode;
  /** @deprecated Use `node` instead. Kept for backward compatibility */
  dialogueNode?: DialogueNode;
  /** Pre-filtered available choices (conditions already evaluated by DialogueManager) */
  availableChoices?: DialogueChoice[];
  /** Callback when player selects a choice (passes choice index) */
  onChoice?: (choiceIndex: number) => void;
  /** Callback when dialogue is closed (no choices / continue tap) */
  onClose?: () => void;
  /** Callback when dialogue advances without choices (tap to continue) */
  onAdvance?: () => void;
}

// ============================================================================
// DialogueScene Class
// ============================================================================

export default class DialogueScene extends Phaser.Scene {
  // Scene data
  private dialogueData!: DialogueSceneData;

  // UI containers and elements
  private overlay!: Phaser.GameObjects.Rectangle;
  private dialogueBox!: Phaser.GameObjects.Graphics;
  private portraitContainer!: Phaser.GameObjects.Container;
  private dialogueText!: Phaser.GameObjects.Text;
  private continueHint!: Phaser.GameObjects.Text;
  private choiceContainer!: Phaser.GameObjects.Container;

  // Typewriter state
  private fullText: string = '';
  private displayedCharCount: number = 0;
  private typewriterTimer?: Phaser.Time.TimerEvent;
  private isTypewriterComplete: boolean = false;

  // Interaction state
  private isShowingChoices: boolean = false;

  constructor() {
    super({ key: SCENE_KEYS.DIALOGUE });
  }

  // --------------------------------------------------------------------------
  // Lifecycle
  // --------------------------------------------------------------------------

  init(data: DialogueSceneData): void {
    // Resolve node from either field (prefer `node` over deprecated `dialogueNode`)
    const resolvedNode = data.node ?? data.dialogueNode;
    if (!resolvedNode) {
      console.error('[DialogueScene] No dialogue node provided in scene data');
    }
    this.dialogueData = {
      ...data,
      dialogueNode: resolvedNode!,
      node: resolvedNode!,
    };
    this.isShowingChoices = false;
    this.isTypewriterComplete = false;
    this.displayedCharCount = 0;
    this.fullText = '';
  }

  create(): void {
    const { width, height } = this.cameras.main;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    // Semi-transparent overlay covering the full screen
    this.overlay = this.add.rectangle(
      width / 2,
      height / 2,
      width,
      height,
      0x000000,
      DIALOGUE_CONFIG.OVERLAY_ALPHA
    ).setInteractive();

    // Tapping the overlay area above the dialogue box closes/advances
    this.overlay.on('pointerup', () => this.handleTap());

    // Create dialogue box background
    this.createDialogueBox(width, height);

    // Create NPC portrait
    this.createPortrait(width, height);

    // Create NPC name
    this.createNpcName(width, height);

    // Create dialogue text area
    this.createDialogueText(width, height);

    // Create continue hint
    this.createContinueHint(width, height);

    // Create choice button container (initially empty)
    this.choiceContainer = this.add.container(0, 0);

    // Display the dialogue node
    this.displayNode(this.dialogueData.node ?? this.dialogueData.dialogueNode!);
  }

  // --------------------------------------------------------------------------
  // UI Construction
  // --------------------------------------------------------------------------

  private createDialogueBox(width: number, height: number): void {
    const boxY = height - DIALOGUE_CONFIG.BOX_HEIGHT - DIALOGUE_CONFIG.PADDING;
    const boxWidth = width - DIALOGUE_CONFIG.PADDING * 2;
    const boxHeight = DIALOGUE_CONFIG.BOX_HEIGHT;
    const boxX = DIALOGUE_CONFIG.PADDING;

    this.dialogueBox = this.add.graphics();
    this.dialogueBox.fillStyle(DIALOGUE_COLORS.BOX_BG, 0.95);
    this.dialogueBox.fillRoundedRect(boxX, boxY, boxWidth, boxHeight, DIALOGUE_CONFIG.BORDER_RADIUS);
    this.dialogueBox.lineStyle(2, DIALOGUE_COLORS.BOX_BORDER, 0.8);
    this.dialogueBox.strokeRoundedRect(boxX, boxY, boxWidth, boxHeight, DIALOGUE_CONFIG.BORDER_RADIUS);

    // Make the dialogue box area interactive so taps don't fall through
    const hitZone = this.add.rectangle(
      boxX + boxWidth / 2,
      boxY + boxHeight / 2,
      boxWidth,
      boxHeight
    ).setInteractive();
    hitZone.on('pointerup', () => this.handleTap());
  }

  private createPortrait(_width: number, height: number): void {
    const boxY = height - DIALOGUE_CONFIG.BOX_HEIGHT - DIALOGUE_CONFIG.PADDING;
    const portraitX = DIALOGUE_CONFIG.PADDING + 15;
    const portraitY = boxY + 15;
    const size = DIALOGUE_CONFIG.PORTRAIT_SIZE;

    this.portraitContainer = this.add.container(portraitX + size / 2, portraitY + size / 2);

    // Portrait background
    const bg = this.add.graphics();
    bg.fillStyle(DIALOGUE_COLORS.PORTRAIT_BG, 1);
    bg.fillRoundedRect(-size / 2, -size / 2, size, size, 8);
    bg.lineStyle(2, DIALOGUE_COLORS.PORTRAIT_BORDER, 0.8);
    bg.strokeRoundedRect(-size / 2, -size / 2, size, size, 8);
    this.portraitContainer.add(bg);

    // Try to display portrait image, fall back to emoji/text placeholder
    const portraitKey = this.dialogueData.dialogueNode?.characterPortrait || this.dialogueData.portraitKey;

    if (portraitKey && this.textures.exists(portraitKey)) {
      const portrait = this.add.image(0, 0, portraitKey);
      portrait.setDisplaySize(size - 10, size - 10);
      this.portraitContainer.add(portrait);
    } else {
      // Placeholder: first letter of NPC name in a circle
      const initial = this.dialogueData.npcName.charAt(0).toUpperCase();
      const placeholderText = this.add.text(0, 0, initial, {
        fontFamily: 'Arial',
        fontSize: '40px',
        color: DIALOGUE_COLORS.TEXT,
        fontStyle: 'bold',
      }).setOrigin(0.5);
      this.portraitContainer.add(placeholderText);
    }
  }

  private createNpcName(_width: number, height: number): void {
    const boxY = height - DIALOGUE_CONFIG.BOX_HEIGHT - DIALOGUE_CONFIG.PADDING;
    const textX = DIALOGUE_CONFIG.PADDING + DIALOGUE_CONFIG.PORTRAIT_SIZE + 30;
    const nameY = boxY + 15;

    this.add.text(textX, nameY, this.dialogueData.npcName, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: DIALOGUE_COLORS.NPC_NAME,
      fontStyle: 'bold',
    });
  }

  private createDialogueText(width: number, height: number): void {
    const boxY = height - DIALOGUE_CONFIG.BOX_HEIGHT - DIALOGUE_CONFIG.PADDING;
    const textX = DIALOGUE_CONFIG.PADDING + DIALOGUE_CONFIG.PORTRAIT_SIZE + 30;
    const textY = boxY + 42;
    const textWidth = width - textX - DIALOGUE_CONFIG.PADDING - 20;

    this.dialogueText = this.add.text(textX, textY, '', {
      fontFamily: 'Arial',
      fontSize: '15px',
      color: DIALOGUE_COLORS.TEXT,
      lineSpacing: 4,
      wordWrap: { width: textWidth, useAdvancedWrap: true },
    });
  }

  private createContinueHint(width: number, height: number): void {
    const boxBottom = height - DIALOGUE_CONFIG.PADDING;
    this.continueHint = this.add.text(
      width - DIALOGUE_CONFIG.PADDING - 20,
      boxBottom - 20,
      '▼ Tap to continue',
      {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: DIALOGUE_COLORS.CONTINUE_HINT,
      }
    ).setOrigin(1, 1).setAlpha(0);

    // Pulse animation for continue hint
    this.tweens.add({
      targets: this.continueHint,
      alpha: { from: 0.5, to: 1 },
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // --------------------------------------------------------------------------
  // Display Logic
  // --------------------------------------------------------------------------

  /**
   * Display a dialogue node: start typewriter for text, then show choices
   */
  displayNode(node: DialogueNode): void {
    // Reset state
    this.clearChoices();
    this.continueHint.setAlpha(0);
    this.isTypewriterComplete = false;
    this.isShowingChoices = false;

    // Update portrait if the node specifies one
    if (node.characterPortrait && node.characterPortrait !== this.dialogueData.portraitKey) {
      this.updatePortrait(node.characterPortrait);
    }

    // Start typewriter effect
    this.fullText = node.text;
    this.displayedCharCount = 0;
    this.dialogueText.setText('');
    this.startTypewriter();
  }

  /**
   * Update portrait display (swap image/placeholder if portrait changes mid-conversation)
   */
  private updatePortrait(portraitKey: string): void {
    // Remove existing children except the background graphics (index 0)
    while (this.portraitContainer.length > 1) {
      const child = this.portraitContainer.getAt(1) as Phaser.GameObjects.GameObject;
      this.portraitContainer.remove(child, true);
    }

    const size = DIALOGUE_CONFIG.PORTRAIT_SIZE;

    if (this.textures.exists(portraitKey)) {
      const portrait = this.add.image(0, 0, portraitKey);
      portrait.setDisplaySize(size - 10, size - 10);
      this.portraitContainer.add(portrait);
    } else {
      // Keep placeholder
      const initial = this.dialogueData.npcName.charAt(0).toUpperCase();
      const placeholderText = this.add.text(0, 0, initial, {
        fontFamily: 'Arial',
        fontSize: '40px',
        color: DIALOGUE_COLORS.TEXT,
        fontStyle: 'bold',
      }).setOrigin(0.5);
      this.portraitContainer.add(placeholderText);
    }
  }

  // --------------------------------------------------------------------------
  // Typewriter Effect
  // --------------------------------------------------------------------------

  private startTypewriter(): void {
    if (this.typewriterTimer) {
      this.typewriterTimer.destroy();
    }

    this.typewriterTimer = this.time.addEvent({
      delay: DIALOGUE_CONFIG.TYPEWRITER_SPEED,
      callback: this.typewriterTick,
      callbackScope: this,
      repeat: this.fullText.length - 1,
    });
  }

  private typewriterTick(): void {
    this.displayedCharCount++;
    this.dialogueText.setText(this.fullText.substring(0, this.displayedCharCount));

    if (this.displayedCharCount >= this.fullText.length) {
      this.onTypewriterComplete();
    }
  }

  private skipTypewriter(): void {
    if (this.typewriterTimer) {
      this.typewriterTimer.destroy();
      this.typewriterTimer = undefined;
    }
    this.displayedCharCount = this.fullText.length;
    this.dialogueText.setText(this.fullText);
    this.onTypewriterComplete();
  }

  private onTypewriterComplete(): void {
    this.isTypewriterComplete = true;

    const node = this.dialogueData.dialogueNode;

    // Use availableChoices (pre-filtered by conditions) if provided,
    // otherwise fall back to the node's raw choices.
    const choices = this.dialogueData.availableChoices ?? node?.choices;

    if (choices && choices.length > 0) {
      // Show choice buttons
      this.showChoices(choices);
    } else {
      // Show continue hint (tap to advance or close)
      this.continueHint.setAlpha(1);
    }
  }

  // --------------------------------------------------------------------------
  // Choice Buttons
  // --------------------------------------------------------------------------

  private showChoices(choices: DialogueChoice[]): void {
    this.isShowingChoices = true;
    this.continueHint.setAlpha(0);

    const { width, height } = this.cameras.main;
    const boxY = height - DIALOGUE_CONFIG.BOX_HEIGHT - DIALOGUE_CONFIG.PADDING;
    const choiceAreaX = DIALOGUE_CONFIG.PADDING + DIALOGUE_CONFIG.PORTRAIT_SIZE + 30;
    const choiceAreaY = boxY + 110;
    const choiceWidth = width - choiceAreaX - DIALOGUE_CONFIG.PADDING - 20;
    const choiceHeight = 34;
    const choiceSpacing = 6;

    const visibleChoices = choices.slice(0, DIALOGUE_CONFIG.MAX_CHOICES_VISIBLE);

    visibleChoices.forEach((choice, index) => {
      const y = choiceAreaY + index * (choiceHeight + choiceSpacing);

      // Choice button background
      const bg = this.add.graphics();
      bg.fillStyle(DIALOGUE_COLORS.CHOICE_BG, 0.9);
      bg.fillRoundedRect(choiceAreaX, y, choiceWidth, choiceHeight, 6);
      bg.lineStyle(1, DIALOGUE_COLORS.CHOICE_BORDER, 0.6);
      bg.strokeRoundedRect(choiceAreaX, y, choiceWidth, choiceHeight, 6);

      // Choice text
      const text = this.add.text(
        choiceAreaX + 12,
        y + choiceHeight / 2,
        `${index + 1}. ${choice.text}`,
        {
          fontFamily: 'Arial',
          fontSize: '13px',
          color: DIALOGUE_COLORS.CHOICE_TEXT,
          wordWrap: { width: choiceWidth - 24 },
        }
      ).setOrigin(0, 0.5);

      // Hit zone for interaction
      const hitZone = this.add.rectangle(
        choiceAreaX + choiceWidth / 2,
        y + choiceHeight / 2,
        choiceWidth,
        choiceHeight
      ).setInteractive({ useHandCursor: true });

      hitZone.on('pointerover', () => {
        bg.clear();
        bg.fillStyle(DIALOGUE_COLORS.CHOICE_BG_HOVER, 0.95);
        bg.fillRoundedRect(choiceAreaX, y, choiceWidth, choiceHeight, 6);
        bg.lineStyle(2, DIALOGUE_COLORS.CHOICE_BORDER, 1);
        bg.strokeRoundedRect(choiceAreaX, y, choiceWidth, choiceHeight, 6);
      });

      hitZone.on('pointerout', () => {
        bg.clear();
        bg.fillStyle(DIALOGUE_COLORS.CHOICE_BG, 0.9);
        bg.fillRoundedRect(choiceAreaX, y, choiceWidth, choiceHeight, 6);
        bg.lineStyle(1, DIALOGUE_COLORS.CHOICE_BORDER, 0.6);
        bg.strokeRoundedRect(choiceAreaX, y, choiceWidth, choiceHeight, 6);
      });

      hitZone.on('pointerup', () => {
        this.selectChoice(index);
      });

      this.choiceContainer.add([bg, text, hitZone]);
    });
  }

  private clearChoices(): void {
    this.choiceContainer.removeAll(true);
    this.isShowingChoices = false;
  }

  private selectChoice(index: number): void {
    if (this.dialogueData.onChoice) {
      this.dialogueData.onChoice(index);
    }
  }

  // --------------------------------------------------------------------------
  // Interaction Handling
  // --------------------------------------------------------------------------

  private handleTap(): void {
    if (!this.isTypewriterComplete) {
      // Skip to end of text
      this.skipTypewriter();
      return;
    }

    if (this.isShowingChoices) {
      // Choices are showing, ignore background taps
      return;
    }

    // Text is complete and no choices — advance or close
    const node = this.dialogueData.dialogueNode;

    if (node?.nextNodeId) {
      // There's a next node — call advance callback
      if (this.dialogueData.onAdvance) {
        this.dialogueData.onAdvance();
      }
    } else {
      // End of conversation
      this.closeDialogue();
    }
  }

  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------

  /**
   * Update the displayed node (called by parent scene after processing choices/advances)
   */
  updateNode(node: DialogueNode): void {
    this.dialogueData.dialogueNode = node;
    this.displayNode(node);
  }

  /**
   * Close the dialogue overlay
   */
  closeDialogue(): void {
    // Clean up typewriter
    if (this.typewriterTimer) {
      this.typewriterTimer.destroy();
      this.typewriterTimer = undefined;
    }

    // Notify parent
    if (this.dialogueData.onClose) {
      this.dialogueData.onClose();
    }

    // Stop this overlay scene
    this.scene.stop();
  }

  // --------------------------------------------------------------------------
  // Cleanup
  // --------------------------------------------------------------------------

  shutdown(): void {
    if (this.typewriterTimer) {
      this.typewriterTimer.destroy();
      this.typewriterTimer = undefined;
    }
  }
}
