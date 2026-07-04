/**
 * StudioScene - Pattern Puzzle Mini-Game
 * 
 * Replicate a target pattern by placing colored shapes on an 8×8 canvas.
 * Select shape and color from palette, then place on canvas to match the target pattern.
 * Supports drag-to-reposition for placed shapes.
 * 
 * Requirements covered:
 * - 1.11: Pattern puzzle mechanics with shape/color placement
 * - 18.2: Session-based gameplay (time limited)
 * - 12.2, 12.8, 12.9, 12.10: Player stats affect performance
 * - 18.3: Session completion with rewards
 * 
 * Tasks: 17.1, 17.2
 */

import Phaser from 'phaser';
import { PlayerStats } from '../types';
import { PerformanceCalculator, GeneratedReward } from '../systems/PerformanceCalculator';
import { DiminishingReturnsTracker } from '../systems/DiminishingReturnsTracker';

// Shape types available in the palette
const SHAPE_TYPES = ['circle', 'square', 'triangle', 'star'] as const;
type ShapeType = typeof SHAPE_TYPES[number];

// Color palette available
const COLOR_PALETTE = [
  { name: 'red', hex: 0xff0000 },
  { name: 'blue', hex: 0x0000ff },
  { name: 'green', hex: 0x00ff00 },
  { name: 'yellow', hex: 0xffff00 },
  { name: 'purple', hex: 0x9900ff },
  { name: 'orange', hex: 0xff6600 },
] as const;

interface PatternShape {
  row: number;
  col: number;
  shapeType: ShapeType;
  colorHex: number;
}

interface PlacedShape {
  row: number;
  col: number;
  shapeType: ShapeType;
  colorHex: number;
  graphics: Phaser.GameObjects.Graphics;
  container: Phaser.GameObjects.Container; // Container for dragging
}

export default class StudioScene extends Phaser.Scene {
  private readonly CANVAS_SIZE = 8;
  private readonly CELL_SIZE = 50;
  private readonly CELL_SPACING = 2;
  private readonly TIME_LIMIT = 90; // seconds

  private targetPattern: PatternShape[] = [];
  private placedShapes: PlacedShape[] = [];
  
  private selectedShape: ShapeType = 'circle';
  private selectedColor: number = 0xff0000;
  
  private timeRemaining: number = 90;
  private timerText!: Phaser.GameObjects.Text;
  private instructionText!: Phaser.GameObjects.Text;
  private selectedShapeDisplay!: Phaser.GameObjects.Graphics;
  private selectedColorDisplay!: Phaser.GameObjects.Rectangle;
  
  private canvasContainer!: Phaser.GameObjects.Container;
  private targetOverlay!: Phaser.GameObjects.Container;
  
  private playerStats: PlayerStats = {
    strength: 10,
    intelligence: 10,
    speed: 10,
    luck: 10,
    charisma: 10,
  };
  
  private timerEvent!: Phaser.Time.TimerEvent;
  private performanceCalc: PerformanceCalculator = new PerformanceCalculator();
  private diminishingReturns: DiminishingReturnsTracker = new DiminishingReturnsTracker();

  // Hub-passed diminishing returns modifier (from SceneTransitionManager)
  private hubDiminishingModifier: number = 100;
  // Save data for return-to-hub flow
  private returnSaveData: any = undefined;

  constructor() {
    super({ key: 'StudioScene' });
  }

  init(data: { playerStats?: PlayerStats; diminishingReturnsModifier?: number; equippedToolId?: string; locationId?: string; saveData?: any }): void {
    if (data.playerStats) {
      this.playerStats = { ...data.playerStats };
    }
    
    // Store hub-passed data
    this.returnSaveData = data.saveData;
    if (data.diminishingReturnsModifier !== undefined) {
      this.hubDiminishingModifier = data.diminishingReturnsModifier;
    }
    
    this.timeRemaining = this.TIME_LIMIT;
    this.targetPattern = [];
    this.placedShapes = [];
    this.selectedShape = 'circle';
    this.selectedColor = COLOR_PALETTE[0].hex;
    
    if (__DEV__) console.log('StudioScene initialized with stats:', this.playerStats);
    if (__DEV__) console.log('Diminishing returns modifier:', this.hubDiminishingModifier);
  }

  create(): void {
    const width = this.cameras.main.width;

    // Background
    this.cameras.main.setBackgroundColor('#f5f5dc'); // Beige canvas background

    // Title
    this.add.text(width / 2, 30, 'Art Studio - Replicate the Pattern', {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#333333',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Timer display
    this.timerText = this.add.text(width / 2, 70, `Time: ${this.timeRemaining}s`, {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#333333',
    }).setOrigin(0.5);

    // Instructions
    this.instructionText = this.add.text(width / 2, 100, 'Select shape/color, click to place, drag to reposition', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#666666',
    }).setOrigin(0.5);

    // Create 8×8 canvas grid
    this.createCanvas();

    // Generate and display target pattern
    this.generateTargetPattern();
    this.createTargetOverlay();

    // Create shape palette
    this.createShapePalette();

    // Create color palette
    this.createColorPalette();

    // Display selected shape and color
    this.createSelectionDisplay();

    // Quit and Check buttons
    this.createButtons();

    // Start timer
    this.startTimer();

    if (__DEV__) console.log('StudioScene created with', this.targetPattern.length, 'shapes in target pattern');
  }

  /**
   * Create the 8×8 canvas grid where players place shapes
   * Task 17.1
   */
  private createCanvas(): void {
    const width = this.cameras.main.width;
    const canvasWidth = this.CANVAS_SIZE * (this.CELL_SIZE + this.CELL_SPACING);
    const startX = (width - canvasWidth) / 2;
    const startY = 140;

    this.canvasContainer = this.add.container(0, 0);

    for (let row = 0; row < this.CANVAS_SIZE; row++) {
      for (let col = 0; col < this.CANVAS_SIZE; col++) {
        const x = startX + col * (this.CELL_SIZE + this.CELL_SPACING);
        const y = startY + row * (this.CELL_SIZE + this.CELL_SPACING);

        // Canvas cell background
        const cell = this.add.rectangle(
          x + this.CELL_SIZE / 2,
          y + this.CELL_SIZE / 2,
          this.CELL_SIZE,
          this.CELL_SIZE,
          0xffffff
        );
        cell.setStrokeStyle(1, 0xcccccc);
        cell.setInteractive({ useHandCursor: true });

        // Click to place shape
        cell.on('pointerdown', () => this.placeShapeOnCanvas(row, col));

        this.canvasContainer.add(cell);
      }
    }
  }

  /**
   * Generate a random target pattern with 8-24 shapes
   * Task 17.1
   */
  private generateTargetPattern(): void {
    // Pattern complexity: 8-24 shapes
    const complexity = Phaser.Math.Between(8, 24);
    
    const usedPositions = new Set<string>();
    
    for (let i = 0; i < complexity; i++) {
      let row, col;
      let posKey;
      
      // Find unique position
      do {
        row = Phaser.Math.Between(0, this.CANVAS_SIZE - 1);
        col = Phaser.Math.Between(0, this.CANVAS_SIZE - 1);
        posKey = `${row},${col}`;
      } while (usedPositions.has(posKey));
      
      usedPositions.add(posKey);
      
      // Random shape and color
      const shapeType = SHAPE_TYPES[Phaser.Math.Between(0, SHAPE_TYPES.length - 1)];
      const color = COLOR_PALETTE[Phaser.Math.Between(0, COLOR_PALETTE.length - 1)];
      
      if (!shapeType || !color) continue;
      
      this.targetPattern.push({
        row,
        col,
        shapeType,
        colorHex: color.hex,
      });
    }
  }

  /**
   * Create semi-transparent overlay showing target pattern as guide
   * Task 17.1
   * 
   * Stat effect: Intelligence makes pattern clearer (less transparent at 70+)
   */
  private createTargetOverlay(): void {
    const width = this.cameras.main.width;
    const canvasWidth = this.CANVAS_SIZE * (this.CELL_SIZE + this.CELL_SPACING);
    const startX = (width - canvasWidth) / 2;
    const startY = 140;

    this.targetOverlay = this.add.container(0, 0);

    // Calculate transparency based on intelligence stat
    // Base alpha: 0.2, increases with intelligence
    // At intelligence 70+: alpha becomes 0.4 (clearer pattern)
    let alpha = 0.2;
    if (this.playerStats.intelligence >= 70) {
      alpha = 0.4;
    }

    for (const shape of this.targetPattern) {
      const x = startX + shape.col * (this.CELL_SIZE + this.CELL_SPACING) + this.CELL_SIZE / 2;
      const y = startY + shape.row * (this.CELL_SIZE + this.CELL_SPACING) + this.CELL_SIZE / 2;

      const graphics = this.add.graphics();
      graphics.lineStyle(1, shape.colorHex, alpha);
      graphics.fillStyle(shape.colorHex, alpha);

      this.drawShape(graphics, x, y, shape.shapeType, this.CELL_SIZE * 0.6);

      this.targetOverlay.add(graphics);
    }
  }

  /**
   * Create shape palette UI
   * Task 17.1
   */
  private createShapePalette(): void {
    const height = this.cameras.main.height;
    const paletteY = height - 180;
    const startX = 60;

    this.add.text(startX, paletteY - 30, 'Shapes:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#333333',
      fontStyle: 'bold',
    });

    SHAPE_TYPES.forEach((shapeType, index) => {
      const x = startX + index * 60;
      const y = paletteY;

      // Background box
      const box = this.add.rectangle(x + 25, y + 25, 50, 50, 0xffffff);
      box.setStrokeStyle(2, 0x333333);
      box.setInteractive({ useHandCursor: true });

      // Shape preview
      const graphics = this.add.graphics();
      graphics.fillStyle(0x333333, 1);
      this.drawShape(graphics, x + 25, y + 25, shapeType, 20);

      // Click to select (with touch feedback - Task 25.2)
      box.on('pointerdown', () => {
        box.setScale(0.9);
        box.setStrokeStyle(3, 0xffff00);
        this.selectedShape = shapeType;
        this.updateSelectionDisplay();
      });
      box.on('pointerup', () => {
        box.setScale(1.0);
        box.setStrokeStyle(2, 0x333333);
      });
      box.on('pointerout', () => {
        box.setScale(1.0);
        box.setStrokeStyle(2, 0x333333);
      });
    });
  }

  /**
   * Create color palette UI
   * Task 17.1
   */
  private createColorPalette(): void {
    const height = this.cameras.main.height;
    const paletteY = height - 100;
    const startX = 60;

    this.add.text(startX, paletteY - 30, 'Colors:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#333333',
      fontStyle: 'bold',
    });

    COLOR_PALETTE.forEach((color, index) => {
      const x = startX + index * 50;
      const y = paletteY;

      const colorBox = this.add.rectangle(x + 22, y + 22, 44, 44, color.hex);
      colorBox.setStrokeStyle(2, 0x333333);
      colorBox.setInteractive({ useHandCursor: true });

      // Click to select (with touch feedback - Task 25.2)
      colorBox.on('pointerdown', () => {
        colorBox.setScale(0.9);
        colorBox.setStrokeStyle(3, 0xffff00);
        this.selectedColor = color.hex;
        this.updateSelectionDisplay();
      });
      colorBox.on('pointerup', () => {
        colorBox.setScale(1.0);
        colorBox.setStrokeStyle(2, 0x333333);
      });
      colorBox.on('pointerout', () => {
        colorBox.setScale(1.0);
        colorBox.setStrokeStyle(2, 0x333333);
      });
    });
  }

  /**
   * Create display showing current selected shape and color
   * Task 17.1
   */
  private createSelectionDisplay(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const displayX = width - 120;
    const displayY = height - 140;

    this.add.text(displayX, displayY - 30, 'Selected:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#333333',
      fontStyle: 'bold',
    });

    // Shape display
    this.selectedShapeDisplay = this.add.graphics();
    
    // Color display
    this.selectedColorDisplay = this.add.rectangle(displayX + 30, displayY + 70, 40, 40, this.selectedColor);
    this.selectedColorDisplay.setStrokeStyle(2, 0x333333);

    this.updateSelectionDisplay();
  }

  /**
   * Update the selection display to show current shape and color
   */
  private updateSelectionDisplay(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const displayX = width - 120;
    const displayY = height - 140;

    this.selectedShapeDisplay.clear();
    this.selectedShapeDisplay.fillStyle(this.selectedColor, 1);
    this.drawShape(this.selectedShapeDisplay, displayX + 30, displayY + 30, this.selectedShape, 20);

    this.selectedColorDisplay.setFillStyle(this.selectedColor);
  }

  /**
   * Draw a shape on the given graphics object
   */
  private drawShape(graphics: Phaser.GameObjects.Graphics, x: number, y: number, shapeType: ShapeType, size: number): void {
    switch (shapeType) {
      case 'circle':
        graphics.fillCircle(x, y, size / 2);
        break;
      
      case 'square':
        graphics.fillRect(x - size / 2, y - size / 2, size, size);
        break;
      
      case 'triangle':
        graphics.beginPath();
        graphics.moveTo(x, y - size / 2);
        graphics.lineTo(x + size / 2, y + size / 2);
        graphics.lineTo(x - size / 2, y + size / 2);
        graphics.closePath();
        graphics.fillPath();
        break;
      
      case 'star':
        // 5-pointed star
        const points = 5;
        const outerRadius = size / 2;
        const innerRadius = size / 4;
        graphics.beginPath();
        for (let i = 0; i < points * 2; i++) {
          const radius = i % 2 === 0 ? outerRadius : innerRadius;
          const angle = (Math.PI / points) * i - Math.PI / 2;
          const px = x + Math.cos(angle) * radius;
          const py = y + Math.sin(angle) * radius;
          if (i === 0) {
            graphics.moveTo(px, py);
          } else {
            graphics.lineTo(px, py);
          }
        }
        graphics.closePath();
        graphics.fillPath();
        break;
    }
  }

  /**
   * Place the currently selected shape and color on the canvas at the given cell
   * Task 17.1, 17.2
   * 
   * Updated in 17.2 to support drag-to-reposition functionality
   */
  private placeShapeOnCanvas(row: number, col: number): void {
    if (this.timeRemaining <= 0) return;

    const width = this.cameras.main.width;
    const canvasWidth = this.CANVAS_SIZE * (this.CELL_SIZE + this.CELL_SPACING);
    const startX = (width - canvasWidth) / 2;
    const startY = 140;

    const x = startX + col * (this.CELL_SIZE + this.CELL_SPACING) + this.CELL_SIZE / 2;
    const y = startY + row * (this.CELL_SIZE + this.CELL_SPACING) + this.CELL_SIZE / 2;

    // Check if shape already exists at this position
    const existing = this.placedShapes.find(s => s.row === row && s.col === col);
    if (existing) {
      // Remove existing shape
      existing.container.destroy();
      this.placedShapes = this.placedShapes.filter(s => s !== existing);
    }

    // Create a container for the shape (enables dragging)
    const container = this.add.container(x, y);
    
    // Create graphics for the shape
    const graphics = this.add.graphics();
    graphics.fillStyle(this.selectedColor, 1);
    this.drawShape(graphics, 0, 0, this.selectedShape, this.CELL_SIZE * 0.6);
    
    container.add(graphics);
    
    // Make container interactive for dragging
    container.setSize(this.CELL_SIZE, this.CELL_SIZE);
    container.setInteractive({ 
      draggable: true,
      useHandCursor: true
    });

    const placedShape: PlacedShape = {
      row,
      col,
      shapeType: this.selectedShape,
      colorHex: this.selectedColor,
      graphics,
      container,
    };

    this.placedShapes.push(placedShape);
    this.canvasContainer.add(container);

    // Setup drag handlers
    this.setupDragHandlers(placedShape, startX, startY);
  }

  /**
   * Setup drag handlers for a placed shape
   * Task 17.2 - Allow drag to reposition placed shapes
   * 
   * Stat effect: Speed provides placement snapping assistance
   */
  private setupDragHandlers(shape: PlacedShape, canvasStartX: number, canvasStartY: number): void {
    let dragStartRow = shape.row;
    let dragStartCol = shape.col;

    shape.container.on('dragstart', (_pointer: Phaser.Input.Pointer) => {
      dragStartRow = shape.row;
      dragStartCol = shape.col;
      
      // Bring to front while dragging
      this.canvasContainer.bringToTop(shape.container);
      
      // Visual feedback: slightly scale up
      shape.container.setScale(1.1);
    });

    shape.container.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      shape.container.x = dragX;
      shape.container.y = dragY;
    });

    shape.container.on('dragend', (_pointer: Phaser.Input.Pointer) => {
      // Reset scale
      shape.container.setScale(1.0);

      // Calculate which cell the shape was dropped on
      const relX = shape.container.x - canvasStartX;
      const relY = shape.container.y - canvasStartY;

      let newCol = Math.floor(relX / (this.CELL_SIZE + this.CELL_SPACING));
      let newRow = Math.floor(relY / (this.CELL_SIZE + this.CELL_SPACING));

      // Speed provides snapping assistance - increase snap tolerance
      const snapTolerance = this.playerStats.speed >= 50 ? 0.4 : 0.3;
      const colOffset = (relX / (this.CELL_SIZE + this.CELL_SPACING)) - newCol;
      const rowOffset = (relY / (this.CELL_SIZE + this.CELL_SPACING)) - newRow;

      if (colOffset > (1 - snapTolerance)) newCol++;
      if (rowOffset > (1 - snapTolerance)) newRow++;

      // Clamp to grid bounds
      newCol = Phaser.Math.Clamp(newCol, 0, this.CANVAS_SIZE - 1);
      newRow = Phaser.Math.Clamp(newRow, 0, this.CANVAS_SIZE - 1);

      // Check if another shape is already at this position
      const existing = this.placedShapes.find(
        s => s !== shape && s.row === newRow && s.col === newCol
      );

      if (existing) {
        // Swap positions with the existing shape
        existing.row = dragStartRow;
        existing.col = dragStartCol;
        
        const existingX = canvasStartX + dragStartCol * (this.CELL_SIZE + this.CELL_SPACING) + this.CELL_SIZE / 2;
        const existingY = canvasStartY + dragStartRow * (this.CELL_SIZE + this.CELL_SPACING) + this.CELL_SIZE / 2;
        
        existing.container.x = existingX;
        existing.container.y = existingY;
      }

      // Update shape position
      shape.row = newRow;
      shape.col = newCol;

      // Snap to grid position
      const snapX = canvasStartX + newCol * (this.CELL_SIZE + this.CELL_SPACING) + this.CELL_SIZE / 2;
      const snapY = canvasStartY + newRow * (this.CELL_SIZE + this.CELL_SPACING) + this.CELL_SIZE / 2;

      shape.container.x = snapX;
      shape.container.y = snapY;
    });
  }

  /**
   * Start the game timer
   */
  private startTimer(): void {
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      callback: () => {
        this.timeRemaining--;
        this.timerText.setText(`Time: ${this.timeRemaining}s`);

        // Change color when running low on time
        if (this.timeRemaining <= 10) {
          this.timerText.setColor('#ff0000');
        } else if (this.timeRemaining <= 30) {
          this.timerText.setColor('#ff6600');
        }

        if (this.timeRemaining <= 0) {
          this.endGame();
        }
      },
      loop: true,
    });
  }

  /**
   * Create Quit and Check buttons
   */
  private createButtons(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Quit button (min 44px height for touch targets - Task 25.2)
    const quitButton = this.add.rectangle(width - 100, height - 30, 80, 44, 0x666666);
    quitButton.setStrokeStyle(2, 0x333333);
    quitButton.setInteractive({ useHandCursor: true });

    this.add.text(width - 100, height - 30, 'Quit', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    }).setOrigin(0.5);

    quitButton.on('pointerdown', () => {
      quitButton.setScale(0.95);
      quitButton.setStrokeStyle(3, 0xffff00);
      this.timerEvent.remove();
      this.scene.start('TownHubScene', { saveData: this.returnSaveData });
    });
    quitButton.on('pointerup', () => {
      quitButton.setScale(1.0);
      quitButton.setStrokeStyle(2, 0x333333);
    });
    quitButton.on('pointerout', () => {
      quitButton.setScale(1.0);
      quitButton.setStrokeStyle(2, 0x333333);
    });

    // Check button (min 44px height for touch targets - Task 25.2)
    const checkButton = this.add.rectangle(width - 200, height - 30, 80, 44, 0x4CAF50);
    checkButton.setStrokeStyle(2, 0x333333);
    checkButton.setInteractive({ useHandCursor: true });

    this.add.text(width - 200, height - 30, 'Check', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    }).setOrigin(0.5);

    checkButton.on('pointerdown', () => {
      checkButton.setScale(0.95);
      checkButton.setStrokeStyle(3, 0xffff00);
      this.checkPattern();
    });
    checkButton.on('pointerup', () => {
      checkButton.setScale(1.0);
      checkButton.setStrokeStyle(2, 0x333333);
    });
    checkButton.on('pointerout', () => {
      checkButton.setScale(1.0);
      checkButton.setStrokeStyle(2, 0x333333);
    });
  }

  /**
   * Check the player's pattern against the target and provide feedback
   * Task 17.1, 17.2
   */
  private checkPattern(): void {
    let correctCount = 0;

    // Clear any previous feedback
    this.placedShapes.forEach(shape => {
      shape.graphics.clear();
      shape.graphics.fillStyle(shape.colorHex, 1);
      this.drawShape(shape.graphics, 0, 0, shape.shapeType, this.CELL_SIZE * 0.6);
    });

    // Check each target shape
    for (const target of this.targetPattern) {
      const placed = this.placedShapes.find(
        s => s.row === target.row && 
             s.col === target.col && 
             s.shapeType === target.shapeType && 
             s.colorHex === target.colorHex
      );

      if (placed) {
        correctCount++;
        // Add green glow to correct placements
        placed.graphics.lineStyle(3, 0x00ff00, 0.8);
        this.drawShape(placed.graphics, 0, 0, placed.shapeType, this.CELL_SIZE * 0.6);
      }
    }

    // Show feedback
    const accuracy = (correctCount / this.targetPattern.length) * 100;
    this.instructionText.setText(`${correctCount}/${this.targetPattern.length} correct (${accuracy.toFixed(0)}% accuracy)`);
    
    if (accuracy === 100) {
      this.instructionText.setColor('#00ff00');
      this.instructionText.setText('Perfect! Pattern complete!');
    } else if (accuracy >= 80) {
      this.instructionText.setColor('#4CAF50');
    } else if (accuracy >= 50) {
      this.instructionText.setColor('#ff6600');
    } else {
      this.instructionText.setColor('#ff0000');
    }
  }

  /**
   * End the game session
   * Tasks 17.1, 17.4
   */
  private endGame(): void {
    this.timerEvent.remove();

    // Calculate final score (Task 17.4)
    let correctCount = 0;
    let totalPixelDistance = 0;
    
    // Check each target shape for exact match
    for (const target of this.targetPattern) {
      const placed = this.placedShapes.find(
        s => s.row === target.row && 
             s.col === target.col && 
             s.shapeType === target.shapeType && 
             s.colorHex === target.colorHex
      );
      if (placed) {
        correctCount++;
        totalPixelDistance += 0;
      } else {
        // Find closest placed shape for this target (for distance calculation)
        let minDist = Infinity;
        for (const p of this.placedShapes) {
          const dist = Math.sqrt(
            Math.pow(p.row - target.row, 2) + 
            Math.pow(p.col - target.col, 2)
          );
          minDist = Math.min(minDist, dist);
        }
        totalPixelDistance += minDist * this.CELL_SIZE;
      }
    }

    // Calculate accuracy percentage
    const accuracy = (correctCount / this.targetPattern.length) * 100;
    
    // Time bonus (Task 17.4)
    const timeBonus = this.timeRemaining > 0 ? this.timeRemaining * 10 : 0;
    
    // Perfect bonus: +200 if ALL shapes match exactly (Task 17.4)
    const isPerfect = correctCount === this.targetPattern.length;
    const perfectBonus = isPerfect ? 200 : 0;
    
    // Score = (correctPlacements × accuracy) + timeBonus + perfectBonus
    const score = (correctCount * accuracy) + timeBonus + perfectBonus;

    // Normalize score and calculate rewards using PerformanceCalculator
    const normalizedScore = this.performanceCalc.normalizeScore(score, 'studio');
    const tier = this.performanceCalc.calculateRewardTier(normalizedScore, 'studio', this.playerStats);
    const rewards = this.performanceCalc.generateRewards(tier, 'studio', this.playerStats.luck);
    
    // Apply diminishing returns modifier
    this.diminishingReturns.recordPlay('studio');
    const dropRateModifier = this.diminishingReturns.getDropRateModifier('studio', 0) / 100;
    const adjustedRewards = rewards.map(r => ({
      ...r,
      quantity: Math.max(1, Math.round(r.quantity * dropRateModifier))
    }));

    if (__DEV__) {
      console.log('StudioScene ended:', {
        correctCount,
        totalShapes: this.targetPattern.length,
        accuracy: accuracy.toFixed(1) + '%',
        timeBonus,
        perfectBonus,
        finalScore: score,
        tier: tier.name,
        rewards: adjustedRewards,
      });
    }

    // Show results screen
    this.showResults(correctCount, accuracy, score, isPerfect, tier.name, adjustedRewards);
  }

  /**
   * Show the results screen
   */
  private showResults(correctCount: number, accuracy: number, score: number, isPerfect: boolean, tierName: string, rewards: GeneratedReward[]): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Dim overlay
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);

    // Results panel
    const panel = this.add.rectangle(width / 2, height / 2, 400, 420, 0xffffff);
    panel.setStrokeStyle(4, 0x333333);

    this.add.text(width / 2, height / 2 - 180, 'Session Complete!', {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#333333',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 130, `Shapes Matched: ${correctCount}/${this.targetPattern.length}`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#333333',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 100, `Accuracy: ${accuracy.toFixed(1)}%  |  Score: ${Math.floor(score)}`, {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#333333',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 70, `Performance: ${tierName}`, {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#4a7c4a',
    }).setOrigin(0.5);
    
    // Perfect bonus indicator
    if (isPerfect) {
      this.add.text(width / 2, height / 2 - 45, '🌟 PERFECT PATTERN! 🌟', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#ffd700',
        fontStyle: 'bold',
      }).setOrigin(0.5);
    }

    // Rewards section
    let yOffset = height / 2 - 10;
    this.add.text(width / 2, yOffset, 'Rewards:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#333333',
    }).setOrigin(0.5);
    
    yOffset += 26;
    if (rewards.length > 0) {
      for (const reward of rewards) {
        this.add.text(width / 2, yOffset, `${reward.quantity}x ${reward.resourceId}`, {
          fontFamily: 'Arial',
          fontSize: '15px',
          color: '#8b5e3c',
        }).setOrigin(0.5);
        yOffset += 22;
      }
    } else {
      this.add.text(width / 2, yOffset, 'No bonus rewards', {
        fontFamily: 'Arial',
        fontSize: '15px',
        color: '#888888',
      }).setOrigin(0.5);
    }

    // Continue button
    const continueBtn = this.add.rectangle(width / 2, height / 2 + 170, 150, 50, 0x4CAF50);
    continueBtn.setStrokeStyle(2, 0x333333);
    continueBtn.setInteractive({ useHandCursor: true });

    this.add.text(width / 2, height / 2 + 170, 'Continue', {
      fontFamily: 'Arial',
      fontSize: '22px',
      color: '#ffffff',
    }).setOrigin(0.5);

    continueBtn.on('pointerover', () => continueBtn.setScale(1.05));
    continueBtn.on('pointerout', () => continueBtn.setScale(1.0));
    continueBtn.on('pointerdown', () => {
      this.scene.start('TownHubScene', { saveData: this.returnSaveData });
    });
  }
}
