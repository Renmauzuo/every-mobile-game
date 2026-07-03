import Phaser from 'phaser';
import { SaveSystem } from '../systems/SaveSystem';

/**
 * MainMenuScene - Title screen with new game and continue options
 * Requirements: 15.1, 17.4
 * 
 * This scene displays the main menu with:
 * - Game title
 * - "New Game" button (checks for existing save, starts tutorial if new)
 * - "Continue" button (only shown if save exists, loads save data)
 * - Transitions to TownHubScene on continue or new game completion
 */
export default class MainMenuScene extends Phaser.Scene {
  private hasSaveData: boolean = false;
  private saveSystem!: SaveSystem;

  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Initialize SaveSystem
    this.saveSystem = new SaveSystem();
    this.saveSystem.setNotificationCallback((message) => {
      if (__DEV__) console.log('[Notification]', message);
      // TODO: Show in-game notification UI
    });

    // Check for existing save data
    this.hasSaveData = this.saveSystem.hasSave();

    // Background
    this.cameras.main.setBackgroundColor('#2c2416');

    // Title
    const titleText = this.add.text(width / 2, height / 3, 'Cozy Town Life Sim', {
      fontFamily: 'Arial',
      fontSize: '48px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    });
    titleText.setOrigin(0.5);

    // Subtitle
    const subtitleText = this.add.text(width / 2, height / 3 + 60, 'A Relaxing Life in a Cozy Town', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#d4a574',
    });
    subtitleText.setOrigin(0.5);

    // Button container position
    const buttonY = height / 2 + 60;
    const buttonSpacing = 80;

    // Create "New Game" button
    this.createMenuButton(
      width / 2,
      buttonY,
      'New Game',
      () => this.onNewGame()
    );

    // Create "Continue" button (only if save exists)
    if (this.hasSaveData) {
      this.createMenuButton(
        width / 2,
        buttonY + buttonSpacing,
        'Continue',
        () => this.onContinue()
      );
    }

    if (__DEV__) console.log('MainMenuScene created - Save data exists:', this.hasSaveData);
  }

  /**
   * Create a styled menu button with hover effects
   */
  private createMenuButton(
    x: number,
    y: number,
    text: string,
    callback: () => void
  ): void {
    const buttonWidth = 200;
    const buttonHeight = 50;

    // Button background
    const buttonBg = this.add.graphics();
    buttonBg.fillStyle(0x4a7c59, 1);
    buttonBg.fillRoundedRect(
      x - buttonWidth / 2,
      y - buttonHeight / 2,
      buttonWidth,
      buttonHeight,
      8
    );
    buttonBg.lineStyle(2, 0xf4e4c1, 1);
    buttonBg.strokeRoundedRect(
      x - buttonWidth / 2,
      y - buttonHeight / 2,
      buttonWidth,
      buttonHeight,
      8
    );

    // Button text
    const buttonText = this.add.text(x, y, text, {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    buttonText.setOrigin(0.5);

    // Create interactive zone
    const hitZone = this.add.rectangle(
      x,
      y,
      buttonWidth,
      buttonHeight
    );
    hitZone.setInteractive({ useHandCursor: true });

    // Hover effects
    hitZone.on('pointerover', () => {
      buttonBg.clear();
      buttonBg.fillStyle(0x5a8c69, 1); // Lighter green on hover
      buttonBg.fillRoundedRect(
        x - buttonWidth / 2,
        y - buttonHeight / 2,
        buttonWidth,
        buttonHeight,
        8
      );
      buttonBg.lineStyle(2, 0xffffff, 1);
      buttonBg.strokeRoundedRect(
        x - buttonWidth / 2,
        y - buttonHeight / 2,
        buttonWidth,
        buttonHeight,
        8
      );
      buttonText.setScale(1.05);
    });

    hitZone.on('pointerout', () => {
      buttonBg.clear();
      buttonBg.fillStyle(0x4a7c59, 1);
      buttonBg.fillRoundedRect(
        x - buttonWidth / 2,
        y - buttonHeight / 2,
        buttonWidth,
        buttonHeight,
        8
      );
      buttonBg.lineStyle(2, 0xf4e4c1, 1);
      buttonBg.strokeRoundedRect(
        x - buttonWidth / 2,
        y - buttonHeight / 2,
        buttonWidth,
        buttonHeight,
        8
      );
      buttonText.setScale(1.0);
    });

    // Click handler
    hitZone.on('pointerdown', () => {
      buttonText.setScale(0.95);
    });

    hitZone.on('pointerup', () => {
      buttonText.setScale(1.05);
      callback();
    });
  }

  /**
   * Handle "New Game" button click
   * Checks for existing save and starts tutorial
   */
  private onNewGame(): void {
    if (__DEV__) console.log('New Game clicked');

    // Check if save data already exists
    if (this.hasSaveData) {
      // Show confirmation dialog (for now, just warn in console)
      console.warn('Save data exists. In full implementation, show overwrite confirmation.');
      // TODO: Show modal dialog asking to confirm overwrite
      // For now, proceed with new game
    }

    // Initialize new save data with default values
    this.initializeNewGame();

    // Start tutorial flow (will be implemented in tutorial tasks)
    // For now, transition directly to TownHubScene
    if (__DEV__) console.log('Starting new game - transitioning to TownHubScene');
    this.scene.start('TownHubScene', { isNewGame: true, startTutorial: true });
  }

  /**
   * Handle "Continue" button click
   * Loads existing save data and transitions to TownHubScene
   */
  private async onContinue(): Promise<void> {
    if (__DEV__) console.log('Continue clicked');

    try {
      // Load save data using SaveSystem
      const saveData = await this.saveSystem.load();
      if (!saveData) {
        console.error('No save data found');
        return;
      }

      if (__DEV__) console.log('Loaded save data:', saveData);

      // Pass save data to TownHubScene via registry
      this.registry.set('saveData', saveData);

      // Transition to TownHubScene
      if (__DEV__) console.log('Loading save - transitioning to TownHubScene');
      this.scene.start('TownHubScene', { isNewGame: false, saveData: saveData });
    } catch (error) {
      console.error('Error loading save data:', error);
      
      // Show error message (for now, just log)
      console.error('Corrupted save data. Please start a new game.');
      // TODO: Show modal dialog with error message and option to start new game
    }
  }

  /**
   * Initialize new game with default save data
   */
  private async initializeNewGame(): Promise<void> {
    // Create new save data using SaveSystem
    const defaultSaveData = this.saveSystem.createNewSave('Player', 'everyone');
    
    // Set tutorial flags
    defaultSaveData.gameFlags = {
      tutorialStarted: true,
      tutorialCompleted: false,
    };

    // Save to LocalStorage using SaveSystem
    try {
      await this.saveSystem.save(defaultSaveData);
      if (__DEV__) console.log('Initialized new game save data');
    } catch (error) {
      console.error('Error saving initial game data:', error);
    }

    // Store in registry for immediate use
    this.registry.set('saveData', defaultSaveData);
  }
}
