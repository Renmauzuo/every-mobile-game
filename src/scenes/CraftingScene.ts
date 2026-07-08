/**
 * CraftingScene - Overlay scene for crafting items with Mentor NPCs
 *
 * Requirements covered:
 * - 11.1: Allow Mentor_NPCs to provide Crafting services that combine Resources
 * - 11.2: Verify player has required Resources before crafting
 * - 11.3: Deduct input Resources and provide crafted item on completion
 *
 * This scene is launched as an overlay on top of another scene (e.g., TownHub or a location scene).
 * It displays crafting recipes available from the current NPC, filtered by the player's
 * relationship level with that NPC. Players can see resource requirements, their current
 * stock, and craft items via a craft button.
 *
 * Architecture: Game Scenes Layer (UI Overlay)
 */

import Phaser from 'phaser';
import { CraftingRecipe } from '../types';
import { CraftingSystem, CraftingResult, IInventoryProvider, IRelationshipProvider } from '../systems/CraftingSystem';
import { COLORS } from '../utils/constants';
import { registerRestartOnResize } from '../utils/responsiveResize';

/**
 * Data passed to CraftingScene via scene.launch() or scene.start()
 */
export interface CraftingSceneData {
  /** The mentor NPC ID whose recipes to display */
  npcId: string;
  /** Display name of the NPC */
  npcName: string;
  /** Player's current relationship level with this NPC */
  relationshipLevel: number;
  /** Reference to the CraftingSystem instance */
  craftingSystem: CraftingSystem;
  /** Reference to the inventory provider (InventoryManager) */
  inventoryProvider: IInventoryProvider;
  /** Reference to the relationship provider (RelationshipSystem) */
  relationshipProvider: IRelationshipProvider;
  /** Optional: the scene key that launched this overlay, for return navigation */
  callingScene?: string;
  /** Optional: currently equipped tools by location — used to hide crafted tool recipes */
  equippedTools?: Record<string, string>;
  /** Optional: callback when a tool is crafted and auto-equipped */
  onToolEquipped?: (location: string, toolId: string) => void;
}

/**
 * CraftingScene displays available recipes for a Mentor NPC, filtered by
 * the player's relationship level. Allows crafting items and shows results.
 */
export default class CraftingScene extends Phaser.Scene {
  // Data from calling scene
  private npcId: string = '';
  private npcName: string = '';
  private relationshipLevel: number = 0;
  private craftingSystem!: CraftingSystem;
  private inventoryProvider!: IInventoryProvider;
  private relationshipProvider!: IRelationshipProvider;
  private equippedTools: Record<string, string> = {};
  private onToolEquipped?: (location: string, toolId: string) => void;

  // Recipes available to the player
  private unlockedRecipes: CraftingRecipe[] = [];
  private selectedRecipeIndex: number = 0;

  // UI elements
  private overlay!: Phaser.GameObjects.Rectangle;
  private panelContainer!: Phaser.GameObjects.Container;
  private recipeListContainer!: Phaser.GameObjects.Container;
  private detailContainer!: Phaser.GameObjects.Container;
  private feedbackText!: Phaser.GameObjects.Text;
  private craftButton!: Phaser.GameObjects.Text;
  private craftButtonBg!: Phaser.GameObjects.Graphics;

  // Scroll state for recipe list
  private scrollOffset: number = 0;
  private maxVisibleRecipes: number = 6;

  constructor() {
    super({ key: 'CraftingScene' });
  }

  init(data: CraftingSceneData): void {
    this.npcId = data.npcId;
    this.npcName = data.npcName;
    this.relationshipLevel = data.relationshipLevel;
    this.craftingSystem = data.craftingSystem;
    this.inventoryProvider = data.inventoryProvider;
    this.relationshipProvider = data.relationshipProvider;
    this.equippedTools = data.equippedTools || {};
    this.onToolEquipped = data.onToolEquipped;
    this.craftingSystem.setInventoryProvider(this.inventoryProvider);
    this.craftingSystem.setRelationshipProvider(this.relationshipProvider);

    // Load recipes filtered by relationship level AND equipped tools
    this.unlockedRecipes = this.craftingSystem.getUnlockedRecipes(this.npcId, this.relationshipLevel, this.equippedTools);
    this.selectedRecipeIndex = 0;
    this.scrollOffset = 0;
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    // Semi-transparent overlay background
    this.overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7);
    this.overlay.setOrigin(0);
    this.overlay.setInteractive(); // Block clicks to scene below

    // Main panel
    const panelWidth = Math.min(700, width - 60);
    const panelHeight = Math.min(500, height - 80);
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

    // Header
    this.createHeader(panelWidth);

    // Recipe list (left side)
    this.createRecipeList(panelWidth, panelHeight);

    // Detail panel (right side)
    this.createDetailPanel(panelWidth, panelHeight);

    // Close button
    this.createCloseButton(panelWidth);

    // Feedback text (for craft results)
    this.feedbackText = this.add.text(panelWidth / 2, panelHeight - 30, '', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.panelContainer.add(this.feedbackText);

    // Select first recipe if available
    if (this.unlockedRecipes.length > 0) {
      this.selectRecipe(0);
    } else {
      this.showNoRecipesMessage(panelWidth, panelHeight);
    }

    // Escape key to close
    this.input.keyboard?.on('keydown-ESC', () => {
      this.closeScene();
    });
  }

  /**
   * Create the header showing NPC name and relationship level
   */
  private createHeader(panelWidth: number): void {
    const titleText = this.add.text(panelWidth / 2, 25, `${this.npcName}'s Workshop`, {
      fontFamily: 'Georgia, serif',
      fontSize: '24px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.panelContainer.add(titleText);

    const subtitleText = this.add.text(panelWidth / 2, 52, `Relationship Level: ${this.relationshipLevel}`, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#d4a574',
    }).setOrigin(0.5);
    this.panelContainer.add(subtitleText);

    // Separator
    const separator = this.add.graphics();
    separator.lineStyle(1, COLORS.ACCENT, 0.3);
    separator.lineBetween(20, 70, panelWidth - 20, 70);
    this.panelContainer.add(separator);
  }

  /**
   * Create the scrollable recipe list on the left side
   */
  private createRecipeList(panelWidth: number, panelHeight: number): void {
    const listWidth = panelWidth * 0.38;
    const listX = 15;
    const listY = 80;
    const listHeight = panelHeight - 120;

    // Recipe list label
    const listLabel = this.add.text(listX + listWidth / 2, listY, 'Recipes', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#c4b59d',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.panelContainer.add(listLabel);

    // Recipe list container (scrollable area)
    this.recipeListContainer = this.add.container(listX, listY + 25);
    this.panelContainer.add(this.recipeListContainer);

    this.renderRecipeList(listWidth, listHeight - 25);
  }

  /**
   * Render the recipe list items
   */
  private renderRecipeList(listWidth: number, _listHeight: number): void {
    this.recipeListContainer.removeAll(true);

    const itemHeight = 44;
    const visibleRecipes = this.unlockedRecipes.slice(
      this.scrollOffset,
      this.scrollOffset + this.maxVisibleRecipes
    );

    visibleRecipes.forEach((recipe, index) => {
      const actualIndex = index + this.scrollOffset;
      const y = index * itemHeight;
      const isSelected = actualIndex === this.selectedRecipeIndex;

      // Item background
      const itemBg = this.add.graphics();
      if (isSelected) {
        itemBg.fillStyle(0x4a7c59, 0.8);
        itemBg.fillRoundedRect(0, y, listWidth, itemHeight - 4, 6);
      } else {
        itemBg.fillStyle(COLORS.SECONDARY, 0.5);
        itemBg.fillRoundedRect(0, y, listWidth, itemHeight - 4, 6);
      }
      this.recipeListContainer.add(itemBg);

      // Recipe name
      const nameText = this.add.text(10, y + 8, recipe.name, {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: isSelected ? '#ffffff' : '#c4b59d',
        fontStyle: isSelected ? 'bold' : 'normal',
      });
      this.recipeListContainer.add(nameText);

      // Can craft indicator
      const canCraft = this.craftingSystem.canCraft(recipe.id);
      const indicator = this.add.text(listWidth - 12, y + 8, canCraft.canCraft ? '✓' : '✗', {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: canCraft.canCraft ? '#44ff44' : '#ff4444',
      }).setOrigin(1, 0);
      this.recipeListContainer.add(indicator);

      // Type indicator (small)
      const typeLabel = this.getRecipeType(recipe.id);
      const typeText = this.add.text(10, y + 24, typeLabel, {
        fontFamily: 'Arial',
        fontSize: '10px',
        color: '#8b7355',
      });
      this.recipeListContainer.add(typeText);

      // Interactive hit zone
      const hitZone = this.add.rectangle(listWidth / 2, y + (itemHeight - 4) / 2, listWidth, itemHeight - 4);
      hitZone.setInteractive({ useHandCursor: true });
      this.recipeListContainer.add(hitZone);

      hitZone.on('pointerup', () => {
        this.selectRecipe(actualIndex);
      });

      hitZone.on('pointerover', () => {
        if (actualIndex !== this.selectedRecipeIndex) {
          itemBg.clear();
          itemBg.fillStyle(COLORS.SECONDARY, 0.8);
          itemBg.fillRoundedRect(0, y, listWidth, itemHeight - 4, 6);
        }
      });

      hitZone.on('pointerout', () => {
        if (actualIndex !== this.selectedRecipeIndex) {
          itemBg.clear();
          itemBg.fillStyle(COLORS.SECONDARY, 0.5);
          itemBg.fillRoundedRect(0, y, listWidth, itemHeight - 4, 6);
        }
      });
    });

    // Scroll indicators
    if (this.scrollOffset > 0) {
      const upArrow = this.add.text(listWidth / 2, -12, '▲', {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#d4a574',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      upArrow.on('pointerup', () => this.scrollRecipes(-1));
      this.recipeListContainer.add(upArrow);
    }

    if (this.scrollOffset + this.maxVisibleRecipes < this.unlockedRecipes.length) {
      const downY = this.maxVisibleRecipes * itemHeight + 4;
      const downArrow = this.add.text(listWidth / 2, downY, '▼', {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#d4a574',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      downArrow.on('pointerup', () => this.scrollRecipes(1));
      this.recipeListContainer.add(downArrow);
    }
  }

  /**
   * Create the detail panel on the right side showing selected recipe info
   */
  private createDetailPanel(panelWidth: number, _panelHeight: number): void {
    const detailX = panelWidth * 0.42;
    const detailY = 80;

    this.detailContainer = this.add.container(detailX, detailY);
    this.panelContainer.add(this.detailContainer);
  }

  /**
   * Select a recipe and update the detail panel
   */
  private selectRecipe(index: number): void {
    this.selectedRecipeIndex = index;
    const recipe = this.unlockedRecipes[index];
    if (!recipe) return;

    // Re-render recipe list to highlight selection
    const panelWidth = Math.min(700, this.cameras.main.width - 60);
    const panelHeight = Math.min(500, this.cameras.main.height - 80);
    const listWidth = panelWidth * 0.38;
    this.renderRecipeList(listWidth, panelHeight - 120);

    // Update detail panel
    this.renderRecipeDetail(recipe, panelWidth, panelHeight);
  }

  /**
   * Render the detail panel for a selected recipe
   */
  private renderRecipeDetail(recipe: CraftingRecipe, panelWidth: number, _panelHeight: number): void {
    this.detailContainer.removeAll(true);

    const detailWidth = panelWidth * 0.53;
    let yOffset = 0;

    // Recipe name
    const nameText = this.add.text(detailWidth / 2, yOffset, recipe.name, {
      fontFamily: 'Georgia, serif',
      fontSize: '20px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.detailContainer.add(nameText);
    yOffset += 28;

    // Description
    const descText = this.add.text(detailWidth / 2, yOffset, recipe.description, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#c4b59d',
      wordWrap: { width: detailWidth - 20 },
      align: 'center',
    }).setOrigin(0.5, 0);
    this.detailContainer.add(descText);
    yOffset += descText.height + 18;

    // Separator
    const sep = this.add.graphics();
    sep.lineStyle(1, COLORS.ACCENT, 0.2);
    sep.lineBetween(10, yOffset, detailWidth - 10, yOffset);
    this.detailContainer.add(sep);
    yOffset += 12;

    // Ingredients header
    const ingredientsLabel = this.add.text(10, yOffset, 'Required Resources:', {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#d4a574',
      fontStyle: 'bold',
    });
    this.detailContainer.add(ingredientsLabel);
    yOffset += 22;

    // Ingredient list with player's current stock
    for (const ingredient of recipe.ingredients) {
      const playerCount = this.inventoryProvider.getItemCount(ingredient.resourceId);
      const hasEnough = playerCount >= ingredient.quantity;
      const color = hasEnough ? '#44ff44' : '#ff4444';

      const ingredientName = this.formatResourceName(ingredient.resourceId);
      const ingredientText = this.add.text(20, yOffset,
        `${ingredientName}: ${playerCount}/${ingredient.quantity}`, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: color,
      });
      this.detailContainer.add(ingredientText);
      yOffset += 20;
    }

    yOffset += 10;

    // Output section
    const outputLabel = this.add.text(10, yOffset, 'Produces:', {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#d4a574',
      fontStyle: 'bold',
    });
    this.detailContainer.add(outputLabel);
    yOffset += 22;

    const outputName = this.formatResourceName(recipe.output.resourceId);
    const outputText = this.add.text(20, yOffset, `${recipe.output.quantity}x ${outputName}`, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#ffd700',
    });
    this.detailContainer.add(outputText);
    yOffset += 30;

    // Craft button
    const canCraftResult = this.craftingSystem.canCraft(recipe.id);
    this.createCraftButton(detailWidth, yOffset, canCraftResult.canCraft, recipe.id);

    // Show reason if can't craft
    if (!canCraftResult.canCraft && canCraftResult.reason) {
      const reasonText = this.add.text(detailWidth / 2, yOffset + 50, canCraftResult.reason, {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#ff6666',
        wordWrap: { width: detailWidth - 20 },
        align: 'center',
      }).setOrigin(0.5, 0);
      this.detailContainer.add(reasonText);
    }
  }

  /**
   * Create the craft button
   */
  private createCraftButton(detailWidth: number, y: number, enabled: boolean, recipeId: string): void {
    const buttonWidth = 140;
    const buttonHeight = 36;
    const buttonX = (detailWidth - buttonWidth) / 2;

    this.craftButtonBg = this.add.graphics();
    const bgColor = enabled ? 0x4a7c59 : 0x555555;
    this.craftButtonBg.fillStyle(bgColor, 1);
    this.craftButtonBg.fillRoundedRect(buttonX, y, buttonWidth, buttonHeight, 8);
    if (enabled) {
      this.craftButtonBg.lineStyle(2, 0x6aaa79, 1);
      this.craftButtonBg.strokeRoundedRect(buttonX, y, buttonWidth, buttonHeight, 8);
    }
    this.detailContainer.add(this.craftButtonBg);

    this.craftButton = this.add.text(buttonX + buttonWidth / 2, y + buttonHeight / 2, 'Craft', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: enabled ? '#ffffff' : '#888888',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.detailContainer.add(this.craftButton);

    if (enabled) {
      // Interactive hit zone for craft button
      const hitZone = this.add.rectangle(
        buttonX + buttonWidth / 2,
        y + buttonHeight / 2,
        buttonWidth,
        buttonHeight
      ).setInteractive({ useHandCursor: true });
      this.detailContainer.add(hitZone);

      hitZone.on('pointerover', () => {
        this.craftButtonBg.clear();
        this.craftButtonBg.fillStyle(0x5a9c69, 1);
        this.craftButtonBg.fillRoundedRect(buttonX, y, buttonWidth, buttonHeight, 8);
        this.craftButtonBg.lineStyle(2, 0x7accaa, 1);
        this.craftButtonBg.strokeRoundedRect(buttonX, y, buttonWidth, buttonHeight, 8);
      });

      hitZone.on('pointerout', () => {
        this.craftButtonBg.clear();
        this.craftButtonBg.fillStyle(0x4a7c59, 1);
        this.craftButtonBg.fillRoundedRect(buttonX, y, buttonWidth, buttonHeight, 8);
        this.craftButtonBg.lineStyle(2, 0x6aaa79, 1);
        this.craftButtonBg.strokeRoundedRect(buttonX, y, buttonWidth, buttonHeight, 8);
      });

      hitZone.on('pointerup', () => {
        this.performCraft(recipeId);
      });
    }
  }

  /**
   * Perform the craft operation
   * Requirement 11.3: Deduct input Resources and provide crafted item
   */
  private performCraft(recipeId: string): void {
    const result: CraftingResult = this.craftingSystem.craftItem(recipeId);

    if (result.success) {
      // If a tool was auto-equipped, update local state and notify parent
      if (result.autoEquippedLocation && result.craftedItemId) {
        this.equippedTools[result.autoEquippedLocation] = result.craftedItemId;
        if (this.onToolEquipped) {
          this.onToolEquipped(result.autoEquippedLocation, result.craftedItemId);
        }
      }

      // Show success animation and feedback
      this.showCraftSuccess(result);

      // Refresh recipe list (tool recipes for this location will disappear)
      this.time.delayedCall(800, () => {
        this.unlockedRecipes = this.craftingSystem.getUnlockedRecipes(this.npcId, this.relationshipLevel, this.equippedTools);
        if (this.selectedRecipeIndex >= this.unlockedRecipes.length) {
          this.selectedRecipeIndex = Math.max(0, this.unlockedRecipes.length - 1);
        }
        if (this.unlockedRecipes.length > 0) {
          this.selectRecipe(this.selectedRecipeIndex);
        }
      });
    } else {
      // Show failure feedback
      this.showFeedback(result.message, '#ff4444');
    }
  }

  /**
   * Show crafted item success animation
   */
  private showCraftSuccess(result: CraftingResult): void {
    const panelWidth = Math.min(700, this.cameras.main.width - 60);
    const panelHeight = Math.min(500, this.cameras.main.height - 80);

    // Flash effect on the panel
    const flash = this.add.rectangle(0, 0, panelWidth, panelHeight, 0xffd700, 0.3);
    flash.setOrigin(0);
    this.panelContainer.add(flash);

    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 400,
      ease: 'Power2',
      onComplete: () => {
        flash.destroy();
      },
    });

    // Crafted item text animation (floats up)
    const itemName = result.craftedItemId ? this.formatResourceName(result.craftedItemId) : 'Item';
    const quantity = result.craftedQuantity || 1;
    const craftedText = this.add.text(panelWidth / 2, panelHeight / 2, `+${quantity} ${itemName}`, {
      fontFamily: 'Georgia, serif',
      fontSize: '22px',
      color: '#ffd700',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);
    this.panelContainer.add(craftedText);

    this.tweens.add({
      targets: craftedText,
      y: panelHeight / 2 - 60,
      alpha: 0,
      duration: 1200,
      ease: 'Power2',
      onComplete: () => {
        craftedText.destroy();
      },
    });

    // Success feedback
    this.showFeedback(result.message, '#44ff44');
  }

  /**
   * Show temporary feedback text
   */
  private showFeedback(message: string, color: string): void {
    this.feedbackText.setText(message);
    this.feedbackText.setColor(color);
    this.feedbackText.setAlpha(1);

    this.tweens.add({
      targets: this.feedbackText,
      alpha: 0,
      duration: 2000,
      delay: 500,
      ease: 'Power2',
    });
  }

  /**
   * Show message when no recipes are available
   */
  private showNoRecipesMessage(panelWidth: number, panelHeight: number): void {
    const noRecipesText = this.add.text(panelWidth / 2, panelHeight / 2,
      `No recipes available.\nBuild your relationship with ${this.npcName}\nto unlock crafting recipes.`, {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#c4b59d',
      align: 'center',
      lineSpacing: 8,
    }).setOrigin(0.5);
    this.panelContainer.add(noRecipesText);
  }

  /**
   * Create the close button (X) in the top-right corner
   */
  private createCloseButton(panelWidth: number): void {
    const closeBtn = this.add.text(panelWidth - 20, 15, '✕', {
      fontFamily: 'Arial',
      fontSize: '22px',
      color: '#c4b59d',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.panelContainer.add(closeBtn);

    closeBtn.on('pointerover', () => closeBtn.setColor('#ffffff'));
    closeBtn.on('pointerout', () => closeBtn.setColor('#c4b59d'));
    closeBtn.on('pointerup', () => this.closeScene());
  }

  /**
   * Scroll the recipe list up or down
   */
  private scrollRecipes(direction: number): void {
    const newOffset = this.scrollOffset + direction;
    const maxOffset = Math.max(0, this.unlockedRecipes.length - this.maxVisibleRecipes);

    this.scrollOffset = Phaser.Math.Clamp(newOffset, 0, maxOffset);

    const panelWidth = Math.min(700, this.cameras.main.width - 60);
    const panelHeight = Math.min(500, this.cameras.main.height - 80);
    const listWidth = panelWidth * 0.38;
    this.renderRecipeList(listWidth, panelHeight - 120);
  }

  /**
   * Close the crafting overlay scene
   */
  private closeScene(): void {
    // If launched as an overlay, stop this scene
    this.scene.stop();
  }

  /**
   * Get a human-readable type label from a recipe ID prefix
   */
  private getRecipeType(recipeId: string): string {
    if (recipeId.startsWith('tool_')) return 'Tool';
    if (recipeId.startsWith('food_') || recipeId.startsWith('potion_') || recipeId.startsWith('special_')) return 'Consumable';
    if (recipeId.startsWith('gift_')) return 'Gift';
    return 'Item';
  }

  /**
   * Format a resource ID into a human-readable name
   * e.g., "copper_ore" -> "Copper Ore"
   */
  private formatResourceName(resourceId: string): string {
    return resourceId
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
}
