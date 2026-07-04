/**
 * MineScene - Mining Mini-Game
 * 
 * Clear dirt blocks to let ore fall to the bottom for collection.
 * Match 3+ dirt blocks to clear them, ore spawns from above.
 * 
 * Requirements covered:
 * - 1.6: Match-3 tile-swapping mechanics
 * - 18.2: Session-based gameplay (moves limited)
 * - 12.2, 12.5, 12.7, 12.10: Player stats affect performance
 * - 18.3: Session completion with rewards
 * 
 * Tasks: 12.1, 12.2, 12.3, 12.4
 */

import Phaser from 'phaser';
import { PlayerStats } from '../types';
import { PerformanceCalculator, GeneratedReward } from '../systems/PerformanceCalculator';
import { DiminishingReturnsTracker } from '../systems/DiminishingReturnsTracker';

// Dirt block types by tier (more types = harder to match)
const DIRT_TYPES_BY_TIER = {
  1: [ // Tier 1: 4 types (easier)
    { id: 'dirt_brown', name: 'Dirt', color: 0x8b4513, symbol: '■' },
    { id: 'dirt_gray', name: 'Stone', color: 0x696969, symbol: '▪' },
    { id: 'dirt_dark', name: 'Coal', color: 0x2f2f2f, symbol: '●' },
    { id: 'dirt_tan', name: 'Clay', color: 0xd2b48c, symbol: '▲' },
  ],
  2: [ // Tier 2: 5 types (medium)
    { id: 'dirt_brown', name: 'Dirt', color: 0x8b4513, symbol: '■' },
    { id: 'dirt_gray', name: 'Stone', color: 0x696969, symbol: '▪' },
    { id: 'dirt_dark', name: 'Coal', color: 0x2f2f2f, symbol: '●' },
    { id: 'dirt_tan', name: 'Clay', color: 0xd2b48c, symbol: '▲' },
    { id: 'dirt_red', name: 'Red Clay', color: 0xa0522d, symbol: '◆' },
  ],
  3: [ // Tier 3: 6 types (harder)
    { id: 'dirt_brown', name: 'Dirt', color: 0x8b4513, symbol: '■' },
    { id: 'dirt_gray', name: 'Stone', color: 0x696969, symbol: '▪' },
    { id: 'dirt_dark', name: 'Coal', color: 0x2f2f2f, symbol: '●' },
    { id: 'dirt_tan', name: 'Clay', color: 0xd2b48c, symbol: '▲' },
    { id: 'dirt_red', name: 'Red Clay', color: 0xa0522d, symbol: '◆' },
    { id: 'dirt_obsidian', name: 'Obsidian', color: 0x1c1c1c, symbol: '♦' },
  ],
} as const;

// Ore types by tier
const ORE_TYPES_BY_TIER = {
  1: {
    common: { id: 'copper', name: 'Copper', color: 0xb87333, symbol: '◆', value: 1 },
    rare: { id: 'silver', name: 'Silver', color: 0xc0c0c0, symbol: '◇', value: 3 },
  },
  2: {
    common: { id: 'iron', name: 'Iron', color: 0x708090, symbol: '◆', value: 2 },
    rare: { id: 'gold', name: 'Gold', color: 0xffd700, symbol: '◇', value: 5 },
  },
  3: {
    common: { id: 'adamantium', name: 'Adamantium', color: 0x5a6c7d, symbol: '◆', value: 4 },
    rare: { id: 'orichalcum', name: 'Orichalcum', color: 0xdaa520, symbol: '◇', value: 10 },
  },
} as const;

type MineTier = 1 | 2 | 3;

interface Tile {
  tileType: 'dirt' | 'ore';
  typeIndex?: number; // For dirt tiles: index into DIRT_TYPES_BY_TIER[tier]
  oreId?: string; // For ore tiles: ID of the ore type (copper, silver, etc)
  row: number;
  col: number;
  sprite: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text;
}

export default class MineScene extends Phaser.Scene {
  private grid: (Tile | null)[][] = [];
  private readonly GRID_SIZE = 8;
  private readonly TILE_SIZE = 60;
  private readonly TILE_SPACING = 5;
  
  private selectedTile: Tile | null = null;
  private oreCollected: Map<string, number> = new Map();
  private movesRemaining: number = 20;
  private comboMultiplier: number = 1;
  private mineTier: MineTier = 1;
  
  private oreCountText!: Phaser.GameObjects.Text;
  private movesText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private oreBucketPos!: { x: number; y: number };
  
  private playerStats: PlayerStats = {
    strength: 10,
    intelligence: 10,
    speed: 10,
    luck: 10,
    charisma: 10,
  };
  
  private performanceCalc: PerformanceCalculator = new PerformanceCalculator();
  private diminishingReturns: DiminishingReturnsTracker = new DiminishingReturnsTracker();
  private isProcessing: boolean = false;
  
  // Hub-passed diminishing returns modifier (from SceneTransitionManager)
  private hubDiminishingModifier: number = 100;
  // Save data for return-to-hub flow
  private returnSaveData: any = undefined;
  
  // Ore spawn chance (affected by luck)
  private readonly BASE_ORE_CHANCE = 0.25; // 25% base chance (higher for easier first playthroughs)

  constructor() {
    super({ key: 'MineScene' });
  }

  // Tutorial mode: infinite moves, ends when 2 copper ore collected
  private isTutorialMode: boolean = false;
  private readonly TUTORIAL_ORE_GOAL = 2;

  init(data: { playerStats?: PlayerStats; mineTier?: MineTier; diminishingReturnsModifier?: number; equippedToolId?: string; locationId?: string; saveData?: any; tutorialMode?: boolean }): void {
    if (data.playerStats) {
      this.playerStats = { ...data.playerStats };
    }
    
    this.mineTier = data.mineTier || 1;
    this.isTutorialMode = data.tutorialMode ?? false;
    
    // Store diminishing returns modifier passed from TownHubScene
    if (data.diminishingReturnsModifier !== undefined) {
      this.hubDiminishingModifier = data.diminishingReturnsModifier;
    }

    // Store save data for return-to-hub flow
    this.returnSaveData = data.saveData;
    
    // Tutorial mode: infinite moves so player can't fail
    if (this.isTutorialMode) {
      this.movesRemaining = Infinity;
    } else {
      // Calculate moves based on strength (Task 12.3)
      // Base 8 moves + strength bonus (starts at 10 strength = 1 extra, scales up)
      this.movesRemaining = 8 + Math.floor(this.playerStats.strength / 10);
    }

    this.oreCollected.clear();
    this.comboMultiplier = 1;
    
    if (__DEV__) {
      console.log('MineScene initialized with stats:', this.playerStats);
      console.log('Tutorial mode:', this.isTutorialMode);
      console.log('Moves available:', this.isTutorialMode ? '∞' : this.movesRemaining);
      console.log('Diminishing returns modifier:', this.hubDiminishingModifier);
    }
  }

  create(): void {
    const width = this.cameras.main.width;

    // Background
    this.cameras.main.setBackgroundColor('#2c1810');

    // Title - show mine tier and primary ore
    const tierInfo = ORE_TYPES_BY_TIER[this.mineTier];
    const title = this.isTutorialMode
      ? 'Tutorial: Collect 2 Copper Ore!'
      : `${tierInfo.common.name} Mine - Clear Dirt to Collect Ore`;
    this.add.text(width / 2, 30, title, {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Stats display
    this.oreCountText = this.add.text(20, 70, 'Ore Collected: 0', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    this.movesText = this.add.text(20, 100, this.isTutorialMode ? 'Moves: ∞' : `Moves: ${this.movesRemaining}`, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    this.comboText = this.add.text(20, 130, '', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffff00',
    });

    // Create ore bucket visual (bottom right)
    this.createOreBucket();

    // Create grid
    this.createGrid();

    // Quit button
    this.createQuitButton();

    if (__DEV__) {
      console.log('MineScene created');
      console.log('=== INITIAL BOARD STATE ===');
      for (let row = 0; row < this.GRID_SIZE; row++) {
        const rowStr = [];
        for (let col = 0; col < this.GRID_SIZE; col++) {
          const tile = this.grid[row]?.[col];
          rowStr.push(tile ? tile.typeIndex : 'X');
        }
        console.log(`Row ${row}: [${rowStr.join(', ')}]`);
      }
    }
  }

  /**
   * Create the 8x8 grid of tiles
   * Start with all dirt blocks (no ore yet)
   * Task 12.1
   */
  private createGrid(): void {
    const width = this.cameras.main.width;
    const gridWidth = this.GRID_SIZE * (this.TILE_SIZE + this.TILE_SPACING);
    const startX = (width - gridWidth) / 2 + this.TILE_SIZE / 2;
    const startY = 180;

    // Initialize grid with only dirt blocks
    for (let row = 0; row < this.GRID_SIZE; row++) {
      this.grid[row] = [];
      for (let col = 0; col < this.GRID_SIZE; col++) {
        this.grid[row]![col] = this.createDirtTile(row, col, startX, startY);
      }
    }

    // Remove any initial matches
    this.removeInitialMatches();
  }

  /**
   * Create ore bucket visual
   */
  private createOreBucket(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    // Position in bottom-right corner
    const bucketX = width - 80;
    const bucketY = height - 80;
    
    this.oreBucketPos = { x: bucketX, y: bucketY };
    
    // Bucket container (rounded rectangle)
    const bucket = this.add.graphics();
    bucket.fillStyle(0x4a3728, 1); // Dark brown
    bucket.fillRoundedRect(bucketX - 35, bucketY - 25, 70, 50, 8);
    bucket.lineStyle(3, 0x2a1f1a, 1); // Darker brown border
    bucket.strokeRoundedRect(bucketX - 35, bucketY - 25, 70, 50, 8);
    
    // Ore icon in bucket
    const oreIcon = this.add.text(bucketX, bucketY, '◆', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#ffd700',
      fontStyle: 'bold',
    });
    oreIcon.setOrigin(0.5);
    
    // Label
    this.add.text(bucketX, bucketY + 40, 'ORE', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  /**
   * Create a dirt tile (matchable)
   */
  private createDirtTile(row: number, col: number, startX: number, startY: number): Tile {
    const x = startX + col * (this.TILE_SIZE + this.TILE_SPACING);
    const y = startY + row * (this.TILE_SIZE + this.TILE_SPACING);
    
    const dirtTypes = DIRT_TYPES_BY_TIER[this.mineTier];
    const typeIndex = Phaser.Math.Between(0, dirtTypes.length - 1);
    const dirt = dirtTypes[typeIndex]!;

    // Tile sprite (colored rectangle as placeholder)
    const sprite = this.add.rectangle(x, y, this.TILE_SIZE, this.TILE_SIZE, dirt.color);
    sprite.setStrokeStyle(2, 0x000000);
    sprite.setInteractive({ useHandCursor: true });

    // Symbol
    const text = this.add.text(x, y, dirt.symbol, {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    text.setOrigin(0.5);

    const tile: Tile = {
      tileType: 'dirt',
      typeIndex,
      row,
      col,
      sprite,
      text,
    };

    // Click handler
    sprite.on('pointerdown', () => this.onTileClick(tile));

    return tile;
  }

  /**
   * Create an ore tile (non-matchable, collectable)
   * Ore type depends on mine tier
   */
  private createOreTile(row: number, col: number, startX: number, startY: number): Tile {
    const x = startX + col * (this.TILE_SIZE + this.TILE_SPACING);
    const y = startY + row * (this.TILE_SIZE + this.TILE_SPACING);
    
    // Get ore types for this tier
    const tierOres = ORE_TYPES_BY_TIER[this.mineTier];
    
    // Apply luck to determine if we get rare or common ore
    // Base 85% common, 15% rare, improved by luck
    const luckBonus = this.playerStats.luck / 100;
    const rareChance = 0.15 + (luckBonus * 0.2); // Max ~35% rare at 100 luck
    
    const isRare = Math.random() < rareChance;
    const ore = isRare ? tierOres.rare : tierOres.common;

    // Ore sprite (with glow effect)
    const sprite = this.add.rectangle(x, y, this.TILE_SIZE, this.TILE_SIZE, ore.color);
    sprite.setStrokeStyle(3, 0x00ffff); // Cyan glow for ore
    sprite.setInteractive({ useHandCursor: true });

    // Symbol
    const text = this.add.text(x, y, ore.symbol, {
      fontFamily: 'Arial',
      fontSize: '36px',
      color: '#000000',
      fontStyle: 'bold',
    });
    text.setOrigin(0.5);

    const tile: Tile = {
      tileType: 'ore',
      oreId: ore.id,
      row,
      col,
      sprite,
      text,
    };

    // Click handler (ore doesn't swap, but we still need to handle clicks)
    sprite.on('pointerdown', () => this.onTileClick(tile));

    return tile;
  }

  /**
   * Remove any matches that exist in the initial grid
   */
  private removeInitialMatches(): void {
    let hadMatches = true;
    while (hadMatches) {
      hadMatches = false;
      
      for (let row = 0; row < this.GRID_SIZE; row++) {
        for (let col = 0; col < this.GRID_SIZE; col++) {
          const tile = this.grid[row]?.[col];
          if (!tile || tile.tileType !== 'dirt') continue;
          
          const matches = this.findMatches(row, col);
          if (matches.length >= 3) {
            // Replace this tile with a different dirt type
            const dirtTypes = DIRT_TYPES_BY_TIER[this.mineTier];
            const currentType = tile.typeIndex;
            let newType = Phaser.Math.Between(0, dirtTypes.length - 1);
            while (newType === currentType) {
              newType = Phaser.Math.Between(0, dirtTypes.length - 1);
            }
            
            tile.typeIndex = newType;
            const dirt = dirtTypes[newType]!;
            tile.sprite.setFillStyle(dirt.color);
            tile.text.setText(dirt.symbol);
            
            hadMatches = true;
          }
        }
      }
    }
  }

  /**
   * Handle tile click for swapping
   * Both dirt and ore can be swapped (ore can't match but can be moved strategically)
   * Task 12.1
   */
  private onTileClick(tile: Tile): void {
    if (this.isProcessing || this.movesRemaining <= 0) return;

    if (!this.selectedTile) {
      // First tile selected
      this.selectedTile = tile;
      tile.sprite.setStrokeStyle(4, 0xffff00); // Yellow selection highlight
    } else {
      // Second tile selected - attempt swap
      const isAdjacent = this.isAdjacent(this.selectedTile, tile);
      
      // Deselect first tile (restore original border)
      if (this.selectedTile.tileType === 'ore') {
        this.selectedTile.sprite.setStrokeStyle(3, 0x00ffff); // Restore cyan ore border
      } else {
        this.selectedTile.sprite.setStrokeStyle(2, 0x000000); // Restore dirt border
      }
      
      if (isAdjacent) {
        this.attemptSwap(this.selectedTile, tile);
      }
      
      this.selectedTile = null;
    }
  }

  /**
   * Check if two tiles are adjacent
   */
  private isAdjacent(tile1: Tile, tile2: Tile): boolean {
    const rowDiff = Math.abs(tile1.row - tile2.row);
    const colDiff = Math.abs(tile1.col - tile2.col);
    
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
  }

  /**
   * Attempt to swap two tiles
   * Works with both dirt and ore tiles
   * Task 12.2
   */
  private async attemptSwap(tile1: Tile, tile2: Tile): Promise<void> {
    this.isProcessing = true;
    
    const pos1 = { row: tile1.row, col: tile1.col };
    const pos2 = { row: tile2.row, col: tile2.col };
    
    // Save original state
    const tile1State = {
      tileType: tile1.tileType,
      typeIndex: tile1.typeIndex,
      oreId: tile1.oreId,
    };
    const tile2State = {
      tileType: tile2.tileType,
      typeIndex: tile2.typeIndex,
      oreId: tile2.oreId,
    };
    
    if (__DEV__) {
      console.log(`=== SWAP START ===`);
      console.log(`tile1: pos=(${pos1.row},${pos1.col}), tileType=${tile1State.tileType}, typeIndex=${tile1State.typeIndex}, oreId=${tile1State.oreId}`);
      console.log(`tile2: pos=(${pos2.row},${pos2.col}), tileType=${tile2State.tileType}, typeIndex=${tile2State.typeIndex}, oreId=${tile2State.oreId}`);
    }
    
    // SIMPLE: Swap all tile properties
    tile1.tileType = tile2State.tileType;
    tile1.typeIndex = tile2State.typeIndex;
    tile1.oreId = tile2State.oreId;
    
    tile2.tileType = tile1State.tileType;
    tile2.typeIndex = tile1State.typeIndex;
    tile2.oreId = tile1State.oreId;
    
    // Check for matches (only dirt can match)
    const matches1 = this.findMatches(pos1.row, pos1.col);
    const matches2 = this.findMatches(pos2.row, pos2.col);
    const allMatches = [...matches1, ...matches2];
    
    if (__DEV__) console.log(`After swap check: matches1=${matches1.length}, matches2=${matches2.length}`);
    
    if (allMatches.length === 0) {
      // No matches - swap back
      if (__DEV__) console.log('No matches, reverting swap');
      tile1.tileType = tile1State.tileType;
      tile1.typeIndex = tile1State.typeIndex;
      tile1.oreId = tile1State.oreId;
      
      tile2.tileType = tile2State.tileType;
      tile2.typeIndex = tile2State.typeIndex;
      tile2.oreId = tile2State.oreId;
      
      this.isProcessing = false;
    } else {
      // Valid move!
      if (__DEV__) console.log(`Valid match! Processing ${allMatches.length} matched tiles`);
      
      if (!this.isTutorialMode) {
        this.movesRemaining--;
        this.movesText.setText(`Moves: ${this.movesRemaining}`);
      }
      
      // Update visuals to show the swapped types
      this.updateTileVisual(tile1);
      this.updateTileVisual(tile2);
      
      // Process matches
      await this.processMatches();
      
      this.isProcessing = false;
      
      // Check for tutorial completion (got enough copper ore)
      if (this.isTutorialMode && this.checkTutorialGoalMet()) {
        this.endTutorialSession();
        return;
      }
      
      // Check for game over (normal mode only)
      if (!this.isTutorialMode && this.movesRemaining <= 0) {
        this.endGame();
      }
    }
  }

  /**
   * Update tile visual to match its type
   * Destroys and recreates the sprite and text to ensure visual update
   */
  private updateTileVisual(tile: Tile): void {
    if (__DEV__) console.log(`updateTileVisual called for tile at (${tile.row},${tile.col}), tileType=${tile.tileType}, typeIndex=${tile.typeIndex}, oreId=${tile.oreId}`);
    
    // Calculate correct screen position from tile's grid position
    const width = this.cameras.main.width;
    const gridWidth = this.GRID_SIZE * (this.TILE_SIZE + this.TILE_SPACING);
    const startX = (width - gridWidth) / 2 + this.TILE_SIZE / 2;
    const startY = 180;
    
    const x = startX + tile.col * (this.TILE_SIZE + this.TILE_SPACING);
    const y = startY + tile.row * (this.TILE_SIZE + this.TILE_SPACING);
    
    const isInteractive = tile.sprite.input !== null;
    
    // Destroy old graphics
    tile.sprite.destroy();
    tile.text.destroy();
    
    if (tile.tileType === 'dirt') {
      const dirtTypes = DIRT_TYPES_BY_TIER[this.mineTier];
      const dirt = dirtTypes[tile.typeIndex!]!;
      if (__DEV__) console.log(`  Creating dirt: ${dirt.name} (${dirt.color.toString(16)}) symbol=${dirt.symbol}`);
      
      // Create new sprite
      tile.sprite = this.add.rectangle(x, y, this.TILE_SIZE, this.TILE_SIZE, dirt.color);
      tile.sprite.setStrokeStyle(2, 0x000000);
      if (isInteractive) {
        tile.sprite.setInteractive({ useHandCursor: true });
        tile.sprite.on('pointerdown', () => this.onTileClick(tile));
      }
      
      // Create new text
      tile.text = this.add.text(x, y, dirt.symbol, {
        fontFamily: 'Arial',
        fontSize: '32px',
        color: '#ffffff',
        fontStyle: 'bold',
      });
      tile.text.setOrigin(0.5);
    } else {
      // Find ore by ID
      const ore = this.getOreById(tile.oreId!);
      if (__DEV__) console.log(`  Creating ore: ${ore.name} (${ore.color.toString(16)}) symbol=${ore.symbol}`);
      
      // Create new sprite
      tile.sprite = this.add.rectangle(x, y, this.TILE_SIZE, this.TILE_SIZE, ore.color);
      tile.sprite.setStrokeStyle(3, 0x00ffff); // Cyan glow for ore
      if (isInteractive) {
        tile.sprite.setInteractive({ useHandCursor: true });
        tile.sprite.on('pointerdown', () => this.onTileClick(tile));
      }
      
      // Create new text
      tile.text = this.add.text(x, y, ore.symbol, {
        fontFamily: 'Arial',
        fontSize: '36px',
        color: '#000000',
        fontStyle: 'bold',
      });
      tile.text.setOrigin(0.5);
    }
    
    if (__DEV__) console.log(`  New sprite created at (${tile.sprite.x}, ${tile.sprite.y}) with color ${tile.sprite.fillColor?.toString(16)}`);
  }

  /**
   * Get ore definition by ID
   */
  private getOreById(oreId: string) {
    for (const tier of [1, 2, 3] as const) {
      const tierOres = ORE_TYPES_BY_TIER[tier];
      if (tierOres.common.id === oreId) return tierOres.common;
      if (tierOres.rare.id === oreId) return tierOres.rare;
    }
    throw new Error(`Unknown ore ID: ${oreId}`);
  }

  /**
   * Find matches for a tile (horizontal and vertical)
   * Only dirt blocks can match, ore doesn't match
   * Task 12.2
   */
  private findMatches(row: number, col: number): Tile[] {
    const tile = this.grid[row]?.[col];
    if (__DEV__) console.log(`findMatches(${row},${col}): tile exists? ${!!tile}, type: ${tile?.tileType}, typeIndex: ${tile?.typeIndex}`);
    
    if (!tile || tile.tileType !== 'dirt') return [];
    
    const matches: Tile[] = [];
    const typeIndex = tile.typeIndex;
    
    // Check horizontal
    const horizontalMatches = [tile];
    
    // Check left
    for (let c = col - 1; c >= 0; c--) {
      const checkTile = this.grid[row]?.[c];
      if (__DEV__) console.log(`  Check left (${row},${c}): typeIndex ${checkTile?.typeIndex} vs ${typeIndex}`);
      if (checkTile && checkTile.tileType === 'dirt' && checkTile.typeIndex === typeIndex) {
        horizontalMatches.push(checkTile);
      } else {
        break;
      }
    }
    
    // Check right
    for (let c = col + 1; c < this.GRID_SIZE; c++) {
      const checkTile = this.grid[row]?.[c];
      if (__DEV__) console.log(`  Check right (${row},${c}): typeIndex ${checkTile?.typeIndex} vs ${typeIndex}`);
      if (checkTile && checkTile.tileType === 'dirt' && checkTile.typeIndex === typeIndex) {
        horizontalMatches.push(checkTile);
      } else {
        break;
      }
    }
    
    if (__DEV__) console.log(`  Horizontal matches: ${horizontalMatches.length}`);
    if (horizontalMatches.length >= 3) {
      matches.push(...horizontalMatches);
    }
    
    // Check vertical
    const verticalMatches = [tile];
    
    // Check up
    for (let r = row - 1; r >= 0; r--) {
      const checkTile = this.grid[r]?.[col];
      if (__DEV__) console.log(`  Check up (${r},${col}): typeIndex ${checkTile?.typeIndex} vs ${typeIndex}`);
      if (checkTile && checkTile.tileType === 'dirt' && checkTile.typeIndex === typeIndex) {
        verticalMatches.push(checkTile);
      } else {
        break;
      }
    }
    
    // Check down
    for (let r = row + 1; r < this.GRID_SIZE; r++) {
      const checkTile = this.grid[r]?.[col];
      if (__DEV__) console.log(`  Check down (${r},${col}): typeIndex ${checkTile?.typeIndex} vs ${typeIndex}`);
      if (checkTile && checkTile.tileType === 'dirt' && checkTile.typeIndex === typeIndex) {
        verticalMatches.push(checkTile);
      } else {
        break;
      }
    }
    
    if (__DEV__) console.log(`  Vertical matches: ${verticalMatches.length}`);
    if (verticalMatches.length >= 3) {
      matches.push(...verticalMatches);
    }
    
    // Remove duplicates
    const result = Array.from(new Set(matches));
    if (__DEV__) console.log(`  Total unique matches: ${result.length}`);
    return result;
  }

  /**
   * Process all matches and continue cascading
   * Collect ore that reaches the bottom row
   * Task 12.2
   */
  private async processMatches(): Promise<void> {
    let hadMatches = true;
    this.comboMultiplier = 1;
    
    while (hadMatches) {
      hadMatches = false;
      const allMatches: Tile[] = [];
      
      // Find all matches (only dirt)
      for (let row = 0; row < this.GRID_SIZE; row++) {
        for (let col = 0; col < this.GRID_SIZE; col++) {
          const matches = this.findMatches(row, col);
          if (matches.length >= 3) {
            matches.forEach(m => {
              if (!allMatches.includes(m)) {
                allMatches.push(m);
              }
            });
          }
        }
      }
      
      if (allMatches.length > 0) {
        hadMatches = true;
        
        // Show combo
        if (this.comboMultiplier > 1) {
          this.comboText.setText(`Combo x${this.comboMultiplier.toFixed(1)}!`);
        }
        
        // Increment combo
        this.comboMultiplier += 0.5;
        
        // Remove matched tiles
        await this.removeMatches(allMatches);
        
        // Apply gravity (ore falls down)
        await this.applyGravity();
        
        // Collect ore that reached the bottom
        this.collectOreAtBottom();
        
        // Apply gravity again - tiles above collected ore should fall down
        await this.applyGravity();
        
        // Fill empty spaces with new tiles (dirt or ore)
        await this.fillEmptySpaces();
      } else {
        // No more matches - reset combo
        this.comboMultiplier = 1;
        this.comboText.setText('');
        
        // Final check for ore at bottom
        this.collectOreAtBottom();
      }
    }
  }

  /**
   * Collect ore tiles that have reached the bottom row
   * Animate them flying to the ore bucket
   */
  private collectOreAtBottom(): void {
    const bottomRow = this.GRID_SIZE - 1;
    let collectedAny = false;
    
    for (let col = 0; col < this.GRID_SIZE; col++) {
      const tile = this.grid[bottomRow]?.[col];
      if (tile && tile.tileType === 'ore') {
        // Collect this ore
        const ore = this.getOreById(tile.oreId!);
        const currentCount = this.oreCollected.get(ore.id) || 0;
        this.oreCollected.set(ore.id, currentCount + 1);
        
        // Animate ore flying to bucket
        this.tweens.add({
          targets: [tile.sprite, tile.text],
          x: this.oreBucketPos.x,
          y: this.oreBucketPos.y,
          scale: 0.3,
          alpha: 0.8,
          duration: 400,
          ease: 'Power2',
          onComplete: () => {
            // Clean up after animation
            tile.sprite.destroy();
            tile.text.destroy();
          }
        });
        
        // Show +1 text at bucket
        const plusText = this.add.text(this.oreBucketPos.x, this.oreBucketPos.y - 30, '+1', {
          fontFamily: 'Arial',
          fontSize: '20px',
          color: '#' + ore.color.toString(16).padStart(6, '0'),
          fontStyle: 'bold',
        });
        plusText.setOrigin(0.5);
        
        this.tweens.add({
          targets: plusText,
          y: this.oreBucketPos.y - 50,
          alpha: 0,
          duration: 600,
          ease: 'Power1',
          onComplete: () => plusText.destroy()
        });
        
        // Remove from grid
        this.grid[bottomRow]![col] = null;
        
        collectedAny = true;
      }
    }
    
    if (collectedAny) {
      this.updateOreCountDisplay();
    }
  }

  /**
   * Update the ore count display
   */
  private updateOreCountDisplay(): void {
    const total = Array.from(this.oreCollected.values()).reduce((sum, count) => sum + count, 0);
    let displayText = `Ore Collected: ${total}`;
    
    if (this.oreCollected.size > 0) {
      displayText += ' (';
      const details: string[] = [];
      this.oreCollected.forEach((count, oreId) => {
        try {
          const ore = this.getOreById(oreId);
          details.push(`${ore.name}:${count}`);
        } catch (e) {
          // Skip unknown ore IDs
        }
      });
      displayText += details.join(', ') + ')';
    }

    // In tutorial mode, show progress toward goal
    if (this.isTutorialMode) {
      const copperCount = this.oreCollected.get('copper') || 0;
      displayText += ` — Goal: ${copperCount}/${this.TUTORIAL_ORE_GOAL} Copper`;
    }
    
    this.oreCountText.setText(displayText);
  }

  /**
   * Remove matched tiles
   */
  private async removeMatches(matches: Tile[]): Promise<void> {
    return new Promise((resolve) => {
      matches.forEach(tile => {
        this.tweens.add({
          targets: [tile.sprite, tile.text],
          alpha: 0,
          scale: 0.5,
          duration: 200,
        });
        
        // Mark as removed
        if (this.grid[tile.row]) {
          this.grid[tile.row]![tile.col] = null;
        }
      });
      
      this.time.delayedCall(250, () => resolve());
    });
  }

  /**
   * Apply gravity - tiles fall down
   * Task 12.2
   */
  private async applyGravity(): Promise<void> {
    return new Promise((resolve) => {
      for (let col = 0; col < this.GRID_SIZE; col++) {
        // Start from bottom and move up
        let emptyRow = this.GRID_SIZE - 1;
        
        for (let row = this.GRID_SIZE - 1; row >= 0; row--) {
          const tile = this.grid[row]?.[col];
          
          if (tile) {
            if (row !== emptyRow) {
              // Move tile down
              if (this.grid[emptyRow]) {
                this.grid[emptyRow]![col] = tile;
              }
              if (this.grid[row]) {
                this.grid[row]![col] = null;
              }
              
              tile.row = emptyRow;
              
              // Animate
              const newY = 180 + emptyRow * (this.TILE_SIZE + this.TILE_SPACING);
              this.tweens.add({
                targets: [tile.sprite, tile.text],
                y: newY,
                duration: 200,
              });
            }
            
            emptyRow--;
          }
        }
      }
      
      this.time.delayedCall(250, () => resolve());
    });
  }

  /**
   * Fill empty spaces with new tiles (dirt or ore based on chance)
   * Task 12.2
   */
  private async fillEmptySpaces(): Promise<void> {
    return new Promise((resolve) => {
      const width = this.cameras.main.width;
      const gridWidth = this.GRID_SIZE * (this.TILE_SIZE + this.TILE_SPACING);
      const startX = (width - gridWidth) / 2 + this.TILE_SIZE / 2;
      const startY = 180;
      
      for (let row = 0; row < this.GRID_SIZE; row++) {
        for (let col = 0; col < this.GRID_SIZE; col++) {
          if (!this.grid[row]?.[col]) {
            // Determine if this should be ore or dirt
            // Apply luck bonus to ore spawn chance (Task 12.3)
            const luckBonus = (this.playerStats.luck / 100) * 0.1; // Max +10% at 100 luck
            const oreChance = this.BASE_ORE_CHANCE + luckBonus;
            const spawnOre = Math.random() < oreChance;
            
            // Create new tile
            const tile = spawnOre 
              ? this.createOreTile(row, col, startX, startY)
              : this.createDirtTile(row, col, startX, startY);
            
            // Start above the grid
            const startYPos = startY - (this.TILE_SIZE + this.TILE_SPACING) * 3;
            tile.sprite.setPosition(tile.sprite.x, startYPos);
            tile.text.setPosition(tile.text.x, startYPos);
            tile.sprite.setAlpha(0);
            tile.text.setAlpha(0);
            
            if (this.grid[row]) {
              this.grid[row]![col] = tile;
            }
            
            // Animate falling in
            const finalY = startY + row * (this.TILE_SIZE + this.TILE_SPACING);
            this.tweens.add({
              targets: [tile.sprite, tile.text],
              y: finalY,
              alpha: 1,
              duration: 300,
              delay: col * 50,
            });
          }
        }
      }
      
      this.time.delayedCall(500, () => resolve());
    });
  }

  /**
   * End the game and show results
   * Task 12.4
   */
  /**
   * Check if the tutorial ore goal has been met (2 copper ore)
   */
  private checkTutorialGoalMet(): boolean {
    const copperCount = this.oreCollected.get('copper') || 0;
    return copperCount >= this.TUTORIAL_ORE_GOAL;
  }

  /**
   * End the tutorial mine session with a success message.
   * Skips normal scoring — just celebrates and returns to town.
   */
  private endTutorialSession(): void {
    if (__DEV__) console.log('Tutorial mine session complete! Copper collected:', this.oreCollected.get('copper'));

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Overlay
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.8);
    overlay.setOrigin(0);

    // Success box
    const boxWidth = 420;
    const boxHeight = 260;
    const box = this.add.graphics();
    box.fillStyle(0x2c1810, 1);
    box.fillRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 16);
    box.lineStyle(3, 0xffd700, 1);
    box.strokeRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 16);

    // Title
    this.add.text(width / 2, height / 2 - 80, '⛏️ Great Work!', {
      fontFamily: 'Arial', fontSize: '28px', color: '#ffd700', fontStyle: 'bold',
    }).setOrigin(0.5);

    // Message
    this.add.text(width / 2, height / 2 - 30, `You collected ${this.TUTORIAL_ORE_GOAL} Copper Ore!`, {
      fontFamily: 'Arial', fontSize: '20px', color: '#ffffff',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 10, 'Bring these back to Bjorn\nto craft your first tool.', {
      fontFamily: 'Arial', fontSize: '16px', color: '#c4b59d', align: 'center', lineSpacing: 6,
    }).setOrigin(0.5);

    // Continue button
    const continueButton = this.add.text(width / 2, height / 2 + 80, 'Return to Town', {
      fontFamily: 'Arial', fontSize: '22px', color: '#ffffff',
      backgroundColor: '#8b7355', padding: { x: 28, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    continueButton.on('pointerover', () => { continueButton.setScale(1.1); });
    continueButton.on('pointerout', () => { continueButton.setScale(1.0); });
    continueButton.on('pointerup', () => {
      this.scene.start('TownHubScene', {
        saveData: this.returnSaveData,
        startTutorial: true,
        tutorialReturnStep: 'tutorial_craft_tool',
      });
    });
  }

  private endGame(): void {
    if (__DEV__) console.log('Game Over! Ore collected:', this.oreCollected);
    
    // Calculate score based on ore collected (weighted by ore value)
    let totalValue = 0;
    
    this.oreCollected.forEach((count, oreId) => {
      try {
        const ore = this.getOreById(oreId);
        totalValue += count * ore.value;
      } catch (e) {
        // Skip unknown ore IDs
      }
    });
    
    // Normalize score
    const normalizedScore = this.performanceCalc.normalizeScore(totalValue, 'mine');
    const tier = this.performanceCalc.calculateRewardTier(normalizedScore, 'mine', this.playerStats);
    const rewards = this.performanceCalc.generateRewards(tier, 'mine', this.playerStats.luck);
    
    // Apply diminishing returns modifier
    this.diminishingReturns.recordPlay('mine');
    const dropRateModifier = this.diminishingReturns.getDropRateModifier('mine', 0) / 100;
    const adjustedRewards = rewards.map(r => ({
      ...r,
      quantity: Math.max(1, Math.round(r.quantity * dropRateModifier))
    }));
    
    if (__DEV__) {
      console.log('Total ore value:', totalValue);
      console.log('Normalized score:', normalizedScore);
      console.log('Tier:', tier.name);
      console.log('Rewards:', adjustedRewards);
    }
    
    // Show results screen
    this.showResultsScreen(tier.name, adjustedRewards);
  }

  /**
   * Show results screen with rewards
   */
  private showResultsScreen(tierName: string, rewards: GeneratedReward[]): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    // Overlay
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.8);
    overlay.setOrigin(0);
    
    // Results box
    const boxWidth = 450;
    const boxHeight = 450;
    const box = this.add.graphics();
    box.fillStyle(0x3a5a40, 1);
    box.fillRoundedRect(
      width / 2 - boxWidth / 2,
      height / 2 - boxHeight / 2,
      boxWidth,
      boxHeight,
      15
    );
    box.lineStyle(4, 0xffd700, 1);
    box.strokeRoundedRect(
      width / 2 - boxWidth / 2,
      height / 2 - boxHeight / 2,
      boxWidth,
      boxHeight,
      15
    );
    
    // Title
    this.add.text(width / 2, height / 2 - 180, 'Mining Complete!', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    
    // Ore collected summary
    let yOffset = height / 2 - 130;
    this.add.text(width / 2, yOffset, 'Ore Collected:', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    }).setOrigin(0.5);
    
    yOffset += 30;
    if (this.oreCollected.size > 0) {
      this.oreCollected.forEach((count, oreId) => {
        try {
          const ore = this.getOreById(oreId);
          this.add.text(width / 2, yOffset, `${ore.name}: ${count}`, {
            fontFamily: 'Arial',
            fontSize: '18px',
            color: '#' + ore.color.toString(16).padStart(6, '0'),
          }).setOrigin(0.5);
          yOffset += 25;
        } catch (e) {
          // Skip unknown ore IDs
        }
      });
    } else {
      this.add.text(width / 2, yOffset, 'None', {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#888888',
      }).setOrigin(0.5);
      yOffset += 25;
    }
    
    // Tier
    yOffset += 10;
    this.add.text(width / 2, yOffset, `Performance: ${tierName}`, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#90ee90',
    }).setOrigin(0.5);
    
    // Rewards
    yOffset += 35;
    this.add.text(width / 2, yOffset, 'Additional Rewards:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    }).setOrigin(0.5);
    
    yOffset += 25;
    rewards.forEach((reward) => {
      this.add.text(
        width / 2,
        yOffset,
        `${reward.quantity}x ${reward.resourceId}`,
        {
          fontFamily: 'Arial',
          fontSize: '16px',
          color: '#d4a574',
        }
      ).setOrigin(0.5);
      yOffset += 22;
    });
    
    // Continue button
    const buttonY = height / 2 + 180;
    const continueButton = this.add.text(width / 2, buttonY, 'Continue', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffffff',
      backgroundColor: '#8b7355',
      padding: { x: 30, y: 12 },
    });
    continueButton.setOrigin(0.5);
    continueButton.setInteractive({ useHandCursor: true });
    
    continueButton.on('pointerover', () => {
      continueButton.setScale(1.1);
    });
    
    continueButton.on('pointerout', () => {
      continueButton.setScale(1.0);
    });
    
    continueButton.on('pointerup', () => {
      // Check if this was a tutorial mine session (Task 23.1)
      const isTutorialMine = this.returnSaveData?.gameFlags?.tutorialStep === 'tutorial_first_mine'
        || this.returnSaveData?.gameFlags?.tutorial_met_bjorn === true
           && !this.returnSaveData?.gameFlags?.tutorial_first_mine_done;
      this.scene.start('TownHubScene', {
        saveData: this.returnSaveData,
        startTutorial: isTutorialMine,
        tutorialReturnStep: isTutorialMine ? 'tutorial_craft_tool' : undefined,
      });
    });
  }

  /**
   * Create quit button (touch-friendly with min 44px hit area - Task 25.2)
   */
  private createQuitButton(): void {
    const width = this.cameras.main.width;
    
    const quitButton = this.add.text(width - 20, 20, 'Quit', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: '#8b0000',
      padding: { x: 15, y: 12 },
    });
    quitButton.setOrigin(1, 0);
    quitButton.setInteractive({ useHandCursor: true });
    
    // Touch feedback - visual highlight on press
    quitButton.on('pointerdown', () => {
      quitButton.setScale(0.95);
      quitButton.setAlpha(0.8);
    });
    
    quitButton.on('pointerover', () => {
      quitButton.setScale(1.05);
    });
    
    quitButton.on('pointerout', () => {
      quitButton.setScale(1.0);
      quitButton.setAlpha(1.0);
    });
    
    quitButton.on('pointerup', () => {
      quitButton.setScale(1.0);
      quitButton.setAlpha(1.0);
      this.endGame();
    });
  }
}
