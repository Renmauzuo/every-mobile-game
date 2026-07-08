/**
 * StatsScene - Overlay scene displaying player stats, effects, and equipped tools
 *
 * Requirements covered:
 * - 12.1: Display all 5 Player_Stats (strength, intelligence, speed, luck, charisma)
 * - 12.2: Show how Player_Stats affect Mini_Game performance
 *
 * This scene is launched as an overlay on top of another scene.
 * It shows current stat values, explains what each stat does,
 * displays active consumable effects with remaining duration,
 * and shows equipped tools per location.
 *
 * Architecture: Game Scenes Layer (UI Overlay)
 */

import Phaser from 'phaser';
import { StatSystem, ToolLocationId } from '../systems/StatSystem';
import { PlayerStats } from '../types';
import { COLORS, SCENE_KEYS } from '../utils/constants';
import { registerRestartOnResize } from '../utils/responsiveResize';

/**
 * Data passed to StatsScene via scene.launch() or scene.start()
 */
export interface StatsSceneData {
  /** Reference to the StatSystem instance */
  statSystem: StatSystem;
  /** Optional: the scene key that launched this overlay, for return navigation */
  callingScene?: string;
}

/**
 * Description of what each stat does in the game
 */
const STAT_DESCRIPTIONS: Record<keyof PlayerStats, string> = {
  strength: 'Increases resource yield and physical mini-game scores',
  intelligence: 'Improves puzzle detection, word hints, and pattern clarity',
  speed: 'Widens timing windows and improves precision',
  luck: 'Boosts rare drop rates across all locations',
  charisma: 'Enhances gift effectiveness and NPC interactions',
};

/**
 * Display names for each stat
 */
const STAT_DISPLAY_NAMES: Record<keyof PlayerStats, string> = {
  strength: 'Strength',
  intelligence: 'Intelligence',
  speed: 'Speed',
  luck: 'Luck',
  charisma: 'Charisma',
};

/**
 * Color for each stat in the UI
 */
const STAT_COLORS: Record<keyof PlayerStats, number> = {
  strength: COLORS.STRENGTH,
  intelligence: COLORS.INTELLIGENCE,
  speed: COLORS.SPEED,
  luck: COLORS.LUCK,
  charisma: COLORS.CHARISMA,
};

/**
 * Display names for tool locations
 */
const LOCATION_DISPLAY_NAMES: Record<ToolLocationId, string> = {
  mine: 'Mine',
  garden: 'Garden',
  fishing_dock: 'Fishing Dock',
  library: 'Library',
  forest: 'Forest',
  studio: 'Studio',
};

/**
 * StatsScene displays the player's current stats, active consumable effects,
 * and equipped tools in a scrollable overlay panel.
 */
export default class StatsScene extends Phaser.Scene {
  private statSystem!: StatSystem;
  private _callingScene?: string;

  // UI elements
  private overlay!: Phaser.GameObjects.Rectangle;
  private panelContainer!: Phaser.GameObjects.Container;
  private scrollContainer!: Phaser.GameObjects.Container;
  private scrollMask!: Phaser.GameObjects.Graphics;
  private scrollY: number = 0;
  private maxScrollY: number = 0;
  private contentHeight: number = 0;

  constructor() {
    super({ key: SCENE_KEYS.STATS });
  }

  init(data: StatsSceneData): void {
    this.statSystem = data.statSystem;
    this._callingScene = data.callingScene;
    this.scrollY = 0;
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    // Semi-transparent overlay background
    this.overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7);
    this.overlay.setOrigin(0);
    this.overlay.setInteractive();
    this.overlay.on('pointerdown', () => this.closeScene());

    // Main panel dimensions
    const panelWidth = Math.min(680, width - 60);
    const panelHeight = Math.min(520, height - 60);
    const panelX = (width - panelWidth) / 2;
    const panelY = (height - panelHeight) / 2;

    this.panelContainer = this.add.container(panelX, panelY);

    // Panel background
    const panelBg = this.add.graphics();
    panelBg.fillStyle(COLORS.BACKGROUND, 1);
    panelBg.fillRoundedRect(0, 0, panelWidth, panelHeight, 12);
    panelBg.lineStyle(3, COLORS.ACCENT, 1);
    panelBg.strokeRoundedRect(0, 0, panelWidth, panelHeight, 12);
    this.panelContainer.add(panelBg);

    // Block clicks from passing through the panel
    const panelHitArea = this.add.rectangle(panelWidth / 2, panelHeight / 2, panelWidth, panelHeight, 0x000000, 0);
    panelHitArea.setInteractive();
    this.panelContainer.add(panelHitArea);

    // Header
    this.createHeader(panelWidth);

    // Close button
    this.createCloseButton(panelWidth);

    // Scrollable content area
    const contentY = 60;
    const contentAreaHeight = panelHeight - 80;

    // Create scroll container
    this.scrollContainer = this.add.container(20, contentY);
    this.panelContainer.add(this.scrollContainer);

    // Create mask for scrollable area
    this.scrollMask = this.add.graphics();
    this.scrollMask.fillStyle(0xffffff);
    this.scrollMask.fillRect(panelX + 10, panelY + contentY, panelWidth - 20, contentAreaHeight);
    const mask = this.scrollMask.createGeometryMask();
    this.scrollContainer.setMask(mask);

    // Build content
    const contentWidth = panelWidth - 40;
    this.contentHeight = this.buildContent(contentWidth);

    // Calculate scroll limits
    this.maxScrollY = Math.max(0, this.contentHeight - contentAreaHeight);

    // Enable scroll input
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _gameObjects: Phaser.GameObjects.GameObject[], _deltaX: number, deltaY: number) => {
      this.scroll(deltaY > 0 ? 30 : -30);
    });

    // Touch drag scrolling
    let dragStartY = 0;
    let isDragging = false;
    panelHitArea.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      isDragging = true;
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (isDragging) {
        const deltaY = dragStartY - pointer.y;
        if (Math.abs(deltaY) > 5) {
          this.scroll(deltaY);
          dragStartY = pointer.y;
        }
      }
    });
    this.input.on('pointerup', () => {
      isDragging = false;
    });

    // ESC to close
    this.input.keyboard?.on('keydown-ESC', () => {
      this.closeScene();
    });
  }

  /**
   * Build the full content of the stats panel.
   * Returns total content height for scroll calculation.
   */
  private buildContent(contentWidth: number): number {
    let y = 0;

    // -- Player Stats Section --
    y = this.createStatsSection(contentWidth, y);

    // -- Active Effects Section --
    y = this.createEffectsSection(contentWidth, y);

    // -- Equipped Tools Section --
    y = this.createToolsSection(contentWidth, y);

    return y;
  }

  /**
   * Create the player stats section showing all 5 stats with values and descriptions
   */
  private createStatsSection(contentWidth: number, startY: number): number {
    let y = startY;

    // Section header
    const sectionTitle = this.add.text(0, y, 'Player Stats', {
      fontFamily: 'Georgia, serif',
      fontSize: '18px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    });
    this.scrollContainer.add(sectionTitle);
    y += 30;

    const stats = this.statSystem.getStats();
    const baseStats = this.statSystem.getBaseStats();
    const statKeys: (keyof PlayerStats)[] = ['strength', 'intelligence', 'speed', 'luck', 'charisma'];

    for (const stat of statKeys) {
      y = this.createStatRow(stat, stats[stat], baseStats[stat], contentWidth, y);
    }

    y += 10;
    return y;
  }

  /**
   * Create a single stat row with name, value bar, and description
   */
  private createStatRow(stat: keyof PlayerStats, currentValue: number, baseValue: number, contentWidth: number, y: number): number {
    const color = STAT_COLORS[stat];
    const colorStr = '#' + color.toString(16).padStart(6, '0');
    const boostAmount = currentValue - baseValue;

    // Stat name
    const nameText = this.add.text(0, y, STAT_DISPLAY_NAMES[stat], {
      fontFamily: 'Arial',
      fontSize: '15px',
      color: colorStr,
      fontStyle: 'bold',
    });
    this.scrollContainer.add(nameText);

    // Value text (with boost indicator)
    let valueStr = `${currentValue}/100`;
    if (boostAmount > 0) {
      valueStr = `${baseValue} + ${boostAmount} = ${currentValue}/100`;
    }
    const valueText = this.add.text(contentWidth, y, valueStr, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#f4e4c1',
    }).setOrigin(1, 0);
    this.scrollContainer.add(valueText);

    y += 20;

    // Progress bar background
    const barWidth = contentWidth;
    const barHeight = 8;
    const barBg = this.add.graphics();
    barBg.fillStyle(COLORS.SECONDARY, 1);
    barBg.fillRoundedRect(0, y, barWidth, barHeight, 4);
    this.scrollContainer.add(barBg);

    // Progress bar fill
    const fillWidth = (currentValue / 100) * barWidth;
    if (fillWidth > 0) {
      const barFill = this.add.graphics();
      barFill.fillStyle(color, 1);
      barFill.fillRoundedRect(0, y, fillWidth, barHeight, 4);
      this.scrollContainer.add(barFill);
    }

    // Base value marker if boosted
    if (boostAmount > 0) {
      const baseMarkerX = (baseValue / 100) * barWidth;
      const marker = this.add.graphics();
      marker.fillStyle(0xffffff, 0.8);
      marker.fillRect(baseMarkerX - 1, y - 1, 2, barHeight + 2);
      this.scrollContainer.add(marker);
    }

    y += 14;

    // Description text
    const descText = this.add.text(0, y, STAT_DESCRIPTIONS[stat], {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#c4b59d',
      wordWrap: { width: contentWidth },
    });
    this.scrollContainer.add(descText);
    y += descText.height + 12;

    return y;
  }

  /**
   * Create the active consumable effects section
   */
  private createEffectsSection(contentWidth: number, startY: number): number {
    let y = startY;

    // Section divider
    const divider = this.add.graphics();
    divider.lineStyle(1, COLORS.SECONDARY, 0.6);
    divider.lineBetween(0, y, contentWidth, y);
    this.scrollContainer.add(divider);
    y += 15;

    // Section header
    const sectionTitle = this.add.text(0, y, 'Active Effects', {
      fontFamily: 'Georgia, serif',
      fontSize: '18px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    });
    this.scrollContainer.add(sectionTitle);
    y += 30;

    const activeBoosts = this.statSystem.getActiveBoosts();

    if (activeBoosts.length === 0) {
      const noEffects = this.add.text(0, y, 'No active consumable effects', {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: '#7d6f5d',
        fontStyle: 'italic',
      });
      this.scrollContainer.add(noEffects);
      y += 25;
    } else {
      for (const boost of activeBoosts) {
        const color = STAT_COLORS[boost.stat];
        const colorStr = '#' + color.toString(16).padStart(6, '0');

        const effectText = this.add.text(0, y, `+${boost.amount} ${STAT_DISPLAY_NAMES[boost.stat]}`, {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: colorStr,
          fontStyle: 'bold',
        });
        this.scrollContainer.add(effectText);

        const durationStr = boost.sessionsRemaining === 1
          ? '1 session remaining'
          : `${boost.sessionsRemaining} sessions remaining`;
        const durationText = this.add.text(contentWidth, y, durationStr, {
          fontFamily: 'Arial',
          fontSize: '13px',
          color: '#c4b59d',
        }).setOrigin(1, 0);
        this.scrollContainer.add(durationText);

        y += 24;
      }
    }

    y += 10;
    return y;
  }

  /**
   * Create the equipped tools section showing tools per location
   */
  private createToolsSection(contentWidth: number, startY: number): number {
    let y = startY;

    // Section divider
    const divider = this.add.graphics();
    divider.lineStyle(1, COLORS.SECONDARY, 0.6);
    divider.lineBetween(0, y, contentWidth, y);
    this.scrollContainer.add(divider);
    y += 15;

    // Section header
    const sectionTitle = this.add.text(0, y, 'Equipped Tools', {
      fontFamily: 'Georgia, serif',
      fontSize: '18px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    });
    this.scrollContainer.add(sectionTitle);
    y += 30;

    const locations: ToolLocationId[] = ['mine', 'garden', 'fishing_dock', 'library', 'forest', 'studio'];
    let hasAnyTool = false;

    for (const location of locations) {
      const toolId = this.statSystem.getEquippedTool(location);
      if (toolId) {
        hasAnyTool = true;
        const bonus = this.statSystem.getToolBonusForLocation(location);
        const toolName = this.formatToolName(toolId);

        // Location name
        const locText = this.add.text(0, y, LOCATION_DISPLAY_NAMES[location], {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: '#f4e4c1',
          fontStyle: 'bold',
        });
        this.scrollContainer.add(locText);

        // Tool name and bonus
        let bonusStr = toolName;
        if (bonus) {
          const statColor = '#' + STAT_COLORS[bonus.stat].toString(16).padStart(6, '0');
          bonusStr += ` (+${bonus.amount} ${STAT_DISPLAY_NAMES[bonus.stat]})`;
          const toolText = this.add.text(contentWidth, y, bonusStr, {
            fontFamily: 'Arial',
            fontSize: '13px',
            color: statColor,
          }).setOrigin(1, 0);
          this.scrollContainer.add(toolText);
        } else {
          const toolText = this.add.text(contentWidth, y, bonusStr, {
            fontFamily: 'Arial',
            fontSize: '13px',
            color: '#c4b59d',
          }).setOrigin(1, 0);
          this.scrollContainer.add(toolText);
        }

        y += 24;
      }
    }

    if (!hasAnyTool) {
      const noTools = this.add.text(0, y, 'No tools equipped', {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: '#7d6f5d',
        fontStyle: 'italic',
      });
      this.scrollContainer.add(noTools);
      y += 25;
    }

    y += 20;
    return y;
  }

  /**
   * Create the panel header with title
   */
  private createHeader(panelWidth: number): void {
    const title = this.add.text(panelWidth / 2, 25, 'Player Stats', {
      fontFamily: 'Georgia, serif',
      fontSize: '24px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.panelContainer.add(title);
  }

  /**
   * Create the close button in the top-right corner
   */
  private createCloseButton(panelWidth: number): void {
    const closeBtn = this.add.text(panelWidth - 20, 15, '✕', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#f4e4c1',
    }).setOrigin(1, 0);
    closeBtn.setInteractive({ useHandCursor: true });
    closeBtn.on('pointerover', () => closeBtn.setColor('#ff6b6b'));
    closeBtn.on('pointerout', () => closeBtn.setColor('#f4e4c1'));
    closeBtn.on('pointerdown', () => this.closeScene());
    this.panelContainer.add(closeBtn);
  }

  /**
   * Handle scrolling within the content area
   */
  private scroll(deltaY: number): void {
    this.scrollY = Phaser.Math.Clamp(this.scrollY + deltaY, 0, this.maxScrollY);
    this.scrollContainer.y = 60 - this.scrollY;
  }

  /**
   * Format a tool ID into a readable name
   * e.g., 'tool_copper_pickaxe' -> 'Copper Pickaxe'
   */
  private formatToolName(toolId: string): string {
    return toolId
      .replace('tool_', '')
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  /**
   * Close this overlay scene
   */
  private closeScene(): void {
    this.scene.stop();
  }
}
