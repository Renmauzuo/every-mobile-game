/**
 * PauseScene - Overlay scene for game pause menu
 *
 * Requirements: General usability
 * Task 26.3: Implement PauseScene overlay
 *
 * This scene is launched as an overlay on top of any active gameplay scene.
 * It pauses the underlying scene and displays a menu with options:
 * - Resume: Close overlay and resume the paused scene
 * - Inventory: Navigate to InventoryScene
 * - Stats: Navigate to StatsScene
 * - Save: Trigger a manual save
 * - Quit to Menu: Return to MainMenuScene
 *
 * Usage:
 *   // From any scene, launch the pause overlay:
 *   this.scene.pause();
 *   this.scene.launch(SCENE_KEYS.PAUSE, {
 *     callingScene: this.scene.key,
 *     saveData: this.saveData,
 *     onSave: () => { ... },
 *   });
 */

import Phaser from 'phaser';
import { SCENE_KEYS } from '../utils/constants';
import { registerRestartOnResize } from '../utils/responsiveResize';

// ============================================================================
// Configuration
// ============================================================================

const PAUSE_CONFIG = {
  OVERLAY_ALPHA: 0.7,
  BOX_WIDTH: 320,
  BOX_HEIGHT: 380,
  BUTTON_WIDTH: 240,
  BUTTON_HEIGHT: 48,
  BUTTON_SPACING: 12,
  BORDER_RADIUS: 12,
  TITLE_FONT_SIZE: '28px',
  BUTTON_FONT_SIZE: '18px',
} as const;

const PAUSE_COLORS = {
  OVERLAY_BG: 0x000000,
  BOX_BG: 0x2c2416,
  BOX_BORDER: 0xf4e4c1,
  BUTTON_BG: 0x4a3f2f,
  BUTTON_HOVER: 0x6b5a45,
  BUTTON_TEXT: '#f4e4c1',
  TITLE_TEXT: '#f4e4c1',
  QUIT_BG: 0x8b3030,
  QUIT_HOVER: 0xaa4040,
} as const;

// ============================================================================
// Interfaces
// ============================================================================

export interface PauseSceneData {
  /** The scene key of the scene that launched this overlay */
  callingScene: string;
  /** Save data to pass when navigating */
  saveData?: unknown;
  /** Optional callback to trigger a manual save */
  onSave?: () => void;
}

// ============================================================================
// PauseScene Class
// ============================================================================

export default class PauseScene extends Phaser.Scene {
  private pauseData!: PauseSceneData;
  private overlay!: Phaser.GameObjects.Rectangle;
  private menuBox!: Phaser.GameObjects.Graphics;
  private buttons: Phaser.GameObjects.Container[] = [];
  private saveConfirmText?: Phaser.GameObjects.Text;

  constructor() {
    super({ key: SCENE_KEYS.PAUSE });
  }

  // --------------------------------------------------------------------------
  // Lifecycle
  // --------------------------------------------------------------------------

  init(data: PauseSceneData): void {
    this.pauseData = {
      callingScene: data.callingScene || '',
      saveData: data.saveData,
      onSave: data.onSave,
    };
    this.buttons = [];
  }

  create(): void {
    const { width, height } = this.cameras.main;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    // Pause the calling scene
    if (this.pauseData.callingScene) {
      this.scene.pause(this.pauseData.callingScene);
    }

    // Semi-transparent overlay covering the full screen
    this.overlay = this.add.rectangle(
      width / 2,
      height / 2,
      width,
      height,
      PAUSE_COLORS.OVERLAY_BG,
      PAUSE_CONFIG.OVERLAY_ALPHA
    ).setInteractive();

    // Prevent taps on the overlay from propagating
    this.overlay.on('pointerup', () => {
      // Tapping outside the menu box resumes the game
      this.resumeGame();
    });

    // Draw the menu box
    this.createMenuBox(width, height);

    // Title
    this.add.text(width / 2, height / 2 - PAUSE_CONFIG.BOX_HEIGHT / 2 + 35, '⏸ Paused', {
      fontFamily: 'Arial',
      fontSize: PAUSE_CONFIG.TITLE_FONT_SIZE,
      color: PAUSE_COLORS.TITLE_TEXT,
      fontStyle: 'bold',
      padding: { top: 4, bottom: 4 },
    }).setOrigin(0.5);

    // Create menu buttons
    this.createMenuButtons(width, height);

    // Fade-in effect
    this.cameras.main.setAlpha(0);
    this.tweens.add({
      targets: this.cameras.main,
      alpha: 1,
      duration: 150,
      ease: 'Power2',
    });
  }

  // --------------------------------------------------------------------------
  // UI Construction
  // --------------------------------------------------------------------------

  private createMenuBox(width: number, height: number): void {
    const boxX = width / 2 - PAUSE_CONFIG.BOX_WIDTH / 2;
    const boxY = height / 2 - PAUSE_CONFIG.BOX_HEIGHT / 2;

    this.menuBox = this.add.graphics();
    this.menuBox.fillStyle(PAUSE_COLORS.BOX_BG, 0.95);
    this.menuBox.fillRoundedRect(boxX, boxY, PAUSE_CONFIG.BOX_WIDTH, PAUSE_CONFIG.BOX_HEIGHT, PAUSE_CONFIG.BORDER_RADIUS);
    this.menuBox.lineStyle(2, PAUSE_COLORS.BOX_BORDER, 0.8);
    this.menuBox.strokeRoundedRect(boxX, boxY, PAUSE_CONFIG.BOX_WIDTH, PAUSE_CONFIG.BOX_HEIGHT, PAUSE_CONFIG.BORDER_RADIUS);

    // Prevent overlay click from reaching through the box
    const boxHitZone = this.add.rectangle(
      width / 2,
      height / 2,
      PAUSE_CONFIG.BOX_WIDTH,
      PAUSE_CONFIG.BOX_HEIGHT
    ).setInteractive();
    boxHitZone.on('pointerup', () => { /* block propagation */ });
  }

  private createMenuButtons(width: number, height: number): void {
    const buttonData = [
      { label: '▶ Resume', icon: '▶', action: () => this.resumeGame() },
      { label: '🎒 Inventory', icon: '🎒', action: () => this.navigateTo(SCENE_KEYS.INVENTORY) },
      { label: '📊 Stats', icon: '📊', action: () => this.navigateTo(SCENE_KEYS.STATS) },
      { label: '💾 Save', icon: '💾', action: () => this.saveGame() },
      { label: '🚪 Quit to Menu', icon: '🚪', action: () => this.quitToMenu(), isQuit: true },
    ];

    const startY = height / 2 - PAUSE_CONFIG.BOX_HEIGHT / 2 + 80;

    buttonData.forEach((btn, index) => {
      const y = startY + index * (PAUSE_CONFIG.BUTTON_HEIGHT + PAUSE_CONFIG.BUTTON_SPACING);
      this.createButton(width / 2, y, btn.label, btn.action, btn.isQuit);
    });
  }

  private createButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    isQuit?: boolean
  ): void {
    const btnW = PAUSE_CONFIG.BUTTON_WIDTH;
    const btnH = PAUSE_CONFIG.BUTTON_HEIGHT;
    const bgColor = isQuit ? PAUSE_COLORS.QUIT_BG : PAUSE_COLORS.BUTTON_BG;
    const hoverColor = isQuit ? PAUSE_COLORS.QUIT_HOVER : PAUSE_COLORS.BUTTON_HOVER;

    const container = this.add.container(x, y);

    // Button background
    const bg = this.add.graphics();
    bg.fillStyle(bgColor, 1);
    bg.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 8);
    bg.lineStyle(1.5, PAUSE_COLORS.BOX_BORDER, 0.5);
    bg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 8);
    container.add(bg);

    // Button text
    const text = this.add.text(0, 0, label, {
      fontFamily: 'Arial',
      fontSize: PAUSE_CONFIG.BUTTON_FONT_SIZE,
      color: PAUSE_COLORS.BUTTON_TEXT,
      fontStyle: 'bold',
      padding: { top: 3, bottom: 3 },
    }).setOrigin(0.5);
    container.add(text);

    // Interactive hit zone
    const hitZone = this.add.rectangle(0, 0, btnW, btnH).setInteractive({ useHandCursor: true });
    container.add(hitZone);

    hitZone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(hoverColor, 1);
      bg.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 8);
      bg.lineStyle(2, 0xffd700, 0.8);
      bg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 8);
      text.setScale(1.05);
    });

    hitZone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(bgColor, 1);
      bg.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 8);
      bg.lineStyle(1.5, PAUSE_COLORS.BOX_BORDER, 0.5);
      bg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 8);
      text.setScale(1.0);
    });

    hitZone.on('pointerup', () => {
      onClick();
    });

    this.buttons.push(container);
  }

  // --------------------------------------------------------------------------
  // Menu Actions
  // --------------------------------------------------------------------------

  /**
   * Resume the paused scene and close this overlay
   */
  private resumeGame(): void {
    if (this.pauseData.callingScene) {
      this.scene.resume(this.pauseData.callingScene);
    }
    this.scene.stop();
  }

  /**
   * Navigate to another scene (e.g., Inventory, Stats)
   * Stops the pause overlay and launches the target scene as an overlay,
   * or transitions if needed.
   */
  private navigateTo(sceneKey: string): void {
    // Check if the scene exists in the game
    const targetScene = this.scene.get(sceneKey);
    if (!targetScene) {
      this.showTemporaryMessage('Coming soon!');
      return;
    }

    // Resume the calling scene first (it will be paused again by the target if needed)
    if (this.pauseData.callingScene) {
      this.scene.resume(this.pauseData.callingScene);
    }

    // Stop this pause overlay
    this.scene.stop();

    // Launch the target scene as an overlay on the calling scene
    const callingSceneInstance = this.scene.get(this.pauseData.callingScene);
    if (callingSceneInstance) {
      callingSceneInstance.scene.launch(sceneKey, {
        callingScene: this.pauseData.callingScene,
        saveData: this.pauseData.saveData,
      });
    }
  }

  /**
   * Trigger a manual save via the onSave callback
   */
  private saveGame(): void {
    if (this.pauseData.onSave) {
      this.pauseData.onSave();
    }
    this.showTemporaryMessage('Game saved! ✓');
  }

  /**
   * Quit to the main menu, stopping the calling scene entirely
   */
  private quitToMenu(): void {
    // Stop the calling (gameplay) scene
    if (this.pauseData.callingScene) {
      this.scene.stop(this.pauseData.callingScene);
    }

    // Stop this pause overlay
    this.scene.stop();

    // Start the main menu scene
    this.scene.start(SCENE_KEYS.MAIN_MENU);
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  /**
   * Show a brief confirmation message (e.g., "Game saved!")
   */
  private showTemporaryMessage(message: string): void {
    // Remove previous message if any
    if (this.saveConfirmText) {
      this.saveConfirmText.destroy();
    }

    const { width, height } = this.cameras.main;

    this.saveConfirmText = this.add.text(
      width / 2,
      height / 2 + PAUSE_CONFIG.BOX_HEIGHT / 2 - 25,
      message,
      {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#6aa84f',
        fontStyle: 'bold',
      }
    ).setOrigin(0.5);

    // Auto-remove after 2 seconds
    this.time.delayedCall(2000, () => {
      if (this.saveConfirmText) {
        this.tweens.add({
          targets: this.saveConfirmText,
          alpha: 0,
          duration: 300,
          onComplete: () => {
            this.saveConfirmText?.destroy();
            this.saveConfirmText = undefined;
          },
        });
      }
    });
  }

  // --------------------------------------------------------------------------
  // Cleanup
  // --------------------------------------------------------------------------

  shutdown(): void {
    this.buttons = [];
    this.saveConfirmText = undefined;
  }
}
