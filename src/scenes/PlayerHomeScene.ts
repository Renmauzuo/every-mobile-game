import Phaser from 'phaser';
import type { SaveData, Quest } from '../types';
import { MENTOR_LEVELS, ROMANCE_LEVELS } from '../types';
import { SCENE_KEYS } from '../utils/constants';
import { SceneTransitionManager } from '../systems/SceneTransitionManager';
import { createBottomNavBar } from '../ui/BottomNavBar';

/**
 * PlayerHomeScene - Relationship overview UI (Buildings-as-UI)
 * Requirements: 27.3, 27.4
 *
 * Displays all NPCs with:
 * - Portraits with relationship level indicators
 * - Progress bars showing points toward next level
 * - Active quests per NPC
 * - Navigation to individual NPC dialogue
 *
 * This scene acts as the "Player Home" building in the Buildings-as-UI pattern,
 * giving players a clear overview of all their NPC relationships.
 */
export default class PlayerHomeScene extends Phaser.Scene {
  private saveData?: SaveData;

  // All NPCs: Mentor + Romance roster from the design doc
  private readonly npcRoster: {
    id: string;
    name: string;
    type: 'mentor' | 'romance';
    icon: string;
    location: string;
    color: number;
  }[] = [
    // Mentor NPCs
    { id: 'bjorn', name: 'Bjorn', type: 'mentor', icon: '⚒️', location: 'Mine', color: 0x8b4513 },
    { id: 'rosemary', name: 'Rosemary', type: 'mentor', icon: '🌿', location: 'Garden', color: 0x228b22 },
    { id: 'aldous', name: 'Aldous', type: 'mentor', icon: '📖', location: 'Library', color: 0x4169e1 },
    { id: 'marina', name: 'Marina', type: 'mentor', icon: '⚓', location: 'Fishing Dock', color: 0x1e90ff },
    { id: 'finn', name: 'Finn', type: 'mentor', icon: '🌲', location: 'Forest', color: 0x2f4f2f },
    { id: 'celeste', name: 'Celeste', type: 'mentor', icon: '🎨', location: 'Studio', color: 0x9370db },
    // Romance NPCs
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

  constructor() {
    super({ key: SCENE_KEYS.PLAYER_HOME });
  }

  init(data: { saveData?: SaveData }): void {
    this.saveData = data.saveData;
    this.scrollY = 0;
    this.isDragging = false;

    if (__DEV__) console.log('PlayerHomeScene initialized:', { hasSaveData: !!this.saveData });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background
    this.cameras.main.setBackgroundColor('#2c2416');

    // Fade in transition
    SceneTransitionManager.fadeIn(this);

    // Header
    this.createHeader(width);

    // Scrollable NPC list area
    this.createScrollableContent(width, height);

    // Bottom nav bar (shared navigation)
    createBottomNavBar(this, 'home', this.saveData);

    if (__DEV__) console.log('PlayerHomeScene created successfully');
  }

  /**
   * Create the scene header with title
   */
  private createHeader(width: number): void {
    // Title
    this.add.text(width / 2, 35, '🏠 My Relationships', {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, 65, 'Tap an NPC to start a conversation', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#c4b59d',
    }).setOrigin(0.5);

    // Separator
    const sep = this.add.graphics();
    sep.lineStyle(1, 0xf4e4c1, 0.3);
    sep.lineBetween(40, 85, width - 40, 85);
  }

  /**
   * Create the scrollable container with all NPC cards
   */
  private createScrollableContent(width: number, height: number): void {
    const contentStartY = 95;
    const contentAreaHeight = height - 160; // Leave room for header and bottom nav bar

    // Create container for scrollable content
    this.scrollContainer = this.add.container(0, 0);

    // Create mask for scroll area
    const maskShape = this.make.graphics({});
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(0, contentStartY, width, contentAreaHeight);
    this.scrollMask = maskShape.createGeometryMask();
    this.scrollContainer.setMask(this.scrollMask);

    // Build NPC cards
    const cardWidth = Math.min(width - 40, 600);
    const cardHeight = 100;
    const cardSpacing = 12;
    const startX = (width - cardWidth) / 2;
    let currentY = contentStartY + 10;

    // Section: Mentor NPCs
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

    // Section: Romance NPCs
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

    this.contentHeight = currentY - contentStartY + 20;

    // Setup scroll input
    this.setupScrollInput(contentStartY, contentAreaHeight);
  }

  /**
   * Create a single NPC relationship card
   * Shows: portrait icon, name, location, relationship level, progress bar, active quests
   */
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

    // Portrait icon (left side)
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

    // Relationship level badge (top right)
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

    // Progress bar (below name)
    const barX = x + 90;
    const barY = y + 55;
    const barWidth = w - 180;
    const barHeight = 12;

    // Bar background
    const barBg = this.add.graphics();
    barBg.fillStyle(0x1a1a1a, 0.8);
    barBg.fillRoundedRect(barX, barY, barWidth, barHeight, 4);
    this.scrollContainer.add(barBg);

    // Bar fill
    const progressFraction = progressInfo.progressFraction;
    if (progressFraction > 0) {
      const fillWidth = Math.max(4, barWidth * progressFraction);
      const barFill = this.add.graphics();
      const barColor = npc.type === 'romance' ? 0xff69b4 : 0x6aa84f;
      barFill.fillStyle(barColor, 0.9);
      barFill.fillRoundedRect(barX, barY, fillWidth, barHeight, 4);
      this.scrollContainer.add(barFill);
    }

    // Progress text
    const progressText = progressInfo.isMaxLevel
      ? 'MAX'
      : `${progressInfo.currentLevelPoints}/${progressInfo.pointsForNextLevel}`;
    const progressLabel = this.add.text(barX + barWidth + 8, barY + barHeight / 2, progressText, {
      fontFamily: 'Arial',
      fontSize: '10px',
      color: '#aaaaaa',
    }).setOrigin(0, 0.5);
    this.scrollContainer.add(progressLabel);

    // Active quests indicator (bottom area)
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

    // Interactive hit zone for navigation to NPC dialogue
    const hitZone = this.add.rectangle(x + w / 2, y + h / 2, w, h)
      .setInteractive({ useHandCursor: true })
      .setAlpha(0.001); // Nearly invisible hit zone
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

  /**
   * Setup touch/mouse scroll input for the NPC list
   */
  private setupScrollInput(contentStartY: number, contentAreaHeight: number): void {
    const maxScroll = Math.max(0, this.contentHeight - contentAreaHeight);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y >= contentStartY && pointer.y <= contentStartY + contentAreaHeight) {
        this.isDragging = false;
        this.lastPointerY = pointer.y;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown && pointer.y >= contentStartY - 50) {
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
      // Reset drag flag after a short delay so click events aren't blocked
      this.time.delayedCall(50, () => {
        this.isDragging = false;
      });
    });

    // Mouse wheel support for desktop
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _gameObjects: unknown[], _deltaX: number, deltaY: number) => {
      this.scrollY = Phaser.Math.Clamp(this.scrollY + deltaY * 0.5, 0, maxScroll);
      this.scrollContainer.y = -this.scrollY;
    });
  }

  /**
   * Navigate to an NPC's dialogue scene
   * Requirement 27.3: Transition directly to NPC dialogue
   */
  private navigateToNpcDialogue(npcId: string): void {
    if (__DEV__) console.log(`PlayerHomeScene: Navigating to dialogue with ${npcId}`);

    // Check if DialogueScene is registered
    if (!this.scene.get(SCENE_KEYS.DIALOGUE)) {
      this.showPlaceholderMessage(npcId);
      return;
    }

    // Transition to dialogue scene with NPC context
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.DIALOGUE, {
        npcId,
        saveData: this.saveData,
        returnScene: SCENE_KEYS.PLAYER_HOME,
      });
    });
  }

  /**
   * Show placeholder when dialogue scene is not yet implemented
   */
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
  // Data Access Helpers
  // =========================================================================

  /**
   * Get relationship level for an NPC from save data
   */
  private getNpcRelationshipLevel(npcId: string): number {
    if (!this.saveData?.npcs) return 0;
    const npc = this.saveData.npcs.find(n => n.id === npcId);
    return npc?.relationshipLevel ?? 0;
  }

  /**
   * Get relationship points for an NPC from save data
   */
  private getNpcRelationshipPoints(npcId: string): number {
    if (!this.saveData?.npcs) return 0;
    const npc = this.saveData.npcs.find(n => n.id === npcId);
    return npc?.relationshipPoints ?? 0;
  }

  /**
   * Calculate progress toward next relationship level
   */
  private getProgressInfo(_npcId: string, type: 'mentor' | 'romance'): {
    currentLevelPoints: number;
    pointsForNextLevel: number;
    progressFraction: number;
    isMaxLevel: boolean;
  } {
    const totalPoints = this.getNpcRelationshipPoints(_npcId);
    const levels = type === 'romance' ? ROMANCE_LEVELS : MENTOR_LEVELS;

    // Find current level index
    let currentLevelIndex = 0;
    for (let i = levels.length - 1; i >= 0; i--) {
      const level = levels[i];
      if (level && totalPoints >= level.totalPointsFromStart) {
        currentLevelIndex = i;
        break;
      }
    }

    // Check if at max level
    if (currentLevelIndex >= levels.length - 1) {
      return {
        currentLevelPoints: 0,
        pointsForNextLevel: 0,
        progressFraction: 1,
        isMaxLevel: true,
      };
    }

    // Calculate progress within current level
    const currentLevel = levels[currentLevelIndex]!;
    const nextLevel = levels[currentLevelIndex + 1]!;
    const currentLevelThreshold = currentLevel.totalPointsFromStart;
    const nextLevelThreshold = nextLevel.totalPointsFromStart;
    const pointsIntoLevel = totalPoints - currentLevelThreshold;
    const pointsNeeded = nextLevelThreshold - currentLevelThreshold;
    const fraction = pointsNeeded > 0 ? pointsIntoLevel / pointsNeeded : 0;

    return {
      currentLevelPoints: pointsIntoLevel,
      pointsForNextLevel: pointsNeeded,
      progressFraction: Phaser.Math.Clamp(fraction, 0, 1),
      isMaxLevel: false,
    };
  }

  /**
   * Get active quests associated with an NPC
   * Requirement 27.4: Indicate available quests with visual markers
   */
  private getActiveQuestsForNpc(npcId: string): Quest[] {
    if (!this.saveData?.quests) return [];
    return this.saveData.quests.filter(
      (q: Quest) => q.npcId === npcId && (q.status === 'available' || q.status === 'active')
    );
  }

  /**
   * Get a human-readable level tier name
   */
  private getLevelName(level: number, type: 'mentor' | 'romance'): string {
    if (type === 'mentor') {
      const mentorNames: Record<number, string> = {
        0: 'Stranger',
        1: 'Acquaintance',
        2: 'Friend',
        3: 'Good Friend',
        4: 'Close Friend',
        5: 'Trusted',
        6: 'Respected Elder',
      };
      return mentorNames[level] ?? 'Stranger';
    } else {
      const romanceNames: Record<number, string> = {
        0: 'Stranger',
        1: 'Acquaintance',
        2: 'Familiar',
        3: 'Friendly',
        4: 'Friend',
        5: 'Close Friend',
        6: 'Romantic Interest',
        7: 'Romantic Interest',
        8: 'Romantic Interest',
        9: 'Partner',
        10: 'Partner+',
      };
      return romanceNames[level] ?? 'Stranger';
    }
  }
}
