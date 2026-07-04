/**
 * LibraryScene - Decipher the Scrolls (Hangman/Wheel of Fortune style)
 * 
 * Decipher ancient scrolls by guessing letters. You know the category
 * and see the blanks. Guess correctly to fill in letters. Wrong guesses
 * cost you ink (lives). Complete as many words as possible before time
 * runs out or you run out of ink.
 * 
 * Requirements covered:
 * - 1.8: Word puzzle mechanics for Library location
 * - 18.2: Session-based gameplay (time limited)
 * - 12.2, 12.6, 12.8, 12.10: Player stats affect performance
 * - 18.3: Session completion with rewards
 * 
 * Rewards: Books, recipes, research notes, lore items
 */

import Phaser from 'phaser';
import { PlayerStats } from '../types';
import { PerformanceCalculator, GeneratedReward } from '../systems/PerformanceCalculator';
import { DiminishingReturnsTracker } from '../systems/DiminishingReturnsTracker';
import { DEV_MODE } from '../utils/devMode';

interface ScrollWord {
  word: string;
  category: string;
  revealed: boolean[]; // Which letters have been revealed
}

export default class LibraryScene extends Phaser.Scene {
  // Game state
  private currentWord!: ScrollWord;
  private wordPool: ScrollWord[] = [];
  private wordsCompleted: number = 0;
  private score: number = 0;
  private ink: number = 5; // Lives (wrong guesses allowed)
  private maxInk: number = 5;
  private guessedLetters: Set<string> = new Set();
  
  // Timer
  private timeRemaining: number = 120;
  private timerEvent?: Phaser.Time.TimerEvent;

  // UI elements
  private timerText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private inkText!: Phaser.GameObjects.Text;
  private categoryText!: Phaser.GameObjects.Text;
  private wordDisplay!: Phaser.GameObjects.Container;
  private keyboardButtons: Map<string, Phaser.GameObjects.Rectangle> = new Map();
  private keyboardTexts: Map<string, Phaser.GameObjects.Text> = new Map();
  private feedbackText!: Phaser.GameObjects.Text;

  // Stats
  private playerStats: PlayerStats = {
    strength: 20,
    intelligence: 20,
    speed: 20,
    luck: 20,
    charisma: 20,
  };

  private performanceCalc: PerformanceCalculator = new PerformanceCalculator();
  private diminishingReturns: DiminishingReturnsTracker = new DiminishingReturnsTracker();

  // Hub-passed diminishing returns modifier (from SceneTransitionManager)
  private _hubDiminishingModifier: number = 100;
  // Save data for return-to-hub flow
  private returnSaveData: any = undefined;

  constructor() {
    super({ key: 'LibraryScene' });
  }

  preload(): void {}

  init(data: { playerStats?: PlayerStats; diminishingReturnsModifier?: number; equippedToolId?: string; locationId?: string; saveData?: any }): void {
    if (data.playerStats) {
      this.playerStats = { ...data.playerStats };
    }
    
    // Store hub-passed data
    this.returnSaveData = data.saveData;
    if (data.diminishingReturnsModifier !== undefined) {
      this._hubDiminishingModifier = data.diminishingReturnsModifier;
    }
    
    // Time based on strength: 120s × (1.0 + strength / 200)
    const timeMultiplier = 1.0 + (this.playerStats.strength / 200);
    this.timeRemaining = Math.floor(120 * timeMultiplier);
    
    // Ink (lives) based on intelligence: base 5 + intelligence / 20
    this.maxInk = 5 + Math.floor(this.playerStats.intelligence / 20);
    this.ink = this.maxInk;
    
    // Reset
    this.wordPool = [];
    this.wordsCompleted = 0;
    this.score = 0;
    this.guessedLetters = new Set();
    this.keyboardButtons = new Map();
    this.keyboardTexts = new Map();
  }

  create(): void {
    const width = this.cameras.main.width;

    this.cameras.main.setBackgroundColor('#2c2416');

    // Title
    this.add.text(width / 2, 30, 'Library - Decipher the Scrolls', {
      fontFamily: 'Georgia, serif',
      fontSize: '28px',
      color: '#d4af37',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Stats row
    this.timerText = this.add.text(20, 70, `Time: ${this.timeRemaining}s`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });

    this.scoreText = this.add.text(20, 95, `Words: ${this.wordsCompleted}`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });

    this.inkText = this.add.text(width - 20, 70, `Ink: ${'●'.repeat(this.ink)}`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#6699ff',
    }).setOrigin(1, 0);

    // DEV: Stats cheat display
    if (DEV_MODE) {
      this.add.text(20, 120, `[DEV] INT:${this.playerStats.intelligence} LCK:${this.playerStats.luck}`, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#666666',
      });
    }

    // Category display
    this.categoryText = this.add.text(width / 2, 140, '', {
      fontFamily: 'Georgia, serif',
      fontSize: '18px',
      color: '#c9b892',
      fontStyle: 'italic',
    }).setOrigin(0.5);

    // Word display area (blanks)
    this.wordDisplay = this.add.container(width / 2, 220);

    // Feedback text (correct/wrong)
    this.feedbackText = this.add.text(width / 2, 290, '', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Generate word pool
    this.generateWordPool();

    // Start first word
    this.nextWord();

    // Create letter keyboard
    this.createKeyboard();

    // Quit button
    this.createQuitButton();

    // Start timer
    this.startTimer();
  }

  /**
   * Generate the pool of words to decipher
   */
  private generateWordPool(): void {
    const categories: Record<string, string[]> = {
      'Recipe': ['BREAD', 'SOUP', 'STEW', 'POTION', 'TONIC', 'ELIXIR', 'BROTH', 'SALVE'],
      'Ancient Lore': ['ANCIENT', 'RUNE', 'CRYSTAL', 'MYSTIC', 'LEGEND', 'TOME', 'SCROLL', 'CIPHER'],
      'Resource': ['HERB', 'SEED', 'IRON', 'GOLD', 'PEARL', 'AMBER', 'CORAL', 'FLINT'],
      'Townsfolk': ['BJORN', 'FINN', 'MARINA', 'ALDOUS', 'CELESTE', 'ROSEMARY'],
      'Nature': ['CARROT', 'GARDEN', 'HARVEST', 'PLANT', 'GROVE', 'FOREST', 'MEADOW'],
      'Creature': ['DRAGON', 'SPRITE', 'PHOENIX', 'GRIFFIN', 'SERPENT', 'FALCON'],
    };

    Object.entries(categories).forEach(([category, words]) => {
      words.forEach(word => {
        this.wordPool.push({
          word,
          category,
          revealed: Array(word.length).fill(false),
        });
      });
    });

    Phaser.Utils.Array.Shuffle(this.wordPool);
  }

  /**
   * Load the next word to decipher
   */
  private nextWord(): void {
    if (this.wordPool.length === 0) {
      this.endGame();
      return;
    }

    this.currentWord = this.wordPool.shift()!;
    this.guessedLetters = new Set();

    // Give a free letter based on luck (chance to reveal one letter)
    if (Phaser.Math.Between(1, 100) <= this.playerStats.luck) {
      const hiddenIndices = this.currentWord.revealed
        .map((r, i) => r ? -1 : i)
        .filter(i => i >= 0);
      if (hiddenIndices.length > 0) {
        const freeIndex = Phaser.Utils.Array.GetRandom(hiddenIndices);
        this.currentWord.revealed[freeIndex] = true;
        this.guessedLetters.add(this.currentWord.word[freeIndex]!);
      }
    }

    // Intelligence eliminates wrong letters from the keyboard
    // Higher intelligence = more wrong letters removed
    const eliminateCount = Math.floor(this.playerStats.intelligence / 15); // 0-6 letters at 0-100
    if (eliminateCount > 0) {
      this.eliminateWrongLetters(eliminateCount);
    }

    // Update displays
    this.categoryText.setText(`Category: ${this.currentWord.category}`);
    this.updateWordDisplay();
    this.resetKeyboard();
  }

  /**
   * Eliminate wrong letters from keyboard based on intelligence
   */
  private eliminateWrongLetters(count: number): void {
    const wordLetters = new Set(this.currentWord.word.split(''));
    const allLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    
    // Get letters NOT in the word and not already guessed
    const wrongLetters = allLetters.filter(
      l => !wordLetters.has(l) && !this.guessedLetters.has(l)
    );

    // Randomly select some to eliminate
    Phaser.Utils.Array.Shuffle(wrongLetters);
    const toEliminate = wrongLetters.slice(0, Math.min(count, wrongLetters.length));

    // Mark them as guessed (they'll show as disabled on keyboard reset)
    toEliminate.forEach(letter => {
      this.guessedLetters.add(letter);
    });
  }

  /**
   * Update the word blanks display
   */
  private updateWordDisplay(): void {
    // Clear existing
    this.wordDisplay.removeAll(true);

    const word = this.currentWord.word;
    const letterSpacing = 40;
    const startX = -(word.length * letterSpacing) / 2 + letterSpacing / 2;

    for (let i = 0; i < word.length; i++) {
      const x = startX + i * letterSpacing;
      const isRevealed = this.currentWord.revealed[i];

      // Letter or blank
      const letterText = this.add.text(x, 0, isRevealed ? word[i]! : '_', {
        fontFamily: 'Georgia, serif',
        fontSize: '36px',
        color: isRevealed ? '#ffd700' : '#666666',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      this.wordDisplay.add(letterText);
    }
  }

  /**
   * Create the A-Z keyboard grid
   */
  private createKeyboard(): void {
    const width = this.cameras.main.width;
    const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    const startY = 340;
    const keySize = 44; // Min 44px for touch-friendly targets (Task 25.2)
    const keySpacing = 4;

    rows.forEach((row, rowIndex) => {
      const rowWidth = row.length * (keySize + keySpacing);
      const startX = (width - rowWidth) / 2 + keySize / 2;
      const y = startY + rowIndex * (keySize + keySpacing + 4);

      for (let i = 0; i < row.length; i++) {
        const letter = row[i]!;
        const x = startX + i * (keySize + keySpacing);

        const button = this.add.rectangle(x, y, keySize, keySize, 0x4a3f2f);
        button.setStrokeStyle(2, 0x8b7355);
        button.setInteractive({ useHandCursor: true });

        const text = this.add.text(x, y, letter, {
          fontFamily: 'Arial',
          fontSize: '18px',
          color: '#ffffff',
          fontStyle: 'bold',
        }).setOrigin(0.5);

        this.keyboardButtons.set(letter, button);
        this.keyboardTexts.set(letter, text);

        button.on('pointerdown', () => this.guessLetter(letter));
        button.on('pointerover', () => {
          if (!this.guessedLetters.has(letter)) {
            button.setFillStyle(0x6b5b4f);
            button.setStrokeStyle(3, 0xffff00); // Touch highlight
          }
        });
        button.on('pointerout', () => {
          if (!this.guessedLetters.has(letter)) {
            button.setFillStyle(0x4a3f2f);
            button.setStrokeStyle(2, 0x8b7355); // Restore original stroke
          }
        });
      }
    });

    // Also listen for keyboard input
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const letter = event.key.toUpperCase();
      if (letter.length === 1 && letter >= 'A' && letter <= 'Z') {
        this.guessLetter(letter);
      }
      
      // DEV CHEATS: Number keys set intelligence
      if (DEV_MODE) {
        // Press 1-9 to set intelligence (×10), 0 = 100
        if (event.key >= '1' && event.key <= '9') {
          this.playerStats.intelligence = parseInt(event.key) * 10;
          this.maxInk = 5 + Math.floor(this.playerStats.intelligence / 20);
          this.ink = this.maxInk;
          this.updateInkDisplay();
          if (__DEV__) console.log(`[CHEAT] Intelligence set to ${this.playerStats.intelligence}`);
          this.showFeedback(`[DEV] Intelligence: ${this.playerStats.intelligence}`, '#ff00ff');
        } else if (event.key === '0') {
          this.playerStats.intelligence = 100;
          this.maxInk = 5 + Math.floor(this.playerStats.intelligence / 20);
          this.ink = this.maxInk;
          this.updateInkDisplay();
          if (__DEV__) console.log('[CHEAT] Intelligence set to 100');
          this.showFeedback('[DEV] Intelligence: 100', '#ff00ff');
        }
      }
    });
  }

  /**
   * Handle a letter guess
   */
  private guessLetter(letter: string): void {
    if (this.guessedLetters.has(letter)) return; // Already guessed
    if (this.ink <= 0 || this.timeRemaining <= 0) return;

    this.guessedLetters.add(letter);

    // Check if letter is in the word
    const word = this.currentWord.word;
    let found = false;

    for (let i = 0; i < word.length; i++) {
      if (word[i] === letter) {
        this.currentWord.revealed[i] = true;
        found = true;
      }
    }

    // Update keyboard button state
    const button = this.keyboardButtons.get(letter);
    const text = this.keyboardTexts.get(letter);
    if (button && text) {
      button.disableInteractive();
      if (found) {
        button.setFillStyle(0x4a7c59); // Green for correct
        text.setColor('#44ff44');
      } else {
        button.setFillStyle(0x8b2222); // Red for wrong
        text.setColor('#ff4444');
      }
    }

    if (found) {
      this.onCorrectGuess(letter);
    } else {
      this.onWrongGuess(letter);
    }
  }

  /**
   * Handle correct guess
   */
  private onCorrectGuess(_letter: string): void {
    // Update word display
    this.updateWordDisplay();

    // Show feedback
    this.showFeedback('Correct!', '#44ff44');

    // Check if word is complete
    if (this.currentWord.revealed.every(r => r)) {
      this.onWordComplete();
    }
  }

  /**
   * Handle wrong guess
   */
  private onWrongGuess(_letter: string): void {
    this.ink--;
    this.updateInkDisplay();
    this.showFeedback('Wrong!', '#ff4444');

    // Shake the word display
    this.tweens.add({
      targets: this.wordDisplay,
      x: this.wordDisplay.x - 8,
      duration: 50,
      yoyo: true,
      repeat: 2,
    });

    // Check if out of ink
    if (this.ink <= 0) {
      this.onOutOfInk();
    }
  }

  /**
   * Handle word fully revealed
   */
  private onWordComplete(): void {
    this.wordsCompleted++;
    
    // Score: word length × 10 + category bonus + remaining-ink bonus
    const lengthPoints = this.currentWord.word.length * 10;
    const categoryBonus: Record<string, number> = {
      'Recipe': 50,
      'Ancient Lore': 75,
      'Resource': 25,
      'Townsfolk': 40,
      'Nature': 30,
      'Creature': 60,
    };
    const bonus = categoryBonus[this.currentWord.category] || 0;
    const inkBonus = this.ink * 5; // Reward for fewer wrong guesses
    const points = lengthPoints + bonus + inkBonus;
    
    this.score += points;
    this.scoreText.setText(`Words: ${this.wordsCompleted}`);
    
    this.showFeedback(`+${points} pts!`, '#ffd700');

    // Reset ink to full for next word
    this.ink = this.maxInk;
    this.updateInkDisplay();

    // Brief pause then next word
    this.time.delayedCall(800, () => {
      this.nextWord();
    });
  }

  /**
   * Handle running out of ink - reveal word and move on
   */
  private onOutOfInk(): void {
    // Reveal the full word
    this.currentWord.revealed = Array(this.currentWord.word.length).fill(true);
    this.updateWordDisplay();

    this.showFeedback(`The word was: ${this.currentWord.word}`, '#ff8844');

    // Restore ink for next word
    this.ink = Math.max(3, this.maxInk - 2); // Reduced ink for failing
    
    // Move to next word after delay
    this.time.delayedCall(1500, () => {
      this.updateInkDisplay();
      this.nextWord();
    });
  }

  /**
   * Update ink display
   */
  private updateInkDisplay(): void {
    const filled = '●'.repeat(this.ink);
    const empty = '○'.repeat(this.maxInk - this.ink);
    this.inkText.setText(`Ink: ${filled}${empty}`);
    
    if (this.ink <= 2) {
      this.inkText.setColor('#ff4444');
    } else {
      this.inkText.setColor('#6699ff');
    }
  }

  /**
   * Reset keyboard for new word
   */
  private resetKeyboard(): void {
    // Letters in the current word (to distinguish eliminated vs correct)
    const wordLetters = new Set(this.currentWord.word.split(''));

    this.keyboardButtons.forEach((button, letter) => {
      if (this.guessedLetters.has(letter)) {
        // Pre-eliminated by intelligence (or free letter from luck)
        if (wordLetters.has(letter)) {
          // This was a free reveal from luck - show as correct
          button.setFillStyle(0x4a7c59); // Green
          this.keyboardTexts.get(letter)?.setColor('#44ff44');
        } else {
          // Eliminated by intelligence - show as dimmed
          button.setFillStyle(0x222222);
          this.keyboardTexts.get(letter)?.setColor('#444444');
        }
        button.disableInteractive();
      } else {
        button.setFillStyle(0x4a3f2f);
        button.setInteractive({ useHandCursor: true });
        this.keyboardTexts.get(letter)?.setColor('#ffffff');
      }
    });
  }

  /**
   * Show temporary feedback
   */
  private showFeedback(message: string, color: string): void {
    this.feedbackText.setText(message);
    this.feedbackText.setColor(color);
    this.feedbackText.setAlpha(1);

    this.tweens.add({
      targets: this.feedbackText,
      alpha: 0,
      duration: 1200,
      delay: 300,
      ease: 'Power2',
    });
  }

  /**
   * Start countdown timer
   */
  private startTimer(): void {
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      callback: this.updateTimer,
      callbackScope: this,
      loop: true,
    });
  }

  /**
   * Update timer
   */
  private updateTimer(): void {
    this.timeRemaining--;
    this.timerText.setText(`Time: ${this.timeRemaining}s`);

    if (this.timeRemaining <= 10) {
      this.timerText.setColor('#ff4444');
    } else if (this.timeRemaining <= 30) {
      this.timerText.setColor('#ffaa00');
    }

    if (this.timeRemaining <= 0) {
      this.endGame();
    }
  }

  /**
   * End the game
   */
  private endGame(): void {
    if (this.timerEvent) {
      this.timerEvent.remove();
    }

    // Disable keyboard
    this.keyboardButtons.forEach(button => button.disableInteractive());

    // Calculate rewards using PerformanceCalculator (Task 14.4)
    const normalizedScore = this.performanceCalc.normalizeScore(this.score, 'library');
    const tier = this.performanceCalc.calculateRewardTier(normalizedScore, 'library', this.playerStats);
    const rewards = this.performanceCalc.generateRewards(tier, 'library', this.playerStats.luck);
    
    // Apply diminishing returns modifier
    this.diminishingReturns.recordPlay('library');
    const dropRateModifier = this.diminishingReturns.getDropRateModifier('library', 0) / 100;
    const adjustedRewards = rewards.map(r => ({
      ...r,
      quantity: Math.max(1, Math.round(r.quantity * dropRateModifier))
    }));
    
    if (__DEV__) {
      console.log('Library session ended');
      console.log('Score:', this.score, 'Words:', this.wordsCompleted);
      console.log('Tier:', tier.name);
      console.log('Rewards:', adjustedRewards);
    }

    this.showResults(tier.name, adjustedRewards);
  }

  /**
   * Show results screen
   */
  private showResults(tierName: string, rewards: GeneratedReward[]): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.8);
    overlay.setOrigin(0);

    const boxWidth = 400;
    const boxHeight = 380;
    const box = this.add.graphics();
    box.fillStyle(0x2c2416, 1);
    box.fillRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 10);
    box.lineStyle(3, 0xd4af37, 1);
    box.strokeRoundedRect(width / 2 - boxWidth / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight, 10);

    this.add.text(width / 2, height / 2 - 150, 'Session Complete!', {
      fontFamily: 'Georgia, serif',
      fontSize: '28px',
      color: '#d4af37',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 100, `Scrolls Deciphered: ${this.wordsCompleted}`, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 70, `Score: ${this.score}  |  ${tierName}`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#90ee90',
    }).setOrigin(0.5);

    // Rewards section
    let yOffset = height / 2 - 30;
    this.add.text(width / 2, yOffset, 'Rewards:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    }).setOrigin(0.5);
    
    yOffset += 28;
    if (rewards.length > 0) {
      for (const reward of rewards) {
        this.add.text(width / 2, yOffset, `${reward.quantity}x ${reward.resourceId}`, {
          fontFamily: 'Arial',
          fontSize: '16px',
          color: '#d4a574',
        }).setOrigin(0.5);
        yOffset += 22;
      }
    } else {
      this.add.text(width / 2, yOffset, 'No bonus rewards', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#888888',
      }).setOrigin(0.5);
    }

    const returnButton = this.add.text(width / 2, height / 2 + 140, 'Return to Town', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
      backgroundColor: '#4a7c59',
      padding: { x: 20, y: 10 },
    });
    returnButton.setOrigin(0.5);
    returnButton.setInteractive({ useHandCursor: true });

    returnButton.on('pointerover', () => returnButton.setScale(1.05));
    returnButton.on('pointerout', () => returnButton.setScale(1.0));
    returnButton.on('pointerup', () => {
      this.scene.start('TownHubScene', { saveData: this.returnSaveData });
    });
  }

  /**
   * Create quit button
   */
  private createQuitButton(): void {
    const width = this.cameras.main.width;

    const quitButton = this.add.text(width - 20, 20, '✕ Quit', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: '#8b4513',
      padding: { x: 12, y: 6 },
    });
    quitButton.setOrigin(1, 0);
    quitButton.setInteractive({ useHandCursor: true });

    quitButton.on('pointerover', () => quitButton.setScale(1.05));
    quitButton.on('pointerout', () => quitButton.setScale(1.0));
    quitButton.on('pointerup', () => {
      if (this.timerEvent) {
        this.timerEvent.remove();
      }
      this.scene.start('TownHubScene', { saveData: this.returnSaveData });
    });
  }
}
