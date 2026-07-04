/**
 * ForestScene - Memory/Concentration Mini-Game
 * 
 * Flip pairs of cards to find matches. Clear all pairs to win.
 * Collect forest resources (mushrooms, berries, herbs).
 * 
 * Requirements covered:
 * - 1.10: Memory/concentration mechanics
 * - 18.2: Session-based gameplay (moves limited)
 * - 12.2, 12.6, 12.8, 12.10: Player stats affect performance
 * - 18.3: Session completion with rewards
 * 
 * Tasks: 16.1, 16.2
 */

import Phaser from 'phaser';
import { PlayerStats } from '../types';
import { PerformanceCalculator, GeneratedReward } from '../systems/PerformanceCalculator';
import { DiminishingReturnsTracker } from '../systems/DiminishingReturnsTracker';

// Resource types for the Forest
const FOREST_RESOURCES = [
  { id: 'mushroom_brown', name: 'Brown Mushroom', color: 0x8b4513, symbol: '🍄' },
  { id: 'mushroom_red', name: 'Red Mushroom', color: 0xff4444, symbol: '🍄' },
  { id: 'berry_blue', name: 'Blueberry', color: 0x4169e1, symbol: '🫐' },
  { id: 'berry_red', name: 'Raspberry', color: 0xdc143c, symbol: '🍓' },
  { id: 'herb_green', name: 'Green Herb', color: 0x228b22, symbol: '🌿' },
  { id: 'herb_purple', name: 'Purple Herb', color: 0x9370db, symbol: '🌿' },
  { id: 'truffle', name: 'Truffle', color: 0x654321, symbol: '🍄' },
  { id: 'berry_golden', name: 'Golden Berry', color: 0xffd700, symbol: '✨' },
] as const;

interface Card {
  resourceId: string;
  row: number;
  col: number;
  sprite: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text;
  cardBack: Phaser.GameObjects.Rectangle;
  isFaceUp: boolean;
  isMatched: boolean;
}

export default class ForestScene extends Phaser.Scene {
  private cards: Card[] = [];
  private readonly GRID_SIZE = 4; // 4x4 grid = 16 cards = 8 pairs
  private readonly CARD_SIZE = 80;
  private readonly CARD_SPACING = 10;
  
  private revealedCards: Card[] = [];
  private movesRemaining: number = 30;
  private pairsMatched: number = 0;
  private consecutiveMatches: number = 0;
  
  private movesText!: Phaser.GameObjects.Text;
  private pairsText!: Phaser.GameObjects.Text;
  private streakText!: Phaser.GameObjects.Text;
  
  private playerStats: PlayerStats = {
    strength: 10,
    intelligence: 10,
    speed: 10,
    luck: 10,
    charisma: 10,
  };
  
  private isProcessing: boolean = false;
  private performanceCalc: PerformanceCalculator = new PerformanceCalculator();
  private diminishingReturns: DiminishingReturnsTracker = new DiminishingReturnsTracker();

  // Hub-passed diminishing returns modifier (from SceneTransitionManager)
  private hubDiminishingModifier: number = 100;
  // Save data for return-to-hub flow
  private returnSaveData: any = undefined;

  constructor() {
    super({ key: 'ForestScene' });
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
    
    // Calculate moves based on strength (Task 16.1)
    // Base 30 moves + strength bonus (+2 moves per 20 stat points)
    // 10 strength = 31 moves, 20 strength = 32 moves, 50 strength = 35 moves
    this.movesRemaining = 30 + Math.floor(this.playerStats.strength / 10);
    this.pairsMatched = 0;
    this.consecutiveMatches = 0;
    this.cards = [];
    this.revealedCards = [];
    
    if (__DEV__) {
      console.log('ForestScene initialized with stats:', this.playerStats);
      console.log('Moves available:', this.movesRemaining);
      console.log('Diminishing returns modifier:', this.hubDiminishingModifier);
    }
  }

  create(): void {
    const width = this.cameras.main.width;

    // Background
    this.cameras.main.setBackgroundColor('#1a4d1a');

    // Title
    this.add.text(width / 2, 30, 'Forest Memory - Match All Pairs', {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#90ee90',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Stats display
    this.movesText = this.add.text(20, 70, `Moves: ${this.movesRemaining}`, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    this.pairsText = this.add.text(20, 100, 'Pairs: 0 / 8', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    this.streakText = this.add.text(20, 130, '', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffff00',
    });

    // Create card grid
    this.createCardGrid();

    // Quit button
    this.createQuitButton();

    if (__DEV__) console.log('ForestScene created');
  }

  /**
   * Create the 4x4 card grid
   * Task 16.1
   */
  private createCardGrid(): void {
    const width = this.cameras.main.width;
    const gridWidth = this.GRID_SIZE * (this.CARD_SIZE + this.CARD_SPACING);
    const startX = (width - gridWidth) / 2 + this.CARD_SIZE / 2;
    const startY = 180;

    // Create pairs of resources (8 pairs = 16 cards)
    const resourcePairs: string[] = [];
    for (let i = 0; i < FOREST_RESOURCES.length; i++) {
      const resource = FOREST_RESOURCES[i];
      if (resource) {
        resourcePairs.push(resource.id);
        resourcePairs.push(resource.id);
      }
    }

    // Shuffle the pairs
    this.shuffleArray(resourcePairs);

    // Create cards in grid
    let pairIndex = 0;
    for (let row = 0; row < this.GRID_SIZE; row++) {
      for (let col = 0; col < this.GRID_SIZE; col++) {
        const x = startX + col * (this.CARD_SIZE + this.CARD_SPACING);
        const y = startY + row * (this.CARD_SIZE + this.CARD_SPACING);
        
        const resourceId = resourcePairs[pairIndex];
        if (!resourceId) continue;
        
        const resource = FOREST_RESOURCES.find(r => r.id === resourceId);
        if (!resource) continue;
        
        // Create card face (hidden initially)
        const sprite = this.add.rectangle(x, y, this.CARD_SIZE, this.CARD_SIZE, resource.color);
        sprite.setAlpha(0); // Hidden until flipped
        
        // Create card symbol
        const text = this.add.text(x, y, resource.symbol, {
          fontFamily: 'Arial',
          fontSize: '36px',
          color: '#000000',
          fontStyle: 'bold',
        });
        text.setOrigin(0.5);
        text.setAlpha(0); // Hidden until flipped
        
        // Create card back (face-down)
        const cardBack = this.add.rectangle(x, y, this.CARD_SIZE, this.CARD_SIZE, 0x2d4a2d);
        cardBack.setStrokeStyle(2, 0x1a3a1a);
        cardBack.setInteractive({ useHandCursor: true });
        
        // Add tree pattern to card back
        const backPattern = this.add.text(x, y, '🌲', {
          fontFamily: 'Arial',
          fontSize: '28px',
          color: '#4a7c4a',
        });
        backPattern.setOrigin(0.5);
        
        const card: Card = {
          resourceId,
          row,
          col,
          sprite,
          text,
          cardBack,
          isFaceUp: false,
          isMatched: false,
        };
        
        // Touch feedback and click handler (Task 25.2)
        cardBack.on('pointerdown', () => {
          cardBack.setScale(0.95);
          cardBack.setStrokeStyle(3, 0xffff00);
          this.onCardClick(card);
        });
        cardBack.on('pointerup', () => {
          cardBack.setScale(1.0);
          cardBack.setStrokeStyle(2, 0x1a3a1a);
        });
        cardBack.on('pointerout', () => {
          cardBack.setScale(1.0);
          cardBack.setStrokeStyle(2, 0x1a3a1a);
        });
        
        this.cards.push(card);
        pairIndex++;
      }
    }
  }

  /**
   * Shuffle array in place using Fisher-Yates algorithm
   */
  private shuffleArray<T>(array: T[]): void {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = array[i];
      array[i] = array[j]!;
      array[j] = temp!;
    }
  }

  /**
   * Handle card click to reveal
   * Tasks 16.1, 16.2
   */
  private async onCardClick(card: Card): Promise<void> {
    // Ignore if processing, already face up, or already matched
    if (this.isProcessing || card.isFaceUp || card.isMatched) return;
    
    // Ignore if already have 2 cards revealed
    if (this.revealedCards.length >= 2) return;
    
    // Flip card face up
    this.flipCard(card, true);
    this.revealedCards.push(card);
    
    // If this is the second card, check for match
    if (this.revealedCards.length === 2) {
      this.isProcessing = true;
      this.movesRemaining--;
      this.movesText.setText(`Moves: ${this.movesRemaining}`);
      
      // Wait a moment to let player see both cards
      await this.delay(800);
      
      const card1 = this.revealedCards[0];
      const card2 = this.revealedCards[1];
      
      if (!card1 || !card2) {
        this.revealedCards = [];
        this.isProcessing = false;
        return;
      }
      
      if (card1.resourceId === card2.resourceId) {
        // Match found!
        this.handleMatch(card1, card2);
      } else {
        // No match - flip both back
        this.flipCard(card1, false);
        this.flipCard(card2, false);
        this.consecutiveMatches = 0;
        this.streakText.setText('');
      }
      
      this.revealedCards = [];
      this.isProcessing = false;
      
      // Check for game over
      if (this.pairsMatched === 8) {
        this.endGame();
      } else if (this.movesRemaining <= 0) {
        this.endGame();
      }
    }
  }

  /**
   * Flip a card face up or face down
   */
  private flipCard(card: Card, faceUp: boolean): void {
    card.isFaceUp = faceUp;
    
    if (faceUp) {
      // Show card face
      this.tweens.add({
        targets: card.cardBack,
        scaleX: 0,
        duration: 150,
        onComplete: () => {
          card.cardBack.setVisible(false);
          card.sprite.setAlpha(1);
          card.text.setAlpha(1);
          
          this.tweens.add({
            targets: [card.sprite, card.text],
            scaleX: { from: 0, to: 1 },
            duration: 150,
          });
        }
      });
    } else {
      // Show card back
      this.tweens.add({
        targets: [card.sprite, card.text],
        scaleX: 0,
        duration: 150,
        onComplete: () => {
          card.sprite.setAlpha(0);
          card.text.setAlpha(0);
          card.cardBack.setVisible(true);
          
          this.tweens.add({
            targets: card.cardBack,
            scaleX: { from: 0, to: 1 },
            duration: 150,
          });
        }
      });
    }
  }

  /**
   * Handle a successful match
   * Task 16.2: Keep cards face-up, increment pairs matched, award streak bonus
   */
  private handleMatch(card1: Card, card2: Card): void {
    card1.isMatched = true;
    card2.isMatched = true;
    this.pairsMatched++;
    this.consecutiveMatches++;
    
    // Update pairs counter
    this.pairsText.setText(`Pairs: ${this.pairsMatched} / 8`);
    
    // Show streak if consecutive matches
    if (this.consecutiveMatches > 1) {
      this.streakText.setText(`Streak: ${this.consecutiveMatches} matches!`);
    }
    
    // Animate matched cards
    this.tweens.add({
      targets: [card1.sprite, card1.text, card2.sprite, card2.text],
      scale: 1.1,
      duration: 200,
      yoyo: true,
    });
    
    // Add green glow to matched cards
    card1.sprite.setStrokeStyle(3, 0x00ff00);
    card2.sprite.setStrokeStyle(3, 0x00ff00);
    
    if (__DEV__) console.log(`Match found! Pairs: ${this.pairsMatched}/8, Streak: ${this.consecutiveMatches}`);
  }

  /**
   * Create quit button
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
    
    // Touch feedback (Task 25.2)
    quitButton.on('pointerdown', () => {
      quitButton.setScale(0.95);
      quitButton.setStrokeStyle(3, 0xffff00);
      this.endGame();
    });
    
    quitButton.on('pointerup', () => {
      quitButton.setScale(1.0);
      quitButton.setStrokeStyle(2, 0xffffff);
    });
    
    quitButton.on('pointerover', () => {
      quitButton.setFillStyle(0xb22222);
    });
    
    quitButton.on('pointerout', () => {
      quitButton.setFillStyle(0x8b0000);
      quitButton.setScale(1.0);
      quitButton.setStrokeStyle(2, 0xffffff);
    });
  }

  /**
   * End the game and calculate rewards
   * Task 16.4
   */
  private endGame(): void {
    const movesUsed = (30 + Math.floor(this.playerStats.strength / 10)) - this.movesRemaining;
    
    // Calculate score (Task 16.4)
    // Score = (pairsMatched × 100) - (movesUsed × 5) + streakBonus
    const streakBonus = this.consecutiveMatches > 1 ? (this.consecutiveMatches * 50) : 0;
    const finalScore = Math.max(0, (this.pairsMatched * 100) - (movesUsed * 5) + streakBonus);
    
    // Normalize score and calculate rewards using PerformanceCalculator
    const normalizedScore = this.performanceCalc.normalizeScore(finalScore, 'forest');
    const tier = this.performanceCalc.calculateRewardTier(normalizedScore, 'forest', this.playerStats);
    const rewards = this.performanceCalc.generateRewards(tier, 'forest', this.playerStats.luck);
    
    // Apply diminishing returns modifier
    this.diminishingReturns.recordPlay('forest');
    const dropRateModifier = this.diminishingReturns.getDropRateModifier('forest', 0) / 100;
    const adjustedRewards = rewards.map(r => ({
      ...r,
      quantity: Math.max(1, Math.round(r.quantity * dropRateModifier))
    }));
    
    if (__DEV__) {
      console.log('Forest game ended');
      console.log('Pairs matched:', this.pairsMatched);
      console.log('Moves used:', movesUsed);
      console.log('Streak bonus:', streakBonus);
      console.log('Final score:', finalScore);
      console.log('Tier:', tier.name);
      console.log('Rewards:', adjustedRewards);
    }
    
    // Show completion screen with rewards
    this.showResultsScreen(tier.name, adjustedRewards, finalScore);
  }
  
  private showResultsScreen(tierName: string, rewards: GeneratedReward[], score: number): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
    
    // Results box
    const boxWidth = 400;
    const boxHeight = 400;
    const box = this.add.graphics();
    box.fillStyle(0x2d4a2d, 1);
    box.fillRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 12);
    box.lineStyle(3, 0x90ee90, 1);
    box.strokeRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 12);
    
    const resultText = this.pairsMatched === 8 
      ? 'All Pairs Matched!' 
      : `Game Over - ${this.pairsMatched} / 8 Pairs`;
    
    this.add.text(width / 2, height / 2 - 160, resultText, {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: this.pairsMatched === 8 ? '#00ff00' : '#ffff00',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    
    // Score and tier
    this.add.text(width / 2, height / 2 - 110, `Score: ${score}  |  ${tierName}`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#90ee90',
    }).setOrigin(0.5);
    
    // Rewards section
    let yOffset = height / 2 - 70;
    this.add.text(width / 2, yOffset, 'Rewards:', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    }).setOrigin(0.5);
    
    yOffset += 30;
    if (rewards.length > 0) {
      for (const reward of rewards) {
        this.add.text(width / 2, yOffset, `${reward.quantity}x ${reward.resourceId}`, {
          fontFamily: 'Arial',
          fontSize: '16px',
          color: '#d4a574',
        }).setOrigin(0.5);
        yOffset += 24;
      }
    } else {
      this.add.text(width / 2, yOffset, 'No bonus rewards', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#888888',
      }).setOrigin(0.5);
    }
    
    // Return to hub button
    const returnButton = this.add.rectangle(width / 2, height / 2 + 150, 200, 60, 0x4a7c4a);
    returnButton.setStrokeStyle(2, 0xffffff);
    returnButton.setInteractive({ useHandCursor: true });
    
    const returnText = this.add.text(width / 2, height / 2 + 150, 'Return to Town', {
      fontFamily: 'Arial',
      fontSize: '20px',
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
   * Utility: Delay for animations
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => {
      this.time.delayedCall(ms, () => resolve());
    });
  }
}
