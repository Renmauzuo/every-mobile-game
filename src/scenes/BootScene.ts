import Phaser from 'phaser';

/**
 * BootScene - Initial loading and asset preload scene
 * Requirements: 15.1
 * 
 * This scene is responsible for:
 * - Loading all game assets (sprites, UI elements, fonts)
 * - Displaying a loading bar with progress indicator
 * - Transitioning to MainMenuScene when loading is complete
 */
export default class BootScene extends Phaser.Scene {
  private loadingBar!: Phaser.GameObjects.Graphics;
  private progressBar!: Phaser.GameObjects.Graphics;
  private loadingText!: Phaser.GameObjects.Text;
  private percentText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'BootScene' });
  }

  /**
   * Preload all game assets
   */
  preload(): void {
    // Create loading UI
    this.createLoadingUI();

    // Set up loading progress callbacks
    this.load.on('progress', this.onLoadProgress, this);
    this.load.on('complete', this.onLoadComplete, this);
    this.load.on('fileprogress', this.onFileProgress, this);

    // Load placeholder assets
    this.loadPlaceholderAssets();
  }

  /**
   * Create loading bar UI with progress indicator
   */
  private createLoadingUI(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Title text
    const titleText = this.add.text(width / 2, height / 2 - 100, 'Cozy Town Life Sim', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#ffffff',
    });
    titleText.setOrigin(0.5);

    // Loading text
    this.loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });
    this.loadingText.setOrigin(0.5);

    // Progress percentage text
    this.percentText = this.add.text(width / 2, height / 2, '0%', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });
    this.percentText.setOrigin(0.5);

    // Loading bar background
    this.loadingBar = this.add.graphics();
    this.loadingBar.fillStyle(0x222222, 0.8);
    this.loadingBar.fillRect(width / 2 - 160, height / 2 + 20, 320, 30);

    // Progress bar
    this.progressBar = this.add.graphics();
  }

  /**
   * Load placeholder assets for initial development
   * These will be replaced with actual game assets later
   */
  private loadPlaceholderAssets(): void {
    // Create placeholder sprites as colored rectangles using graphics
    // These simulate loading actual image assets
    
    // UI Elements (buttons, panels, etc.)
    this.createPlaceholderSprite('ui-button', 200, 50, 0x4a7c59);
    this.createPlaceholderSprite('ui-panel', 400, 300, 0x8b7355);
    this.createPlaceholderSprite('ui-dialog-box', 600, 150, 0xf4e4c1);

    // Character portraits (placeholder)
    this.createPlaceholderSprite('portrait-placeholder', 128, 128, 0xd4a574);

    // Resource icons
    this.createPlaceholderSprite('icon-copper', 32, 32, 0xb87333);
    this.createPlaceholderSprite('icon-iron', 32, 32, 0x808080);
    this.createPlaceholderSprite('icon-gold', 32, 32, 0xffd700);
    this.createPlaceholderSprite('icon-gem', 32, 32, 0x9966cc);
    this.createPlaceholderSprite('icon-carrot', 32, 32, 0xff8c00);
    this.createPlaceholderSprite('icon-tomato', 32, 32, 0xff6347);
    this.createPlaceholderSprite('icon-book', 32, 32, 0x8b4513);
    this.createPlaceholderSprite('icon-fish', 32, 32, 0x4682b4);
    this.createPlaceholderSprite('icon-mushroom', 32, 32, 0xdaa520);

    // Mini-game elements
    this.createPlaceholderSprite('tile-ore', 64, 64, 0x654321);
    this.createPlaceholderSprite('tile-gem', 64, 64, 0xff00ff);
    this.createPlaceholderSprite('garden-plot', 64, 64, 0x4b3621);
    this.createPlaceholderSprite('plant-seed', 64, 64, 0x8fbc8f);
    this.createPlaceholderSprite('plant-mature', 64, 64, 0x228b22);

    // NPC sprites (placeholder circles)
    this.createPlaceholderCircle('npc-blacksmith', 48, 0x696969);
    this.createPlaceholderCircle('npc-gardener', 48, 0x90ee90);
    this.createPlaceholderCircle('npc-librarian', 48, 0x8b7355);
    this.createPlaceholderCircle('npc-fisher', 48, 0x4169e1);
    this.createPlaceholderCircle('npc-forager', 48, 0x228b22);
    this.createPlaceholderCircle('npc-artist', 48, 0xda70d6);

    // Loading screen elements
    this.createPlaceholderSprite('loading-bg', 800, 600, 0x2c2416);

    // Simulate loading delay for demonstration
    // In production, this would be actual asset loading time
    for (let i = 0; i < 10; i++) {
      this.load.image(`dummy-${i}`, this.createPlaceholderDataUrl(32, 32, 0x000000));
    }
  }

  /**
   * Create a placeholder sprite texture from a colored rectangle
   */
  private createPlaceholderSprite(key: string, width: number, height: number, color: number): void {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      // Fill with main color
      ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
      ctx.fillRect(0, 0, width, height);
      
      // Add border for visibility
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, width, height);
    }
    
    this.textures.addCanvas(key, canvas);
  }

  /**
   * Create a placeholder sprite texture from a colored circle
   */
  private createPlaceholderCircle(key: string, radius: number, color: number): void {
    const canvas = document.createElement('canvas');
    const size = radius * 2;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      // Draw circle
      ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
      ctx.beginPath();
      ctx.arc(radius, radius, radius - 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Add border
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    
    this.textures.addCanvas(key, canvas);
  }

  /**
   * Create a data URL for a placeholder image
   */
  private createPlaceholderDataUrl(width: number, height: number, color: number): string {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
      ctx.fillRect(0, 0, width, height);
    }
    
    return canvas.toDataURL();
  }

  /**
   * Update progress bar as assets load
   */
  private onLoadProgress(progress: number): void {
    // Update progress bar
    this.progressBar.clear();
    this.progressBar.fillStyle(0x4a7c59, 1);
    this.progressBar.fillRect(
      this.cameras.main.width / 2 - 158,
      this.cameras.main.height / 2 + 22,
      316 * progress,
      26
    );

    // Update percentage text
    this.percentText.setText(`${Math.round(progress * 100)}%`);
  }

  /**
   * Handle individual file load progress (for debugging)
   */
  private onFileProgress(file: Phaser.Loader.File): void {
    if (import.meta.env.DEV) {
      if (__DEV__) console.log('Loading:', file.key);
    }
  }

  /**
   * When loading is complete, transition to MainMenuScene
   */
  private onLoadComplete(): void {
    this.loadingText.setText('Loading Complete!');
    
    // Small delay before transition for visual feedback
    this.time.delayedCall(500, () => {
      // Transition to MainMenuScene
      this.scene.start('MainMenuScene');
    });
  }
}
