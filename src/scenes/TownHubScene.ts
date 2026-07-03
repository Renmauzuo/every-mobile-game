import Phaser from 'phaser';
import type { SaveData } from '../types';

/**
 * TownHubScene - Central navigation hub for the game
 * Requirements: 15.3, 19.1
 * 
 * This scene provides menu-based navigation to all locations:
 * - Resource-gathering locations (Mine, Garden, Library, Fishing Dock, Forest, Studio)
 * - Buildings-as-UI (Player Home, Museum)
 * 
 * Enhanced for playtesting: Now includes navigation menu for all locations
 */
export default class TownHubScene extends Phaser.Scene {
  private saveData?: SaveData;
  private isNewGame: boolean = false;
  private startTutorial: boolean = false;

  constructor() {
    super({ key: 'TownHubScene' });
  }

  init(data: { isNewGame?: boolean; startTutorial?: boolean; saveData?: SaveData }): void {
    this.isNewGame = data.isNewGame ?? false;
    this.startTutorial = data.startTutorial ?? false;
    this.saveData = data.saveData;

    if (__DEV__) console.log('TownHubScene initialized:', {
      isNewGame: this.isNewGame,
      startTutorial: this.startTutorial,
      hasSaveData: !!this.saveData,
    });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background
    this.cameras.main.setBackgroundColor('#3a5a40');

    // Title
    const titleText = this.add.text(width / 2, 50, 'Cozy Town', {
      fontFamily: 'Arial',
      fontSize: '42px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    });
    titleText.setOrigin(0.5);

    // Subtitle
    const subtitleText = this.add.text(width / 2, 95, 'Select a Location', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#d4a574',
    });
    subtitleText.setOrigin(0.5);

    // Create location buttons
    this.createLocationMenu();

    // Show game state info in bottom left
    this.add.text(
      20,
      height - 80,
      `New Game: ${this.isNewGame}\n` +
      `Tutorial: ${this.startTutorial}\n` +
      `Save Data: ${this.saveData ? 'Loaded' : 'None'}`,
      {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#d4a574',
      }
    );

    // Back to menu button
    this.createBackButton();

    if (__DEV__) console.log('TownHubScene created successfully');
  }

  /**
   * Create the location navigation menu
   */
  private createLocationMenu(): void {
    const width = this.cameras.main.width;
    const centerX = width / 2;
    const startY = 150;
    const spacing = 70;

    const locations = [
      { name: 'Mine', scene: 'MineScene', icon: '⛏️', color: 0x8b4513 },
      { name: 'Garden', scene: 'GardenScene', icon: '🌱', color: 0x228b22 },
      { name: 'Library', scene: 'LibraryScene', icon: '📚', color: 0x4169e1 },
      { name: 'Fishing Dock', scene: 'FishingDockScene', icon: '🎣', color: 0x1e90ff },
      { name: 'Forest', scene: 'ForestScene', icon: '🌲', color: 0x2f4f2f },
      { name: 'Studio', scene: 'StudioScene', icon: '🎨', color: 0x9370db },
    ];

    locations.forEach((location, index) => {
      const y = startY + index * spacing;
      this.createLocationButton(centerX, y, location.name, location.scene, location.icon, location.color);
    });

    // Add buildings section
    const buildingsY = startY + locations.length * spacing + 30;
    
    this.add.text(centerX, buildingsY, 'Buildings', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#d4a574',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const buildings = [
      { name: 'Player Home', scene: 'TownHubScene', icon: '🏠', color: 0xa0522d },
      { name: 'Museum', scene: 'TownHubScene', icon: '🏛️', color: 0x696969 },
    ];

    buildings.forEach((building, index) => {
      const y = buildingsY + 40 + index * 60;
      this.createLocationButton(centerX, y, building.name, building.scene, building.icon, building.color, true);
    });
  }

  /**
   * Create a single location button
   */
  private createLocationButton(
    x: number,
    y: number,
    name: string,
    sceneKey: string,
    icon: string,
    color: number,
    comingSoon: boolean = false
  ): void {
    const buttonWidth = 350;
    const buttonHeight = 50;

    // Button background
    const buttonBg = this.add.graphics();
    buttonBg.fillStyle(color, comingSoon ? 0.3 : 0.8);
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

    // Icon
    const iconText = this.add.text(x - buttonWidth / 2 + 25, y, icon, {
      fontSize: '28px',
    });
    iconText.setOrigin(0.5);

    // Button text
    const buttonText = this.add.text(x - 50, y, name, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: comingSoon ? '#888888' : '#ffffff',
      fontStyle: comingSoon ? 'italic' : 'normal',
    });
    buttonText.setOrigin(0.5);

    // Coming soon label
    if (comingSoon) {
      const comingSoonText = this.add.text(x + buttonWidth / 2 - 80, y, '(Coming Soon)', {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#aaaaaa',
        fontStyle: 'italic',
      });
      comingSoonText.setOrigin(0.5);
    }

    // Only make interactive if not coming soon
    if (!comingSoon) {
      // Interactive zone
      const hitZone = this.add.rectangle(x, y, buttonWidth, buttonHeight);
      hitZone.setInteractive({ useHandCursor: true });

      // Hover effect
      hitZone.on('pointerover', () => {
        buttonBg.clear();
        buttonBg.fillStyle(color, 1.0);
        buttonBg.fillRoundedRect(
          x - buttonWidth / 2,
          y - buttonHeight / 2,
          buttonWidth,
          buttonHeight,
          8
        );
        buttonBg.lineStyle(3, 0xffd700, 1);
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
        buttonBg.fillStyle(color, 0.8);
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
      hitZone.on('pointerup', () => {
        if (__DEV__) console.log(`Navigating to ${name} (${sceneKey})`);
        
        // Check if scene exists
        if (this.scene.get(sceneKey)) {
          this.scene.start(sceneKey, { saveData: this.saveData });
        } else {
          console.warn(`Scene ${sceneKey} not yet implemented`);
          this.showPlaceholderMessage(name);
        }
      });
    }
  }

  /**
   * Show a placeholder message for unimplemented scenes
   */
  private showPlaceholderMessage(locationName: string): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Overlay
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7);
    overlay.setOrigin(0);

    // Message box
    const boxWidth = 400;
    const boxHeight = 200;
    const box = this.add.graphics();
    box.fillStyle(0x3a5a40, 1);
    box.fillRoundedRect(
      width / 2 - boxWidth / 2,
      height / 2 - boxHeight / 2,
      boxWidth,
      boxHeight,
      10
    );
    box.lineStyle(3, 0xf4e4c1, 1);
    box.strokeRoundedRect(
      width / 2 - boxWidth / 2,
      height / 2 - boxHeight / 2,
      boxWidth,
      boxHeight,
      10
    );

    // Message text
    const messageText = this.add.text(
      width / 2,
      height / 2 - 30,
      `${locationName}\n\nComing in future updates!`,
      {
        fontFamily: 'Arial',
        fontSize: '24px',
        color: '#ffffff',
        align: 'center',
        lineSpacing: 10,
      }
    );
    messageText.setOrigin(0.5);

    // OK button
    const okButton = this.add.text(width / 2, height / 2 + 50, 'OK', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
      backgroundColor: '#8b7355',
      padding: { x: 20, y: 10 },
    });
    okButton.setOrigin(0.5);
    okButton.setInteractive({ useHandCursor: true });

    okButton.on('pointerup', () => {
      overlay.destroy();
      box.destroy();
      messageText.destroy();
      okButton.destroy();
    });
  }

  /**
   * Create a back button to return to main menu
   */
  private createBackButton(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const buttonWidth = 150;
    const buttonHeight = 40;
    const x = width - buttonWidth / 2 - 20;
    const y = height - buttonHeight / 2 - 20;

    // Button background
    const buttonBg = this.add.graphics();
    buttonBg.fillStyle(0x8b7355, 1);
    buttonBg.fillRoundedRect(
      x - buttonWidth / 2,
      y - buttonHeight / 2,
      buttonWidth,
      buttonHeight,
      6
    );
    buttonBg.lineStyle(2, 0xf4e4c1, 1);
    buttonBg.strokeRoundedRect(
      x - buttonWidth / 2,
      y - buttonHeight / 2,
      buttonWidth,
      buttonHeight,
      6
    );

    // Button text
    const buttonText = this.add.text(x, y, 'Back to Menu', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#ffffff',
    });
    buttonText.setOrigin(0.5);

    // Interactive zone
    const hitZone = this.add.rectangle(x, y, buttonWidth, buttonHeight);
    hitZone.setInteractive({ useHandCursor: true });

    // Hover effect
    hitZone.on('pointerover', () => {
      buttonText.setScale(1.05);
    });

    hitZone.on('pointerout', () => {
      buttonText.setScale(1.0);
    });

    // Click handler
    hitZone.on('pointerup', () => {
      if (__DEV__) console.log('Returning to MainMenuScene');
      this.scene.start('MainMenuScene');
    });
  }
}
