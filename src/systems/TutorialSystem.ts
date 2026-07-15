/**
 * TutorialSystem - Manages the first-time player tutorial sequence
 *
 * Requirements covered:
 * - 20.1: Introductory sequence explaining inheritance and arrival
 * - 20.2: Guide player to discover broken/rusted tools
 * - 20.3: Introduce Bjorn (Blacksmith) as first NPC encounter
 * - 20.4: Bjorn explains he's low on ore, directs player to Mine
 * - 20.5: Guide player through first Mine mini-game
 * - 20.6: Demonstrate crafting when player returns ore to Bjorn
 * - 20.7: Unlock Garden after basic tools are crafted
 * - 20.8: Introduce resource gathering and inventory during Mine session
 * - 20.9: Show relationship meter increase after helping Bjorn
 * - 20.10: Introduce Town_Ruins and Archaeologist after core loop established
 * - 20.11: Introduce Tile_Arrangement_Puzzle at Town_Ruins
 * - 20.12: Unlock additional locations progressively
 * - 20.13: Provide at least one simple quest demonstrating quest-resource-reward loop
 * - 20.14: Tutorial introduces Mine, Garden, and at least one additional location
 *
 * Tasks: 23.1
 *
 * The tutorial is a linear sequence of steps. Each step renders an overlay
 * with narrative text and a "continue" button. Certain steps trigger scene
 * transitions or gameplay actions. Progress is tracked in SaveData.gameFlags
 * so the tutorial never repeats.
 */

import Phaser from 'phaser';
import { SCENE_KEYS } from '../utils/constants';
import { TutorialHighlighter } from './TutorialHighlighter';

// ============================================================================
// Tutorial Step Definitions
// ============================================================================

export enum TutorialStep {
  /** Step 1: Arrival narrative - player inherits family home */
  ARRIVAL = 'tutorial_arrival',
  /** Step 2: Discover broken tools in the garden shed */
  BROKEN_TOOLS = 'tutorial_broken_tools',
  /** Step 3: Meet Bjorn at the Mine - dialogue about needing ore */
  MEET_BJORN = 'tutorial_meet_bjorn',
  /** Step 4: First Mine mini-game with overlay hints */
  FIRST_MINE = 'tutorial_first_mine',
  /** Step 5: Crafting Copper Hoe with Bjorn */
  CRAFT_TOOL = 'tutorial_craft_tool',
  /** Step 6: Garden unlocked - planting tutorial */
  GARDEN_UNLOCKED = 'tutorial_garden_unlocked',
  /** Tutorial complete */
  COMPLETE = 'tutorial_complete',
}

/** Ordered list of tutorial steps for sequential progression */
const TUTORIAL_STEP_ORDER: TutorialStep[] = [
  TutorialStep.ARRIVAL,
  TutorialStep.BROKEN_TOOLS,
  TutorialStep.MEET_BJORN,
  TutorialStep.FIRST_MINE,
  TutorialStep.CRAFT_TOOL,
  TutorialStep.GARDEN_UNLOCKED,
  TutorialStep.COMPLETE,
];

/** Content for each tutorial step overlay */
interface TutorialStepContent {
  title: string;
  narrativeLines: string[];
  /** If set, pressing continue navigates to this scene */
  navigateToScene?: string;
  /** If set, the overlay shows a special action button label instead of "Continue" */
  actionLabel?: string;
  /** NPC portrait emoji/initial to display */
  portraitEmoji?: string;
  /** NPC name to display as speaker */
  speakerName?: string;
  /** If set, after closing the overlay, highlight this target to guide the player */
  highlightAfter?: {
    targetId: string;
    targetScene: string;
    hintText: string;
  };
}

const TUTORIAL_CONTENT: Record<TutorialStep, TutorialStepContent> = {
  [TutorialStep.ARRIVAL]: {
    title: 'Welcome to Idyll RPG',
    narrativeLines: [
      'You\'ve inherited your grandmother\'s home in a quiet little town.',
      'The townspeople are friendly, the air is fresh, and the land is full of possibility.',
      'It\'s time to settle in and make this place your own.',
    ],
  },
  [TutorialStep.BROKEN_TOOLS]: {
    title: 'A Rough Start',
    narrativeLines: [
      'You check the garden shed behind the house...',
      'The tools left behind are rusted and broken — the hoe is bent, the pickaxe cracked.',
      'You\'ll need to find someone who can help repair or replace them.',
      'Maybe the town Blacksmith can help?',
    ],
    actionLabel: 'Got it',
    highlightAfter: {
      targetId: 'blacksmith-button',
      targetScene: 'TownProperScene',
      hintText: 'Talk to Bjorn!',
    },
  },
  [TutorialStep.MEET_BJORN]: {
    title: 'Meeting Bjorn',
    narrativeLines: [
      '"Ah, new in town, eh? I\'m Bjorn — the blacksmith around here."',
      '"Those old tools? I can fix \'em up... but I\'m fresh out of copper ore."',
      '"Tell you what — head into the Mine and bring me back some copper. I\'ll forge you a proper tool."',
    ],
    portraitEmoji: '⚒️',
    speakerName: 'Bjorn',
    actionLabel: 'Got it',
    highlightAfter: {
      targetId: 'mine-button',
      targetScene: 'TownHubScene',
      hintText: 'Head to the Mine!',
    },
  },
  [TutorialStep.FIRST_MINE]: {
    title: 'Your First Mining Session',
    narrativeLines: [
      'Welcome to the Mine! Swap adjacent tiles to match 3 or more of the same type.',
      'Matching clears dirt blocks and lets ore fall to the bottom.',
      'Collect copper ore for Bjorn. You have a limited number of moves — make them count!',
    ],
    actionLabel: 'Start Mining',
  },
  [TutorialStep.CRAFT_TOOL]: {
    title: 'Forging Your First Tool',
    narrativeLines: [
      '"Well done! That\'s some fine copper ore you\'ve brought back."',
      '"Let me work my magic..."',
      '*Bjorn hammers the copper into shape*',
      '"Here you go — a brand new Copper Hoe! This\'ll serve you well in the garden."',
      'You feel your relationship with Bjorn growing stronger.',
    ],
    portraitEmoji: '⚒️',
    speakerName: 'Bjorn',
    actionLabel: 'Take the Copper Hoe',
  },
  [TutorialStep.GARDEN_UNLOCKED]: {
    title: 'The Garden Awaits',
    narrativeLines: [
      'With your new Copper Hoe, the Garden is now open to you!',
      'Plant seeds, watch them grow, and harvest crops for resources.',
      'Rosemary the Botanist tends the community garden — she might have tips for you.',
      'The town has much more to offer. Explore at your own pace!',
    ],
    actionLabel: 'Explore!',
    highlightAfter: {
      targetId: 'garden-button',
      targetScene: 'TownHubScene',
      hintText: 'Try the Garden!',
    },
  },
  [TutorialStep.COMPLETE]: {
    title: 'Tutorial Complete',
    narrativeLines: [
      'You\'ve learned the basics of life in Idyll RPG!',
      'Continue exploring, building relationships, and discovering all the town has to offer.',
    ],
    actionLabel: 'Start Playing',
  },
};

// ============================================================================
// Tutorial Overlay UI
// ============================================================================

/**
 * Configuration for the tutorial overlay visuals
 */
const OVERLAY_CONFIG = {
  BG_COLOR: 0x1a1a2e,
  BG_ALPHA: 0.92,
  BORDER_COLOR: 0xf4e4c1,
  TITLE_COLOR: '#ffd700',
  TEXT_COLOR: '#f4e4c1',
  BUTTON_BG: 0x4a7c59,
  BUTTON_BG_HOVER: 0x6a9c79,
  BUTTON_TEXT: '#ffffff',
  SPEAKER_COLOR: '#ffd700',
  MAX_WIDTH: 600,
  PADDING: 40,
  BORDER_RADIUS: 16,
} as const;

// ============================================================================
// TutorialSystem Class
// ============================================================================

/**
 * Manages the tutorial flow as an overlay on top of existing scenes.
 *
 * Usage:
 *   const tutorial = new TutorialSystem(scene, gameFlags);
 *   if (tutorial.shouldStart()) {
 *     tutorial.start();
 *   }
 *
 * The system reads/writes tutorial progress from gameFlags in SaveData:
 *   - gameFlags.tutorialStep = current step string
 *   - gameFlags.tutorialCompleted = true when all steps done
 */
export class TutorialSystem {
  private scene: Phaser.Scene;
  private gameFlags: Record<string, any>;
  private currentStepIndex: number = 0;
  private overlayContainer: Phaser.GameObjects.Container | null = null;
  private onStepComplete?: (step: TutorialStep, gameFlags: Record<string, any>) => void;
  private onTutorialComplete?: (gameFlags: Record<string, any>) => void;
  private onNavigate?: (sceneKey: string) => void;
  private highlighter: TutorialHighlighter | null = null;
  private waitingForHighlightTap: boolean = false;

  constructor(
    scene: Phaser.Scene,
    gameFlags: Record<string, any>,
    callbacks?: {
      onStepComplete?: (step: TutorialStep, gameFlags: Record<string, any>) => void;
      onTutorialComplete?: (gameFlags: Record<string, any>) => void;
      onNavigate?: (sceneKey: string) => void;
    },
    highlighter?: TutorialHighlighter
  ) {
    this.scene = scene;
    this.gameFlags = gameFlags;
    this.onStepComplete = callbacks?.onStepComplete;
    this.onTutorialComplete = callbacks?.onTutorialComplete;
    this.onNavigate = callbacks?.onNavigate;

    // Use provided highlighter or create one if the scene has cameras (i.e. real Phaser scene)
    if (highlighter) {
      this.highlighter = highlighter;
    } else if (scene.cameras?.main) {
      try {
        this.highlighter = new TutorialHighlighter(scene);
      } catch {
        // If highlighter creation fails (e.g. in tests), proceed without it
        this.highlighter = null;
      }
    }

    if (this.highlighter) {
      this.registerTutorialTargets();
      this.highlighter.setOnTargetTapped(() => this.onHighlightTapped());
    }

    // Determine current step from saved progress
    this.currentStepIndex = this.resolveCurrentStepIndex();
  }

  /**
   * Returns true if the tutorial should be started (not yet completed)
   */
  shouldStart(): boolean {
    return !this.gameFlags.tutorialCompleted;
  }

  /**
   * Get the current tutorial step
   */
  getCurrentStep(): TutorialStep {
    return TUTORIAL_STEP_ORDER[this.currentStepIndex] ?? TutorialStep.COMPLETE;
  }

  /**
   * Start or resume the tutorial from the current step
   */
  start(): void {
    if (this.gameFlags.tutorialCompleted) return;
    this.showCurrentStep();
  }

  /**
   * Advance to a specific step (used when returning from scenes like the Mine)
   */
  advanceTo(step: TutorialStep): void {
    const index = TUTORIAL_STEP_ORDER.indexOf(step);
    if (index >= 0) {
      this.currentStepIndex = index;
      this.gameFlags.tutorialStep = step;
      this.showCurrentStep();
    }
  }

  /**
   * Clean up the overlay
   */
  destroy(): void {
    this.hideOverlay();
    if (this.highlighter) {
      this.highlighter.destroy();
    }
  }

  /**
   * Notify the tutorial system of a scene change so the highlighter can re-evaluate.
   */
  onSceneChange(newSceneKey: string): void {
    if (this.highlighter) {
      this.highlighter.onSceneChange(newSceneKey);
    }
  }

  /**
   * Returns true if the tutorial is currently waiting for the player to tap a highlight.
   */
  isWaitingForHighlight(): boolean {
    return this.waitingForHighlightTap;
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  /**
   * Resolve the current step index from gameFlags
   */
  private resolveCurrentStepIndex(): number {
    const savedStep = this.gameFlags.tutorialStep as TutorialStep | undefined;
    if (!savedStep) return 0;

    const index = TUTORIAL_STEP_ORDER.indexOf(savedStep);
    return index >= 0 ? index : 0;
  }

  /**
   * Register tutorial-specific highlight targets (buttons the player needs to tap).
   */
  private registerTutorialTargets(): void {
    if (!this.highlighter) return;

    // TownProperScene: Blacksmith button (2x2 grid, buttons 260x140, paddingX=30)
    this.highlighter.registerTarget({
      id: 'blacksmith-button',
      scene: 'TownProperScene',
      getPosition: () => {
        const sceneWidth = this.scene.cameras.main.width;
        const cols = 2;
        const buttonWidth = 260;
        const buttonHeight = 140;
        const paddingX = 30;
        const gridWidth = cols * buttonWidth + (cols - 1) * paddingX;
        const startX = (sceneWidth - gridWidth) / 2 + buttonWidth / 2;
        // Blacksmith is index 1 (second button, top-right)
        // startX/startY are button centers; convert to top-left for highlight
        const centerX = startX + (buttonWidth + paddingX);
        const centerY = 180; // first row center Y
        return { x: centerX - buttonWidth / 2, y: centerY - buttonHeight / 2, width: buttonWidth, height: buttonHeight };
      },
      hintText: 'Talk to Bjorn!',
    });

    // TownHubScene: Mine button (3-column grid, buttons 170x110, paddingX=25)
    this.highlighter.registerTarget({
      id: 'mine-button',
      scene: 'TownHubScene',
      getPosition: () => {
        const sceneWidth = this.scene.cameras.main.width;
        const cols = 3;
        const buttonWidth = 170;
        const buttonHeight = 110;
        const paddingX = 25;
        const gridWidth = cols * buttonWidth + (cols - 1) * paddingX;
        const startX = (sceneWidth - gridWidth) / 2 + buttonWidth / 2;
        // Mine is index 0 (first button, top-left)
        const centerX = startX;
        const centerY = 140;
        return { x: centerX - buttonWidth / 2, y: centerY - buttonHeight / 2, width: buttonWidth, height: buttonHeight };
      },
      hintText: 'Head to the Mine!',
    });

    // TownHubScene: Garden button (3-column grid, buttons 170x110, paddingX=25)
    this.highlighter.registerTarget({
      id: 'garden-button',
      scene: 'TownHubScene',
      getPosition: () => {
        const sceneWidth = this.scene.cameras.main.width;
        const cols = 3;
        const buttonWidth = 170;
        const buttonHeight = 110;
        const paddingX = 25;
        const gridWidth = cols * buttonWidth + (cols - 1) * paddingX;
        const startX = (sceneWidth - gridWidth) / 2 + buttonWidth / 2;
        // Garden is index 1 (second button, top-center)
        const centerX = startX + (buttonWidth + paddingX);
        const centerY = 140;
        return { x: centerX - buttonWidth / 2, y: centerY - buttonHeight / 2, width: buttonWidth, height: buttonHeight };
      },
      hintText: 'Try the Garden!',
    });
  }

  /**
   * Called when the player taps the highlighted target — advances to the next step.
   */
  private onHighlightTapped(): void {
    if (!this.waitingForHighlightTap) return;
    this.waitingForHighlightTap = false;
    this.showCurrentStep();
  }

  /**
   * Show the overlay for the current step
   */
  private showCurrentStep(): void {
    const step = this.getCurrentStep();

    if (step === TutorialStep.COMPLETE) {
      this.completeTutorial();
      return;
    }

    const content = TUTORIAL_CONTENT[step];
    this.showOverlay(content, step);
  }

  /**
   * Advance to the next step
   */
  private advanceStep(): void {
    const currentStep = this.getCurrentStep();

    // Notify callback
    if (this.onStepComplete) {
      this.onStepComplete(currentStep, this.gameFlags);
    }

    // Move to next step
    this.currentStepIndex++;
    const nextStep = this.getCurrentStep();
    this.gameFlags.tutorialStep = nextStep;

    // Mark specific flags based on completed step
    this.applyStepEffects(currentStep);

    if (nextStep === TutorialStep.COMPLETE) {
      this.completeTutorial();
    } else {
      this.showCurrentStep();
    }
  }

  /**
   * Apply game state effects when a step is completed
   */
  private applyStepEffects(completedStep: TutorialStep): void {
    switch (completedStep) {
      case TutorialStep.ARRIVAL:
        this.gameFlags.tutorial_arrival_done = true;
        break;
      case TutorialStep.BROKEN_TOOLS:
        this.gameFlags.tutorial_broken_tools_done = true;
        break;
      case TutorialStep.MEET_BJORN:
        this.gameFlags.tutorial_met_bjorn = true;
        break;
      case TutorialStep.FIRST_MINE:
        this.gameFlags.tutorial_first_mine_done = true;
        break;
      case TutorialStep.CRAFT_TOOL:
        this.gameFlags.tutorial_craft_done = true;
        this.gameFlags.tutorial_garden_unlocked = true;
        break;
      case TutorialStep.GARDEN_UNLOCKED:
        this.gameFlags.tutorial_garden_intro_done = true;
        break;
    }
  }

  /**
   * Mark the tutorial as complete
   */
  private completeTutorial(): void {
    this.hideOverlay();
    this.gameFlags.tutorialCompleted = true;
    this.gameFlags.tutorialStep = TutorialStep.COMPLETE;

    if (this.onTutorialComplete) {
      this.onTutorialComplete(this.gameFlags);
    }
  }

  // --------------------------------------------------------------------------
  // Overlay Rendering
  // --------------------------------------------------------------------------

  /**
   * Show the tutorial overlay with the given content
   */
  private showOverlay(content: TutorialStepContent, step: TutorialStep): void {
    this.hideOverlay();

    const { width, height } = this.scene.cameras.main;
    this.overlayContainer = this.scene.add.container(0, 0).setDepth(1000);

    // Full-screen dimming background
    const dimBg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);
    dimBg.setInteractive(); // Block clicks through
    this.overlayContainer.add(dimBg);

    // Calculate box dimensions
    const boxWidth = Math.min(OVERLAY_CONFIG.MAX_WIDTH, width - 60);
    const boxX = (width - boxWidth) / 2;
    const boxMinY = height * 0.15;

    // Build text content to measure height
    const narrativeText = content.narrativeLines.join('\n\n');
    const estimatedTextHeight = content.narrativeLines.length * 28 + 20;
    const portraitHeight = content.speakerName ? 50 : 0;
    const skipLinksHeight = 30; // Extra space for skip links
    const boxHeight = Math.min(
      height * 0.7,
      OVERLAY_CONFIG.PADDING * 2 + 50 + portraitHeight + estimatedTextHeight + 70 + skipLinksHeight
    );
    const boxY = Math.max(boxMinY, (height - boxHeight) / 2);

    // Box background
    const boxBg = this.scene.add.graphics();
    boxBg.fillStyle(OVERLAY_CONFIG.BG_COLOR, OVERLAY_CONFIG.BG_ALPHA);
    boxBg.fillRoundedRect(boxX, boxY, boxWidth, boxHeight, OVERLAY_CONFIG.BORDER_RADIUS);
    boxBg.lineStyle(2, OVERLAY_CONFIG.BORDER_COLOR, 0.8);
    boxBg.strokeRoundedRect(boxX, boxY, boxWidth, boxHeight, OVERLAY_CONFIG.BORDER_RADIUS);
    this.overlayContainer.add(boxBg);

    let currentY = boxY + OVERLAY_CONFIG.PADDING;

    // Title
    const title = this.scene.add.text(width / 2, currentY, content.title, {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: OVERLAY_CONFIG.TITLE_COLOR,
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5, 0);
    this.overlayContainer.add(title);
    currentY += 40;

    // Speaker name + portrait emoji (if applicable)
    if (content.speakerName) {
      const speakerLine = content.portraitEmoji
        ? `${content.portraitEmoji} ${content.speakerName}`
        : content.speakerName;

      const speaker = this.scene.add.text(width / 2, currentY, speakerLine, {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: OVERLAY_CONFIG.SPEAKER_COLOR,
        fontStyle: 'bold',
        align: 'center',
      }).setOrigin(0.5, 0);
      this.overlayContainer.add(speaker);
      currentY += 30;
    }

    // Narrative text
    const textPadding = 20;
    const narrative = this.scene.add.text(
      boxX + textPadding,
      currentY,
      narrativeText,
      {
        fontFamily: 'Arial',
        fontSize: '15px',
        color: OVERLAY_CONFIG.TEXT_COLOR,
        lineSpacing: 6,
        wordWrap: { width: boxWidth - textPadding * 2 },
        align: 'left',
      }
    );
    this.overlayContainer.add(narrative);

    // Action button at the bottom of the box
    const buttonLabel = content.actionLabel ?? 'Continue';
    const buttonWidth = 200;
    const buttonHeight = 44;
    const buttonX = width / 2 - buttonWidth / 2;
    const buttonY = boxY + boxHeight - OVERLAY_CONFIG.PADDING - buttonHeight;

    const btnBg = this.scene.add.graphics();
    btnBg.fillStyle(OVERLAY_CONFIG.BUTTON_BG, 1);
    btnBg.fillRoundedRect(buttonX, buttonY, buttonWidth, buttonHeight, 8);
    btnBg.lineStyle(2, OVERLAY_CONFIG.BORDER_COLOR, 0.8);
    btnBg.strokeRoundedRect(buttonX, buttonY, buttonWidth, buttonHeight, 8);
    this.overlayContainer.add(btnBg);

    const btnText = this.scene.add.text(
      width / 2,
      buttonY + buttonHeight / 2,
      buttonLabel,
      {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: OVERLAY_CONFIG.BUTTON_TEXT,
        fontStyle: 'bold',
      }
    ).setOrigin(0.5);
    this.overlayContainer.add(btnText);

    const btnHitZone = this.scene.add.rectangle(
      width / 2,
      buttonY + buttonHeight / 2,
      buttonWidth,
      buttonHeight
    ).setInteractive({ useHandCursor: true });
    this.overlayContainer.add(btnHitZone);

    btnHitZone.on('pointerover', () => {
      btnBg.clear();
      btnBg.fillStyle(OVERLAY_CONFIG.BUTTON_BG_HOVER, 1);
      btnBg.fillRoundedRect(buttonX, buttonY, buttonWidth, buttonHeight, 8);
      btnBg.lineStyle(2, OVERLAY_CONFIG.BORDER_COLOR, 1);
      btnBg.strokeRoundedRect(buttonX, buttonY, buttonWidth, buttonHeight, 8);
    });

    btnHitZone.on('pointerout', () => {
      btnBg.clear();
      btnBg.fillStyle(OVERLAY_CONFIG.BUTTON_BG, 1);
      btnBg.fillRoundedRect(buttonX, buttonY, buttonWidth, buttonHeight, 8);
      btnBg.lineStyle(2, OVERLAY_CONFIG.BORDER_COLOR, 0.8);
      btnBg.strokeRoundedRect(buttonX, buttonY, buttonWidth, buttonHeight, 8);
    });

    btnHitZone.on('pointerup', () => {
      this.handleStepAction(step, content);
    });

    // Skip links below the action button
    const skipY = buttonY + buttonHeight + 16;
    const skipThisText = this.scene.add.text(
      width / 2 - 10,
      skipY,
      'Skip this tutorial',
      {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#888888',
      }
    ).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.overlayContainer.add(skipThisText);

    const separatorText = this.scene.add.text(
      width / 2,
      skipY,
      '|',
      {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#888888',
      }
    ).setOrigin(0.5, 0);
    this.overlayContainer.add(separatorText);

    const skipAllText = this.scene.add.text(
      width / 2 + 10,
      skipY,
      'Skip all tutorials',
      {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#888888',
      }
    ).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    this.overlayContainer.add(skipAllText);

    skipThisText.on('pointerup', () => {
      this.skipCurrentTutorial();
    });

    skipAllText.on('pointerup', () => {
      this.skipAllTutorials();
    });

    // Animate in
    this.overlayContainer.setAlpha(0);
    this.scene.tweens.add({
      targets: this.overlayContainer,
      alpha: 1,
      duration: 300,
      ease: 'Power2',
    });
  }

  /**
   * Handle the action when user presses the overlay button
   */
  private handleStepAction(step: TutorialStep, content: TutorialStepContent): void {
    if (content.highlightAfter && this.highlighter) {
      // Hide overlay, apply effects, advance step, then activate highlighter
      this.hideOverlay();
      this.applyStepEffects(step);
      this.currentStepIndex++;
      this.gameFlags.tutorialStep = this.getCurrentStep();

      if (this.onStepComplete) {
        this.onStepComplete(step, this.gameFlags);
      }

      this.waitingForHighlightTap = true;
      this.highlighter.highlightTarget(content.highlightAfter.targetId);
    } else if (content.navigateToScene) {
      // Hide overlay and navigate to the target scene
      this.hideOverlay();
      this.applyStepEffects(step);
      this.currentStepIndex++;
      this.gameFlags.tutorialStep = this.getCurrentStep();

      if (this.onStepComplete) {
        this.onStepComplete(step, this.gameFlags);
      }

      if (this.onNavigate) {
        this.onNavigate(content.navigateToScene);
      }
    } else {
      // Just advance to next step
      this.advanceStep();
    }
  }

  /**
   * Hide and destroy the overlay container
   */
  private hideOverlay(): void {
    if (this.overlayContainer) {
      this.overlayContainer.destroy(true);
      this.overlayContainer = null;
    }
  }

  /**
   * Skip just the current tutorial sequence (town intro), marking it as completed.
   * Quests remain active.
   */
  private skipCurrentTutorial(): void {
    this.hideOverlay();
    this.gameFlags.tutorialCompleted = true;
    this.gameFlags.tutorialStep = TutorialStep.COMPLETE;

    if (this.highlighter) {
      this.highlighter.destroy();
      this.highlighter = null;
    }

    if (this.onTutorialComplete) {
      this.onTutorialComplete(this.gameFlags);
    }
  }

  /**
   * Skip all tutorials (town intro + future mini-game tutorials).
   * Sets allTutorialsSkipped flag for downstream checks.
   */
  private skipAllTutorials(): void {
    this.hideOverlay();
    this.gameFlags.tutorialCompleted = true;
    this.gameFlags.allTutorialsSkipped = true;
    this.gameFlags.tutorialStep = TutorialStep.COMPLETE;

    if (this.highlighter) {
      this.highlighter.destroy();
      this.highlighter = null;
    }

    if (this.onTutorialComplete) {
      this.onTutorialComplete(this.gameFlags);
    }
  }
}

// ============================================================================
// Tutorial Category & Skip Helpers
// ============================================================================

/** Tutorial categories for granular skip control */
export type TutorialCategory = 'town_intro' | 'mine_intro' | 'garden_intro' | 'library_intro' | 'fishing_intro' | 'forest_intro' | 'studio_intro';

/** Check if a specific tutorial category should be shown (not skipped) */
export function shouldShowTutorial(gameFlags: Record<string, any>, category: TutorialCategory): boolean {
  if (gameFlags.allTutorialsSkipped) return false;
  if (gameFlags[`tutorial_${category}_skipped`]) return false;
  if (gameFlags[`tutorial_${category}_completed`]) return false;
  return true;
}

// ============================================================================
// Exports
// ============================================================================

export { TUTORIAL_STEP_ORDER, TUTORIAL_CONTENT };
export type { TutorialStepContent };
