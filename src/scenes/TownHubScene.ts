import Phaser from 'phaser';
import type { SaveData, PlayerStats, Quest } from '../types';
import { SCENE_KEYS } from '../utils/constants';
import { SceneTransitionManager } from '../systems/SceneTransitionManager';
import { DiminishingReturnsTracker } from '../systems/DiminishingReturnsTracker';
import { SaveSystem } from '../systems/SaveSystem';
import { LocationUnlockSystem } from '../systems/LocationUnlockSystem';
import { DialogueController, NPCDialogueInfo } from '../systems/DialogueController';
import { DialogueManager } from '../systems/DialogueManager';
import { StatSystem } from '../systems/StatSystem';
import { InventoryManager } from '../managers/InventoryManager';
import { TutorialSystem, TutorialStep } from '../systems/TutorialSystem';
import { QuestSystem } from '../systems/QuestSystem';
import { IntroQuestManager } from '../systems/IntroQuestManager';
import { QuestHUD } from '../ui/QuestHUD';
import { createBottomNavBar, BOTTOM_NAV_HEIGHT } from '../ui/BottomNavBar';
import { registerRestartOnResize } from '../utils/responsiveResize';

/**
 * TownHubScene (OutskirtsScene) - Resource-gathering navigation hub
 * Requirements: 1.1, 1.2, 27.1, 27.2, 27.4, 27.5
 * 
 * This scene provides menu-based navigation to resource-gathering locations:
 * - Mine, Garden, Fishing Dock, Forest, Studio
 * - Dig Sites (locked/unlocked)
 * 
 * Connected to TownProperScene and PlayerHomeScene via bottom nav bar.
 * Scene key remains 'TownHubScene' for backward compatibility.
 */
export default class TownHubScene extends Phaser.Scene {
  private saveData?: SaveData;
  private isNewGame: boolean = false;
  private startTutorial: boolean = false;
  private currentDay: number = 1;
  private transitionManager!: SceneTransitionManager;
  private diminishingReturnsTracker!: DiminishingReturnsTracker;
  private saveSystem!: SaveSystem;
  private unlockedLocationIds: string[] = ['mine'];

  // Dialogue integration (Task 20.2)
  private dialogueController!: DialogueController;
  private dialogueManager!: DialogueManager;
  private statSystem!: StatSystem;
  private inventoryManager!: InventoryManager;

  // Tutorial system (Task 23.1)
  private tutorialSystem?: TutorialSystem;

  // Quest system (decoupled from tutorial)
  private questSystem!: QuestSystem;
  private introQuestManager?: IntroQuestManager;
  private questHUD?: QuestHUD;

  // Location data — resource-gathering locations (no NPCs, those are in Town Proper)
  private readonly locationData = [
    { name: 'Mine', scene: SCENE_KEYS.MINE, icon: '⛏️', color: 0x8b4513 },
    { name: 'Garden', scene: SCENE_KEYS.GARDEN, icon: '🌱', color: 0x228b22 },
    { name: 'Fishing Dock', scene: SCENE_KEYS.FISHING_DOCK, icon: '🎣', color: 0x1e90ff },
    { name: 'Forest', scene: SCENE_KEYS.FOREST, icon: '🌲', color: 0x2f4f2f },
    { name: 'Studio', scene: SCENE_KEYS.STUDIO, icon: '🎨', color: 0x9370db },
  ];

  // Dig site data
  private readonly digSiteData = [
    { name: 'Town Ruins', scene: SCENE_KEYS.TOWN_RUINS, icon: '🏚️', color: 0x8b6914, locationId: 'town_ruins' },
    { name: 'Library Basement', scene: SCENE_KEYS.OLD_LIBRARY_BASEMENT, icon: '📜', color: 0x4a3080, locationId: 'old_library_basement' },
    { name: 'Forest Shrine', scene: SCENE_KEYS.FOREST_SHRINE, icon: '⛩️', color: 0x2e8b57, locationId: 'forest_shrine' },
    { name: 'Mine Depths', scene: SCENE_KEYS.MINE_DEPTHS, icon: '💎', color: 0x4a4a6a, locationId: 'mine_depths' },
  ];

  constructor() {
    super({ key: 'TownHubScene' });
  }

  init(data: { isNewGame?: boolean; startTutorial?: boolean; saveData?: SaveData; tutorialReturnStep?: TutorialStep }): void {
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
      this.currentDay = Math.floor((this.saveData.playTime || 0) / 600) + 1;
    }

    // Compute unlocked locations based on save data
    this.unlockedLocationIds = LocationUnlockSystem.getUnlockedLocationIds(this.saveData);

    // Initialize dialogue systems (Task 20.2)
    this.statSystem = new StatSystem();
    this.inventoryManager = InventoryManager.getInstance();

    // Restore stat and inventory state from save data
    if (this.saveData?.stats) {
      const stats = this.saveData.stats;
      Object.entries(stats).forEach(([stat, value]) => {
        const currentVal = this.statSystem.getStats()[stat as keyof PlayerStats];
        if (value > currentVal) {
          this.statSystem.increaseStat(stat as keyof PlayerStats, value - currentVal);
        }
      });
    }
    if (this.saveData?.inventory?.items) {
      this.inventoryManager.loadFromSaveData(this.saveData.inventory.items);
    }

    this.dialogueManager = new DialogueManager(this.statSystem, this.inventoryManager);
    this.dialogueController = new DialogueController(this, this.dialogueManager);

    // Initialize quest system (decoupled from tutorial)
    this.questSystem = new QuestSystem();
    this.questSystem.setInventoryProvider(this.inventoryManager);
    this.questSystem.setStatProvider(this.statSystem);

    if (__DEV__) console.log('TownHubScene (Outskirts) initialized:', {
      isNewGame: this.isNewGame,
      startTutorial: this.startTutorial,
      hasSaveData: !!this.saveData,
      unlockedLocations: this.unlockedLocationIds,
    });

    // Initialize tutorial system if starting tutorial (Task 23.1)
    if (this.startTutorial || (this.saveData?.gameFlags && !this.saveData.gameFlags.tutorialCompleted && this.saveData.gameFlags.tutorialStarted)) {
      const gameFlags = this.saveData?.gameFlags ?? { tutorialStarted: true };
      this.tutorialSystem = new TutorialSystem(this, gameFlags, {
        onStepComplete: (step, flags) => {
          if (this.saveData) {
            this.saveData.gameFlags = flags;
            this.saveSystem.queueSave(this.saveData);
          }
          if (__DEV__) console.log(`[Tutorial] Step completed: ${step}`);
        },
        onTutorialComplete: (flags) => {
          if (this.saveData) {
            this.saveData.gameFlags = flags;
            this.saveData.tutorialCompleted = true;
            if (!this.saveData.unlockedLocations.includes('garden')) {
              this.saveData.unlockedLocations.push('garden');
            }
            this.saveSystem.queueSave(this.saveData);
          }
          if (__DEV__) console.log('[Tutorial] Tutorial completed!');
        },
        onNavigate: (sceneKey) => {
          this.navigateToScene(sceneKey);
        },
      });

      if (data.tutorialReturnStep) {
        this.tutorialSystem.advanceTo(data.tutorialReturnStep);
      }
    }
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    // Background - dark green for the outdoors feel
    this.cameras.main.setBackgroundColor('#3a5a40');

    // Fade in when scene starts
    SceneTransitionManager.fadeIn(this);

    // Create UI elements
    this.createHeader(width);
    this.createDayTimeDisplay(width);
    this.createLocationGrid(width);
    this.createDigSitesSection(width, height);

    // Bottom navigation bar
    createBottomNavBar(this, 'outskirts', this.saveData);

    if (__DEV__) console.log('TownHubScene (Outskirts) created successfully');

    // Initialize quest HUD and intro quest manager (singleton persists across scenes)
    this.questHUD = new QuestHUD(this);

    // Determine completed quests from save data
    const completedQuestIds = (this.saveData?.quests ?? [])
      .filter((q: Quest) => q.status === 'completed')
      .map((q: Quest) => q.id);

    if (!IntroQuestManager.isInitialized()) {
      IntroQuestManager.getInstance({
        questSystem: this.questSystem,
        completedQuestIds,
        currentInventory: this.inventoryManager.getAll(),
      });
    }

    this.introQuestManager = IntroQuestManager.getInstance();
    this.introQuestManager.setHudCallback((tracked) => {
      this.questHUD?.update(tracked);
    });

    // Start tutorial if applicable (Task 23.1)
    if (this.tutorialSystem && this.tutorialSystem.shouldStart() && !(this.scene.settings.data as Record<string, unknown>)?.tutorialReturnStep) {
      this.time.delayedCall(500, () => {
        if (this.tutorialSystem && this.tutorialSystem.shouldStart()) {
          this.tutorialSystem.start();
        }
      });
    }
  }

  /**
   * Create the header with title
   */
  private createHeader(width: number): void {
    // Title
    this.add.text(width / 2, 40, 'Town Outskirts', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, 72, 'Resource Gathering', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#d4a574',
    }).setOrigin(0.5);

    // Settings button (top right)
    this.createSmallButton(width - 50, 40, '⚙️', () => {
      this.navigateToScene(SCENE_KEYS.PAUSE);
    });
  }

  /**
   * Display current day and time in the top area
   */
  private createDayTimeDisplay(_width: number): void {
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
  }

  /**
   * Create the location grid for resource-gathering locations
   * Each button shows: icon, name, NPC relationship level, quest indicator
   */
  private createLocationGrid(width: number): void {
    const cols = 3;
    const buttonWidth = 170;
    const buttonHeight = 110;
    const paddingX = 25;
    const paddingY = 18;
    const gridWidth = cols * buttonWidth + (cols - 1) * paddingX;
    const startX = (width - gridWidth) / 2 + buttonWidth / 2;
    const startY = 140;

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
   */
  private createLocationButton(
    x: number, y: number, w: number, h: number,
    location: typeof this.locationData[number]
  ): void {
    const locationId = LocationUnlockSystem.sceneKeyToLocationId(location.scene);
    const isUnlocked = locationId ? this.unlockedLocationIds.includes(locationId) : true;

    if (!isUnlocked) {
      this.createLockedLocationButton(x, y, w, h, location, locationId!);
      return;
    }

    const playsToday = this.getPlaysToday(location.scene);

    // Button background
    const bg = this.add.graphics();
    bg.fillStyle(location.color, 0.75);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    bg.lineStyle(2, 0xf4e4c1, 0.8);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);

    // Icon
    this.add.text(x, y - 15, location.icon, { fontSize: '32px', padding: { top: 6, bottom: 6 } }).setOrigin(0.5);

    // Location name
    this.add.text(x, y + 20, location.name, {
      fontFamily: 'Arial', fontSize: '16px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);

    // Plays today indicator (bottom right)
    if (playsToday > 0) {
      this.add.text(x + w / 2 - 12, y + h / 2 - 12, `${playsToday}x today`, {
        fontFamily: 'Arial', fontSize: '10px', color: '#aaaaaa',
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
   * Create a locked location button (grayed out with lock icon)
   */
  private createLockedLocationButton(
    x: number, y: number, w: number, h: number,
    location: typeof this.locationData[number],
    locationId: string,
  ): void {
    const requirement = LocationUnlockSystem.getUnlockRequirement(locationId);
    const requirementText = requirement?.description ?? 'Locked';

    const bg = this.add.graphics();
    bg.fillStyle(0x444444, 0.6);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    bg.lineStyle(2, 0x666666, 0.5);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);

    this.add.text(x, y - 25, '🔒', { fontSize: '28px', padding: { top: 6, bottom: 6 } }).setOrigin(0.5).setAlpha(0.8);

    this.add.text(x, y + 5, location.name, {
      fontFamily: 'Arial', fontSize: '14px', color: '#888888', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(x, y + 30, requirementText, {
      fontFamily: 'Arial', fontSize: '9px', color: '#aaaaaa',
      align: 'center', wordWrap: { width: w - 16 },
    }).setOrigin(0.5);

    const hitZone = this.add.rectangle(x, y, w, h).setInteractive({ useHandCursor: false });
    hitZone.on('pointerup', () => { this.showLockedMessage(location.name, requirementText); });
  }

  /**
   * Create dig sites section below the location grid
   */
  private createDigSitesSection(width: number, height: number): void {
    const sectionY = 410;
    const availableHeight = height - BOTTOM_NAV_HEIGHT - sectionY - 20;

    // Only show if there's enough room
    if (availableHeight < 60) return;

    // Section label
    this.add.text(width / 2, sectionY, '⛏️ Dig Sites', {
      fontFamily: 'Arial', fontSize: '16px', color: '#d4a574', fontStyle: 'bold',
      padding: { top: 6, bottom: 6 },
    }).setOrigin(0.5);

    // Separator
    const sep = this.add.graphics();
    sep.lineStyle(1, 0xd4a574, 0.4);
    sep.lineBetween(width / 2 - 150, sectionY + 18, width / 2 + 150, sectionY + 18);

    const buttonWidth = 140;
    const buttonHeight = 50;
    const padding = 15;
    const cols = Math.min(this.digSiteData.length, 4);
    const totalW = cols * buttonWidth + (cols - 1) * padding;
    const startX = (width - totalW) / 2 + buttonWidth / 2;
    const startY = sectionY + 45;

    this.digSiteData.forEach((site, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = startX + col * (buttonWidth + padding);
      const y = startY + row * (buttonHeight + padding);

      const isUnlocked = this.unlockedLocationIds.includes(site.locationId);
      this.createDigSiteButton(x, y, buttonWidth, buttonHeight, site, isUnlocked);
    });
  }

  /**
   * Create a dig site button (locked or unlocked)
   */
  private createDigSiteButton(
    x: number, y: number, w: number, h: number,
    site: typeof this.digSiteData[number],
    isUnlocked: boolean,
  ): void {
    const bg = this.add.graphics();
    if (isUnlocked) {
      bg.fillStyle(site.color, 0.7);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
      bg.lineStyle(1.5, 0xf4e4c1, 0.6);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    } else {
      bg.fillStyle(0x333333, 0.5);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
      bg.lineStyle(1, 0x555555, 0.4);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    }

    const icon = isUnlocked ? site.icon : '🔒';
    this.add.text(x - w / 2 + 14, y, icon, { fontSize: '18px', padding: { top: 6, bottom: 6 } }).setOrigin(0, 0.5);

    const nameColor = isUnlocked ? '#ffffff' : '#666666';
    this.add.text(x + 5, y, site.name, {
      fontFamily: 'Arial', fontSize: '12px', color: nameColor, fontStyle: 'bold',
    }).setOrigin(0, 0.5);

    const hitZone = this.add.rectangle(x, y, w, h)
      .setInteractive({ useHandCursor: isUnlocked });

    if (isUnlocked) {
      hitZone.on('pointerup', () => { this.navigateToScene(site.scene); });
    } else {
      hitZone.on('pointerup', () => { this.showLockedMessage(site.name, 'Complete quests to unlock'); });
    }
  }

  /**
   * Show a brief message when player taps a locked location
   */
  private showLockedMessage(locationName: string, requirement: string): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const toastBg = this.add.graphics();
    toastBg.fillStyle(0x000000, 0.85);
    toastBg.fillRoundedRect(width / 2 - 180, height / 2 - 40, 360, 80, 8);

    const toastText = this.add.text(width / 2, height / 2, `🔒 ${locationName}\n${requirement}`, {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff',
      align: 'center', lineSpacing: 6,
    }).setOrigin(0.5);

    this.time.delayedCall(2000, () => {
      this.tweens.add({
        targets: [toastBg, toastText],
        alpha: 0, duration: 300,
        onComplete: () => { toastBg.destroy(); toastText.destroy(); },
      });
    });
  }

  /**
   * Create a small icon button (e.g., settings gear)
   */
  private createSmallButton(x: number, y: number, icon: string, onClick: () => void): void {
    const size = 36;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.3);
    bg.fillRoundedRect(x - size / 2, y - size / 2, size, size, 6);

    const iconText = this.add.text(x, y, icon, { fontSize: '20px', padding: { top: 3, bottom: 3 } }).setOrigin(0.5);

    const hitZone = this.add.rectangle(x, y, size, size).setInteractive({ useHandCursor: true });
    hitZone.on('pointerover', () => { iconText.setScale(1.15); });
    hitZone.on('pointerout', () => { iconText.setScale(1.0); });
    hitZone.on('pointerup', () => { onClick(); });
  }

  /**
   * Start NPC dialogue interaction via DialogueController
   * Task 20.2: On NPC interaction, launch DialogueScene overlay
   */
  private startNpcDialogue(npcId: string, npcName: string, npcLevel: number): void {
    if (this.dialogueController.isDialogueActive()) {
      if (__DEV__) console.log(`[TownHubScene] Dialogue already active, ignoring tap`);
      return;
    }

    if (__DEV__) console.log(`[TownHubScene] Starting dialogue with ${npcName} (${npcId})`);

    const npcInfo: NPCDialogueInfo = {
      npcId, npcName,
      portraitKey: `${npcId}_neutral`,
      npcLevel,
    };

    this.dialogueController.startDialogue(npcInfo);
  }

  /**
   * Navigate to a scene with proper data passing and transitions
   */
  private navigateToScene(sceneKey: string): void {
    if (this.transitionManager.getIsTransitioning()) return;

    if (__DEV__) console.log(`Navigating to ${sceneKey}`);

    // Safety check: verify location is unlocked before navigating
    if (!LocationUnlockSystem.isSceneUnlocked(sceneKey, this.saveData)) {
      const locationId = LocationUnlockSystem.sceneKeyToLocationId(sceneKey);
      const requirement = locationId
        ? LocationUnlockSystem.getUnlockRequirement(locationId) : null;
      const reqText = requirement?.description ?? 'Complete more quests to unlock';
      this.showLockedMessage(sceneKey, reqText);
      return;
    }

    // Check if scene is registered
    if (!this.scene.get(sceneKey)) {
      this.showPlaceholderMessage(sceneKey);
      return;
    }

    // Mini-game scenes get full context (stats, tools, diminishing returns)
    if (this.transitionManager.isMiniGameScene(sceneKey)) {
      // In tutorial mode, pass tutorialMode flag to MineScene
      if (this.tutorialSystem && this.tutorialSystem.shouldStart() && sceneKey === SCENE_KEYS.MINE) {
        this.transitionManager.transitionToMiniGame(sceneKey, this.saveData, { tutorialMode: true });
      } else {
        this.transitionManager.transitionToMiniGame(sceneKey, this.saveData);
      }
    } else if (sceneKey === SCENE_KEYS.PAUSE) {
      this.scene.launch(SCENE_KEYS.PAUSE, {
        callingScene: this.scene.key,
        saveData: this.saveData,
        onSave: () => {
          if (this.saveData) { this.saveSystem.queueSave(this.saveData); }
        },
      });
    } else {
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
      fontFamily: 'Arial', fontSize: '20px', color: '#ffffff',
      align: 'center', lineSpacing: 8,
    }).setOrigin(0.5);

    const okButton = this.add.text(width / 2, height / 2 + 45, 'OK', {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff',
      backgroundColor: '#8b7355', padding: { x: 20, y: 8 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    okButton.on('pointerup', () => {
      overlay.destroy(); box.destroy(); messageText.destroy(); okButton.destroy();
    });
  }

  // =========================================================================
  // Data Access Helpers
  // =========================================================================

  private getNpcRelationshipLevel(npcId: string): number {
    if (!this.saveData?.npcs) return 0;
    const npc = this.saveData.npcs.find(n => n.id === npcId);
    return npc?.relationshipLevel ?? 0;
  }

  private locationHasActiveQuest(npcId: string): boolean {
    if (!this.saveData?.quests) return false;
    return this.saveData.quests.some(
      (q: Quest) => q.npcId === npcId && (q.status === 'available' || q.status === 'active')
    );
  }

  private getPlaysToday(sceneKey: string): number {
    if (!this.saveData?.diminishingReturns?.playCountsByLocation) return 0;
    const locationId = this.sceneKeyToLocationId(sceneKey);
    const playCounts = this.saveData.diminishingReturns.playCountsByLocation;
    const entry = playCounts.find(([id]) => id === locationId);
    return entry ? entry[1] : 0;
  }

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

  private getTimeOfDay(): string {
    if (!this.saveData) return '☀️ Morning';
    const totalPlays = this.saveData.diminishingReturns?.playCountsByLocation
      ? this.saveData.diminishingReturns.playCountsByLocation.reduce((sum, [, count]) => sum + count, 0)
      : 0;
    const timeIndex = totalPlays % 4;
    const times = ['☀️ Morning', '🌤️ Afternoon', '🌅 Evening', '🌙 Night'];
    return times[timeIndex] ?? '☀️ Morning';
  }
}
