import Phaser from 'phaser';
import type { SaveData, DigSiteCollection, Artifact } from '../types';
import { SCENE_KEYS } from '../utils/constants';
import { SceneTransitionManager } from '../systems/SceneTransitionManager';
import { registerRestartOnResize } from '../utils/responsiveResize';

/**
 * MuseumScene - Artifact collection display (Buildings-as-UI)
 * Requirements: 1.2, 21.4, 21.5, 21.6, 22.1, 22.2, 22.3
 *
 * Displays artifact collections organized by dig site theme.
 * Shows completed collections with highlight/glow effect.
 * Displays collection bonuses (stat increases) when complete.
 * Allows player to read artifact lore descriptions.
 * Includes Museum Curator (Professor Iris) dialogue option.
 */
export default class MuseumScene extends Phaser.Scene {
  private saveData?: SaveData;
  private collections: DigSiteCollection[] = [];
  private _selectedCollection: DigSiteCollection | null = null;
  private _selectedArtifact: Artifact | null = null;

  // UI containers for managing display panels
  private _collectionListContainer?: Phaser.GameObjects.Container;
  private collectionDetailContainer?: Phaser.GameObjects.Container;
  private artifactLoreOverlay?: Phaser.GameObjects.Container;

  constructor() {
    super({ key: SCENE_KEYS.MUSEUM });
  }

  init(data: { saveData?: SaveData }): void {
    this.saveData = data.saveData;
    this.collections = this.saveData?.collections ?? [];
    this._selectedCollection = null;
    this._selectedArtifact = null;

    if (__DEV__) console.log('MuseumScene initialized:', {
      collectionCount: this.collections.length,
      hasSaveData: !!this.saveData,
    });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    this.cameras.main.setBackgroundColor('#2c2416');
    SceneTransitionManager.fadeIn(this);

    this.createHeader(width);
    this.createCollectionList(width, height);
    this.createCuratorButton(width, height);
    this.createBackButton(width, height);

    if (__DEV__) console.log('MuseumScene created successfully');
  }

  // ==========================================================================
  // Header
  // ==========================================================================

  private createHeader(width: number): void {
    this.add.text(width / 2, 30, '🏛️ Museum', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const completedCount = this.collections.filter(c => c.isComplete).length;
    const totalCount = this.collections.length;
    const subtitle = totalCount > 0
      ? `Collections: ${completedCount}/${totalCount} complete`
      : 'No collections discovered yet';

    this.add.text(width / 2, 65, subtitle, {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#d4a574',
    }).setOrigin(0.5);
  }

  // ==========================================================================
  // Collection List (left panel / main grid)
  // ==========================================================================

  private createCollectionList(width: number, height: number): void {
    this._collectionListContainer = this.add.container(0, 0);

    if (this.collections.length === 0) {
      this.add.text(width / 2, height / 2 - 40, 'No artifacts discovered yet.', {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#c4b59d',
      }).setOrigin(0.5);
      this.add.text(width / 2, height / 2, 'Visit dig sites to find artifacts!', {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#7d6f5d',
      }).setOrigin(0.5);
      return;
    }

    const startY = 100;
    const cardHeight = 80;
    const cardPadding = 12;
    const cardWidth = Math.min(width - 40, 600);
    const startX = (width - cardWidth) / 2;

    this.collections.forEach((collection, index) => {
      const y = startY + index * (cardHeight + cardPadding);
      this.createCollectionCard(startX, y, cardWidth, cardHeight, collection);
    });
  }

  /**
   * Creates a card for a single collection in the list.
   * Completed collections get a highlight/glow effect.
   */
  private createCollectionCard(
    x: number,
    y: number,
    w: number,
    h: number,
    collection: DigSiteCollection,
  ): void {
    const bg = this.add.graphics();
    const fillColor = collection.isComplete ? 0x4a6741 : 0x3a3025;
    const borderColor = collection.isComplete ? 0xffd700 : 0x6b5b47;

    bg.fillStyle(fillColor, 0.85);
    bg.fillRoundedRect(x, y, w, h, 8);
    bg.lineStyle(collection.isComplete ? 2.5 : 1.5, borderColor, 1);
    bg.strokeRoundedRect(x, y, w, h, 8);

    // Glow effect for completed collections
    if (collection.isComplete) {
      const glow = this.add.graphics();
      glow.fillStyle(0xffd700, 0.08);
      glow.fillRoundedRect(x - 2, y - 2, w + 4, h + 4, 10);
      this.tweens.add({
        targets: glow,
        alpha: { from: 0.6, to: 1.0 },
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Collection name
    const nameColor = collection.isComplete ? '#ffd700' : '#f4e4c1';
    this.add.text(x + 16, y + 12, collection.name, {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: nameColor,
      fontStyle: 'bold',
    });

    // Dig site label
    const siteLabel = this.getDigSiteLabel(collection.digSiteId);
    this.add.text(x + 16, y + 34, siteLabel, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#c4b59d',
    });

    // Progress indicator
    const discovered = collection.artifacts.filter(a => a.discovered).length;
    const total = collection.artifacts.length;
    const progressText = collection.isComplete
      ? '✅ Complete!'
      : `${discovered}/${total} artifacts`;
    const progressColor = collection.isComplete ? '#93c47d' : '#d4a574';
    this.add.text(x + w - 16, y + 12, progressText, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: progressColor,
    }).setOrigin(1, 0);

    // Collection bonus display (stat increase)
    if (collection.isComplete) {
      const bonusText = `+${collection.completionBonus.statIncrease} ${this.getStatLabel(collection.completionBonus.statType)}`;
      this.add.text(x + w - 16, y + 34, bonusText, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#93c47d',
        fontStyle: 'bold',
      }).setOrigin(1, 0);
    }

    // Progress bar
    const barX = x + 16;
    const barY = y + h - 20;
    const barW = w - 32;
    const barH = 6;
    const progress = total > 0 ? discovered / total : 0;

    const barBg = this.add.graphics();
    barBg.fillStyle(0x1a1510, 0.8);
    barBg.fillRoundedRect(barX, barY, barW, barH, 3);

    const barFill = this.add.graphics();
    const barFillColor = collection.isComplete ? 0xffd700 : 0x6d9eeb;
    barFill.fillStyle(barFillColor, 0.9);
    barFill.fillRoundedRect(barX, barY, barW * progress, barH, 3);

    // Interactive hit zone to view collection detail
    const hitZone = this.add.rectangle(x + w / 2, y + h / 2, w, h)
      .setInteractive({ useHandCursor: true });

    hitZone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(fillColor, 1.0);
      bg.fillRoundedRect(x, y, w, h, 8);
      bg.lineStyle(2.5, 0xffd700, 1);
      bg.strokeRoundedRect(x, y, w, h, 8);
    });

    hitZone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(fillColor, 0.85);
      bg.fillRoundedRect(x, y, w, h, 8);
      bg.lineStyle(collection.isComplete ? 2.5 : 1.5, borderColor, 1);
      bg.strokeRoundedRect(x, y, w, h, 8);
    });

    hitZone.on('pointerup', () => {
      this.showCollectionDetail(collection);
    });
  }

  // ==========================================================================
  // Collection Detail Panel
  // ==========================================================================

  /**
   * Shows a detail view of a selected collection with all artifacts.
   * Allows reading lore descriptions for discovered artifacts.
   */
  private showCollectionDetail(collection: DigSiteCollection): void {
    this._selectedCollection = collection;

    // Remove previous detail panel if open
    if (this.collectionDetailContainer) {
      this.collectionDetailContainer.destroy();
    }

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.collectionDetailContainer = this.add.container(0, 0);

    // Overlay background
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7)
      .setOrigin(0)
      .setInteractive();
    this.collectionDetailContainer.add(overlay);

    // Panel
    const panelW = Math.min(width - 60, 700);
    const panelH = Math.min(height - 80, 550);
    const panelX = (width - panelW) / 2;
    const panelY = (height - panelH) / 2;

    const panelBg = this.add.graphics();
    panelBg.fillStyle(0x2c2416, 1);
    panelBg.fillRoundedRect(panelX, panelY, panelW, panelH, 12);
    panelBg.lineStyle(2, 0xf4e4c1, 0.8);
    panelBg.strokeRoundedRect(panelX, panelY, panelW, panelH, 12);
    this.collectionDetailContainer.add(panelBg);

    // Title
    const titleText = this.add.text(width / 2, panelY + 24, collection.name, {
      fontFamily: 'Arial',
      fontSize: '22px',
      color: collection.isComplete ? '#ffd700' : '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.collectionDetailContainer.add(titleText);

    // Dig site subtitle
    const siteLabel = this.getDigSiteLabel(collection.digSiteId);
    const siteText = this.add.text(width / 2, panelY + 52, siteLabel, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#c4b59d',
    }).setOrigin(0.5);
    this.collectionDetailContainer.add(siteText);

    // Completion bonus display
    if (collection.isComplete) {
      const bonusLabel = `✨ Collection Bonus: +${collection.completionBonus.statIncrease} ${this.getStatLabel(collection.completionBonus.statType)}`;
      const bonusText = this.add.text(width / 2, panelY + 76, bonusLabel, {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#93c47d',
        fontStyle: 'bold',
      }).setOrigin(0.5);
      this.collectionDetailContainer.add(bonusText);
    }

    // Artifact grid
    const gridStartY = panelY + (collection.isComplete ? 105 : 85);
    const artifactSize = 70;
    const artifactPadding = 12;
    const cols = Math.min(collection.artifacts.length, Math.floor((panelW - 40) / (artifactSize + artifactPadding)));
    const gridWidth = cols * artifactSize + (cols - 1) * artifactPadding;
    const gridStartX = (width - gridWidth) / 2;

    collection.artifacts.forEach((artifact, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const ax = gridStartX + col * (artifactSize + artifactPadding);
      const ay = gridStartY + row * (artifactSize + artifactPadding);

      this.createArtifactSlot(ax, ay, artifactSize, artifact);
    });

    // Close button
    const closeBtn = this.add.text(panelX + panelW - 20, panelY + 12, '✕', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#f4e4c1',
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.collectionDetailContainer.add(closeBtn);

    closeBtn.on('pointerover', () => closeBtn.setColor('#ffd700'));
    closeBtn.on('pointerout', () => closeBtn.setColor('#f4e4c1'));
    closeBtn.on('pointerup', () => {
      this.collectionDetailContainer?.destroy();
      this.collectionDetailContainer = undefined;
      this._selectedCollection = null;
    });
  }

  /**
   * Create an artifact slot in the collection detail grid
   */
  private createArtifactSlot(x: number, y: number, size: number, artifact: Artifact): void {
    if (!this.collectionDetailContainer) return;

    const isDiscovered = artifact.discovered;

    // Slot background
    const bg = this.add.graphics();
    if (isDiscovered) {
      bg.fillStyle(0x4a7c59, 0.8);
      bg.fillRoundedRect(x, y, size, size, 6);
      bg.lineStyle(1.5, 0x6aaa79, 1);
      bg.strokeRoundedRect(x, y, size, size, 6);
    } else {
      bg.fillStyle(0x333333, 0.6);
      bg.fillRoundedRect(x, y, size, size, 6);
      bg.lineStyle(1, 0x555555, 0.5);
      bg.strokeRoundedRect(x, y, size, size, 6);
    }
    this.collectionDetailContainer.add(bg);

    // Artifact icon or placeholder
    const icon = this.add.text(x + size / 2, y + size / 2,
      isDiscovered ? (artifact.iconKey ?? '🏺') : '?', {
      fontSize: isDiscovered ? '24px' : '20px',
      color: isDiscovered ? '#ffffff' : '#666666',
    }).setOrigin(0.5);
    this.collectionDetailContainer.add(icon);

    // Name below (only if discovered)
    if (isDiscovered) {
      const nameText = this.add.text(x + size / 2, y + size + 4, artifact.name, {
        fontFamily: 'Arial',
        fontSize: '9px',
        color: '#c4b59d',
        align: 'center',
        wordWrap: { width: size },
      }).setOrigin(0.5, 0);
      this.collectionDetailContainer.add(nameText);

      // Tap to show lore
      const hitZone = this.add.rectangle(x + size / 2, y + size / 2, size, size)
        .setInteractive({ useHandCursor: true })
        .setAlpha(0.001);
      this.collectionDetailContainer.add(hitZone);

      hitZone.on('pointerup', () => {
        this.showArtifactLore(artifact);
      });
    }
  }

  /**
   * Show artifact lore description in an overlay
   */
  private showArtifactLore(artifact: Artifact): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Destroy existing lore overlay if present
    this.artifactLoreOverlay?.destroy();

    this.artifactLoreOverlay = this.add.container(0, 0);

    // Background overlay
    const dimBg = this.add.rectangle(0, 0, width, height, 0x000000, 0.6)
      .setOrigin(0)
      .setInteractive();
    this.artifactLoreOverlay.add(dimBg);

    // Lore panel
    const panelW = Math.min(400, width - 60);
    const panelH = 220;
    const panelX = (width - panelW) / 2;
    const panelY = (height - panelH) / 2;

    const panelBg = this.add.graphics();
    panelBg.fillStyle(0x2c2416, 1);
    panelBg.fillRoundedRect(panelX, panelY, panelW, panelH, 10);
    panelBg.lineStyle(2, 0xffd700, 0.8);
    panelBg.strokeRoundedRect(panelX, panelY, panelW, panelH, 10);
    this.artifactLoreOverlay.add(panelBg);

    // Artifact name
    const nameText = this.add.text(width / 2, panelY + 25, `${artifact.iconKey ?? '🏺'} ${artifact.name}`, {
      fontFamily: 'Georgia, serif',
      fontSize: '18px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.artifactLoreOverlay.add(nameText);

    // Lore text
    const loreText = this.add.text(width / 2, panelY + 60, artifact.description ?? 'A mysterious artifact from ages past.', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#c4b59d',
      wordWrap: { width: panelW - 40 },
      align: 'center',
      lineSpacing: 6,
    }).setOrigin(0.5, 0);
    this.artifactLoreOverlay.add(loreText);

    // Close button
    const closeBtn = this.add.text(width / 2, panelY + panelH - 30, 'Close', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      backgroundColor: '#8b7355',
      padding: { x: 16, y: 6 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.artifactLoreOverlay.add(closeBtn);

    closeBtn.on('pointerup', () => {
      this.artifactLoreOverlay?.destroy();
      this.artifactLoreOverlay = undefined;
    });

    dimBg.on('pointerup', () => {
      this.artifactLoreOverlay?.destroy();
      this.artifactLoreOverlay = undefined;
    });
  }

  /**
   * Create Museum Curator (Professor Iris) dialogue button
   */
  private createCuratorButton(width: number, height: number): void {
    const btnY = height - 90;
    const btnWidth = 200;
    const btnHeight = 40;
    const btnX = width / 2;

    const bg = this.add.graphics();
    bg.fillStyle(0x4169e1, 0.8);
    bg.fillRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 8);
    bg.lineStyle(1.5, 0x6bb5ff, 0.8);
    bg.strokeRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 8);

    this.add.text(btnX, btnY, '🔬 Talk to Professor Iris', {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const hitZone = this.add.rectangle(btnX, btnY, btnWidth, btnHeight)
      .setInteractive({ useHandCursor: true })
      .setAlpha(0.001);

    hitZone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x5179f1, 1);
      bg.fillRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 8);
      bg.lineStyle(2, 0xffd700, 1);
      bg.strokeRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 8);
    });

    hitZone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(0x4169e1, 0.8);
      bg.fillRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 8);
      bg.lineStyle(1.5, 0x6bb5ff, 0.8);
      bg.strokeRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 8);
    });

    hitZone.on('pointerup', () => {
      // Launch dialogue with Professor Iris
      if (this.scene.get(SCENE_KEYS.DIALOGUE)) {
        this.scene.launch(SCENE_KEYS.DIALOGUE, {
          npcId: 'iris',
          npcName: 'Professor Iris',
          saveData: this.saveData,
          returnScene: SCENE_KEYS.MUSEUM,
        });
      }
    });
  }

  /**
   * Create back button to return to TownHub
   */
  private createBackButton(width: number, height: number): void {
    const btnY = height - 40;
    const btnWidth = 140;
    const btnHeight = 36;
    const btnX = width / 2;

    const bg = this.add.graphics();
    bg.fillStyle(0x8b7355, 0.9);
    bg.fillRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 6);
    bg.lineStyle(1.5, 0xf4e4c1, 0.7);
    bg.strokeRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 6);

    this.add.text(btnX, btnY, '← Back to Town', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const hitZone = this.add.rectangle(btnX, btnY, btnWidth, btnHeight)
      .setInteractive({ useHandCursor: true })
      .setAlpha(0.001);

    hitZone.on('pointerup', () => {
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start(SCENE_KEYS.TOWN_HUB, { saveData: this.saveData });
      });
    });
  }

  /**
   * Get human-readable label for a dig site ID
   */
  private getDigSiteLabel(digSiteId: string): string {
    const labels: Record<string, string> = {
      town_ruins: 'Town Ruins',
      old_library_basement: 'Old Library Basement',
      forest_shrine: 'Forest Shrine',
      mine_depths: 'Mine Depths',
      underwater_temple: 'Underwater Temple',
      sacred_grove: 'Sacred Grove',
    };
    return labels[digSiteId] ?? digSiteId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  /**
   * Get human-readable label for a stat type
   */
  private getStatLabel(statType: string): string {
    const labels: Record<string, string> = {
      stamina: 'Stamina',
      strength: 'Strength',
      perception: 'Perception',
      dexterity: 'Dexterity',
      luck: 'Luck',
    };
    return labels[statType] ?? statType.charAt(0).toUpperCase() + statType.slice(1);
  }
}
