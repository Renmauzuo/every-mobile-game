import Phaser from 'phaser';
import { SaveSystem } from '../systems/SaveSystem';
import { GenderPreference } from '../types';
import { registerRestartOnResize } from '../utils/responsiveResize';

/**
 * CharacterSetupScene - Character setup during new game flow
 * Requirements: 4.1, 4.2
 * 
 * Displays a welcoming UI asking the player's romantic interest preference
 * with three options: "Men", "Women", "Everyone".
 * Stores the selection in SaveData via SaveSystem and transitions to TownHubScene.
 * 
 * Flow: MainMenuScene → CharacterSetupScene → TownHubScene
 */
export default class CharacterSetupScene extends Phaser.Scene {
  private saveSystem!: SaveSystem;
  private selectedPreference: GenderPreference | null = null;
  private optionButtons: { zone: Phaser.GameObjects.Rectangle; bg: Phaser.GameObjects.Graphics; text: Phaser.GameObjects.Text; value: GenderPreference }[] = [];

  constructor() {
    super({ key: 'CharacterSetupScene' });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    // Initialize SaveSystem
    this.saveSystem = new SaveSystem();
    this.saveSystem.setNotificationCallback((message) => {
      if (__DEV__) console.log('[Notification]', message);
    });

    // Background
    this.cameras.main.setBackgroundColor('#2c2416');

    // Welcome header
    const headerText = this.add.text(width / 2, height * 0.2, 'Welcome to Cozy Town!', {
      fontFamily: 'Arial',
      fontSize: '36px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    });
    headerText.setOrigin(0.5);

    // Prompt text
    const promptText = this.add.text(width / 2, height * 0.32, 'Who are you interested in romantically?', {
      fontFamily: 'Arial',
      fontSize: '22px',
      color: '#d4a574',
    });
    promptText.setOrigin(0.5);

    // Subtitle / clarification
    const subtitleText = this.add.text(width / 2, height * 0.38, '(This determines the presentation of romance characters)', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#a08060',
    });
    subtitleText.setOrigin(0.5);

    // Create preference options
    const options: { label: string; value: GenderPreference }[] = [
      { label: 'Men', value: 'men' },
      { label: 'Women', value: 'women' },
      { label: 'Everyone', value: 'everyone' },
    ];

    const startY = height * 0.5;
    const spacing = 70;

    options.forEach((option, index) => {
      this.createOptionButton(
        width / 2,
        startY + index * spacing,
        option.label,
        option.value
      );
    });

    if (__DEV__) console.log('CharacterSetupScene created');
  }

  /**
   * Create a selectable option button for gender preference
   */
  private createOptionButton(
    x: number,
    y: number,
    label: string,
    value: GenderPreference
  ): void {
    const buttonWidth = 240;
    const buttonHeight = 50;

    // Button background
    const buttonBg = this.add.graphics();
    this.drawOptionButton(buttonBg, x, y, buttonWidth, buttonHeight, false);

    // Button text
    const buttonText = this.add.text(x, y, label, {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    buttonText.setOrigin(0.5);

    // Interactive zone
    const hitZone = this.add.rectangle(x, y, buttonWidth, buttonHeight);
    hitZone.setInteractive({ useHandCursor: true });

    // Store reference for selection highlighting
    this.optionButtons.push({ zone: hitZone, bg: buttonBg, text: buttonText, value });

    // Hover effects
    hitZone.on('pointerover', () => {
      if (this.selectedPreference !== value) {
        this.drawOptionButton(buttonBg, x, y, buttonWidth, buttonHeight, false, true);
      }
    });

    hitZone.on('pointerout', () => {
      if (this.selectedPreference !== value) {
        this.drawOptionButton(buttonBg, x, y, buttonWidth, buttonHeight, false, false);
      }
    });

    // Selection handler
    hitZone.on('pointerup', () => {
      this.selectPreference(value);
    });
  }

  /**
   * Draw/redraw an option button with the given state
   */
  private drawOptionButton(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    width: number,
    height: number,
    selected: boolean,
    hovered: boolean = false
  ): void {
    graphics.clear();

    if (selected) {
      graphics.fillStyle(0x6a9c79, 1); // Brighter green when selected
      graphics.fillRoundedRect(x - width / 2, y - height / 2, width, height, 8);
      graphics.lineStyle(3, 0xffffff, 1);
      graphics.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 8);
    } else if (hovered) {
      graphics.fillStyle(0x5a8c69, 1); // Lighter green on hover
      graphics.fillRoundedRect(x - width / 2, y - height / 2, width, height, 8);
      graphics.lineStyle(2, 0xffffff, 1);
      graphics.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 8);
    } else {
      graphics.fillStyle(0x4a7c59, 1); // Default green
      graphics.fillRoundedRect(x - width / 2, y - height / 2, width, height, 8);
      graphics.lineStyle(2, 0xf4e4c1, 1);
      graphics.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 8);
    }
  }

  /**
   * Handle preference selection - highlights the chosen option and proceeds
   */
  private selectPreference(value: GenderPreference): void {
    this.selectedPreference = value;

    // Update all buttons to reflect selection state
    const width = 240;
    const height = 50;
    for (const btn of this.optionButtons) {
      const bounds = btn.zone.getBounds();
      const centerX = bounds.centerX;
      const centerY = bounds.centerY;
      const isSelected = btn.value === value;
      this.drawOptionButton(btn.bg, centerX, centerY, width, height, isSelected);
    }

    if (__DEV__) console.log('Gender preference selected:', value);

    // Short delay before proceeding so the player sees their selection
    this.time.delayedCall(400, () => {
      this.confirmAndProceed();
    });
  }

  /**
   * Store the selection in SaveSystem and transition to TownHubScene
   */
  private async confirmAndProceed(): Promise<void> {
    if (!this.selectedPreference) return;

    // Create new save data with the selected gender preference
    const saveData = this.saveSystem.createNewSave('Player', this.selectedPreference);

    // Set tutorial flags
    saveData.gameFlags = {
      tutorialStarted: true,
      tutorialCompleted: false,
    };

    // Save to LocalStorage
    try {
      await this.saveSystem.save(saveData);
      if (__DEV__) console.log('Save data created with gender preference:', this.selectedPreference);
    } catch (error) {
      console.error('Error saving initial game data:', error);
    }

    // Store in registry for immediate use
    this.registry.set('saveData', saveData);

    // Transition to TownProperScene (player starts in town)
    if (__DEV__) console.log('Transitioning to TownProperScene');
    this.scene.start('TownProperScene', { isNewGame: true, startTutorial: true, saveData });
  }
}
