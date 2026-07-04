/**
 * FishingDockScene - Fishing Mini-Game with Timing/Rhythm Mechanics
 * 
 * Cast your line, wait for a bite, then hit timing button prompts to reel in fish.
 * Different fish spawn at different depths. Perfect timing yields better catches.
 * 
 * Requirements covered:
 * - 1.9: Timing/rhythm mechanics for fishing
 * - 18.2: Session-based gameplay with timer
 * - 12.2, 12.6, 12.7, 12.9, 12.10: Player stats affect performance
 * - 18.3: Session completion with rewards
 * 
 * Task: 15.1 - Implement FishingDockScene with casting mechanics
 */

import Phaser from 'phaser';
import { PlayerStats } from '../types';
import { PerformanceCalculator, GeneratedReward } from '../systems/PerformanceCalculator';
import { DiminishingReturnsTracker } from '../systems/DiminishingReturnsTracker';

// Fish types by depth and rarity
interface FishType {
  id: string;
  name: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'very_rare';
  color: number;
  symbol: string;
  depth: 'shallow' | 'medium' | 'deep';
  baseSize: number; // 1-10 scale
  value: number; // Points
}

const FISH_TYPES: FishType[] = [
  // Shallow fish (common)
  { id: 'bass', name: 'Bass', rarity: 'common', color: 0x8fbc8f, symbol: '🐟', depth: 'shallow', baseSize: 3, value: 10 },
  { id: 'trout', name: 'Trout', rarity: 'common', color: 0xdaa520, symbol: '🐟', depth: 'shallow', baseSize: 2, value: 8 },
  
  // Medium depth fish (uncommon)
  { id: 'salmon', name: 'Salmon', rarity: 'uncommon', color: 0xff6347, symbol: '🐠', depth: 'medium', baseSize: 5, value: 25 },
  { id: 'tuna', name: 'Tuna', rarity: 'uncommon', color: 0x4682b4, symbol: '🐠', depth: 'medium', baseSize: 6, value: 30 },
  
  // Deep water fish (rare)
  { id: 'swordfish', name: 'Swordfish', rarity: 'rare', color: 0x1e90ff, symbol: '🐡', depth: 'deep', baseSize: 8, value: 50 },
  { id: 'octopus', name: 'Octopus', rarity: 'rare', color: 0x9370db, symbol: '🐙', depth: 'deep', baseSize: 7, value: 45 },
  
  // Very rare legendary fish
  { id: 'legendary_fish', name: 'Legendary Fish', rarity: 'very_rare', color: 0xffd700, symbol: '🦈', depth: 'deep', baseSize: 10, value: 100 },
];

// Other resources from fishing
const OTHER_RESOURCES = [
  { id: 'seaweed', name: 'Seaweed', rarity: 'common', color: 0x2e8b57, symbol: '🌿', value: 3 },
  { id: 'shell', name: 'Shell', rarity: 'uncommon', color: 0xfff8dc, symbol: '🐚', value: 15 },
  { id: 'pearl', name: 'Pearl', rarity: 'rare', color: 0xf0f8ff, symbol: '⚪', value: 40 },
  { id: 'perfect_pearl', name: 'Perfect Pearl', rarity: 'very_rare', color: 0xfffacd, symbol: '💎', value: 80 },
];

export default class FishingDockScene extends Phaser.Scene {
  private playerStats: PlayerStats = {
    strength: 10,
    intelligence: 10,
    speed: 10,
    luck: 10,
    charisma: 10,
  };
  
  private performanceCalc: PerformanceCalculator = new PerformanceCalculator();
  private diminishingReturns: DiminishingReturnsTracker = new DiminishingReturnsTracker();
  
  // Session tracking
  private sessionTime: number = 120; // 2 minutes base
  private timeRemaining: number = 120;
  private fishCaught: Array<{ fish: FishType | typeof OTHER_RESOURCES[number]; size: number; perfect: boolean }> = [];
  private totalScore: number = 0;
  
  // Casting state
  private isCasting: boolean = false;
  private isReeling: boolean = false;
  private castPower: number = 0;
  private castAngle: number = 0;
  private maxCastPower: number = 100;
  
  // Fishing line state
  private fishingLine: Phaser.GameObjects.Line | null = null;
  private bobber: Phaser.GameObjects.Arc | null = null;
  private currentDepth: 'shallow' | 'medium' | 'deep' = 'shallow';
  
  // UI elements
  private timerText!: Phaser.GameObjects.Text;
  private fishCountText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private instructionText!: Phaser.GameObjects.Text;
  
  // Fish indicators (showing fish at different depths)
  private fishIndicators: Phaser.GameObjects.Container[] = [];
  
  // Casting UI
  private castPowerBar: Phaser.GameObjects.Rectangle | null = null;
  private castPowerFill: Phaser.GameObjects.Rectangle | null = null;
  
  // Reel sequence state (Task 15.2)
  private reelPromptCount: number = 0;
  private reelMaxPrompts: number = 5;
  private reelPerfectHits: number = 0;
  private reelMisses: number = 0;
  private reelMaxMisses: number = 3;
  
  // Timing indicator elements
  private timingBar: Phaser.GameObjects.Rectangle | null = null;
  private timingZoneMiss: Phaser.GameObjects.Rectangle | null = null;
  private timingZoneGood: Phaser.GameObjects.Rectangle | null = null;
  private timingZonePerfect: Phaser.GameObjects.Rectangle | null = null;
  private timingIndicator: Phaser.GameObjects.Rectangle | null = null;
  private reelPromptText: Phaser.GameObjects.Text | null = null;

  // Hub-passed diminishing returns modifier (from SceneTransitionManager)
  private hubDiminishingModifier: number = 100;
  // Save data for return-to-hub flow
  private returnSaveData: any = undefined;

  constructor() {
    super({ key: 'FishingDockScene' });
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
    
    // Calculate session time based on strength (bonus time)
    this.sessionTime = 120 + Math.floor(this.playerStats.strength / 5);
    this.timeRemaining = this.sessionTime;
    
    // Reset state
    this.fishCaught = [];
    this.totalScore = 0;
    this.isCasting = false;
    this.isReeling = false;
    this.castPower = 0;
    this.currentDepth = 'shallow';
    
    if (__DEV__) {
      console.log('FishingDockScene initialized with stats:', this.playerStats);
      console.log('Session time:', this.sessionTime, 'seconds');
      console.log('Diminishing returns modifier:', this.hubDiminishingModifier);
    }
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background - water gradient (lighter at top, darker at bottom)
    this.createWaterBackground();

    // Title
    this.add.text(width / 2, 30, 'Fishing Dock - Cast & Catch', {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // UI elements
    this.timerText = this.add.text(20, 70, `Time: ${this.timeRemaining}s`, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    this.fishCountText = this.add.text(20, 100, 'Fish Caught: 0', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    this.scoreText = this.add.text(20, 130, 'Score: 0', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    this.instructionText = this.add.text(width / 2, height - 60, 'Drag to aim and power up, release to cast!', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffff00',
      backgroundColor: '#000000',
      padding: { x: 10, y: 5 },
    }).setOrigin(0.5);

    // Draw dock at bottom
    this.createDock();

    // Show fish indicators at different depths
    this.createFishIndicators();

    // Create casting power bar
    this.createCastPowerBar();

    // Setup input for casting
    this.setupCastingInput();

    // Start session timer
    this.startSessionTimer();

    // Quit button
    this.createQuitButton();

    if (__DEV__) console.log('FishingDockScene created');
  }

  /**
   * Create water background with depth gradient
   */
  private createWaterBackground(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    // Sky/horizon at top
    const sky = this.add.rectangle(0, 0, width, 150, 0x87ceeb);
    sky.setOrigin(0);
    
    // Water - shallow (light blue)
    const shallow = this.add.rectangle(0, 150, width, 150, 0x4dd0e1);
    shallow.setOrigin(0);
    shallow.setAlpha(0.8);
    
    // Water - medium (darker blue)
    const medium = this.add.rectangle(0, 300, width, 150, 0x0277bd);
    medium.setOrigin(0);
    medium.setAlpha(0.8);
    
    // Water - deep (dark blue)
    const deep = this.add.rectangle(0, 450, width, height - 450, 0x01579b);
    deep.setOrigin(0);
    deep.setAlpha(0.8);
  }

  /**
   * Create wooden dock at bottom of screen
   */
  private createDock(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    // Dock platform
    const dock = this.add.graphics();
    dock.fillStyle(0x8b4513, 1); // Brown
    dock.fillRect(0, height - 100, width, 100);
    
    // Dock planks (visual detail)
    dock.lineStyle(2, 0x654321, 1);
    for (let x = 0; x < width; x += 60) {
      dock.strokeRect(x, height - 100, 60, 100);
    }
    
    // Player position indicator (where line casts from)
    this.add.circle(width / 2, height - 50, 10, 0xffffff);
    this.add.text(width / 2, height - 30, 'YOU', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#000000',
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  /**
   * Create fish indicators showing fish swimming at different depths
   */
  private createFishIndicators(): void {
    const width = this.cameras.main.width;
    
    // Clear existing indicators
    this.fishIndicators.forEach(ind => ind.destroy());
    this.fishIndicators = [];
    
    // Spawn a few fish indicators at each depth
    const depths = [
      { name: 'shallow' as const, y: 225, count: 3 },
      { name: 'medium' as const, y: 375, count: 2 },
      { name: 'deep' as const, y: 525, count: 2 },
    ];
    
    depths.forEach(({ name, y, count }) => {
      for (let i = 0; i < count; i++) {
        const x = Phaser.Math.Between(100, width - 100);
        const fishType = this.getRandomFishForDepth(name);
        
        const container = this.add.container(x, y);
        
        // Fish sprite (using symbol emoji)
        const fish = this.add.text(0, 0, fishType.symbol, {
          fontSize: '24px',
        }).setOrigin(0.5);
        
        container.add(fish);
        this.fishIndicators.push(container);
        
        // Animate fish swimming back and forth
        this.tweens.add({
          targets: container,
          x: x + Phaser.Math.Between(-100, 100),
          duration: Phaser.Math.Between(3000, 6000),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });
  }

  /**
   * Get random fish type for a given depth
   */
  private getRandomFishForDepth(depth: 'shallow' | 'medium' | 'deep'): FishType {
    const fishAtDepth = FISH_TYPES.filter(f => f.depth === depth);
    
    // Apply luck to rare fish spawn chance
    const luckBonus = this.playerStats.luck / 100;
    const roll = Math.random();
    
    // Sort by rarity (rare last)
    const sorted = [...fishAtDepth].sort((a, b) => {
      const rarityOrder = { common: 0, uncommon: 1, rare: 2, very_rare: 3 };
      return rarityOrder[a.rarity] - rarityOrder[b.rarity];
    });
    
    // Higher luck = better chance of rare fish
    if (roll < 0.1 + luckBonus * 0.2) {
      // Try to get rarer fish
      return sorted[sorted.length - 1] || sorted[0]!;
    } else {
      // Common fish
      return sorted[0]!;
    }
  }

  /**
   * Create casting power bar UI
   */
  private createCastPowerBar(): void {
    const width = this.cameras.main.width;
    
    // Power bar background
    this.castPowerBar = this.add.rectangle(width - 150, 100, 30, 200, 0x333333);
    this.castPowerBar.setOrigin(0.5, 0);
    this.castPowerBar.setStrokeStyle(2, 0xffffff);
    this.castPowerBar.setVisible(false);
    
    // Power bar fill
    this.castPowerFill = this.add.rectangle(width - 150, 300, 30, 0, 0x00ff00);
    this.castPowerFill.setOrigin(0.5, 1);
    this.castPowerFill.setVisible(false);
    
    // Label
    this.add.text(width - 150, 80, 'POWER', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setVisible(false);
  }

  /**
   * Setup casting input (drag to aim and power, release to cast)
   * Task 15.1: Implement casting mechanics
   */
  private setupCastingInput(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    const playerX = width / 2;
    const playerY = height - 50;
    
    // Create interactive zone for dragging (upper 2/3 of screen)
    const castZone = this.add.rectangle(0, 0, width, height - 150, 0xffffff, 0);
    castZone.setOrigin(0);
    castZone.setInteractive({ draggable: true });
    
    let dragStartX = 0;
    let dragStartY = 0;
    
    castZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isCasting || this.isReeling) return;
      
      dragStartX = pointer.x;
      dragStartY = pointer.y;
      this.isCasting = true;
      this.castPower = 0;
      
      // Show power bar
      if (this.castPowerBar) this.castPowerBar.setVisible(true);
      if (this.castPowerFill) this.castPowerFill.setVisible(true);
      
      this.instructionText.setText('Hold and drag to aim, release to cast!');
    });
    
    castZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isCasting) return;
      
      // Calculate power based on distance dragged
      const dx = pointer.x - dragStartX;
      const dy = pointer.y - dragStartY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      this.castPower = Math.min(distance / 2, this.maxCastPower);
      this.castAngle = Math.atan2(dy, dx);
      
      // Update power bar
      if (this.castPowerFill) {
        const fillHeight = (this.castPower / this.maxCastPower) * 200;
        this.castPowerFill.setSize(30, fillHeight);
        
        // Color: green -> yellow -> red as power increases
        const powerPercent = this.castPower / this.maxCastPower;
        if (powerPercent < 0.5) {
          this.castPowerFill.setFillStyle(0x00ff00);
        } else if (powerPercent < 0.8) {
          this.castPowerFill.setFillStyle(0xffff00);
        } else {
          this.castPowerFill.setFillStyle(0xff0000);
        }
      }
      
      // Show preview line
      if (this.fishingLine) {
        this.fishingLine.destroy();
      }
      
      const endX = playerX + Math.cos(this.castAngle) * this.castPower * 2;
      const endY = playerY + Math.sin(this.castAngle) * this.castPower * 2;
      
      this.fishingLine = this.add.line(0, 0, playerX, playerY, endX, endY, 0xffffff, 0.5);
      this.fishingLine.setOrigin(0);
      this.fishingLine.setLineWidth(2);
    });

    castZone.on('pointerup', (_pointer: Phaser.Input.Pointer) => {
      if (!this.isCasting) return;
      
      this.isCasting = false;
      
      // Hide power bar
      if (this.castPowerBar) this.castPowerBar.setVisible(false);
      if (this.castPowerFill) this.castPowerFill.setVisible(false);
      
      // Must have minimum power to cast
      if (this.castPower < 10) {
        this.instructionText.setText('Cast too weak! Try again.');
        if (this.fishingLine) {
          this.fishingLine.destroy();
          this.fishingLine = null;
        }
        return;
      }
      
      // Execute cast
      this.executeCast(playerX, playerY);
    });
  }

  /**
   * Execute the cast, animate bobber, and wait for bite
   * Task 15.1: Show fishing line in water
   */
  private executeCast(startX: number, startY: number): void {
    const endX = startX + Math.cos(this.castAngle) * this.castPower * 2;
    const endY = startY + Math.sin(this.castAngle) * this.castPower * 2;
    
    // Clamp to water area
    const clampedY = Math.max(200, Math.min(600, endY));
    
    // Determine depth based on Y position
    if (clampedY < 300) {
      this.currentDepth = 'shallow';
    } else if (clampedY < 450) {
      this.currentDepth = 'medium';
    } else {
      this.currentDepth = 'deep';
    }
    
    // Create bobber
    this.bobber = this.add.circle(startX, startY, 8, 0xff0000);
    
    // Update fishing line to permanent
    if (this.fishingLine) {
      this.fishingLine.destroy();
    }
    this.fishingLine = this.add.line(0, 0, startX, startY, startX, clampedY, 0xffffff, 1);
    this.fishingLine.setOrigin(0);
    this.fishingLine.setLineWidth(2);
    
    this.instructionText.setText('Casting...');
    
    // Animate bobber to target position
    this.tweens.add({
      targets: this.bobber,
      x: endX,
      y: clampedY,
      duration: 500,
      ease: 'Quad.easeOut',
      onComplete: () => {
        // Update line to bobber position
        if (this.fishingLine && this.bobber) {
          this.fishingLine.setTo(startX, startY, this.bobber.x, this.bobber.y);
        }
        
        this.instructionText.setText(`Line cast at ${this.currentDepth} depth. Waiting for bite...`);
        
        // Start waiting for bite
        this.waitForBite();
      }
    });
  }

  /**
   * Wait for a fish to bite (random delay)
   * Task 15.2: Cooldown 2-8s, reduced by strength
   */
  private waitForBite(): void {
    // Base cooldown 2-8 seconds, reduced by strength
    // Higher strength = shorter wait times = more fishing attempts per session
    const baseMin = 2000;
    const baseMax = 8000;
    const strengthReduction = this.playerStats.strength * 20; // Up to 2s reduction at 100 strength
    
    const minDelay = Math.max(1000, baseMin - strengthReduction / 2);
    const maxDelay = Math.max(2000, baseMax - strengthReduction);
    
    const biteDelay = Phaser.Math.Between(minDelay, maxDelay);
    
    // Bobber idle animation (slight bob)
    if (this.bobber) {
      this.tweens.add({
        targets: this.bobber,
        y: this.bobber.y + 5,
        duration: 800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    
    // Wait for bite
    this.time.delayedCall(biteDelay, () => {
      this.triggerBite();
    });
  }

  /**
   * Trigger a bite - show visual/audio cue and prepare for reel sequence
   * Task 15.2: Audio/visual cue on bite
   */
  private triggerBite(): void {
    // Stop bobber idle animation
    if (this.bobber) {
      this.tweens.killTweensOf(this.bobber);
    }
    
    // Bite animation - bobber dips down sharply (visual cue)
    if (this.bobber) {
      this.tweens.add({
        targets: this.bobber,
        y: this.bobber.y + 20,
        scaleX: 1.3,
        scaleY: 1.3,
        duration: 200,
        yoyo: true,
        repeat: 2,
      });
    }
    
    // Visual cue: flashing text
    this.instructionText.setText('BITE! Press SPACE to start reeling!');
    this.instructionText.setColor('#ff0000');
    this.instructionText.setFontSize('22px');
    
    // Wait for player input to start reel
    const spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    if (spaceKey) {
      spaceKey.once('down', () => {
        this.startReelSequence();
      });
    }
    
    // Also allow click/tap
    this.input.once('pointerdown', () => {
      this.startReelSequence();
    });
  }

  /**
   * Start the reel timing sequence (Task 15.2)
   * Player must hit button when indicator is in perfect zone
   */
  private startReelSequence(): void {
    this.isReeling = true;
    
    // Determine number of prompts based on fish rarity/size (3-8 prompts)
    const basePrompts = 3;
    const extraPrompts = Phaser.Math.Between(0, 5);
    this.reelMaxPrompts = basePrompts + extraPrompts;
    
    this.reelPromptCount = 0;
    this.reelPerfectHits = 0;
    this.reelMisses = 0;
    
    this.instructionText.setText(`Get ready! Hit SPACE when in PERFECT zone!`);
    this.instructionText.setColor('#ffff00');
    this.instructionText.setFontSize('18px');
    
    // Start first prompt after brief delay
    this.time.delayedCall(800, () => {
      this.showReelPrompt();
    });
  }
  
  /**
   * Show a single reel timing prompt
   * Task 15.2: Display timing indicator with zones
   */
  private showReelPrompt(): void {
    if (this.reelPromptCount >= this.reelMaxPrompts) {
      // Sequence complete
      this.completeReelSequence();
      return;
    }
    
    if (this.reelMisses >= this.reelMaxMisses) {
      // Too many misses, fish escapes
      this.fishEscapes();
      return;
    }
    
    this.reelPromptCount++;
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    // Create timing bar UI
    const barWidth = 400;
    const barHeight = 40;
    const barX = width / 2;
    const barY = height / 2;
    
    // Background bar (full width)
    this.timingBar = this.add.rectangle(barX, barY, barWidth, barHeight, 0x333333);
    this.timingBar.setStrokeStyle(3, 0xffffff);
    
    // Define zones (from left to right: miss, good, perfect, good, miss)
    // Perfect zone in center (60px), good zones (80px each), miss zones (rest)
    const perfectWidth = 60;
    const goodWidth = 80;
    const missWidth = (barWidth - perfectWidth - goodWidth * 2) / 2;
    
    // Miss zone (left)
    this.timingZoneMiss = this.add.rectangle(
      barX - barWidth / 2 + missWidth / 2,
      barY,
      missWidth,
      barHeight,
      0x8b0000, // Dark red
      0.6
    );
    
    // Good zone (left)
    this.timingZoneGood = this.add.rectangle(
      barX - barWidth / 2 + missWidth + goodWidth / 2,
      barY,
      goodWidth,
      barHeight,
      0xffa500, // Orange
      0.6
    );
    
    // Perfect zone (center)
    this.timingZonePerfect = this.add.rectangle(
      barX,
      barY,
      perfectWidth,
      barHeight,
      0x00ff00, // Green
      0.8
    );
    
    // Good zone (right)
    const goodRightX = barX + perfectWidth / 2 + goodWidth / 2;
    this.add.rectangle(
      goodRightX,
      barY,
      goodWidth,
      barHeight,
      0xffa500, // Orange
      0.6
    );
    
    // Miss zone (right)
    const missRightX = barX + perfectWidth / 2 + goodWidth + missWidth / 2;
    this.add.rectangle(
      missRightX,
      barY,
      missWidth,
      barHeight,
      0x8b0000, // Dark red
      0.6
    );
    
    // Timing indicator (moving bar)
    const indicatorWidth = 8;
    this.timingIndicator = this.add.rectangle(
      barX - barWidth / 2,
      barY,
      indicatorWidth,
      barHeight + 10,
      0xffffff
    );
    
    // Prompt text
    this.reelPromptText = this.add.text(barX, barY - 60, 
      `Reel ${this.reelPromptCount}/${this.reelMaxPrompts}\nPerfect: ${this.reelPerfectHits} | Misses: ${this.reelMisses}/${this.reelMaxMisses}`,
      {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#ffffff',
        fontStyle: 'bold',
        align: 'center',
      }
    ).setOrigin(0.5);
    
    // Animate indicator moving across the bar
    // Speed affected by speed stat (slower = easier)
    const baseDuration = 1500; // ms to cross bar
    const speedBonus = this.playerStats.speed / 100; // 0 to 1
    const duration = baseDuration * (1.5 - speedBonus * 0.5); // Slower with higher speed
    
    this.tweens.add({
      targets: this.timingIndicator,
      x: barX + barWidth / 2,
      duration: duration,
      ease: 'Linear',
      onComplete: () => {
        // Indicator reached end without input - count as miss
        this.handleReelMiss();
      }
    });
    
    // Setup input
    const spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    const enterKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    
    const handleInput = () => {
      this.checkTimingHit();
    };
    
    if (spaceKey) {
      spaceKey.once('down', handleInput);
    }
    if (enterKey) {
      enterKey.once('down', handleInput);
    }
    
    // Also allow click/tap
    this.input.once('pointerdown', handleInput);
  }
  
  /**
   * Check if the timing hit was in perfect/good/miss zone
   * Task 15.2: Track perfect hits vs misses
   */
  private checkTimingHit(): void {
    if (!this.timingIndicator || !this.timingZonePerfect || !this.timingZoneGood) {
      return;
    }
    
    // Stop the indicator animation
    this.tweens.killTweensOf(this.timingIndicator);
    
    const indicatorX = this.timingIndicator.x;
    const perfectZone = this.timingZonePerfect.getBounds();
    const goodZone = this.timingZoneGood!.getBounds();
    
    let result: 'perfect' | 'good' | 'miss' = 'miss';
    
    // Check if in perfect zone
    if (indicatorX >= perfectZone.left && indicatorX <= perfectZone.right) {
      result = 'perfect';
      this.reelPerfectHits++;
    }
    // Check if in good zone (there are two good zones, left and right)
    else if (
      (indicatorX >= goodZone.left && indicatorX <= goodZone.right) ||
      (indicatorX >= perfectZone.right && indicatorX <= perfectZone.right + 80)
    ) {
      result = 'good';
    }
    // Otherwise miss
    else {
      result = 'miss';
      this.reelMisses++;
    }
    
    // Visual feedback
    this.showTimingFeedback(result);
    
    // Clean up timing UI
    this.time.delayedCall(500, () => {
      this.cleanupTimingUI();
      
      // Show next prompt or complete sequence
      this.time.delayedCall(300, () => {
        this.showReelPrompt();
      });
    });
  }
  
  /**
   * Handle when player doesn't press in time (miss)
   */
  private handleReelMiss(): void {
    this.reelMisses++;
    this.showTimingFeedback('miss');
    
    // Clean up timing UI
    this.time.delayedCall(500, () => {
      this.cleanupTimingUI();
      
      // Show next prompt or check if fish escapes
      this.time.delayedCall(300, () => {
        this.showReelPrompt();
      });
    });
  }
  
  /**
   * Show visual feedback for timing hit result
   */
  private showTimingFeedback(result: 'perfect' | 'good' | 'miss'): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    let feedbackText = '';
    let feedbackColor = '#ffffff';
    
    switch (result) {
      case 'perfect':
        feedbackText = 'PERFECT!';
        feedbackColor = '#00ff00';
        break;
      case 'good':
        feedbackText = 'Good';
        feedbackColor = '#ffa500';
        break;
      case 'miss':
        feedbackText = 'Miss!';
        feedbackColor = '#ff0000';
        break;
    }
    
    const feedback = this.add.text(width / 2, height / 2 + 60, feedbackText, {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: feedbackColor,
      fontStyle: 'bold',
    }).setOrigin(0.5);
    
    // Fade out
    this.tweens.add({
      targets: feedback,
      alpha: 0,
      y: height / 2 + 40,
      duration: 500,
      onComplete: () => feedback.destroy(),
    });
  }
  
  /**
   * Clean up timing UI elements
   */
  private cleanupTimingUI(): void {
    if (this.timingBar) {
      this.timingBar.destroy();
      this.timingBar = null;
    }
    if (this.timingZoneMiss) {
      this.timingZoneMiss.destroy();
      this.timingZoneMiss = null;
    }
    if (this.timingZoneGood) {
      this.timingZoneGood.destroy();
      this.timingZoneGood = null;
    }
    if (this.timingZonePerfect) {
      this.timingZonePerfect.destroy();
      this.timingZonePerfect = null;
    }
    if (this.timingIndicator) {
      this.timingIndicator.destroy();
      this.timingIndicator = null;
    }
    if (this.reelPromptText) {
      this.reelPromptText.destroy();
      this.reelPromptText = null;
    }
  }
  
  /**
   * Complete the reel sequence and catch the fish
   * Task 15.2: If successful, catch fish
   */
  private completeReelSequence(): void {
    this.cleanupTimingUI();
    
    // Success! Determine if it's a "perfect" catch
    // Perfect catch = all hits were perfect
    const perfect = this.reelPerfectHits === this.reelMaxPrompts;
    
    this.instructionText.setText('Fish caught!');
    this.instructionText.setColor('#00ff00');
    
    this.time.delayedCall(500, () => {
      this.catchFish(perfect);
    });
  }
  
  /**
   * Fish escapes due to too many misses
   * Task 15.2: If too many misses, fish escapes
   */
  private fishEscapes(): void {
    this.cleanupTimingUI();
    
    this.instructionText.setText('The fish got away!');
    this.instructionText.setColor('#ff0000');
    this.instructionText.setFontSize('24px');
    
    // Show escape notification
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    const notification = this.add.text(width / 2, height / 2, '🐟 Fish Escaped!', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#ff0000',
      fontStyle: 'bold',
      backgroundColor: '#000000',
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5);
    
    this.tweens.add({
      targets: notification,
      alpha: 0,
      y: height / 2 - 50,
      duration: 2000,
      delay: 1000,
      onComplete: () => notification.destroy(),
    });
    
    // Clean up line and bobber
    if (this.fishingLine) {
      this.fishingLine.destroy();
      this.fishingLine = null;
    }
    if (this.bobber) {
      this.bobber.destroy();
      this.bobber = null;
    }
    
    this.isReeling = false;
    
    this.time.delayedCall(2000, () => {
      this.instructionText.setText('Drag to aim and power up, release to cast!');
      this.instructionText.setColor('#ffff00');
      this.instructionText.setFontSize('18px');
    });
  }

  /**
   * Catch the fish and add to collection
   */
  private catchFish(perfect: boolean): void {
    // Determine what was caught
    const roll = Math.random();
    
    let caught: FishType | typeof OTHER_RESOURCES[number];
    let size: number;
    
    // 15% chance for other resources (seaweed, shells, pearls)
    if (roll < 0.15) {
      // Other resource
      const rarityRoll = Math.random();
      if (rarityRoll < 0.6) {
        caught = OTHER_RESOURCES[0]!; // Seaweed
      } else if (rarityRoll < 0.85) {
        caught = OTHER_RESOURCES[1]!; // Shell
      } else if (rarityRoll < 0.97) {
        caught = OTHER_RESOURCES[2]!; // Pearl
      } else {
        caught = OTHER_RESOURCES[3]!; // Perfect Pearl
      }
      size = 1; // Resources don't have size
    } else {
      // Fish
      const fishCaught = this.getRandomFishForDepth(this.currentDepth);
      caught = fishCaught;
      
      // Size influenced by strength stat (Task 15.3)
      const strengthBonus = this.playerStats.strength / 50; // 0 to 2x multiplier
      size = fishCaught.baseSize + Phaser.Math.Between(-1, 2) + strengthBonus;
      size = Math.max(1, Math.min(10, size));
    }
    
    // Apply perfect bonus (2x value if perfect timing)
    const multiplier = perfect ? 2 : 1;
    const points = caught.value * multiplier * size;
    
    this.fishCaught.push({ fish: caught, size, perfect });
    this.totalScore += points;
    
    // Update UI
    this.fishCountText.setText(`Fish Caught: ${this.fishCaught.length}`);
    this.scoreText.setText(`Score: ${this.totalScore}`);
    
    // Show catch notification
    this.showCatchNotification(caught, size, perfect);
    
    // Clean up line and bobber
    if (this.fishingLine) {
      this.fishingLine.destroy();
      this.fishingLine = null;
    }
    if (this.bobber) {
      this.bobber.destroy();
      this.bobber = null;
    }
    
    this.isReeling = false;
    this.instructionText.setText('Drag to aim and power up, release to cast!');
    this.instructionText.setColor('#ffff00');
    this.instructionText.setFontSize('18px');
  }

  /**
   * Show notification of what was caught
   */
  private showCatchNotification(caught: FishType | typeof OTHER_RESOURCES[number], size: number, perfect: boolean): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    const isFish = 'depth' in caught;
    const displayText = isFish 
      ? `${caught.name} (Size: ${size.toFixed(1)})` 
      : caught.name;
    
    const notification = this.add.container(width / 2, height / 2);
    
    // Background
    const bg = this.add.rectangle(0, 0, 300, 120, 0x000000, 0.8);
    bg.setStrokeStyle(3, perfect ? 0xffd700 : 0xffffff);
    notification.add(bg);
    
    // Symbol
    const symbol = this.add.text(0, -25, caught.symbol, {
      fontSize: '48px',
    }).setOrigin(0.5);
    notification.add(symbol);
    
    // Text
    const text = this.add.text(0, 25, displayText, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    notification.add(text);
    
    // Perfect indicator
    if (perfect) {
      const perfectText = this.add.text(0, 45, 'PERFECT!', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#ffd700',
        fontStyle: 'bold',
      }).setOrigin(0.5);
      notification.add(perfectText);
    }
    
    // Fade out
    this.tweens.add({
      targets: notification,
      alpha: 0,
      y: height / 2 - 50,
      duration: 2000,
      delay: 1000,
      onComplete: () => notification.destroy(),
    });
  }

  /**
   * Start session timer countdown
   */
  private startSessionTimer(): void {
    this.time.addEvent({
      delay: 1000,
      callback: () => {
        this.timeRemaining--;
        this.timerText.setText(`Time: ${this.timeRemaining}s`);
        
        // Flash when time is low
        if (this.timeRemaining <= 10) {
          this.timerText.setColor('#ff0000');
        }
        
        if (this.timeRemaining <= 0) {
          this.endSession();
        }
      },
      loop: true,
    });
  }

  /**
   * End the fishing session and show rewards
   * Task 15.4
   */
  private endSession(): void {
    // Calculate final score (Task 15.4)
    // Score = sum of (fish.size × fish.rarity × perfectHitMultiplier)
    let calculatedScore = 0;
    let perfectHits = 0;
    let totalHits = 0;
    
    for (const caughtItem of this.fishCaught) {
      const isFish = 'depth' in caughtItem.fish;
      const baseValue = caughtItem.fish.value;
      const sizeMultiplier = isFish ? caughtItem.size : 1;
      const perfectMultiplier = caughtItem.perfect ? 2 : 1;
      
      calculatedScore += baseValue * sizeMultiplier * perfectMultiplier;
      
      if (caughtItem.perfect) perfectHits++;
      totalHits++;
    }
    
    // Apply perfect hit multiplier if ALL hits were perfect (Task 15.4)
    const allPerfect = perfectHits === totalHits && totalHits > 0;
    if (allPerfect) {
      calculatedScore *= 2;
    }
    
    // Normalize score using PerformanceCalculator
    const normalizedScore = this.performanceCalc.normalizeScore(calculatedScore, 'fishing_dock');
    const tier = this.performanceCalc.calculateRewardTier(normalizedScore, 'fishing_dock', this.playerStats);
    const rewards = this.performanceCalc.generateRewards(tier, 'fishing_dock', this.playerStats.luck);
    
    // Apply diminishing returns modifier
    this.diminishingReturns.recordPlay('fishing_dock');
    const dropRateModifier = this.diminishingReturns.getDropRateModifier('fishing_dock', 0) / 100;
    const adjustedRewards = rewards.map(r => ({
      ...r,
      quantity: Math.max(1, Math.round(r.quantity * dropRateModifier))
    }));
    
    if (__DEV__) {
      console.log('Fishing session ended');
      console.log('Total score:', calculatedScore);
      console.log('Normalized score:', normalizedScore);
      console.log('Reward tier:', tier.name);
      console.log('Fish caught:', this.fishCaught.length);
      console.log('Perfect catch bonus:', allPerfect);
      console.log('Rewards:', adjustedRewards);
    }
    
    // Show end screen with rewards
    this.showEndScreen(normalizedScore, calculatedScore, allPerfect, tier.name, adjustedRewards);
  }

  /**
   * Show end of session screen with rewards
   */
  private showEndScreen(_normalizedScore: number, calculatedScore: number, allPerfect: boolean, tierName: string, rewards: GeneratedReward[]): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    // Overlay
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.8);
    overlay.setOrigin(0);
    
    // Results box
    const boxWidth = 400;
    const boxHeight = 500;
    const box = this.add.graphics();
    box.fillStyle(0x1e3a5f, 1);
    box.fillRoundedRect(
      width / 2 - boxWidth / 2,
      height / 2 - boxHeight / 2,
      boxWidth,
      boxHeight,
      10
    );
    box.lineStyle(3, 0xffffff, 1);
    box.strokeRoundedRect(
      width / 2 - boxWidth / 2,
      height / 2 - boxHeight / 2,
      boxWidth,
      boxHeight,
      10
    );
    
    // Title
    this.add.text(width / 2, height / 2 - 220, 'Fishing Complete!', {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    
    // Stats
    this.add.text(width / 2, height / 2 - 170, 
      `Fish Caught: ${this.fishCaught.length}\n` +
      `Total Score: ${calculatedScore}\n` +
      `Performance: ${tierName}` +
      (allPerfect ? '\n🌟 PERFECT CATCH BONUS! 🌟' : ''),
      {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#ffffff',
        align: 'center',
        lineSpacing: 8,
      }
    ).setOrigin(0.5);
    
    // Catch list (first 5)
    const catchListY = height / 2 - 70;
    let catchText = 'Catches:\n';
    const displayCatches = this.fishCaught.slice(0, 5);
    displayCatches.forEach(c => {
      const isFish = 'depth' in c.fish;
      const name = c.fish.name;
      const sizeText = isFish ? ` (Size: ${c.size.toFixed(1)})` : '';
      const perfectText = c.perfect ? ' ⭐' : '';
      catchText += `${c.fish.symbol} ${name}${sizeText}${perfectText}\n`;
    });
    if (this.fishCaught.length > 5) {
      catchText += `... and ${this.fishCaught.length - 5} more`;
    }
    
    this.add.text(width / 2, catchListY, catchText, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#ffffff',
      align: 'left',
      lineSpacing: 4,
    }).setOrigin(0.5);
    
    // Rewards section
    let yOffset = height / 2 + 60;
    this.add.text(width / 2, yOffset, 'Rewards:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    }).setOrigin(0.5);
    
    yOffset += 26;
    if (rewards.length > 0) {
      for (const reward of rewards) {
        this.add.text(width / 2, yOffset, `${reward.quantity}x ${reward.resourceId}`, {
          fontFamily: 'Arial',
          fontSize: '15px',
          color: '#d4a574',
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
    this.createContinueButton(width / 2, height / 2 + 210);
  }

  /**
   * Create continue button to return to town hub
   */
  private createContinueButton(x: number, y: number): void {
    const buttonWidth = 200;
    const buttonHeight = 50;
    
    // Button background
    const buttonBg = this.add.graphics();
    buttonBg.fillStyle(0x4caf50, 1);
    buttonBg.fillRoundedRect(
      x - buttonWidth / 2,
      y - buttonHeight / 2,
      buttonWidth,
      buttonHeight,
      8
    );
    buttonBg.lineStyle(2, 0xffffff, 1);
    buttonBg.strokeRoundedRect(
      x - buttonWidth / 2,
      y - buttonHeight / 2,
      buttonWidth,
      buttonHeight,
      8
    );
    
    // Button text
    const buttonText = this.add.text(x, y, 'Continue', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    buttonText.setOrigin(0.5);
    
    // Interactive zone
    const hitZone = this.add.rectangle(x, y, buttonWidth, buttonHeight);
    hitZone.setInteractive({ useHandCursor: true });
    
    // Hover effect
    hitZone.on('pointerover', () => {
      buttonText.setScale(1.1);
    });
    
    hitZone.on('pointerout', () => {
      buttonText.setScale(1.0);
    });
    
    // Click handler
    hitZone.on('pointerup', () => {
      if (__DEV__) console.log('Returning to TownHubScene');
      this.scene.start('TownHubScene', { saveData: this.returnSaveData });
    });
  }

  /**
   * Create quit button
   */
  private createQuitButton(): void {
    const width = this.cameras.main.width;
    
    const quitButton = this.add.text(width - 20, 20, 'Quit', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: '#d32f2f',
      padding: { x: 15, y: 12 },
    });
    quitButton.setOrigin(1, 0);
    quitButton.setInteractive({ useHandCursor: true });
    
    // Touch feedback - visual highlight on press (Task 25.2)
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
      if (__DEV__) console.log('Quitting to TownHubScene');
      this.scene.start('TownHubScene', { saveData: this.returnSaveData });
    });
  }
}
