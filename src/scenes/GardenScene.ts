/**
 * GardenScene - Garden Mini-Game
 * 
 * Plant seeds in a grid, wait for growth, harvest crops for resources and seeds.
 * Implements the garden breeding system with selective breeding mechanics.
 * 
 * Requirements covered:
 * - 1.7: Garden planting/harvesting mechanics
 * - 2.1: Garden with plot grid rendering
 * - 18.2: Session-based gameplay (time limited)
 * - 12.2, 12.6, 12.7, 12.10: Player stats affect performance
 * - 18.3: Session completion with rewards
 * 
 * Tasks: 13.1
 */

import Phaser from 'phaser';
import { PlayerStats, SeedAttributes } from '../types';
import { generateHarvestedSeeds, createStoreBoughtSeed, createHarvestedSeed, calculateCropYield } from '../systems/GardenBreedingSystem';
import { InventoryManager } from '../managers/InventoryManager';

// Garden plot configuration
const GRID_COLS = 4;
const BASE_PLOTS = 16; // 4x4 grid
const PLOT_SIZE = 70;
const PLOT_SPACING = 10;

// Growth stages
enum GrowthStage {
  EMPTY = 'empty',
  SEED = 'seed',
  SPROUT = 'sprout',
  GROWING = 'growing',
  MATURE = 'mature'
}

// Crop varieties available in seed shop
const CROP_VARIETIES = [
  { id: 'lettuce', name: 'Lettuce', color: 0x90ee90, baseYield: 2, price: 8, growthTimeSeconds: 120 }, // 2 minutes - quick starter
  { id: 'carrot', name: 'Carrot', color: 0xff8c00, baseYield: 3, price: 10, growthTimeSeconds: 300 }, // 5 minutes
  { id: 'tomato', name: 'Tomato', color: 0xff6347, baseYield: 4, price: 15, growthTimeSeconds: 600 }, // 10 minutes
  { id: 'potato', name: 'Potato', color: 0xd2b48c, baseYield: 5, price: 20, growthTimeSeconds: 1200 }, // 20 minutes
] as const;

interface Plot {
  row: number;
  col: number;
  isEmpty: boolean;
  seedAttributes?: SeedAttributes;
  growthStage: GrowthStage;
  plantedTimestamp: number; // Real timestamp when planted (Date.now())
  maturityTimestamp: number; // Real timestamp when mature
  sprite: Phaser.GameObjects.Rectangle;
  iconText: Phaser.GameObjects.Text;
  stageText: Phaser.GameObjects.Text;
}

// Serializable plot state for saving
interface PlotState {
  row: number;
  col: number;
  isEmpty: boolean;
  seedAttributes?: SeedAttributes;
  growthStage: GrowthStage;
  plantedTimestamp: number;
  maturityTimestamp: number;
}

export default class GardenScene extends Phaser.Scene {
  private plots: Plot[][] = [];
  private cropsHarvested: number = 0;
  
  private harvestCountText!: Phaser.GameObjects.Text;
  private coinsText!: Phaser.GameObjects.Text;
  private activeSeedText!: Phaser.GameObjects.Text;
  private shopButton!: Phaser.GameObjects.Rectangle;
  private shopButtonText!: Phaser.GameObjects.Text;
  private shopPanel!: Phaser.GameObjects.Container;
  private isShopOpen: boolean = false;
  
  // Active seed selection
  private activeSeedType: typeof CROP_VARIETIES[number] = CROP_VARIETIES[0]; // Default to first crop
  
  private playerStats: PlayerStats = {
    strength: 20,
    intelligence: 20,
    speed: 20,
    luck: 20,
    charisma: 20,
  };
  
  private updateInterval?: Phaser.Time.TimerEvent;
  
  // Inventory management
  private inventory!: InventoryManager;
  private playerCoins: number = 100; // Starting coins for demo
  
  // Hub-passed diminishing returns modifier (from SceneTransitionManager)
  private _hubDiminishingModifier: number = 100;
  // Save data for return-to-hub flow
  private returnSaveData: any = undefined;

  constructor() {
    super({ key: 'GardenScene' });
  }

  init(data: { playerStats?: PlayerStats; inventory?: InventoryManager; coins?: number; saveData?: any; diminishingReturnsModifier?: number; equippedToolId?: string; locationId?: string }): void {
    // Store save data for return-to-hub flow
    this.returnSaveData = data.saveData;
    
    // Store diminishing returns modifier from hub
    if (data.diminishingReturnsModifier !== undefined) {
      this._hubDiminishingModifier = data.diminishingReturnsModifier;
    }

    // Try to load garden state from localStorage
    let gardenState = null;
    try {
      const saved = localStorage.getItem('gardenState');
      if (saved) {
        gardenState = JSON.parse(saved);
        if (__DEV__) console.log('Loaded garden state from localStorage');
      }
    } catch (error) {
      console.error('Failed to load garden state:', error);
    }
    
    if (data.playerStats) {
      this.playerStats = { ...data.playerStats };
    }
    
    // Initialize or receive inventory (singleton)
    this.inventory = data.inventory || InventoryManager.getInstance();
    
    // Initialize from saved garden state if available
    if (gardenState) {
      this.playerCoins = gardenState.coins;
      const savedSeed = CROP_VARIETIES.find(c => c.id === gardenState.activeSeedId);
      if (savedSeed) {
        this.activeSeedType = savedSeed;
      }
      (this as any).savedGardenState = gardenState.plots;
      if (__DEV__) console.log('Loaded saved garden state with', gardenState.plots.length, 'plots, coins:', gardenState.coins);
    } else {
      // Initialize coins (default 100 for demo, would come from save data)
      this.playerCoins = data.coins ?? 100;
    }
    
    this.cropsHarvested = 0;
    this.isShopOpen = false;
    
    if (__DEV__) console.log('GardenScene initialized with stats:', this.playerStats);
    if (__DEV__) console.log('Starting coins:', this.playerCoins);
  }

  create(): void {
    const width = this.cameras.main.width;

    // Background
    this.cameras.main.setBackgroundColor('#3d5a3d');

    // Title
    this.add.text(width / 2, 30, 'Garden - Idle Farming', {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Stats display
    this.harvestCountText = this.add.text(20, 70, 'Harvested: 0', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });
    
    this.coinsText = this.add.text(20, 100, `Coins: ${this.playerCoins}`, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffd700',
    });
    
    // Active seed display
    this.activeSeedText = this.add.text(20, 130, `Active: ${this.activeSeedType.name} (${this.activeSeedType.price} coins)`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#90ee90',
    });

    // Seed shop button (top right)
    this.createShopButton();
    
    // Sell all crops button (below shop button)
    this.createSellButton();

    // Create plot grid
    this.createPlotGrid();
    
    // Restore saved state if available
    if ((this as any).savedGardenState) {
      this.restoreGardenState((this as any).savedGardenState);
      delete (this as any).savedGardenState;
    }

    // Create seed shop panel (hidden initially)
    this.createShopPanel();

    // Back button
    this.createBackButton();

    // Start periodic update to check crop growth
    this.startUpdateLoop();

    if (__DEV__) console.log('GardenScene created');
  }

  /**
   * Create the seed shop button
   * Task 13.1
   */
  private createShopButton(): void {
    const width = this.cameras.main.width;
    
    // Shop button (touch-friendly size 200×50 - Task 25.2)
    this.shopButton = this.add.rectangle(width - 120, 80, 200, 50, 0x8b7355);
    this.shopButton.setStrokeStyle(3, 0x4a3f2f);
    this.shopButton.setInteractive({ useHandCursor: true });
    
    this.shopButtonText = this.add.text(width - 120, 80, '🌱 Select Seed', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    this.shopButtonText.setOrigin(0.5);
    
    // Touch feedback (Task 25.2)
    this.shopButton.on('pointerdown', () => {
      this.shopButton.setScale(0.95);
      this.shopButton.setStrokeStyle(3, 0xffff00);
      this.toggleShop();
    });
    
    this.shopButton.on('pointerup', () => {
      this.shopButton.setScale(1.0);
      this.shopButton.setStrokeStyle(3, 0x4a3f2f);
    });
    
    this.shopButton.on('pointerover', () => {
      this.shopButton.setFillStyle(0xa08968);
    });
    
    this.shopButton.on('pointerout', () => {
      this.shopButton.setFillStyle(0x8b7355);
      this.shopButton.setScale(1.0);
      this.shopButton.setStrokeStyle(3, 0x4a3f2f);
    });
  }

  /**
   * Create sell all crops button
   */
  private createSellButton(): void {
    const width = this.cameras.main.width;
    
    // Sell button (below shop button)
    const sellButton = this.add.rectangle(width - 120, 140, 200, 50, 0x2e8b57);
    sellButton.setStrokeStyle(3, 0x1f5a3a);
    sellButton.setInteractive({ useHandCursor: true });
    
    const sellButtonText = this.add.text(width - 120, 140, '💰 Sell All Crops', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    sellButtonText.setOrigin(0.5);
    
    // Click handler
    sellButton.on('pointerdown', () => this.sellAllCrops());
    
    // Hover effect
    sellButton.on('pointerover', () => {
      sellButton.setFillStyle(0x3cb371);
    });
    
    sellButton.on('pointerout', () => {
      sellButton.setFillStyle(0x2e8b57);
    });
  }

  /**
   * Create the plot grid (4×4 initially, expandable with strength)
   * Task 13.1
   */
  private createPlotGrid(): void {
    const width = this.cameras.main.width;
    
    // Calculate grid dimensions based on strength
    const extraPlots = Math.floor(this.playerStats.strength / 20) * 2;
    const totalPlots = BASE_PLOTS + extraPlots;
    
    // For simplicity, expand rows first (4x4 -> 4x5 -> 4x6, etc)
    const cols = GRID_COLS;
    const rows = Math.ceil(totalPlots / cols);
    
    const gridWidth = cols * (PLOT_SIZE + PLOT_SPACING);
    const startX = (width - gridWidth) / 2 + PLOT_SIZE / 2;
    const startY = 200;

    // Initialize grid
    for (let row = 0; row < rows; row++) {
      this.plots[row] = [];
      for (let col = 0; col < cols; col++) {
        // Check if this plot should exist (based on total plots)
        const plotIndex = row * cols + col;
        if (plotIndex >= totalPlots) continue;
        
        this.plots[row]![col] = this.createPlot(row, col, startX, startY);
      }
    }
    
    if (__DEV__) console.log(`Created ${totalPlots} plots in ${rows}x${cols} grid`);
  }

  /**
   * Create a single plot
   * Task 13.1
   */
  private createPlot(row: number, col: number, startX: number, startY: number): Plot {
    const x = startX + col * (PLOT_SIZE + PLOT_SPACING);
    const y = startY + row * (PLOT_SIZE + PLOT_SPACING);

    // Plot sprite (brown rectangle for empty plot)
    const sprite = this.add.rectangle(x, y, PLOT_SIZE, PLOT_SIZE, 0x4b3621);
    sprite.setStrokeStyle(2, 0x2a1f1a);
    sprite.setInteractive({ useHandCursor: true });

    // Icon text (shows crop or growth stage)
    const iconText = this.add.text(x, y - 10, '', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    iconText.setOrigin(0.5);

    // Stage text (shows growth stage name)
    const stageText = this.add.text(x, y + 20, '', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#cccccc',
    });
    stageText.setOrigin(0.5);

    const plot: Plot = {
      row,
      col,
      isEmpty: true,
      growthStage: GrowthStage.EMPTY,
      plantedTimestamp: 0,
      maturityTimestamp: 0,
      sprite,
      iconText,
      stageText,
    };

    // Click handler
    sprite.on('pointerdown', () => this.onPlotClick(plot));

    // Update visual
    this.updatePlotVisual(plot);

    return plot;
  }

  /**
   * Update plot visual based on growth stage
   * Task 13.1
   */
  private updatePlotVisual(plot: Plot): void {
    switch (plot.growthStage) {
      case GrowthStage.EMPTY:
        plot.sprite.setFillStyle(0x4b3621); // Brown soil
        plot.iconText.setText('');
        plot.stageText.setText('Empty');
        plot.stageText.setColor('#ffffff'); // Reset to white
        break;
        
      case GrowthStage.SEED:
        plot.sprite.setFillStyle(0x5a4a3a); // Darker soil (planted)
        plot.iconText.setText('·');
        plot.stageText.setText('Seed');
        plot.stageText.setColor('#ffffff'); // White
        break;
        
      case GrowthStage.SPROUT:
        plot.sprite.setFillStyle(0x6b5a4a); // Soil with sprout
        plot.iconText.setText('🌱');
        plot.stageText.setText('Sprout');
        plot.stageText.setColor('#ffffff'); // White
        break;
        
      case GrowthStage.GROWING:
        plot.sprite.setFillStyle(0x7b6a5a); // Growing
        plot.iconText.setText('🌿');
        plot.stageText.setText('Growing');
        plot.stageText.setColor('#ffffff'); // White
        break;
        
      case GrowthStage.MATURE:
        plot.sprite.setFillStyle(0x8b7a6a); // Mature
        // Show crop-specific icon based on variety
        const variety = plot.seedAttributes?.variety || 'unknown';
        const icon = this.getCropIcon(variety);
        plot.iconText.setText(icon);
        plot.stageText.setText('✓ Mature');
        plot.stageText.setColor('#00ff00'); // Green for ready to harvest
        break;
    }
  }

  /**
   * Get icon for crop variety
   */
  private getCropIcon(variety: string): string {
    const icons: Record<string, string> = {
      carrot: '🥕',
      tomato: '🍅',
      lettuce: '🥬',
      potato: '🥔',
    };
    return icons[variety.toLowerCase()] || '🌾';
  }

  /**
   * Create the seed shop panel
   * Task 13.1
   */
  private createShopPanel(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    this.shopPanel = this.add.container(width / 2, height / 2);
    this.shopPanel.setVisible(false);
    
    // Background panel - increased height to accommodate taller seed buttons
    const panelBg = this.add.rectangle(0, 0, 400, 580, 0xf4e4c1);
    panelBg.setStrokeStyle(4, 0x4a3f2f);
    this.shopPanel.add(panelBg);
    
    // Title
    const title = this.add.text(0, -210, 'Select Seed Type', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#2c1810',
      fontStyle: 'bold',
    });
    title.setOrigin(0.5);
    this.shopPanel.add(title);
    
    // Subtitle instruction
    const subtitle = this.add.text(0, -180, 'Click plots to plant selected seed', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#5a4a3a',
    });
    subtitle.setOrigin(0.5);
    this.shopPanel.add(subtitle);
    
    // Seed options - now with more info
    CROP_VARIETIES.forEach((crop, index) => {
      const yPos = -120 + (index * 100); // Increased spacing for taller buttons
      
      // Check if this is the active seed
      const isActive = crop.id === this.activeSeedType.id;
      
      // Calculate estimated sell value (baseYield * 2 coins per resource as a simple example)
      const estimatedValue = crop.baseYield * 2;
      
      // Format grow time
      const growTimeText = crop.growthTimeSeconds >= 60 
        ? `${Math.floor(crop.growthTimeSeconds / 60)}m ${crop.growthTimeSeconds % 60}s`
        : `${crop.growthTimeSeconds}s`;
      
      // Seed button - highlight if active, taller to fit info
      const seedBtn = this.add.rectangle(0, yPos, 350, 75, isActive ? 0xa08968 : 0x8b7355);
      seedBtn.setStrokeStyle(isActive ? 4 : 2, isActive ? 0x90ee90 : 0x4a3f2f);
      seedBtn.setInteractive({ useHandCursor: true });
      
      // Seed name - top left
      const seedText = this.add.text(-150, yPos - 20, `${crop.name} Seeds`, {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#ffffff',
        fontStyle: 'bold',
      });
      seedText.setOrigin(0, 0.5);
      
      // Cost - top right
      const priceText = this.add.text(150, yPos - 20, `${crop.price} coins`, {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#ffd700',
        fontStyle: 'bold',
      });
      priceText.setOrigin(1, 0.5);
      
      // Grow time - bottom left
      const growTimeLabel = this.add.text(-150, yPos + 15, `⏱ ${growTimeText}`, {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: '#d0d0d0',
      });
      growTimeLabel.setOrigin(0, 0.5);
      
      // Estimated value - bottom right
      const valueLabel = this.add.text(150, yPos + 15, `≈${estimatedValue}¢ value`, {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: '#90ee90',
      });
      valueLabel.setOrigin(1, 0.5);
      
      // Click handler - Select this seed as active
      seedBtn.on('pointerdown', () => {
        // Set as active seed type
        this.activeSeedType = crop;
        this.activeSeedText.setText(`Active: ${crop.name} (${crop.price} coins)`);
        
        if (__DEV__) console.log(`Selected ${crop.name} seeds as active type`);
        
        // Close shop after selection
        this.toggleShop();
      });
      
      // Hover effect - don't change color if it's the active seed
      seedBtn.on('pointerover', () => {
        if (crop.id !== this.activeSeedType.id) {
          seedBtn.setFillStyle(0xa08968);
        }
      });
      seedBtn.on('pointerout', () => {
        if (crop.id !== this.activeSeedType.id) {
          seedBtn.setFillStyle(0x8b7355);
        }
      });
      
      this.shopPanel.add(seedBtn);
      this.shopPanel.add(seedText);
      this.shopPanel.add(priceText);
      this.shopPanel.add(growTimeLabel);
      this.shopPanel.add(valueLabel);
    });
    
    // Close button - positioned at bottom of taller panel (min 44px height - Task 25.2)
    const closeBtn = this.add.rectangle(0, 260, 150, 44, 0xcc4125);
    closeBtn.setStrokeStyle(2, 0x8b2f1f);
    closeBtn.setInteractive({ useHandCursor: true });
    
    const closeBtnText = this.add.text(0, 260, 'Close', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    closeBtnText.setOrigin(0.5);
    
    closeBtn.on('pointerdown', () => {
      closeBtn.setScale(0.95);
      closeBtn.setStrokeStyle(3, 0xffff00);
      this.toggleShop();
    });
    closeBtn.on('pointerup', () => {
      closeBtn.setScale(1.0);
      closeBtn.setStrokeStyle(2, 0x8b2f1f);
    });
    closeBtn.on('pointerover', () => closeBtn.setFillStyle(0xdd5235));
    closeBtn.on('pointerout', () => {
      closeBtn.setFillStyle(0xcc4125);
      closeBtn.setScale(1.0);
      closeBtn.setStrokeStyle(2, 0x8b2f1f);
    });
    
    this.shopPanel.add(closeBtn);
    this.shopPanel.add(closeBtnText);
  }

  /**
   * Toggle seed shop visibility
   */
  private toggleShop(): void {
    this.isShopOpen = !this.isShopOpen;
    this.shopPanel.setVisible(this.isShopOpen);
  }

  /**
   * Sell all unlocked crop resources for coins
   */
  private sellAllCrops(): void {
    let totalEarned = 0;
    let itemsSold = 0;
    const soldItems: string[] = [];
    
    // Get all unlocked items
    const unlockedItems = this.inventory.getUnlockedItems();
    
    // Sell crop resources (items starting with "resource_")
    for (const [itemId, quantity] of unlockedItems) {
      if (itemId.startsWith('resource_')) {
        // Extract crop type from itemId (e.g., "resource_carrot" -> "carrot")
        const cropId = itemId.replace('resource_', '');
        const cropConfig = CROP_VARIETIES.find(c => c.id === cropId);
        
        if (cropConfig) {
          // Calculate sell value (baseYield * 2 coins per resource)
          const valuePerItem = cropConfig.baseYield * 2;
          const earnings = quantity * valuePerItem;
          
          // Remove from inventory
          if (this.inventory.removeItem(itemId, quantity)) {
            totalEarned += earnings;
            itemsSold += quantity;
            soldItems.push(`${quantity}x ${cropConfig.name}`);
            if (__DEV__) console.log(`Sold ${quantity}x ${cropConfig.name} for ${earnings} coins`);
          }
        }
      }
    }
    
    // Add coins and update display
    if (totalEarned > 0) {
      this.playerCoins += totalEarned;
      this.coinsText.setText(`Coins: ${this.playerCoins}`);
      
      // Show feedback
      if (__DEV__) console.log(`Sold ${itemsSold} crops for ${totalEarned} coins:`, soldItems);
      this.showSellFeedback(totalEarned, itemsSold);
    } else {
      if (__DEV__) console.log('No unlocked crops to sell');
      this.showSellFeedback(0, 0);
    }
  }

  /**
   * Show visual feedback for selling crops
   */
  private showSellFeedback(coinsEarned: number, itemCount: number): void {
    const width = this.cameras.main.width;
    
    const message = coinsEarned > 0 
      ? `Sold ${itemCount} crops for ${coinsEarned} coins!`
      : 'No unlocked crops to sell';
    
    const feedbackText = this.add.text(width - 120, 200, message, {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: coinsEarned > 0 ? '#00ff00' : '#ff6347',
      fontStyle: 'bold',
      backgroundColor: '#000000',
      padding: { x: 8, y: 4 }
    });
    feedbackText.setOrigin(0.5);
    
    // Fade out animation
    this.tweens.add({
      targets: feedbackText,
      alpha: 0,
      y: 160,
      duration: 2000,
      ease: 'Power2',
      onComplete: () => feedbackText.destroy()
    });
  }

  /**
  /**
   * Plant seed in first empty plot from inventory (helper for shop)
   * Task 13.2
   */
  private plantFirstEmptyPlotFromInventory(_varietyId: string, seedAttributes: SeedAttributes): void {
    for (let row = 0; row < this.plots.length; row++) {
      for (let col = 0; col < (this.plots[row]?.length || 0); col++) {
        const plot = this.plots[row]?.[col];
        if (plot && plot.isEmpty) {
          this.plantSeed(plot, seedAttributes);
          return;
        }
      }
    }
    if (__DEV__) console.log('No empty plots available!');
  }

  /**
   * Handle plot click
   */
  private onPlotClick(plot: Plot): void {
    if (plot.growthStage === GrowthStage.MATURE) {
      this.harvestPlot(plot);
    } else if (plot.isEmpty) {
      // Plant the active seed type if player has enough coins
      if (this.playerCoins >= this.activeSeedType.price) {
        // Deduct coins
        this.playerCoins -= this.activeSeedType.price;
        this.coinsText.setText(`Coins: ${this.playerCoins}`);
        
        // Create seed and plant it
        const seed = createStoreBoughtSeed(this.activeSeedType.name, this.activeSeedType.id);
        this.inventory.addItem(`seed_${this.activeSeedType.id}`, 1);
        this.plantSeed(plot, seed.attributes);
        
        if (__DEV__) console.log(`Planted ${this.activeSeedType.name} for ${this.activeSeedType.price} coins`);
      } else {
        if (__DEV__) console.log(`Not enough coins! Need ${this.activeSeedType.price}, have ${this.playerCoins}`);
        // TODO: Show visual feedback for insufficient coins
      }
    }
  }

  /**
   * Plant a seed in a plot
   * Uses real timestamps for idle growth
   */
  private plantSeed(plot: Plot, seedAttributes: SeedAttributes): void {
    const now = Date.now();
    const cropData = CROP_VARIETIES.find(c => c.id === seedAttributes.variety);
    const growthTimeMs = (cropData?.growthTimeSeconds || seedAttributes.growthTime) * 1000;
    
    plot.isEmpty = false;
    plot.seedAttributes = seedAttributes;
    plot.growthStage = GrowthStage.SEED;
    plot.plantedTimestamp = now;
    plot.maturityTimestamp = now + growthTimeMs;
    
    if (__DEV__) console.log(`Planted ${seedAttributes.variety} at (${plot.row},${plot.col}), will mature in ${growthTimeMs / 1000}s`);
    
    this.updatePlotVisual(plot);
  }

  /**
   * Harvest a mature crop
   * Task 13.3: Implements dual output (resources + seeds)
   */
  private harvestPlot(plot: Plot): void {
    if (plot.growthStage !== GrowthStage.MATURE || !plot.seedAttributes) {
      return;
    }
    
    const variety = plot.seedAttributes.variety;
    if (__DEV__) console.log(`Harvested ${variety} from (${plot.row},${plot.col})`);
    
    // Find crop variety config for base yield
    const cropConfig = CROP_VARIETIES.find(c => c.name.toLowerCase() === variety.toLowerCase());
    const baseYield = cropConfig?.baseYield || 3;
    
    // Calculate final resource yield using breeding system (Task 13.3)
    const finalYield = calculateCropYield(
      plot.seedAttributes,
      baseYield,
      this.playerStats.strength
    );
    
    // Add resources to inventory
    const resourceId = cropConfig?.id || variety.toLowerCase();
    this.inventory.addItem(`resource_${resourceId}`, finalYield);
    if (__DEV__) console.log(`Added ${finalYield}x ${resourceId} to inventory`);
    
    // Generate harvested seeds with variable attributes (Task 13.3)
    const harvestedSeedAttributes = generateHarvestedSeeds(
      plot.seedAttributes,
      this.playerStats.luck
    );
    
    // Add seeds to inventory
    harvestedSeedAttributes.forEach((seedAttrs) => {
      const seed = createHarvestedSeed(seedAttrs, resourceId);
      this.inventory.addItem(`seed_${resourceId}_gen${seedAttrs.generation}`, 1);
      if (__DEV__) console.log(`Generated seed:`, seed.name, 'yield:', seedAttrs.yieldMultiplier.toFixed(2));
    });
    
    if (__DEV__) console.log(`Generated ${harvestedSeedAttributes.length} seeds from harvest`);
    
    // Increment harvest count
    this.cropsHarvested++;
    
    // Update display
    this.harvestCountText.setText(`Harvested: ${this.cropsHarvested}`);
    
    // Reset plot
    plot.isEmpty = true;
    plot.seedAttributes = undefined;
    plot.growthStage = GrowthStage.EMPTY;
    plot.plantedTimestamp = 0;
    plot.maturityTimestamp = 0;
    
    this.updatePlotVisual(plot);
    
    // Show harvest animation
    this.showHarvestAnimation(plot, finalYield);
  }

  /**
   * Show harvest animation
   */
  private showHarvestAnimation(plot: Plot, yieldAmount: number): void {
    const text = this.add.text(plot.sprite.x, plot.sprite.y, `+${yieldAmount}`, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#00ff00',
      fontStyle: 'bold',
    });
    text.setOrigin(0.5);
    
    this.tweens.add({
      targets: text,
      y: plot.sprite.y - 40,
      alpha: 0,
      duration: 1000,
      ease: 'Power2',
      onComplete: () => text.destroy()
    });
  }

  /**
   * Start periodic update loop to check crop growth
   */
  private startUpdateLoop(): void {
    this.updateInterval = this.time.addEvent({
      delay: 1000, // Check every second
      callback: this.updateGrowingCrops,
      callbackScope: this,
      loop: true
    });
    
    // Also update immediately on start
    this.updateGrowingCrops();
  }

  /**
   * Update all growing crops based on real elapsed time
   */
  private updateGrowingCrops(): void {
    const now = Date.now();
    
    for (let row = 0; row < this.plots.length; row++) {
      for (let col = 0; col < (this.plots[row]?.length || 0); col++) {
        const plot = this.plots[row]?.[col];
        if (!plot || plot.isEmpty || !plot.seedAttributes) continue;
        
        const elapsed = now - plot.plantedTimestamp;
        const totalGrowthTime = plot.maturityTimestamp - plot.plantedTimestamp;
        const progress = elapsed / totalGrowthTime;
        
        // Update growth stage based on progress
        let newStage = plot.growthStage;
        if (progress >= 1.0) {
          newStage = GrowthStage.MATURE;
        } else if (progress >= 0.66) {
          newStage = GrowthStage.GROWING;
        } else if (progress >= 0.33) {
          newStage = GrowthStage.SPROUT;
        } else {
          newStage = GrowthStage.SEED;
        }
        
        if (newStage !== plot.growthStage) {
          plot.growthStage = newStage;
          this.updatePlotVisual(plot);
          if (newStage === GrowthStage.MATURE) {
            if (__DEV__) console.log(`Crop at (${plot.row},${plot.col}) is now MATURE`);
          }
        }
      }
    }
  }

  /**
   * Serialize garden state for saving
   */
  private serializeGardenState(): PlotState[] {
    const state: PlotState[] = [];
    for (let row = 0; row < this.plots.length; row++) {
      for (let col = 0; col < (this.plots[row]?.length || 0); col++) {
        const plot = this.plots[row]?.[col];
        if (plot) {
          state.push({
            row: plot.row,
            col: plot.col,
            isEmpty: plot.isEmpty,
            seedAttributes: plot.seedAttributes,
            growthStage: plot.growthStage,
            plantedTimestamp: plot.plantedTimestamp,
            maturityTimestamp: plot.maturityTimestamp,
          });
        }
      }
    }
    return state;
  }

  /**
   * Restore garden state from save data
   */
  private restoreGardenState(savedState: PlotState[]): void {
    for (const plotState of savedState) {
      const plot = this.plots[plotState.row]?.[plotState.col];
      if (plot) {
        plot.isEmpty = plotState.isEmpty;
        plot.seedAttributes = plotState.seedAttributes;
        plot.growthStage = plotState.growthStage;
        plot.plantedTimestamp = plotState.plantedTimestamp;
        plot.maturityTimestamp = plotState.maturityTimestamp;
        this.updatePlotVisual(plot);
      }
    }
    if (__DEV__) console.log('Garden state restored');
  }

  /**
   * Create back button
   */
  private createBackButton(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    const backBtn = this.add.rectangle(width / 2, height - 40, 150, 44, 0xcc4125);
    backBtn.setStrokeStyle(2, 0x8b2f1f);
    backBtn.setInteractive({ useHandCursor: true });
    
    const backText = this.add.text(width / 2, height - 40, 'Back to Town', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    backText.setOrigin(0.5);
    
    backBtn.on('pointerdown', () => {
      backBtn.setScale(0.95);
      backBtn.setStrokeStyle(3, 0xffff00);
      this.returnToTown();
    });
    backBtn.on('pointerup', () => {
      backBtn.setScale(1.0);
      backBtn.setStrokeStyle(2, 0x8b2f1f);
    });
    backBtn.on('pointerover', () => backBtn.setFillStyle(0xdd5235));
    backBtn.on('pointerout', () => {
      backBtn.setFillStyle(0xcc4125);
      backBtn.setScale(1.0);
      backBtn.setStrokeStyle(2, 0x8b2f1f);
    });
  }

  /**
   * Return to town and save garden state
   */
  private returnToTown(): void {
    // Serialize current garden state
    const gardenState = {
      plots: this.serializeGardenState(),
      coins: this.playerCoins,
      activeSeedId: this.activeSeedType.id
    };
    
    // Save to localStorage directly for persistence
    try {
      localStorage.setItem('gardenState', JSON.stringify(gardenState));
      if (__DEV__) console.log('Garden state saved to localStorage');
    } catch (error) {
      console.error('Failed to save garden state:', error);
    }
    
    if (__DEV__) console.log('Leaving garden, saved state:', gardenState);
    
    // Return to town hub with save data
    this.scene.start('TownHubScene', { saveData: this.returnSaveData });
  }

  shutdown(): void {
    // Clean up timer
    if (this.updateInterval) {
      this.updateInterval.destroy();
    }
  }
}