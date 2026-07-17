import Phaser from 'phaser';
import type { SaveData, Quest } from '../types';
import { MENTOR_LEVELS, ROMANCE_LEVELS } from '../types';
import { SCENE_KEYS } from '../utils/constants';
import { SceneTransitionManager } from '../systems/SceneTransitionManager';
import { createBottomNavBar } from '../ui/BottomNavBar';
import { inferCategory, RESOURCE_CATEGORIES } from '../utils/inventoryUtils';
import { registerRestartOnResize } from '../utils/responsiveResize';
import { InventoryManager } from '../managers/InventoryManager';

type HomeTab = 'relationships' | 'inventory' | 'stats' | 'equipment';

/**
 * PlayerHomeScene - Tabbed hub with Relationships, Inventory, Stats, Equipment
 * Requirements: 27.3, 27.4
 */
export default class PlayerHomeScene extends Phaser.Scene {
  private saveData?: SaveData;
  private activeTab: HomeTab = 'relationships';

  // NPC roster
  private readonly npcRoster: {
    id: string;
    name: string;
    type: 'mentor' | 'romance';
    icon: string;
    location: string;
    color: number;
  }[] = [
    { id: 'bjorn', name: 'Bjorn', type: 'mentor', icon: '⚒️', location: 'Mine', color: 0x8b4513 },
    { id: 'rosemary', name: 'Rosemary', type: 'mentor', icon: '🌿', location: 'Garden', color: 0x228b22 },
    { id: 'aldous', name: 'Aldous', type: 'mentor', icon: '📖', location: 'Library', color: 0x4169e1 },
    { id: 'marina', name: 'Marina', type: 'mentor', icon: '⚓', location: 'Fishing Dock', color: 0x1e90ff },
    { id: 'finn', name: 'Finn', type: 'mentor', icon: '🌲', location: 'Forest', color: 0x2f4f2f },
    { id: 'celeste', name: 'Celeste', type: 'mentor', icon: '🎨', location: 'Studio', color: 0x9370db },
    { id: 'alex', name: 'Alex', type: 'romance', icon: '🏺', location: 'Dig Sites', color: 0xd4a574 },
    { id: 'casey', name: 'Casey', type: 'romance', icon: '✍️', location: 'Library/Studio', color: 0x6d9eeb },
    { id: 'river', name: 'River', type: 'romance', icon: '📷', location: 'Garden/Forest', color: 0x6aa84f },
    { id: 'morgan', name: 'Morgan', type: 'romance', icon: '💼', location: 'Town/Mine', color: 0xf1c232 },
  ];

  // Scroll state
  private scrollContainer!: Phaser.GameObjects.Container;
  private scrollMask!: Phaser.Display.Masks.GeometryMask;
  private contentHeight: number = 0;
  private scrollY: number = 0;
  private isDragging: boolean = false;
  private lastPointerY: number = 0;
  private contentStartY: number = 90;
  private contentAreaHeight: number = 0;

  // Tab bar elements
  private tabButtons: Phaser.GameObjects.Text[] = [];

  constructor() {
    super({ key: SCENE_KEYS.PLAYER_HOME });
  }

  init(data: { saveData?: SaveData }): void {
    this.saveData = data.saveData;
    this.activeTab = 'relationships';
    this.scrollY = 0;
    this.isDragging = false;
    this.tabButtons = [];

    if (__DEV__) console.log('PlayerHomeScene initialized:', { hasSaveData: !!this.saveData });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    this.cameras.main.setBackgroundColor('#2c2416');
    SceneTransitionManager.fadeIn(this);

    // Header
    this.add.text(width / 2, 20, '🏠 Home', {
      fontFamily: 'Arial',
      fontSize: '26px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Tab bar
    this.createTabBar(width);

    // Content area
    this.contentStartY = 90;
    this.contentAreaHeight = height - 150; // room for header, tabs, bottom nav

    this.scrollContainer = this.add.container(0, 0);
    const maskShape = this.make.graphics({});
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(0, this.contentStartY, width, this.contentAreaHeight);
    this.scrollMask = maskShape.createGeometryMask();
    this.scrollContainer.setMask(this.scrollMask);

    this.renderActiveTab();
    this.setupScrollInput();

    // Bottom nav bar
    createBottomNavBar(this, 'home', this.saveData);

    if (__DEV__) console.log('PlayerHomeScene created successfully');
  }

  // =========================================================================
  // Tab Bar
  // =========================================================================

  private createTabBar(width: number): void {
    const tabs: { key: HomeTab; label: string }[] = [
      { key: 'relationships', label: '📋' },
      { key: 'inventory', label: '🎒' },
      { key: 'stats', label: '📊' },
      { key: 'equipment', label: '⚔️' },
    ];

    const tabWidth = width / tabs.length;

    tabs.forEach((tab, index) => {
      const x = tabWidth * index + tabWidth / 2;
      const isActive = this.activeTab === tab.key;

      const tabText = this.add.text(x, 55, tab.label + ' ' + this.getTabLabel(tab.key), {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: isActive ? '#ffd700' : '#888888',
        fontStyle: isActive ? 'bold' : 'normal',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      tabText.on('pointerup', () => {
        if (this.activeTab !== tab.key) {
          this.activeTab = tab.key;
          this.scrollY = 0;
          this.scrollContainer.y = 0;
          this.updateTabStyles();
          this.renderActiveTab();
        }
      });

      this.tabButtons.push(tabText);
    });

    // Underline under tab bar
    const sep = this.add.graphics();
    sep.lineStyle(1, 0xf4e4c1, 0.3);
    sep.lineBetween(20, 75, width - 20, 75);
  }

  private getTabLabel(key: HomeTab): string {
    switch (key) {
      case 'relationships': return 'Relations';
      case 'inventory': return 'Inventory';
      case 'stats': return 'Stats';
      case 'equipment': return 'Equip';
    }
  }

  private updateTabStyles(): void {
    const tabs: HomeTab[] = ['relationships', 'inventory', 'stats', 'equipment'];
    this.tabButtons.forEach((btn, index) => {
      const isActive = this.activeTab === tabs[index];
      btn.setColor(isActive ? '#ffd700' : '#888888');
      btn.setFontStyle(isActive ? 'bold' : 'normal');
    });
  }

  private renderActiveTab(): void {
    this.scrollContainer.removeAll(true);
    this.contentHeight = 0;

    switch (this.activeTab) {
      case 'relationships':
        this.renderRelationshipsTab();
        break;
      case 'inventory':
        this.renderInventoryTab();
        break;
      case 'stats':
        this.renderStatsTab();
        break;
      case 'equipment':
        this.renderEquipmentTab();
        break;
    }

    // Re-setup scroll limits
    this.setupScrollInput();
  }

  // =========================================================================
  // Relationships Tab
  // =========================================================================

  private renderRelationshipsTab(): void {
    const width = this.cameras.main.width;
    const cardWidth = Math.min(width - 40, 600);
    const cardHeight = 100;
    const cardSpacing = 12;
    const startX = (width - cardWidth) / 2;
    let currentY = this.contentStartY + 10;

    // Mentor NPCs section
    const mentorLabel = this.add.text(startX, currentY, 'Mentor NPCs', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#ffd700',
      fontStyle: 'bold',
    });
    this.scrollContainer.add(mentorLabel);
    currentY += 30;

    const mentorNpcs = this.npcRoster.filter(n => n.type === 'mentor');
    for (const npc of mentorNpcs) {
      this.createNpcCard(startX, currentY, cardWidth, cardHeight, npc);
      currentY += cardHeight + cardSpacing;
    }

    // Romance NPCs section
    currentY += 10;
    const romanceLabel = this.add.text(startX, currentY, 'Romance NPCs', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#ff69b4',
      fontStyle: 'bold',
    });
    this.scrollContainer.add(romanceLabel);
    currentY += 30;

    const romanceNpcs = this.npcRoster.filter(n => n.type === 'romance');
    for (const npc of romanceNpcs) {
      this.createNpcCard(startX, currentY, cardWidth, cardHeight, npc);
      currentY += cardHeight + cardSpacing;
    }

    this.contentHeight = currentY - this.contentStartY + 20;
  }

  // =========================================================================
  // Inventory Tab
  // =========================================================================

  private renderInventoryTab(): void {
    const width = this.cameras.main.width;
    let currentY = this.contentStartY + 10;
    const startX = 20;

    const inventory = InventoryManager.getInstance();
    const allItems = inventory.getAll();
    if (allItems.size === 0) {
      const empty = this.add.text(width / 2, currentY + 60, 'Your inventory is empty.\nGather resources from locations!', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#c4b59d',
        align: 'center',
      }).setOrigin(0.5);
      this.scrollContainer.add(empty);
      this.contentHeight = 150;
      return;
    }

    // Group items by category
    const grouped = new Map<string, { id: string; name: string; qty: number }[]>();
    for (const [id, qty] of allItems) {
      const category = inferCategory(id);
      if (!grouped.has(category)) {
        grouped.set(category, []);
      }
      const name = this.formatItemName(id);
      grouped.get(category)!.push({ id, name, qty });
    }

    // Render each category that has items
    for (const cat of RESOURCE_CATEGORIES) {
      const catItems = grouped.get(cat.key);
      if (!catItems || catItems.length === 0) continue;

      // Category header
      const header = this.add.text(startX, currentY, `${cat.icon} ${cat.label}`, {
        fontFamily: 'Arial',
        fontSize: '15px',
        color: '#d4a574',
        fontStyle: 'bold',
      });
      this.scrollContainer.add(header);
      currentY += 24;

      // Items in category — quantity on left, name to the right
      for (const item of catItems) {
        if (item.qty <= 0) continue;
        const qtyText = this.add.text(startX + 10, currentY, `${item.qty}`, {
          fontFamily: 'Arial',
          fontSize: '13px',
          color: '#ffd700',
          fontStyle: 'bold',
        });
        this.scrollContainer.add(qtyText);

        const itemText = this.add.text(startX + 50, currentY, `${item.name}`, {
          fontFamily: 'Arial',
          fontSize: '13px',
          color: '#f4e4c1',
        });
        this.scrollContainer.add(itemText);
        currentY += 22;
      }

      currentY += 12;
    }

    this.contentHeight = currentY - this.contentStartY + 20;
  }

  // =========================================================================
  // Stats Tab
  // =========================================================================

  private renderStatsTab(): void {
    const width = this.cameras.main.width;
    let currentY = this.contentStartY + 15;
    const startX = 30;

    const stats = this.saveData?.stats;
    const equippedTools = this.saveData?.equippedTools ?? {};

    // Calculate total bonuses from all equipped tools
    const toolBonuses = this.calculateToolBonuses(equippedTools);

    const statDefs: { key: string; name: string; icon: string; desc: string }[] = [
      { key: 'strength', name: 'Strength', icon: '💪', desc: 'Physical: moves, time, resource yields' },
      { key: 'intelligence', name: 'Intelligence', icon: '🧠', desc: 'Mental: puzzles, detection, deduction' },
      { key: 'speed', name: 'Speed', icon: '⚡', desc: 'Timing, precision, reaction-based challenges' },
      { key: 'luck', name: 'Luck', icon: '🍀', desc: 'Rare drops, lucky events, random bonuses' },
      { key: 'charisma', name: 'Charisma', icon: '✨', desc: 'Social: NPC relationships, gift effectiveness' },
    ];

    for (const stat of statDefs) {
      const baseValue = stats?.[stat.key as keyof typeof stats] ?? 10;
      const bonus = toolBonuses[stat.key] ?? 0;
      const totalValue = baseValue + bonus;

      // Value on the left (total including tool bonuses)
      const valueText = this.add.text(startX, currentY, `${totalValue}`, {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#ffd700',
        fontStyle: 'bold',
      });
      this.scrollContainer.add(valueText);

      // Stat name with icon
      const nameText = this.add.text(startX + 50, currentY, `${stat.icon} ${stat.name}`, {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#f4e4c1',
        fontStyle: 'bold',
      });
      this.scrollContainer.add(nameText);
      currentY += 24;

      // Description
      const descText = this.add.text(startX + 50, currentY, stat.desc, {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#8a7a6a',
      });
      this.scrollContainer.add(descText);
      currentY += 30;
    }

    this.contentHeight = currentY - this.contentStartY + 20;
  }

  // =========================================================================
  // Equipment Tab
  // =========================================================================

  private renderEquipmentTab(): void {
    const width = this.cameras.main.width;
    let currentY = this.contentStartY + 15;
    const startX = 20;

    const slots: { location: string; locationId: string; icon: string }[] = [
      { location: 'Mine', locationId: 'mine', icon: '⛏️' },
      { location: 'Garden', locationId: 'garden', icon: '🌱' },
      { location: 'Fishing Dock', locationId: 'fishing_dock', icon: '🎣' },
      { location: 'Library', locationId: 'library', icon: '📚' },
      { location: 'Forest', locationId: 'forest', icon: '🌲' },
      { location: 'Studio', locationId: 'studio', icon: '🎨' },
    ];

    const equippedTools = this.saveData?.equippedTools ?? {};

    for (const slot of slots) {
      const toolId = equippedTools[slot.locationId] ?? null;
      const toolName = toolId ? this.formatToolName(toolId) : 'None';
      const toolColor = toolId ? '#f4e4c1' : '#666666';

      // Slot background
      const slotBg = this.add.graphics();
      slotBg.fillStyle(0x3a3020, 0.85);
      slotBg.fillRoundedRect(startX, currentY, width - 40, 50, 8);
      slotBg.lineStyle(1, toolId ? 0x6aa84f : 0x555555, 0.5);
      slotBg.strokeRoundedRect(startX, currentY, width - 40, 50, 8);
      this.scrollContainer.add(slotBg);

      // Icon
      const icon = this.add.text(startX + 20, currentY + 25, slot.icon, {
        fontSize: '22px',
      }).setOrigin(0.5);
      this.scrollContainer.add(icon);

      // Location name
      const locText = this.add.text(startX + 50, currentY + 10, slot.location, {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#d4a574',
        fontStyle: 'bold',
      });
      this.scrollContainer.add(locText);

      // Tool name
      const toolText = this.add.text(startX + 50, currentY + 30, toolName, {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: toolColor,
      });
      this.scrollContainer.add(toolText);

      currentY += 62;
    }

    this.contentHeight = currentY - this.contentStartY + 20;
  }

  // =========================================================================
  // NPC Card (for Relationships tab)
  // =========================================================================

  private createNpcCard(
    x: number,
    y: number,
    w: number,
    h: number,
    npc: typeof this.npcRoster[number]
  ): void {
    const relationshipLevel = this.getNpcRelationshipLevel(npc.id);
    const progressInfo = this.getProgressInfo(npc.id, npc.type);
    const activeQuests = this.getActiveQuestsForNpc(npc.id);
    const levelName = this.getLevelName(relationshipLevel, npc.type);

    // Card background
    const bg = this.add.graphics();
    bg.fillStyle(0x3a3020, 0.85);
    bg.fillRoundedRect(x, y, w, h, 8);
    bg.lineStyle(1.5, npc.color, 0.6);
    bg.strokeRoundedRect(x, y, w, h, 8);
    this.scrollContainer.add(bg);

    // Portrait icon
    const portraitBg = this.add.graphics();
    portraitBg.fillStyle(npc.color, 0.4);
    portraitBg.fillCircle(x + 45, y + h / 2, 30);
    this.scrollContainer.add(portraitBg);

    const portrait = this.add.text(x + 45, y + h / 2, npc.icon, {
      fontSize: '28px',
    }).setOrigin(0.5);
    this.scrollContainer.add(portrait);

    // Name and location
    const nameText = this.add.text(x + 90, y + 14, npc.name, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    });
    this.scrollContainer.add(nameText);

    const locationText = this.add.text(x + 90, y + 36, npc.location, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#8a7a6a',
    });
    this.scrollContainer.add(locationText);

    // Level badge
    const levelBadgeX = x + w - 60;
    const levelBadge = this.add.text(levelBadgeX, y + 10, `Lv ${relationshipLevel}`, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.scrollContainer.add(levelBadge);

    const tierName = this.add.text(levelBadgeX, y + 28, levelName, {
      fontFamily: 'Arial',
      fontSize: '10px',
      color: '#c4b59d',
    }).setOrigin(0.5, 0);
    this.scrollContainer.add(tierName);

    // Progress bar
    const barX = x + 90;
    const barY = y + 55;
    const barWidth = w - 180;
    const barHeight = 12;

    const barBg = this.add.graphics();
    barBg.fillStyle(0x1a1a1a, 0.8);
    barBg.fillRoundedRect(barX, barY, barWidth, barHeight, 4);
    this.scrollContainer.add(barBg);

    const progressFraction = progressInfo.progressFraction;
    if (progressFraction > 0) {
      const fillWidth = Math.max(4, barWidth * progressFraction);
      const barFill = this.add.graphics();
      const barColor = npc.type === 'romance' ? 0xff69b4 : 0x6aa84f;
      barFill.fillStyle(barColor, 0.9);
      barFill.fillRoundedRect(barX, barY, fillWidth, barHeight, 4);
      this.scrollContainer.add(barFill);
    }

    const progressText = progressInfo.isMaxLevel
      ? 'MAX'
      : `${progressInfo.currentLevelPoints}/${progressInfo.pointsForNextLevel}`;
    const progressLabel = this.add.text(barX + barWidth + 8, barY + barHeight / 2, progressText, {
      fontFamily: 'Arial',
      fontSize: '10px',
      color: '#aaaaaa',
    }).setOrigin(0, 0.5);
    this.scrollContainer.add(progressLabel);

    // Active quests indicator
    if (activeQuests.length > 0) {
      const questText = this.add.text(x + 90, y + h - 22, `📋 ${activeQuests.length} active quest${activeQuests.length > 1 ? 's' : ''}`, {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#93c47d',
      });
      this.scrollContainer.add(questText);
    } else {
      const noQuestText = this.add.text(x + 90, y + h - 22, 'No active quests', {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#666666',
      });
      this.scrollContainer.add(noQuestText);
    }

    // Interactive hit zone for NPC dialogue navigation
    const hitZone = this.add.rectangle(x + w / 2, y + h / 2, w, h)
      .setInteractive({ useHandCursor: true })
      .setAlpha(0.001);
    this.scrollContainer.add(hitZone);

    hitZone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x4a4030, 0.95);
      bg.fillRoundedRect(x, y, w, h, 8);
      bg.lineStyle(2, 0xffd700, 0.8);
      bg.strokeRoundedRect(x, y, w, h, 8);
    });

    hitZone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(0x3a3020, 0.85);
      bg.fillRoundedRect(x, y, w, h, 8);
      bg.lineStyle(1.5, npc.color, 0.6);
      bg.strokeRoundedRect(x, y, w, h, 8);
    });

    hitZone.on('pointerup', () => {
      if (!this.isDragging) {
        this.navigateToNpcDialogue(npc.id);
      }
    });
  }

  // =========================================================================
  // Scroll Input
  // =========================================================================

  private setupScrollInput(): void {
    const maxScroll = Math.max(0, this.contentHeight - this.contentAreaHeight);

    // Remove existing listeners to avoid stacking
    this.input.off('pointerdown');
    this.input.off('pointermove');
    this.input.off('pointerup');
    this.input.off('wheel');

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y >= this.contentStartY && pointer.y <= this.contentStartY + this.contentAreaHeight) {
        this.isDragging = false;
        this.lastPointerY = pointer.y;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown && pointer.y >= this.contentStartY - 50) {
        const deltaY = this.lastPointerY - pointer.y;
        if (Math.abs(deltaY) > 5) {
          this.isDragging = true;
        }
        this.scrollY = Phaser.Math.Clamp(this.scrollY + deltaY, 0, maxScroll);
        this.scrollContainer.y = -this.scrollY;
        this.lastPointerY = pointer.y;
      }
    });

    this.input.on('pointerup', () => {
      this.time.delayedCall(50, () => {
        this.isDragging = false;
      });
    });

    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _gameObjects: unknown[], _deltaX: number, deltaY: number) => {
      this.scrollY = Phaser.Math.Clamp(this.scrollY + deltaY * 0.5, 0, maxScroll);
      this.scrollContainer.y = -this.scrollY;
    });
  }

  // =========================================================================
  // Navigation
  // =========================================================================

  private navigateToNpcDialogue(npcId: string): void {
    if (__DEV__) console.log(`PlayerHomeScene: Navigating to dialogue with ${npcId}`);

    if (!this.scene.get(SCENE_KEYS.DIALOGUE)) {
      this.showPlaceholderMessage(npcId);
      return;
    }

    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.DIALOGUE, {
        npcId,
        saveData: this.saveData,
        returnScene: SCENE_KEYS.PLAYER_HOME,
      });
    });
  }

  private showPlaceholderMessage(npcId: string): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const npc = this.npcRoster.find(n => n.id === npcId);
    const npcName = npc?.name ?? npcId;

    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setInteractive();
    const boxWidth = 340;
    const boxHeight = 140;
    const box = this.add.graphics();
    box.fillStyle(0x3a3020, 1);
    box.fillRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 10);
    box.lineStyle(3, 0xf4e4c1, 1);
    box.strokeRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 10);

    const messageText = this.add.text(width / 2, height / 2 - 20, `${npc?.icon ?? '💬'} ${npcName}\n\nDialogue coming soon!`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      align: 'center',
      lineSpacing: 8,
    }).setOrigin(0.5);

    const okButton = this.add.text(width / 2, height / 2 + 40, 'OK', {
      fontFamily: 'Arial',
      fontSize: '16px',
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
  // Data Helpers
  // =========================================================================

  private getNpcRelationshipLevel(npcId: string): number {
    if (!this.saveData?.npcs) return 0;
    const npc = this.saveData.npcs.find(n => n.id === npcId);
    return npc?.relationshipLevel ?? 0;
  }

  private getNpcRelationshipPoints(npcId: string): number {
    if (!this.saveData?.npcs) return 0;
    const npc = this.saveData.npcs.find(n => n.id === npcId);
    return npc?.relationshipPoints ?? 0;
  }

  private getProgressInfo(_npcId: string, type: 'mentor' | 'romance'): {
    currentLevelPoints: number;
    pointsForNextLevel: number;
    progressFraction: number;
    isMaxLevel: boolean;
  } {
    const totalPoints = this.getNpcRelationshipPoints(_npcId);
    const levels = type === 'romance' ? ROMANCE_LEVELS : MENTOR_LEVELS;

    let currentLevelIndex = 0;
    for (let i = levels.length - 1; i >= 0; i--) {
      const level = levels[i];
      if (level && totalPoints >= level.totalPointsFromStart) {
        currentLevelIndex = i;
        break;
      }
    }

    if (currentLevelIndex >= levels.length - 1) {
      return { currentLevelPoints: 0, pointsForNextLevel: 0, progressFraction: 1, isMaxLevel: true };
    }

    const currentLevel = levels[currentLevelIndex]!;
    const nextLevel = levels[currentLevelIndex + 1]!;
    const pointsIntoLevel = totalPoints - currentLevel.totalPointsFromStart;
    const pointsNeeded = nextLevel.totalPointsFromStart - currentLevel.totalPointsFromStart;
    const fraction = pointsNeeded > 0 ? pointsIntoLevel / pointsNeeded : 0;

    return {
      currentLevelPoints: pointsIntoLevel,
      pointsForNextLevel: pointsNeeded,
      progressFraction: Phaser.Math.Clamp(fraction, 0, 1),
      isMaxLevel: false,
    };
  }

  private getActiveQuestsForNpc(npcId: string): Quest[] {
    if (!this.saveData?.quests) return [];
    return this.saveData.quests.filter(
      (q: Quest) => q.npcId === npcId && (q.status === 'available' || q.status === 'active')
    );
  }

  private getLevelName(level: number, type: 'mentor' | 'romance'): string {
    if (type === 'mentor') {
      const names: Record<number, string> = {
        0: 'Stranger', 1: 'Acquaintance', 2: 'Friend',
        3: 'Good Friend', 4: 'Close Friend', 5: 'Trusted', 6: 'Respected Elder',
      };
      return names[level] ?? 'Stranger';
    } else {
      const names: Record<number, string> = {
        0: 'Stranger', 1: 'Acquaintance', 2: 'Familiar', 3: 'Friendly',
        4: 'Friend', 5: 'Close Friend', 6: 'Romantic Interest',
        7: 'Romantic Interest', 8: 'Romantic Interest', 9: 'Partner', 10: 'Partner+',
      };
      return names[level] ?? 'Stranger';
    }
  }

  // =========================================================================
  // Tool Bonus Calculation
  // =========================================================================

  /**
   * Calculate total stat bonuses from all equipped tools.
   * Each tool gives: main stat bonus + minor bonus to all stats.
   * Tier bonuses: copper (+5 main, +1 all), iron (+10, +2), silver (+15, +3), gold (+20, +4)
   */
  private calculateToolBonuses(equippedTools: Record<string, string>): Record<string, number> {
    const bonuses: Record<string, number> = {
      strength: 0, intelligence: 0, speed: 0, luck: 0, charisma: 0,
    };

    // Tool type → primary stat
    const toolPrimaryStat: Record<string, string> = {
      pickaxe: 'strength',
      hoe: 'strength',
      fishing_rod: 'speed',
      reading_glass: 'intelligence',
      foraging_basket: 'luck',
      brush_set: 'charisma',
    };

    for (const toolId of Object.values(equippedTools)) {
      if (!toolId) continue;

      // Determine tier
      let mainBonus = 0;
      let minorBonus = 0;
      if (toolId.includes('gold')) { mainBonus = 20; minorBonus = 4; }
      else if (toolId.includes('silver')) { mainBonus = 15; minorBonus = 3; }
      else if (toolId.includes('iron')) { mainBonus = 10; minorBonus = 2; }
      else if (toolId.includes('copper')) { mainBonus = 5; minorBonus = 1; }

      // Find primary stat for this tool type
      let primaryStat: string | null = null;
      for (const [type, stat] of Object.entries(toolPrimaryStat)) {
        if (toolId.includes(type)) {
          primaryStat = stat;
          break;
        }
      }

      // Apply minor bonus to all stats
      for (const stat of Object.keys(bonuses)) {
        bonuses[stat] += minorBonus;
      }

      // Apply extra main bonus on top (main total = minorBonus + mainBonus - minorBonus = mainBonus)
      if (primaryStat && bonuses[primaryStat] !== undefined) {
        bonuses[primaryStat] += (mainBonus - minorBonus);
      }
    }

    return bonuses;
  }

  // =========================================================================
  // Formatting Helpers
  // =========================================================================

  private formatItemName(itemId: string): string {
    return itemId
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  private formatToolName(toolId: string): string {
    // "tool_copper_pickaxe" → "Copper Pickaxe"
    return toolId
      .replace(/^tool_/, '')
      .replace(/_/g, ' ')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }
}
