/**
 * DigSiteScene - Base Tile Arrangement Puzzle Mini-Game
 * 
 * Players rearrange scrambled tiles to reconstruct artifact images.
 * This is a base class that specific dig site scenes extend.
 * 
 * Requirements covered:
 * - 1.5: Dig site launches tile arrangement puzzle
 * - 21.1: Multiple dig sites unlocked through progression
 * - 21.2: Town Ruins available at game start
 * - 21.3: Tile arrangement puzzle mini-game
 * - 22.1: Scrambled grid of image tiles
 * - 22.2: Drag/swap tiles to rearrange
 * - 22.3: Puzzle completes when target arrangement matched
 * - 21.7: Award artifact on puzzle completion
 * - 21.8: Track collections and completion
 * - 21.9: Award collection bonus (permanent stat increase)
 * - 22.4: Touch input for tile dragging
 * - 22.5: Mouse input for tile dragging
 * - 12.8: Perception (intelligence) improves detection in puzzle mini-games
 * - 12.10: Luck improves drop rate for rare resources
 * - 21.12: Player stats affect archaeology outcomes
 * 
 * Tasks: 22.1, 22.2, 22.4
 */

import Phaser from 'phaser';
import { PlayerStats, type Artifact, type DigSiteCollection } from '../types';
import { type DigSiteData, ALL_DIG_SITES } from '../data/digSites';
import { ArtifactRewardSystem, type ArtifactAwardResult } from '../systems/ArtifactRewardSystem';
import { calculateArtifactRarity, shouldShowPerceptionHints, type ArtifactRarity, type ArtifactDropResult } from './DigSiteUtils';

// Re-export utility types and functions for backward compatibility
export { calculateArtifactRarity, shouldShowPerceptionHints, type ArtifactRarity, type ArtifactDropResult };

/**
 * Configuration for a specific dig site puzzle
 */
export interface DigSitePuzzleConfig {
  /** Unique identifier for this dig site */
  siteId: string;
  /** Display name for this dig site */
  siteName: string;
  /** Grid dimensions (e.g., 3x3, 4x4) */
  gridSize: number;
  /** Colors representing tile fragments (used as placeholders for images) */
  tileColors: number[];
  /** Symbols displayed on tiles for identification */
  tileSymbols: string[];
  /** Background color for the scene */
  backgroundColor: string;
  /** Accent color for UI elements */
  accentColor: number;
}

/**
 * Represents a single tile in the puzzle grid
 */
interface PuzzleTile {
  /** The correct position index this tile belongs to */
  correctIndex: number;
  /** Current position index in the grid */
  currentIndex: number;
  /** Row in the grid */
  row: number;
  /** Column in the grid */
  col: number;
  /** Visual rectangle for the tile */
  sprite: Phaser.GameObjects.Rectangle;
  /** Text/symbol displayed on the tile */
  text: Phaser.GameObjects.Text;
  /** Whether this tile is currently selected */
  isSelected: boolean;
}

/**
 * Default puzzle config for base class (Town Ruins starter site)
 */
const DEFAULT_CONFIG: DigSitePuzzleConfig = {
  siteId: 'town_ruins',
  siteName: 'Town Ruins',
  gridSize: 3,
  tileColors: [
    0xc9a55a, 0xb8944a, 0xa7833a,
    0x967230, 0x856126, 0x74501c,
    0x634012, 0x523008, 0x412000,
  ],
  tileSymbols: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
  backgroundColor: '#3d2b1f',
  accentColor: 0xc9a55a,
};

export default class DigSiteScene extends Phaser.Scene {
  /** Puzzle configuration - override in subclasses */
  protected config: DigSitePuzzleConfig;

  /** The puzzle grid tiles */
  protected tiles: PuzzleTile[] = [];

  /** Grid dimensions */
  protected readonly TILE_SIZE = 80;
  protected readonly TILE_SPACING = 6;

  /** Currently selected tile for swap */
  private selectedTile: PuzzleTile | null = null;

  /** Tracking move count */
  private moveCount: number = 0;

  /** Whether the puzzle is solved */
  private isSolved: boolean = false;

  /** UI text elements */
  private progressText!: Phaser.GameObjects.Text;
  private movesText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;

  /** Player stats (passed from hub) */
  protected playerStats: PlayerStats = {
    strength: 10,
    intelligence: 10,
    speed: 10,
    luck: 10,
    charisma: 10,
  };

  /** Save data for return-to-hub flow */
  private returnSaveData: any = undefined;

  /** Whether input is locked during animations */
  private isProcessing: boolean = false;

  /** Whether perception hints are enabled (perception >= 50) */
  protected perceptionHintsEnabled: boolean = false;

  /** Artifact reward system for puzzle completion (Task 22.2) */
  protected artifactRewardSystem: ArtifactRewardSystem = new ArtifactRewardSystem();

  /** Last artifact award result (for display in completion screen) */
  protected lastAwardResult: ArtifactAwardResult | null = null;

  constructor(sceneKey?: string, puzzleConfig?: DigSitePuzzleConfig) {
    super({ key: sceneKey || 'DigSiteScene' });
    this.config = puzzleConfig || DEFAULT_CONFIG;
  }

  init(data: {
    playerStats?: PlayerStats;
    saveData?: any;
    puzzleConfig?: DigSitePuzzleConfig;
  }): void {
    if (data.playerStats) {
      this.playerStats = { ...data.playerStats };
    }
    this.returnSaveData = data.saveData;
    if (data.puzzleConfig) {
      this.config = data.puzzleConfig;
    }

    // Reset state
    this.tiles = [];
    this.selectedTile = null;
    this.moveCount = 0;
    this.isSolved = false;
    this.isProcessing = false;
    this.lastAwardResult = null;

    if (__DEV__) {
      console.log('DigSiteScene initialized:', this.config.siteName);
      console.log('Player stats:', this.playerStats);
    }
  }

  create(): void {
    const width = this.cameras.main.width;

    // Background
    this.cameras.main.setBackgroundColor(this.config.backgroundColor);

    // Title
    this.add.text(width / 2, 30, `${this.config.siteName} - Tile Puzzle`, {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#' + this.config.accentColor.toString(16).padStart(6, '0'),
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Instructions
    this.add.text(width / 2, 65, 'Rearrange tiles to reconstruct the artifact', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#cccccc',
    }).setOrigin(0.5);

    // Moves counter
    this.movesText = this.add.text(20, 100, 'Moves: 0', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    // Progress indicator
    this.progressText = this.add.text(20, 130, 'Progress: 0%', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    // Status text (shows hints or completion message)
    this.statusText = this.add.text(width / 2, 160, '', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffff00',
    }).setOrigin(0.5);

    // Create the puzzle grid
    this.createPuzzleGrid();

    // Update progress display
    this.updateProgress();

    // Apply perception hints if player perception >= 50 (Requirement 12.8, 21.12)
    this.perceptionHintsEnabled = shouldShowPerceptionHints(this.playerStats.intelligence);
    if (this.perceptionHintsEnabled) {
      this.applyPerceptionHints();
    }

    // Quit button
    this.createQuitButton();

    if (__DEV__) {
      console.log('DigSiteScene created');
    }
  }

  /**
   * Create the puzzle grid with scrambled tiles.
   * Generates tiles in solved order, then shuffles them ensuring
   * the puzzle is solvable (even number of inversions for odd grid sizes).
   */
  private createPuzzleGrid(): void {
    const width = this.cameras.main.width;
    const gridSize = this.config.gridSize;
    const totalTiles = gridSize * gridSize;
    const gridWidth = gridSize * (this.TILE_SIZE + this.TILE_SPACING);
    const startX = (width - gridWidth) / 2 + this.TILE_SIZE / 2;
    const startY = 200;

    // Create indices array and shuffle
    const indices = Array.from({ length: totalTiles }, (_, i) => i);
    this.shuffleSolvable(indices);

    // Create tiles at scrambled positions
    for (let i = 0; i < totalTiles; i++) {
      const correctIndex = indices[i]!;
      const row = Math.floor(i / gridSize);
      const col = i % gridSize;
      const x = startX + col * (this.TILE_SIZE + this.TILE_SPACING);
      const y = startY + row * (this.TILE_SIZE + this.TILE_SPACING);

      const color = this.config.tileColors[correctIndex] || 0x888888;
      const symbol = this.config.tileSymbols[correctIndex] || '?';

      const sprite = this.add.rectangle(x, y, this.TILE_SIZE, this.TILE_SIZE, color);
      sprite.setStrokeStyle(2, 0x000000);
      sprite.setInteractive({ useHandCursor: true });

      const text = this.add.text(x, y, symbol, {
        fontFamily: 'Arial',
        fontSize: '28px',
        color: '#ffffff',
        fontStyle: 'bold',
      });
      text.setOrigin(0.5);

      const tile: PuzzleTile = {
        correctIndex,
        currentIndex: i,
        row,
        col,
        sprite,
        text,
        isSelected: false,
      };

      sprite.on('pointerdown', () => this.onTileClick(tile));
      this.tiles.push(tile);
    }

    if (__DEV__) {
      console.log('Puzzle grid created with', totalTiles, 'tiles');
      console.log('Tile positions:', this.tiles.map(t =>
        `[${t.currentIndex}] correct=${t.correctIndex}`
      ));
    }
  }

  /**
   * Shuffle an array ensuring the resulting permutation is solvable.
   * A tile puzzle is solvable if the number of inversions is even.
   * Uses Fisher-Yates shuffle then fixes parity if needed.
   */
  protected shuffleSolvable(arr: number[]): void {
    // Fisher-Yates shuffle
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = arr[i]!;
      arr[i] = arr[j]!;
      arr[j] = temp;
    }

    // Count inversions
    let inversions = 0;
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        if (arr[i]! > arr[j]!) {
          inversions++;
        }
      }
    }

    // If odd inversions, swap first two elements to make it even (solvable)
    if (inversions % 2 !== 0) {
      const temp = arr[0]!;
      arr[0] = arr[1]!;
      arr[1] = temp;
    }

    // Ensure puzzle is not already solved
    const isSolved = arr.every((val, idx) => val === idx);
    if (isSolved && arr.length > 1) {
      // Swap first two to ensure it's not solved (and still solvable)
      const temp = arr[0]!;
      arr[0] = arr[1]!;
      arr[1] = temp;
    }
  }

  /**
   * Handle tile click - select or swap tiles
   */
  private onTileClick(tile: PuzzleTile): void {
    if (this.isProcessing || this.isSolved) return;

    if (!this.selectedTile) {
      // First selection
      this.selectTile(tile);
    } else if (this.selectedTile === tile) {
      // Deselect same tile
      this.deselectTile(this.selectedTile);
      this.selectedTile = null;
    } else {
      // Second selection - swap tiles
      this.swapTiles(this.selectedTile, tile);
    }
  }

  /**
   * Visually select a tile (highlight it)
   */
  private selectTile(tile: PuzzleTile): void {
    this.selectedTile = tile;
    tile.isSelected = true;
    tile.sprite.setStrokeStyle(4, 0xffff00);
  }

  /**
   * Visually deselect a tile
   */
  private deselectTile(tile: PuzzleTile): void {
    tile.isSelected = false;
    // Highlight correctly placed tiles in green (also used by perception hints), others in default
    if (tile.correctIndex === tile.currentIndex) {
      tile.sprite.setStrokeStyle(3, 0x00ff00);
    } else {
      tile.sprite.setStrokeStyle(2, 0x000000);
    }
  }

  /**
   * Swap two tiles - animate positions and update data
   */
  private swapTiles(tile1: PuzzleTile, tile2: PuzzleTile): void {
    this.isProcessing = true;

    // Deselect tile1
    this.deselectTile(tile1);
    this.selectedTile = null;

    // Swap data
    const tempCorrectIndex = tile1.correctIndex;
    tile1.correctIndex = tile2.correctIndex;
    tile2.correctIndex = tempCorrectIndex;

    // Swap visual content (color and symbol)
    const color1 = this.config.tileColors[tile1.correctIndex] || 0x888888;
    const color2 = this.config.tileColors[tile2.correctIndex] || 0x888888;
    const symbol1 = this.config.tileSymbols[tile1.correctIndex] || '?';
    const symbol2 = this.config.tileSymbols[tile2.correctIndex] || '?';

    tile1.sprite.setFillStyle(color1);
    tile1.text.setText(symbol1);
    tile2.sprite.setFillStyle(color2);
    tile2.text.setText(symbol2);

    // Animate a brief scale pulse on both tiles
    this.tweens.add({
      targets: [tile1.sprite, tile1.text, tile2.sprite, tile2.text],
      scale: { from: 1.1, to: 1.0 },
      duration: 150,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.isProcessing = false;
      },
    });

    // Update move count
    this.moveCount++;
    this.movesText.setText(`Moves: ${this.moveCount}`);

    // Update correct-placement highlights
    this.deselectTile(tile1);
    this.deselectTile(tile2);

    // Update progress
    this.updateProgress();

    // Check for completion
    if (this.checkSolved()) {
      this.onPuzzleSolved();
    } else if (this.perceptionHintsEnabled) {
      // Re-apply perception hint status text (cleared by status updates)
      this.statusText.setText('✨ Perception: Correct tiles highlighted');
      this.statusText.setColor('#88ff88');
    }

    if (__DEV__) {
      console.log(`Swap: tile at pos ${tile1.currentIndex} <-> ${tile2.currentIndex}`);
      console.log(`Moves: ${this.moveCount}, Progress: ${this.getProgressPercentage()}%`);
    }
  }

  /**
   * Calculate what percentage of tiles are in their correct position
   */
  getProgressPercentage(): number {
    if (this.tiles.length === 0) return 0;
    const correctCount = this.tiles.filter(
      t => t.correctIndex === t.currentIndex
    ).length;
    return Math.round((correctCount / this.tiles.length) * 100);
  }

  /**
   * Update the progress display
   */
  private updateProgress(): void {
    const percentage = this.getProgressPercentage();
    this.progressText.setText(`Progress: ${percentage}%`);

    // Color the progress text based on completion
    if (percentage >= 80) {
      this.progressText.setColor('#00ff00');
    } else if (percentage >= 50) {
      this.progressText.setColor('#ffff00');
    } else {
      this.progressText.setColor('#ffffff');
    }
  }

  /**
   * Apply perception hints: highlight tiles that are already in their correct position.
   * Called when player perception (intelligence) is 50 or higher.
   * (Task 22.4 - Requirements 12.8, 21.12)
   */
  private applyPerceptionHints(): void {
    for (const tile of this.tiles) {
      if (tile.correctIndex === tile.currentIndex) {
        // Tile is in correct position - show a subtle green glow hint
        tile.sprite.setStrokeStyle(3, 0x00ff00);
      }
    }

    // Show hint status text
    this.statusText.setText('✨ Perception: Correct tiles highlighted');
    this.statusText.setColor('#88ff88');
  }

  /**
   * Check if all tiles are in their correct positions
   */
  checkSolved(): boolean {
    return this.tiles.every(t => t.correctIndex === t.currentIndex);
  }

  /**
   * Called when the puzzle is solved. Awards artifact and checks collection.
   * Task 22.2: On puzzle solve, award artifact from dig site collection.
   * Subclasses can override for custom behavior but should call super.
   */
  protected onPuzzleSolved(): void {
    this.isSolved = true;

    // Award artifact from the dig site collection (Task 22.2)
    const siteData = ALL_DIG_SITES[this.config.siteId];
    if (siteData) {
      const discoveredIds = this.getDiscoveredArtifactIds();
      this.lastAwardResult = this.artifactRewardSystem.awardArtifact(
        siteData,
        discoveredIds,
        this.playerStats.luck
      );

      // Add artifact to save data if not a duplicate (Task 22.2)
      if (!this.lastAwardResult.isDuplicate) {
        this.addArtifactToSaveData(this.lastAwardResult, siteData);
      }

      // If collection is complete, apply stat bonus (Task 22.2)
      if (this.lastAwardResult.completesCollection && this.lastAwardResult.collectionBonus) {
        this.applyCollectionBonus(this.lastAwardResult.collectionBonus);
      }

      this.statusText.setText(`Artifact Discovered: ${this.lastAwardResult.artifact.name}`);
    } else {
      this.statusText.setText('Puzzle Complete! Artifact Discovered!');
    }

    this.statusText.setColor('#00ff00');

    // Flash all tiles green
    this.tiles.forEach(tile => {
      tile.sprite.setStrokeStyle(3, 0x00ff00);
      this.tweens.add({
        targets: [tile.sprite],
        alpha: { from: 0.7, to: 1.0 },
        duration: 300,
        yoyo: true,
        repeat: 2,
      });
    });

    if (__DEV__) {
      console.log(`Puzzle solved in ${this.moveCount} moves!`);
      if (this.lastAwardResult) {
        console.log(`Artifact awarded: ${this.lastAwardResult.artifact.name} (${this.lastAwardResult.artifact.rarity})`);
        console.log(`Duplicate: ${this.lastAwardResult.isDuplicate}`);
        console.log(`Completes collection: ${this.lastAwardResult.completesCollection}`);
      }
    }

    // Show completion screen after animation
    this.time.delayedCall(1500, () => {
      this.showCompletionScreen();
    });
  }

  /**
   * Get discovered artifact IDs from save data for this dig site's collection.
   * Task 22.2: Track artifacts in SaveSystem.
   */
  protected getDiscoveredArtifactIds(): string[] {
    if (!this.returnSaveData?.artifacts) return [];
    const siteData = ALL_DIG_SITES[this.config.siteId];
    if (!siteData) return [];

    // Filter to only artifacts from this site's collection
    const collectionArtifactIds = siteData.collection.artifacts.map(a => a.id);
    return (this.returnSaveData.artifacts as Artifact[])
      .filter(a => a.discovered && collectionArtifactIds.includes(a.id))
      .map(a => a.id);
  }

  /**
   * Add a newly discovered artifact to the save data.
   * Task 22.2: Add artifact to player's collection (tracked in SaveSystem).
   */
  private addArtifactToSaveData(result: ArtifactAwardResult, siteData: DigSiteData): void {
    if (!this.returnSaveData) return;

    // Ensure arrays exist
    if (!this.returnSaveData.artifacts) {
      this.returnSaveData.artifacts = [];
    }
    if (!this.returnSaveData.collections) {
      this.returnSaveData.collections = [];
    }

    // Add the artifact to save data
    const saveArtifact = this.artifactRewardSystem.createSaveArtifact(
      result.artifact,
      siteData.collection.id,
      siteData.siteId
    );
    this.returnSaveData.artifacts.push(saveArtifact);

    // Update or create the collection entry in save data
    const discoveredIds = (this.returnSaveData.artifacts as Artifact[])
      .filter(a => a.discovered)
      .map(a => a.id);

    const existingCollectionIndex = (this.returnSaveData.collections as DigSiteCollection[])
      .findIndex(c => c.id === siteData.collection.id);

    const updatedCollection = this.artifactRewardSystem.createSaveCollection(
      siteData.collection,
      discoveredIds
    );

    if (existingCollectionIndex >= 0) {
      this.returnSaveData.collections[existingCollectionIndex] = updatedCollection;
    } else {
      this.returnSaveData.collections.push(updatedCollection);
    }

    if (__DEV__) {
      console.log(`[DigSiteScene] Artifact saved: ${saveArtifact.name}`);
      console.log(`[DigSiteScene] Collection updated: ${updatedCollection.name} (complete: ${updatedCollection.isComplete})`);
    }
  }

  /**
   * Apply a collection bonus (permanent stat increase) to save data.
   * Task 22.2: If collection complete, award collection bonus.
   */
  private applyCollectionBonus(bonus: { statType: keyof PlayerStats; statIncrease: number }): void {
    if (!this.returnSaveData?.stats) return;

    // Apply permanent stat increase
    const currentValue = this.returnSaveData.stats[bonus.statType] ?? 0;
    this.returnSaveData.stats[bonus.statType] = Math.min(100, currentValue + bonus.statIncrease);

    if (__DEV__) {
      console.log(`[DigSiteScene] Collection bonus applied: +${bonus.statIncrease} ${bonus.statType}`);
    }
  }

  /**
   * Show the completion screen with artifact reward details.
   * Task 22.2: Display artifact discovery animation and lore text.
   */
  protected showCompletionScreen(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Overlay
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);

    // Results box
    const boxWidth = 440;
    const boxHeight = this.lastAwardResult?.completesCollection ? 420 : 360;
    const box = this.add.graphics();
    box.fillStyle(0x3d2b1f, 1);
    box.fillRoundedRect(
      width / 2 - boxWidth / 2,
      height / 2 - boxHeight / 2,
      boxWidth,
      boxHeight,
      12
    );
    box.lineStyle(3, this.config.accentColor, 1);
    box.strokeRoundedRect(
      width / 2 - boxWidth / 2,
      height / 2 - boxHeight / 2,
      boxWidth,
      boxHeight,
      12
    );

    let yOffset = height / 2 - boxHeight / 2 + 30;

    // Title with discovery animation effect
    const titleText = this.lastAwardResult?.isDuplicate
      ? 'Artifact Found (Duplicate)'
      : 'New Artifact Discovered!';
    const titleColor = this.lastAwardResult?.isDuplicate ? '#ffaa00' : '#00ff00';

    const title = this.add.text(width / 2, yOffset, titleText, {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: titleColor,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Animate the title (discovery animation)
    this.tweens.add({
      targets: title,
      scale: { from: 0.5, to: 1.0 },
      alpha: { from: 0, to: 1 },
      duration: 500,
      ease: 'Back.easeOut',
    });

    yOffset += 40;

    // Artifact name and rarity
    if (this.lastAwardResult) {
      const artifact = this.lastAwardResult.artifact;
      const rarityColors: Record<string, string> = {
        common: '#cccccc',
        uncommon: '#4fc3f7',
        rare: '#ab47bc',
        very_rare: '#ffd700',
      };

      // Artifact rarity badge
      const rarityLabel = artifact.rarity.replace('_', ' ').toUpperCase();
      this.add.text(width / 2, yOffset, `[${rarityLabel}]`, {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: rarityColors[artifact.rarity] ?? '#ffffff',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      yOffset += 25;

      // Artifact name
      const nameText = this.add.text(width / 2, yOffset, artifact.name, {
        fontFamily: 'Arial',
        fontSize: '22px',
        color: '#ffffff',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      // Animate artifact name appearing
      this.tweens.add({
        targets: nameText,
        alpha: { from: 0, to: 1 },
        y: { from: yOffset + 10, to: yOffset },
        duration: 400,
        delay: 300,
      });

      yOffset += 35;

      // Lore text (artifact description) - Task 22.2
      const loreText = this.add.text(width / 2, yOffset, `"${this.lastAwardResult.loreText}"`, {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#ccccaa',
        fontStyle: 'italic',
        wordWrap: { width: boxWidth - 40 },
        align: 'center',
      }).setOrigin(0.5, 0);

      this.tweens.add({
        targets: loreText,
        alpha: { from: 0, to: 1 },
        duration: 600,
        delay: 600,
      });

      yOffset += loreText.height + 20;

      // Collection progress
      const siteData = ALL_DIG_SITES[this.config.siteId];
      if (siteData) {
        const discoveredIds = this.getDiscoveredArtifactIds();
        // Include newly awarded if not duplicate
        const totalDiscovered = this.lastAwardResult.isDuplicate
          ? discoveredIds.length
          : discoveredIds.length + 1;
        const total = siteData.collection.artifacts.length;

        this.add.text(width / 2, yOffset, `Collection: ${totalDiscovered}/${total}`, {
          fontFamily: 'Arial',
          fontSize: '16px',
          color: '#aaaaaa',
        }).setOrigin(0.5);

        yOffset += 25;
      }

      // Collection completion bonus display (Task 22.2)
      if (this.lastAwardResult.completesCollection && this.lastAwardResult.collectionBonus) {
        const bonus = this.lastAwardResult.collectionBonus;

        const bonusText = this.add.text(
          width / 2,
          yOffset,
          `⭐ Collection Complete! +${bonus.statIncrease} ${bonus.statType} ⭐`,
          {
            fontFamily: 'Arial',
            fontSize: '18px',
            color: '#ffd700',
            fontStyle: 'bold',
          }
        ).setOrigin(0.5);

        // Pulsing glow animation for bonus
        this.tweens.add({
          targets: bonusText,
          scale: { from: 0.8, to: 1.1 },
          alpha: { from: 0.7, to: 1.0 },
          duration: 800,
          yoyo: true,
          repeat: -1,
          delay: 800,
        });

        yOffset += 35;
      }
    } else {
      // Fallback if no award result
      this.add.text(width / 2, yOffset, `Moves: ${this.moveCount}`, {
        fontFamily: 'Arial',
        fontSize: '20px',
        color: '#ffffff',
      }).setOrigin(0.5);

      yOffset += 30;

      this.add.text(width / 2, yOffset, `Site: ${this.config.siteName}`, {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#cccccc',
      }).setOrigin(0.5);

      yOffset += 30;
    }

    // Moves summary
    this.add.text(width / 2, yOffset, `Completed in ${this.moveCount} moves`, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#999999',
    }).setOrigin(0.5);

    yOffset += 35;

    // Return button
    const returnButton = this.add.rectangle(
      width / 2, yOffset + 10, 200, 50, this.config.accentColor
    );
    returnButton.setStrokeStyle(2, 0xffffff);
    returnButton.setInteractive({ useHandCursor: true });

    const returnText = this.add.text(width / 2, yOffset + 10, 'Return to Town', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    returnText.setOrigin(0.5);

    returnButton.on('pointerover', () => returnButton.setScale(1.05));
    returnButton.on('pointerout', () => returnButton.setScale(1.0));
    returnButton.on('pointerdown', () => {
      this.scene.start('TownHubScene', { saveData: this.returnSaveData });
    });
  }

  /**
   * Create quit button to exit puzzle early
   */
  private createQuitButton(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const quitButton = this.add.rectangle(width - 100, height - 50, 160, 50, 0x8b0000);
    quitButton.setStrokeStyle(2, 0xffffff);
    quitButton.setInteractive({ useHandCursor: true });

    const quitText = this.add.text(width - 100, height - 50, 'Quit', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    quitText.setOrigin(0.5);

    quitButton.on('pointerdown', () => {
      this.scene.start('TownHubScene', { saveData: this.returnSaveData });
    });

    quitButton.on('pointerover', () => {
      quitButton.setFillStyle(0xb22222);
    });

    quitButton.on('pointerout', () => {
      quitButton.setFillStyle(0x8b0000);
    });
  }

  /**
   * Get the current move count (useful for subclasses and tests)
   */
  getMoveCount(): number {
    return this.moveCount;
  }

  /**
   * Get whether puzzle is solved (useful for subclasses and tests)
   */
  getIsSolved(): boolean {
    return this.isSolved;
  }
}
