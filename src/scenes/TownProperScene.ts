import Phaser from 'phaser';
import type { SaveData, PlayerStats, Quest } from '../types';
import { SCENE_KEYS } from '../utils/constants';
import { SceneTransitionManager } from '../systems/SceneTransitionManager';
import { SaveSystem } from '../systems/SaveSystem';
import { createBottomNavBar } from '../ui/BottomNavBar';
import { registerRestartOnResize } from '../utils/responsiveResize';
import { TutorialSystem, TutorialStep } from '../systems/TutorialSystem';
import { CraftingSystem } from '../systems/CraftingSystem';
import { RelationshipSystem } from '../systems/RelationshipSystem';
import { InventoryManager } from '../managers/InventoryManager';
import { ALL_RECIPES } from '../data/recipes';
import { QuestSystem } from '../systems/QuestSystem';
import { IntroQuestManager } from '../systems/IntroQuestManager';
import { QuestHUD } from '../ui/QuestHUD';

/**
 * TownProperScene - Town buildings and NPC hub
 * 
 * Shows town buildings: Library (Aldous), Blacksmith/Forge (Bjorn),
 * Museum (Iris), and Market (placeholder).
 * 
 * Each building button shows: icon, name, NPC name, relationship level,
 * quest indicator. Connected to OutskirtsScene and PlayerHomeScene
 * via bottom navigation bar.
 */
export default class TownProperScene extends Phaser.Scene {
  private saveData?: SaveData;
  private currentDay: number = 1;
  private goldAmount: number = 0;
  private saveSystem!: SaveSystem;
  private startTutorial: boolean = false;

  // Game systems for crafting
  private craftingSystem!: CraftingSystem;
  private inventoryManager!: InventoryManager;
  private relationshipSystem!: RelationshipSystem;

  // Tutorial system (started here since player begins in town)
  private tutorialSystem?: TutorialSystem;

  // Quest system (decoupled from tutorial)
  private questSystem!: QuestSystem;
  private introQuestManager?: IntroQuestManager;
  private questHUD?: QuestHUD;

  private readonly buildingData = [
    {
      name: 'Library', icon: '📚', color: 0x4169e1,
      npcName: 'Aldous', npcId: 'aldous',
      scene: SCENE_KEYS.LIBRARY, action: 'navigate',
    },
    {
      name: 'Blacksmith', icon: '⚒️', color: 0x8b4513,
      npcName: 'Bjorn', npcId: 'bjorn',
      scene: SCENE_KEYS.CRAFTING, action: 'choice', // Talk or Craft
    },
    {
      name: 'Museum', icon: '🏛️', color: 0x696969,
      npcName: 'Iris', npcId: 'iris',
      scene: SCENE_KEYS.MUSEUM, action: 'navigate',
    },
    {
      name: 'Market', icon: '🏪', color: 0xb8860b,
      npcName: '', npcId: '',
      scene: '', action: 'placeholder',
    },
  ];

  constructor() {
    super({ key: SCENE_KEYS.TOWN_PROPER });
  }

  init(data: { saveData?: SaveData; isNewGame?: boolean; startTutorial?: boolean; tutorialReturnStep?: TutorialStep }): void {
    this.saveData = data.saveData;
    this.saveSystem = new SaveSystem();
    this.startTutorial = data.startTutorial ?? false;

    if (this.saveData) {
      this.currentDay = Math.floor((this.saveData.playTime || 0) / 600) + 1;
      this.goldAmount = this.getGoldFromInventory();
    }

    // Initialize game systems for crafting
    this.craftingSystem = new CraftingSystem();
    this.inventoryManager = InventoryManager.getInstance();
    this.relationshipSystem = new RelationshipSystem();

    // Load all crafting recipes
    this.craftingSystem.addRecipes(ALL_RECIPES);

    // Load inventory from save data
    if (this.saveData?.inventory?.items) {
      this.inventoryManager.loadFromSaveData(this.saveData.inventory.items);
    }

    // Wire up crafting system providers
    this.craftingSystem.setInventoryProvider({
      getItemCount: (itemId: string) => this.inventoryManager.getItemCount(itemId),
      removeItem: (itemId: string, qty: number) => this.inventoryManager.removeItem(itemId, qty),
      addItem: (itemId: string, qty: number) => { this.inventoryManager.addItem(itemId, qty); },
    });
    this.craftingSystem.setRelationshipProvider({
      getLevel: (npcId: string) => this.getNpcRelationshipLevel(npcId),
    });

    // Initialize quest system (decoupled from tutorial)
    this.questSystem = new QuestSystem();
    this.questSystem.setInventoryProvider(this.inventoryManager);

    // Initialize tutorial system if starting tutorial or resuming incomplete tutorial
    if (this.startTutorial || (this.saveData?.gameFlags && !this.saveData.gameFlags.tutorialCompleted && this.saveData.gameFlags.tutorialStarted)) {
      const gameFlags = this.saveData?.gameFlags ?? { tutorialStarted: true };
      this.tutorialSystem = new TutorialSystem(this, gameFlags, {
        onStepComplete: (_step, flags) => {
          if (this.saveData) {
            this.saveData.gameFlags = flags;
            this.saveSystem.saveImmediately(this.saveData);
          }
        },
        onTutorialComplete: (flags) => {
          if (this.saveData) {
            this.saveData.gameFlags = flags;
            this.saveData.tutorialCompleted = true;
            this.saveSystem.saveImmediately(this.saveData);
          }
        },
        onNavigate: (sceneKey) => {
          this.navigateToScene(sceneKey);
        },
      });

      if (data.tutorialReturnStep) {
        this.tutorialSystem.advanceTo(data.tutorialReturnStep);
      }
    }

    // Always activate the starter quest for new games, regardless of tutorial skip
    if (data.isNewGame && this.saveData) {
      if (!this.saveData.gameFlags) {
        this.saveData.gameFlags = {};
      }
      // Mark that the starter quest should be available
      this.saveData.gameFlags.starterQuestActivated = true;
    }

    if (__DEV__) console.log('TownProperScene initialized:', { hasSaveData: !!this.saveData, startTutorial: this.startTutorial });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    // Background - warm brown for cozy town feel
    this.cameras.main.setBackgroundColor('#4a3f2f');

    // Fade in
    SceneTransitionManager.fadeIn(this);

    // UI elements
    this.createHeader(width);
    this.createDayTimeDisplay(width);
    this.createBuildingGrid(width, height);

    // Bottom navigation bar
    createBottomNavBar(this, 'town', this.saveData);

    if (__DEV__) console.log('TownProperScene created successfully');

    // Initialize quest HUD and intro quest manager (singleton persists across scenes)
    this.questHUD = new QuestHUD(this);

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

    // Start tutorial if applicable (player lands here on new game)
    if (this.tutorialSystem && this.tutorialSystem.shouldStart()) {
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
    this.add.text(width / 2, 40, 'Idyll RPG', {
      fontFamily: 'Arial', fontSize: '32px', color: '#f4e4c1', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, 72, 'Buildings & NPCs', {
      fontFamily: 'Arial', fontSize: '16px', color: '#d4a574',
    }).setOrigin(0.5);

    // Settings button (top right)
    this.createSmallButton(width - 50, 40, '⚙️', () => {
      this.scene.launch(SCENE_KEYS.PAUSE, {
        callingScene: this.scene.key,
        saveData: this.saveData,
        onSave: () => {
          if (this.saveData) { this.saveSystem.queueSave(this.saveData); }
        },
      });
    });
  }

  /**
   * Display current day, time, and gold
   */
  private createDayTimeDisplay(width: number): void {
    this.add.text(20, 15, `Day ${this.currentDay}`, {
      fontFamily: 'Arial', fontSize: '14px', color: '#f4e4c1', fontStyle: 'bold',
    }).setOrigin(0, 0);

    const timeOfDay = this.getTimeOfDay();
    this.add.text(20, 35, timeOfDay, {
      fontFamily: 'Arial', fontSize: '12px', color: '#d4a574',
    }).setOrigin(0, 0);

    // Gold display
    this.add.text(width - 100, 15, `💰 ${this.goldAmount.toLocaleString()}`, {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffd700', fontStyle: 'bold',
    }).setOrigin(1, 0);

    // Active quests count
    const activeQuests = this.getActiveQuestCount();
    if (activeQuests > 0) {
      this.add.text(width - 100, 35, `📋 ${activeQuests} quest${activeQuests > 1 ? 's' : ''}`, {
        fontFamily: 'Arial', fontSize: '12px', color: '#93c47d',
      }).setOrigin(1, 0);
    }
  }

  /**
   * Create the 2x2 grid of building buttons
   */
  private createBuildingGrid(width: number, _height: number): void {
    const cols = 2;
    const buttonWidth = 260;
    const buttonHeight = 140;
    const paddingX = 30;
    const paddingY = 25;
    const gridWidth = cols * buttonWidth + (cols - 1) * paddingX;
    const startX = (width - gridWidth) / 2 + buttonWidth / 2;
    const startY = 180;

    this.buildingData.forEach((building, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = startX + col * (buttonWidth + paddingX);
      const y = startY + row * (buttonHeight + paddingY);

      this.createBuildingButton(x, y, buttonWidth, buttonHeight, building);
    });
  }

  /**
   * Create a single building button
   */
  private createBuildingButton(
    x: number, y: number, w: number, h: number,
    building: typeof this.buildingData[number],
  ): void {
    const npcLevel = building.npcId ? this.getNpcRelationshipLevel(building.npcId) : 0;
    const hasQuest = building.npcId ? this.locationHasActiveQuest(building.npcId) : false;

    // Button background
    const bg = this.add.graphics();
    bg.fillStyle(building.color, 0.7);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    bg.lineStyle(2, 0xf4e4c1, 0.7);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);

    // Icon (large, left side)
    this.add.text(x - w / 2 + 35, y, building.icon, { fontSize: '36px', padding: { top: 4, bottom: 4 } }).setOrigin(0.5);

    // Building name
    this.add.text(x + 10, y - 25, building.name, {
      fontFamily: 'Arial', fontSize: '20px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0, 0.5);

    // NPC name
    if (building.npcName) {
      this.add.text(x + 10, y + 0, building.npcName, {
        fontFamily: 'Arial', fontSize: '14px', color: '#c4b59d',
      }).setOrigin(0, 0.5);

      // Relationship level
      this.add.text(x + 10, y + 22, `Relationship Lv${npcLevel}`, {
        fontFamily: 'Arial', fontSize: '12px', color: '#ffd700',
      }).setOrigin(0, 0.5);
    } else {
      // Placeholder text
      this.add.text(x + 10, y + 5, 'Coming Soon', {
        fontFamily: 'Arial', fontSize: '13px', color: '#888888', fontStyle: 'italic',
      }).setOrigin(0, 0.5);
    }

    // Quest indicator
    if (hasQuest) {
      const questBadge = this.add.text(x + w / 2 - 20, y - h / 2 + 15, '❗', { fontSize: '18px' }).setOrigin(0.5);
      this.tweens.add({
        targets: questBadge,
        scale: { from: 1.0, to: 1.3 },
        duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }

    // Interactive hit zone
    const hitZone = this.add.rectangle(x, y, w, h).setInteractive({ useHandCursor: true });

    hitZone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(building.color, 1.0);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
      bg.lineStyle(3, 0xffd700, 1);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    });

    hitZone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(building.color, 0.7);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
      bg.lineStyle(2, 0xf4e4c1, 0.7);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    });

    hitZone.on('pointerup', () => {
      this.handleBuildingTap(building);
    });
  }

  /**
   * Handle tapping a building button
   */
  private handleBuildingTap(building: typeof this.buildingData[number]): void {
    switch (building.action) {
      case 'navigate':
        this.navigateToScene(building.scene);
        break;
      case 'choice':
        this.showBjornChoice(building);
        break;
      case 'placeholder':
        this.showPlaceholderMessage(building.name);
        break;
    }
  }

  /**
   * Show choice dialog for Bjorn: Talk or Craft
   */
  private showBjornChoice(building: typeof this.buildingData[number]): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setInteractive();
    const boxWidth = 320;
    const boxHeight = 180;
    const boxX = width / 2 - boxWidth / 2;
    const boxY = height / 2 - boxHeight / 2;

    const box = this.add.graphics();
    box.fillStyle(0x4a3f2f, 1);
    box.fillRoundedRect(boxX, boxY, boxWidth, boxHeight, 12);
    box.lineStyle(3, 0xf4e4c1, 1);
    box.strokeRoundedRect(boxX, boxY, boxWidth, boxHeight, 12);

    this.add.text(width / 2, boxY + 30, `⚒️ ${building.npcName}`, {
      fontFamily: 'Arial', fontSize: '22px', color: '#f4e4c1', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, boxY + 58, 'What would you like to do?', {
      fontFamily: 'Arial', fontSize: '14px', color: '#c4b59d',
    }).setOrigin(0.5);

    // Talk button
    const talkBtn = this.add.text(width / 2 - 70, boxY + 110, '💬 Talk', {
      fontFamily: 'Arial', fontSize: '16px', color: '#ffffff',
      backgroundColor: '#4169e1', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    // Craft button
    const craftBtn = this.add.text(width / 2 + 70, boxY + 110, '🔨 Craft', {
      fontFamily: 'Arial', fontSize: '16px', color: '#ffffff',
      backgroundColor: '#8b4513', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const cleanup = () => {
      overlay.destroy(); box.destroy(); talkBtn.destroy(); craftBtn.destroy();
    };

    talkBtn.on('pointerup', () => {
      cleanup();
      this.navigateToDialogue(building.npcId);
    });

    craftBtn.on('pointerup', () => {
      cleanup();
      this.launchCraftingOverlay(building.npcId, building.npcName);
    });

    overlay.on('pointerup', () => { cleanup(); });
  }

  /**
   * Launch the CraftingScene as an overlay with proper system context
   */
  private launchCraftingOverlay(npcId: string, npcName: string): void {
    const relationshipLevel = this.getNpcRelationshipLevel(npcId);

    // Map scene NPC IDs to recipe mentor NPC IDs
    const npcIdToMentorId: Record<string, string> = {
      'bjorn': 'npc_bjorn_blacksmith',
      'rosemary': 'npc_rosemary_botanist',
      'aldous': 'npc_aldous_librarian',
      'marina': 'npc_marina_fisher',
      'finn': 'npc_finn_forager',
      'celeste': 'npc_celeste_artist',
    };
    const mentorNpcId = npcIdToMentorId[npcId] || npcId;

    // Get equipped tools from save data
    const equippedTools: Record<string, string> = this.saveData?.equippedTools || {};

    this.scene.launch('CraftingScene', {
      npcId: mentorNpcId,
      npcName,
      relationshipLevel,
      craftingSystem: this.craftingSystem,
      inventoryProvider: {
        getItemCount: (itemId: string) => this.inventoryManager.getItemCount(itemId),
        removeItem: (itemId: string, qty: number) => this.inventoryManager.removeItem(itemId, qty),
        addItem: (itemId: string, qty: number) => { this.inventoryManager.addItem(itemId, qty); },
      },
      relationshipProvider: {
        getLevel: (_npcId: string) => relationshipLevel,
      },
      equippedTools,
      onToolEquipped: (location: string, toolId: string) => {
        // Persist the equipped tool to save data
        if (this.saveData) {
          if (!this.saveData.equippedTools) {
            this.saveData.equippedTools = {};
          }
          this.saveData.equippedTools[location] = toolId;
          this.saveSystem.saveImmediately(this.saveData);
        }
      },
      callingScene: this.scene.key,
    });
  }

  /**
   * Navigate to an NPC's dialogue scene
   */
  private navigateToDialogue(npcId: string): void {
    if (!npcId) return;

    if (!this.scene.get(SCENE_KEYS.DIALOGUE)) {
      this.showPlaceholderMessage('Dialogue');
      return;
    }

    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.DIALOGUE, {
        npcId,
        saveData: this.saveData,
        returnScene: SCENE_KEYS.TOWN_PROPER,
      });
    });
  }

  /**
   * Navigate to a scene with fade transition
   */
  private navigateToScene(sceneKey: string): void {
    if (!sceneKey) {
      this.showPlaceholderMessage('Unknown');
      return;
    }

    if (!this.scene.get(sceneKey)) {
      this.showPlaceholderMessage(sceneKey);
      return;
    }

    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(sceneKey, { saveData: this.saveData });
    });
  }

  /**
   * Show a placeholder message for unimplemented features
   */
  private showPlaceholderMessage(name: string): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setInteractive();
    const boxWidth = 340;
    const boxHeight = 140;
    const box = this.add.graphics();
    box.fillStyle(0x4a3f2f, 1);
    box.fillRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 10);
    box.lineStyle(3, 0xf4e4c1, 1);
    box.strokeRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 10);

    const messageText = this.add.text(width / 2, height / 2 - 15, `${name}\n\nComing soon!`, {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff',
      align: 'center', lineSpacing: 8,
    }).setOrigin(0.5);

    const okButton = this.add.text(width / 2, height / 2 + 40, 'OK', {
      fontFamily: 'Arial', fontSize: '16px', color: '#ffffff',
      backgroundColor: '#8b7355', padding: { x: 20, y: 8 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    okButton.on('pointerup', () => {
      overlay.destroy(); box.destroy(); messageText.destroy(); okButton.destroy();
    });
  }

  /**
   * Create a small icon button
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

  private getGoldFromInventory(): number {
    const inventory = InventoryManager.getInstance();
    return inventory.getItemCount('gold') || inventory.getItemCount('coins');
  }

  private getActiveQuestCount(): number {
    if (!this.saveData?.quests) return 0;
    return this.saveData.quests.filter((q: Quest) => q.status === 'active').length;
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
