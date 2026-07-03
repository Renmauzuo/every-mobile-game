import Phaser from 'phaser';
import type { SaveData, PlayerStats, Quest } from '../types';
import { SCENE_KEYS } from '../utils/constants';
import { SceneTransitionManager } from '../systems/SceneTransitionManager';
import { DiminishingReturnsTracker } from '../systems/DiminishingReturnsTracker';
import { SaveSystem } from '../systems/SaveSystem';
import { LocationUnlockSystem } from '../systems/LocationUnlockSystem';

/**
 * TownHubScene - Central navigation hub for the game
 * Requirements: 1.1, 1.2, 27.1, 27.2, 27.4, 27.5
 * 
 * This scene provides menu-based navigation to all locations:
 * - Resource-gathering locations (Mine, Garden, Library, Fishing Dock, Forest, Studio)
 * - Buildings-as-UI (Player Home, Museum)
 * - Utility navigation (Inventory, Settings)
 * 
 * Displays:
 * - Player stats summary
 * - Active quest indicators per location
 * - NPC relationship levels per location
 * - Current day/time
 * - Dig Sites (initially locked)
 */
export default class TownHubScene extends Phaser.Scene {
  private saveData?: SaveData;
  private isNewGame: boolean = false;
  private startTutorial: boolean = false;
  private currentDay: number = 1;
  private goldAmount: number = 0;
  private transitionManager!: SceneTransitionManager;
  private diminishingReturnsTracker!: DiminishingReturnsTracker;
  private saveSystem!: SaveSystem;
  private unlockedLocationIds: string[] = ['mine'];

  // Location data with associated NPC info
  private readonly locationData = [
    { name: 'Mine', scene: SCENE_KEYS.MINE, icon: '⛏️', color: 0x8b4513, npcName: 'Bjorn', npcId: 'bjorn' },
    { name: 'Garden', scene: SCENE_KEYS.GARDEN, icon: '🌱', color: 0x228b22, npcName: 'Rosemary', npcId: 'rosemary' },
    { name: 'Library', scene: SCENE_KEYS.LIBRARY, icon: '📚', color: 0x4169e1, npcName: 'Aldous', npcId: 'aldous' },
    { name: 'Fishing Dock', scene: SCENE_KEYS.FISHING_DOCK, icon: '🎣', color: 0x1e90ff, npcName: 'Marina', npcId: 'marina' },
    { name: 'Forest', scene: SCENE_KEYS.FOREST, icon: '🌲', color: 0x2f4f2f, npcName: 'Finn', npcId: 'finn' },
    { name: 'Studio', scene: SCENE_KEYS.STUDIO, icon: '🎨', color: 0x9370db, npcName: 'Celeste', npcId: 'celeste' },
  ];

  private readonly buildingData = [
    { name: 'Home', scene: SCENE_KEYS.PLAYER_HOME, icon: '🏠', color: 0xa0522d },
    { name: 'Museum', scene: SCENE_KEYS.MUSEUM, icon: '🏛️', color: 0x696969 },
    { name: 'Inventory', scene: SCENE_KEYS.INVENTORY, icon: '🎒', color: 0x6b8e23 },
    { name: 'Settings', scene: SCENE_KEYS.PAUSE, icon: '⚙️', color: 0x708090 },
  ];

  constructor() {
    super({ key: 'TownHubScene' });
  }

  init(data: { isNewGame?: boolean; startTutorial?: boolean; saveData?: SaveData }): void {
    this.isNewGame = data.isNewGame ?? false;
    this.startTutorial = data.startTutorial ?? false;
    this.saveData = data.saveData;

    // Initialize systems
    this.diminishingReturnsTracker = new DiminishingReturnsTracker();
    this.saveSystem = new SaveSystem();

    // Load diminishing returns state from save data
    if (this.saveData?.diminishingReturns) {
      this.diminishingReturnsTracker.importData(this.saveData.diminishingReturns);
    }

    // Create the transition manager for handling scene changes
    this.transitionManager = new SceneTransitionManager(
      this,
      this.diminishingReturnsTracker,
      this.saveSystem
    );

    // Derive game state from save data
    if (this.saveData) {
      this.currentDay = Math.floor((this.saveData.playTime || 0) / 600) + 1; // ~10min per day
      this.goldAmount = this.getGoldFromInventory();
    }

    // Compute unlocked locations based on save data
    this.unlockedLocationIds = LocationUnlockSystem.getUnlockedLocationIds(this.saveData);

    if (__DEV__) console.log('TownHubScene initialized:', {
      isNewGame: this.isNewGame,
      startTutorial: this.startTutorial,
      hasSaveData: !!this.saveData,
      unlockedLocations: this.unlockedLocationIds,
    });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background
    this.cameras.main.setBackgroundColor('#3a5a40');

    // Fade in when scene starts (transition animation)
    SceneTransitionManager.fadeIn(this);

    // Create scrollable content
    this.createHeader(width);
    this.createLocationGrid(width);
    this.createBuildingsBar(width, height);
    this.createStatsBar(width, height);
    this.createDayTimeDisplay(width, height);

    if (__DEV__) console.log('TownHubScene created successfully');
  }

  /**
   * Create the header with title and settings button
   */
  private createHeader(width: number): void {
    // Title
    this.add.text(width / 2, 40, 'Cozy Town', {
      fontFamily: 'Arial',
      fontSize: '36px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, 75, 'Select a Location', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#d4a574',
    }).setOrigin(0.5);

    // Settings button (top right)
    this.createSmallButton(width - 50, 40, '⚙️', () => {
      this.navigateToScene(SCENE_KEYS.PAUSE);
    });
  }

  /**
   * Create the 3x2 grid of location buttons
   * Each button shows: icon, name, NPC relationship level, quest indicator
   */
  private createLocationGrid(width: number): void {
    const cols = 3;
    const rows = 2;
    const buttonWidth = 180;
    const buttonHeight = 120;
    const paddingX = 30;
    const paddingY = 20;
    const gridWidth = cols * buttonWidth + (cols - 1) * paddingX;
    const startX = (width - gridWidth) / 2 + buttonWidth / 2;
    const startY = 170;

    this.locationData.forEach((location, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = startX + col * (buttonWidth + paddingX);
      const y = startY + row * (buttonHeight + paddingY);

      this.createLocationButton(x, y, buttonWidth, buttonHeight, location);
    });
  }

  /**
   * Create a single location button with NPC info and quest indicator
   * Shows locked state (grayed out with lock icon and requirement text)
   * if the location has not been unlocked yet.
   */
  private createLocationButton(
    x: number,
    y: number,
    w: number,
    h: number,
    location: typeof this.locationData[number]
  ): void {
    const locationId = LocationUnlockSystem.sceneKeyToLocationId(location.scene);
    const isUnlocked = locationId ? this.unlockedLocationIds.includes(locationId) : true;

    if (!isUnlocked) {
      this.createLockedLocationButton(x, y, w, h, location, locationId!);
      return;
    }

    const npcLevel = this.getNpcRelationshipLevel(location.npcId);
    const hasQuest = this.locationHasActiveQuest(location.npcId);
    const playsToday = this.getPlaysToday(location.scene);

    // Button background
    const bg = this.add.graphics();
    bg.fillStyle(location.color, 0.75);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    bg.lineStyle(2, 0xf4e4c1, 0.8);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);

    // Icon
    this.add.text(x, y - 20, location.icon, {
      fontSize: '32px',
    }).setOrigin(0.5);

    // Location name
    this.add.text(x, y + 15, location.name, {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // NPC relationship level indicator
    const levelText = `Lv${npcLevel}`;
    this.add.text(x + w / 2 - 12, y - h / 2 + 12, levelText, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(1, 0);

    // NPC name (small)
    this.add.text(x, y + 35, location.npcName, {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: '#c4b59d',
    }).setOrigin(0.5);

    // Quest indicator (exclamation mark)
    if (hasQuest) {
      const questBadge = this.add.text(x - w / 2 + 12, y - h / 2 + 8, '❗', {
        fontSize: '16px',
      }).setOrigin(0, 0);
      // Pulse animation for quest indicator
      this.tweens.add({
        targets: questBadge,
        scale: { from: 1.0, to: 1.3 },
        duration: 600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Plays today indicator (bottom right)
    if (playsToday > 0) {
      this.add.text(x + w / 2 - 12, y + h / 2 - 12, `${playsToday}x`, {
        fontFamily: 'Arial',
        fontSize: '10px',
        color: '#aaaaaa',
      }).setOrigin(1, 1);
    }

    // Interactive hit zone
    const hitZone = this.add.rectangle(x, y, w, h).setInteractive({ useHandCursor: true });

    hitZone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(location.color, 1.0);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
      bg.lineStyle(3, 0xffd700, 1);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    });

    hitZone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(location.color, 0.75);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
      bg.lineStyle(2, 0xf4e4c1, 0.8);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    });

    hitZone.on('pointerup', () => {
      this.navigateToScene(location.scene);
    });
  }

  /**
   * Create a locked location button (grayed out with lock icon and requirement text)
   * Requirements: 19.2, 31.2 - Display locked locations with unlock requirements shown
   */
  private createLockedLocationButton(
    x: number,
    y: number,
    w: number,
    h: number,
    location: typeof this.locationData[number],
    locationId: string,
  ): void {
    const requirement = LocationUnlockSystem.getUnlockRequirement(locationId);
    const requirementText = requirement?.description ?? 'Locked';

    // Grayed out background
    const bg = this.add.graphics();
    bg.fillStyle(0x444444, 0.6);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    bg.lineStyle(2, 0x666666, 0.5);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);

    // Lock icon (replaces normal icon)
    this.add.text(x, y - 25, '🔒', {
      fontSize: '28px',
    }).setOrigin(0.5).setAlpha(0.8);

    // Location name (dimmed)
    this.add.text(x, y + 5, location.name, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#888888',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Unlock requirement text (small, wrapping)
    this.add.text(x, y + 30, requirementText, {
      fontFamily: 'Arial',
      fontSize: '9px',
      color: '#aaaaaa',
      align: 'center',
      wordWrap: { width: w - 16 },
    }).setOrigin(0.5);

    // Interactive hit zone (shows tooltip on tap but does not navigate)
    const hitZone = this.add.rectangle(x, y, w, h).setInteractive({ useHandCursor: false });

    hitZone.on('pointerup', () => {
      this.showLockedMessage(location.name, requirementText);
    });
  }

  /**
   * Show a brief message when player taps a locked location
   */
  private showLockedMessage(locationName: string, requirement: string): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Brief toast-style notification
    const toastBg = this.add.graphics();
    toastBg.fillStyle(0x000000, 0.85);
    toastBg.fillRoundedRect(width / 2 - 180, height / 2 - 40, 360, 80, 8);

    const toastText = this.add.text(width / 2, height / 2, `🔒 ${locationName}\n${requirement}`, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      align: 'center',
      lineSpacing: 6,
    }).setOrigin(0.5);

    // Auto-dismiss after 2 seconds
    this.time.delayedCall(2000, () => {
      this.tweens.add({
        targets: [toastBg, toastText],
        alpha: 0,
        duration: 300,
        onComplete: () => {
          toastBg.destroy();
          toastText.destroy();
        },
      });
    });
  }

  /**
   * Create the buildings bar (PlayerHome, Museum, Inventory, Settings)
   */
  private createBuildingsBar(width: number, height: number): void {
    const barY = height - 140;
    const buttonSize = 60;
    const padding = 25;
    const totalWidth = this.buildingData.length * buttonSize + (this.buildingData.length - 1) * padding;
    const startX = (width - totalWidth) / 2 + buttonSize / 2;

    // Buildings section label
    this.add.text(width / 2, barY - 30, 'Buildings & Menus', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#d4a574',
    }).setOrigin(0.5);

    // Separator line
    const line = this.add.graphics();
    line.lineStyle(1, 0xd4a574, 0.4);
    line.lineBetween(width / 2 - 200, barY - 15, width / 2 + 200, barY - 15);

    this.buildingData.forEach((building, index) => {
      const x = startX + index * (buttonSize + padding);
      this.createBuildingButton(x, barY + 10, buttonSize, building);
    });
  }

  /**
   * Create a single building/utility button
   */
  private createBuildingButton(
    x: number,
    y: number,
    size: number,
    building: typeof this.buildingData[number]
  ): void {
    const bg = this.add.graphics();
    bg.fillStyle(building.color, 0.6);
    bg.fillRoundedRect(x - size / 2, y - size / 2, size, size, 8);
    bg.lineStyle(1.5, 0xf4e4c1, 0.6);
    bg.strokeRoundedRect(x - size / 2, y - size / 2, size, size, 8);

    // Icon
    this.add.text(x, y - 8, building.icon, {
      fontSize: '24px',
    }).setOrigin(0.5);

    // Label
    this.add.text(x, y + 18, building.name, {
      fontFamily: 'Arial',
      fontSize: '10px',
      color: '#c4b59d',
    }).setOrigin(0.5);

    // Interactive
    const hitZone = this.add.rectangle(x, y, size, size).setInteractive({ useHandCursor: true });

    hitZone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(building.color, 0.9);
      bg.fillRoundedRect(x - size / 2, y - size / 2, size, size, 8);
      bg.lineStyle(2, 0xffd700, 1);
      bg.strokeRoundedRect(x - size / 2, y - size / 2, size, size, 8);
    });

    hitZone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(building.color, 0.6);
      bg.fillRoundedRect(x - size / 2, y - size / 2, size, size, 8);
      bg.lineStyle(1.5, 0xf4e4c1, 0.6);
      bg.strokeRoundedRect(x - size / 2, y - size / 2, size, size, 8);
    });

    hitZone.on('pointerup', () => {
      this.navigateToScene(building.scene);
    });
  }

  /**
   * Create player stats summary bar at the bottom
   * Shows condensed stat values with icons
   */
  private createStatsBar(width: number, height: number): void {
    const barY = height - 45;
    const stats = this.getPlayerStats();

    // Stats background
    const statsBg = this.add.graphics();
    statsBg.fillStyle(0x000000, 0.3);
    statsBg.fillRoundedRect(20, barY - 15, width - 40, 30, 6);

    const statEntries = [
      { label: 'STR', value: stats.strength, color: '#e06666' },
      { label: 'INT', value: stats.intelligence, color: '#9fc5e8' },
      { label: 'SPD', value: stats.speed, color: '#ffd966' },
      { label: 'LCK', value: stats.luck, color: '#d5a6bd' },
      { label: 'CHR', value: stats.charisma, color: '#93c47d' },
    ];

    const statSpacing = (width - 80) / statEntries.length;
    const startX = 50;

    statEntries.forEach((stat, index) => {
      const x = startX + index * statSpacing;
      this.add.text(x, barY, `${stat.label}: ${stat.value}`, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: stat.color,
        fontStyle: 'bold',
      }).setOrigin(0, 0.5);
    });
  }

  /**
   * Display current day and gold in the top area
   */
  private createDayTimeDisplay(width: number, _height: number): void {
    // Day display (top left)
    this.add.text(20, 15, `Day ${this.currentDay}`, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0, 0);

    // Time of day indicator
    const timeOfDay = this.getTimeOfDay();
    this.add.text(20, 35, timeOfDay, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#d4a574',
    }).setOrigin(0, 0);

    // Gold display (top right area, left of settings button)
    this.add.text(width - 100, 15, `💰 ${this.goldAmount.toLocaleString()}`, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(1, 0);

    // Active quests count
    const activeQuests = this.getActiveQuestCount();
    if (activeQuests > 0) {
      this.add.text(width - 100, 35, `📋 ${activeQuests} quest${activeQuests > 1 ? 's' : ''}`, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#93c47d',
      }).setOrigin(1, 0);
    }
  }

  /**
   * Create a small icon button (e.g., settings gear)
   */
  private createSmallButton(x: number, y: number, icon: string, onClick: () => void): void {
    const size = 36;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.3);
    bg.fillRoundedRect(x - size / 2, y - size / 2, size, size, 6);

    const iconText = this.add.text(x, y, icon, {
      fontSize: '20px',
    }).setOrigin(0.5);

    const hitZone = this.add.rectangle(x, y, size, size).setInteractive({ useHandCursor: true });

    hitZone.on('pointerover', () => {
      iconText.setScale(1.15);
    });

    hitZone.on('pointerout', () => {
      iconText.setScale(1.0);
    });

    hitZone.on('pointerup', () => {
      onClick();
    });
  }

  /**
   * Navigate to a scene with proper data passing and transitions
   * 
   * For mini-game scenes: passes player stats, equipped tools, records diminishing returns
   * For other scenes: passes save data with fade transition
   * Checks unlock status before allowing navigation to resource locations
   */
  private navigateToScene(sceneKey: string): void {
    if (this.transitionManager.getIsTransitioning()) return;

    if (__DEV__) console.log(`Navigating to ${sceneKey}`);

    // Safety check: verify location is unlocked before navigating
    if (!LocationUnlockSystem.isSceneUnlocked(sceneKey, this.saveData)) {
      const locationId = LocationUnlockSystem.sceneKeyToLocationId(sceneKey);
      const requirement = locationId
        ? LocationUnlockSystem.getUnlockRequirement(locationId)
        : null;
      const reqText = requirement?.description ?? 'Complete more quests to unlock';
      this.showLockedMessage(sceneKey, reqText);
      return;
    }

    // Check if scene is registered
    if (!this.scene.get(sceneKey)) {
      // Scene not yet implemented - show placeholder
      this.showPlaceholderMessage(sceneKey);
      return;
    }

    // Mini-game scenes get full context (stats, tools, diminishing returns)
    if (this.transitionManager.isMiniGameScene(sceneKey)) {
      this.transitionManager.transitionToMiniGame(sceneKey, this.saveData);
    } else {
      // Non-mini-game scenes just get save data with fade transition
      this.transitionManager.transitionToScene(sceneKey, { saveData: this.saveData });
    }
  }

  /**
   * Show a placeholder message for unimplemented scenes
   */
  private showPlaceholderMessage(sceneKey: string): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setInteractive();
    const boxWidth = 360;
    const boxHeight = 160;
    const box = this.add.graphics();
    box.fillStyle(0x3a5a40, 1);
    box.fillRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 10);
    box.lineStyle(3, 0xf4e4c1, 1);
    box.strokeRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 10);

    const messageText = this.add.text(width / 2, height / 2 - 20, `${sceneKey}\n\nComing soon!`, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
      align: 'center',
      lineSpacing: 8,
    }).setOrigin(0.5);

    const okButton = this.add.text(width / 2, height / 2 + 45, 'OK', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: '#8b7355',
      padding: { x: 20, y: 8 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    okButton.on('pointerup', () => {
      overlay.destroy();
      box.destroy();
      messageText.destroy();
      okButton.destroy();
    });
  }

  // =========================================================================
  // Data Access Helpers - Extract info from SaveData
  // =========================================================================

  /**
   * Get the NPC relationship level from save data
   */
  private getNpcRelationshipLevel(npcId: string): number {
    if (!this.saveData?.npcs) return 0;
    const npc = this.saveData.npcs.find(n => n.id === npcId);
    return npc?.relationshipLevel ?? 0;
  }

  /**
   * Check if a location's NPC has an active quest
   */
  private locationHasActiveQuest(npcId: string): boolean {
    if (!this.saveData?.quests) return false;
    return this.saveData.quests.some(
      (q: Quest) => q.npcId === npcId && (q.status === 'available' || q.status === 'active')
    );
  }

  /**
   * Get how many times a location was played today
   */
  private getPlaysToday(sceneKey: string): number {
    if (!this.saveData?.diminishingReturns?.playCountsByLocation) return 0;
    const locationId = this.sceneKeyToLocationId(sceneKey);
    const playCounts = this.saveData.diminishingReturns.playCountsByLocation;
    const entry = playCounts.find(([id]) => id === locationId);
    return entry ? entry[1] : 0;
  }

  /**
   * Map scene key to location ID used in diminishing returns tracker
   */
  private sceneKeyToLocationId(sceneKey: string): string {
    const mapping: Record<string, string> = {
      [SCENE_KEYS.MINE]: 'mine',
      [SCENE_KEYS.GARDEN]: 'garden',
      [SCENE_KEYS.LIBRARY]: 'library',
      [SCENE_KEYS.FISHING_DOCK]: 'fishing_dock',
      [SCENE_KEYS.FOREST]: 'forest',
      [SCENE_KEYS.STUDIO]: 'studio',
    };
    return mapping[sceneKey] || sceneKey.toLowerCase();
  }

  /**
   * Get player stats from save data
   */
  private getPlayerStats(): PlayerStats {
    if (this.saveData?.stats) {
      return this.saveData.stats;
    }
    return { strength: 10, intelligence: 10, speed: 10, luck: 10, charisma: 10 };
  }

  /**
   * Get gold/coins from inventory
   */
  private getGoldFromInventory(): number {
    if (!this.saveData?.inventory?.items) return 0;
    const goldEntry = this.saveData.inventory.items.find(([id]) => id === 'gold' || id === 'coins');
    return goldEntry ? goldEntry[1].quantity : 0;
  }

  /**
   * Get count of active quests
   */
  private getActiveQuestCount(): number {
    if (!this.saveData?.quests) return 0;
    return this.saveData.quests.filter(
      (q: Quest) => q.status === 'active'
    ).length;
  }

  /**
   * Get time of day label based on play session
   */
  private getTimeOfDay(): string {
    if (!this.saveData) return '☀️ Morning';
    // Cycle through times based on play count modulo
    const totalPlays = this.saveData.diminishingReturns?.playCountsByLocation
      ? this.saveData.diminishingReturns.playCountsByLocation.reduce((sum, [, count]) => sum + count, 0)
      : 0;
    const timeIndex = totalPlays % 4;
    const times = ['☀️ Morning', '🌤️ Afternoon', '🌅 Evening', '🌙 Night'];
    return times[timeIndex];
  }
}
