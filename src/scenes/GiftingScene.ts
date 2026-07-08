/**
 * GiftingScene - Overlay scene for gifting items to NPCs
 *
 * Requirements covered:
 * - 3.5: Increase relationship meters on gifts based on preference and fatigue
 * - 28.1: Categorize each item in NPC's Gift_Preference as loved, liked, neutral, or disliked
 * - 28.2: Award points based on gift preference multiplier
 *
 * This scene is launched as an overlay on top of the current scene.
 * It displays the player's giftable inventory items with NPC preference
 * indicators (loved/liked/neutral/disliked), and calls RelationshipSystem.giveGift()
 * on item selection.
 */

import Phaser from 'phaser';
import { RelationshipSystem, GiftPreference, GiftResult } from '../systems/RelationshipSystem';
import { InventoryManager } from '../managers/InventoryManager';
import { COLORS } from '../utils/constants';
import { registerRestartOnResize } from '../utils/responsiveResize';

/**
 * Data passed to GiftingScene when launched
 */
export interface GiftingSceneData {
  npcId: string;
  npcName: string;
  relationshipSystem: RelationshipSystem;
  inventoryManager: InventoryManager;
  /** Optional callback when gifting is complete */
  onClose?: () => void;
}

/**
 * Represents an item displayed in the gifting UI
 */
interface GiftableItem {
  itemId: string;
  quantity: number;
  preference: GiftPreference;
}

/**
 * Categories of items considered giftable.
 * Items in these categories can be given to NPCs.
 * Exported for use by other systems that need to filter giftable items.
 */
export const GIFTABLE_CATEGORIES = new Set([
  'gift', 'ore', 'plant', 'fish', 'forage', 'art', 'book',
]);

export default class GiftingScene extends Phaser.Scene {
  private npcId!: string;
  private npcName!: string;
  private relationshipSystem!: RelationshipSystem;
  private inventoryManager!: InventoryManager;
  private onCloseCallback?: () => void;

  // UI elements
  private overlay!: Phaser.GameObjects.Rectangle;
  private panel!: Phaser.GameObjects.Rectangle;
  private closeButton!: Phaser.GameObjects.Text;
  private itemContainer!: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'GiftingScene' });
  }

  init(data: GiftingSceneData): void {
    this.npcId = data.npcId;
    this.npcName = data.npcName;
    this.relationshipSystem = data.relationshipSystem;
    this.inventoryManager = data.inventoryManager;
    this.onCloseCallback = data.onClose;
  }

  create(): void {
    const { width, height } = this.cameras.main;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    // Semi-transparent overlay background
    this.overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);
    this.overlay.setInteractive();
    this.overlay.on('pointerdown', () => this.closeScene());

    // Main panel
    const panelWidth = Math.min(width * 0.85, 600);
    const panelHeight = Math.min(height * 0.75, 500);
    this.panel = this.add.rectangle(width / 2, height / 2, panelWidth, panelHeight, COLORS.BACKGROUND, 0.95);
    this.panel.setStrokeStyle(2, COLORS.ACCENT);
    this.panel.setInteractive(); // Prevent clicks from passing through

    // Title
    this.add.text(width / 2, height / 2 - panelHeight / 2 + 30, `Gift to ${this.npcName}`, {
      fontSize: '22px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Preference legend
    this.createPreferenceLegend(width / 2, height / 2 - panelHeight / 2 + 60);

    // Close button
    this.closeButton = this.add.text(width / 2 + panelWidth / 2 - 30, height / 2 - panelHeight / 2 + 15, '✕', {
      fontSize: '24px',
      color: '#f4e4c1',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.closeButton.on('pointerdown', () => this.closeScene());
    this.closeButton.on('pointerover', () => this.closeButton.setColor('#ff6666'));
    this.closeButton.on('pointerout', () => this.closeButton.setColor('#f4e4c1'));

    // Item container for scrollable items
    this.itemContainer = this.add.container(width / 2 - panelWidth / 2 + 20, height / 2 - panelHeight / 2 + 85);

    // Populate items
    this.populateGiftableItems(panelWidth - 40, panelHeight - 110);
  }

  /**
   * Create the preference legend showing icon meanings
   */
  private createPreferenceLegend(x: number, y: number): void {
    const legendItems = [
      { icon: '❤️', label: 'Loved', color: '#ff6b8a' },
      { icon: '👍', label: 'Liked', color: '#6bb5ff' },
      { icon: '😐', label: 'Neutral', color: '#cccccc' },
      { icon: '👎', label: 'Disliked', color: '#888888' },
    ];

    const spacing = 100;
    const startX = x - ((legendItems.length - 1) * spacing) / 2;

    legendItems.forEach((item, index) => {
      this.add.text(startX + index * spacing, y, `${item.icon} ${item.label}`, {
        fontSize: '12px',
        color: item.color,
      }).setOrigin(0.5);
    });
  }

  /**
   * Filter inventory to giftable items and display them
   */
  private populateGiftableItems(containerWidth: number, containerHeight: number): void {
    const allItems = this.inventoryManager.getAll();
    const giftableItems: GiftableItem[] = [];

    // Filter to items that are giftable (any item with quantity > 0 is potentially giftable)
    for (const [itemId, quantity] of allItems.entries()) {
      if (quantity > 0) {
        const preference = this.relationshipSystem.getGiftPreference(this.npcId, itemId);
        giftableItems.push({ itemId, quantity, preference });
      }
    }

    // Sort: loved first, then liked, neutral, disliked last
    const preferenceOrder: Record<GiftPreference, number> = {
      loved: 0,
      liked: 1,
      neutral: 2,
      disliked: 3,
    };
    giftableItems.sort((a, b) => preferenceOrder[a.preference] - preferenceOrder[b.preference]);

    if (giftableItems.length === 0) {
      this.add.text(
        this.cameras.main.width / 2,
        this.cameras.main.height / 2 + 20,
        'No items to gift.\nGather resources from locations first!',
        { fontSize: '16px', color: '#c4b59d', align: 'center' }
      ).setOrigin(0.5);
      return;
    }

    // Create grid of items
    const columns = Math.max(1, Math.floor(containerWidth / 140));
    const rowHeight = 60;

    giftableItems.forEach((item, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = col * 140;
      const y = row * rowHeight;

      // Only render items that fit in the visible area
      if (y > containerHeight - rowHeight) return;

      this.createItemSlot(x, y, item);
    });
  }

  /**
   * Create a single item slot in the gifting grid
   */
  private createItemSlot(x: number, y: number, item: GiftableItem): void {
    const preferenceIcons: Record<GiftPreference, string> = {
      loved: '❤️',
      liked: '👍',
      neutral: '😐',
      disliked: '👎',
    };

    const preferenceColors: Record<GiftPreference, number> = {
      loved: 0xff6b8a,
      liked: 0x6bb5ff,
      neutral: 0x999999,
      disliked: 0x555555,
    };

    // Item background
    const bg = this.add.rectangle(x + 60, y + 25, 125, 50, COLORS.SECONDARY, 0.8)
      .setStrokeStyle(1, preferenceColors[item.preference])
      .setInteractive({ useHandCursor: true });

    // Preference icon
    const icon = this.add.text(x + 8, y + 18, preferenceIcons[item.preference], {
      fontSize: '16px',
    });

    // Item name (truncated for display)
    const displayName = this.formatItemName(item.itemId);
    const nameText = this.add.text(x + 30, y + 12, displayName, {
      fontSize: '13px',
      color: '#f4e4c1',
    });

    // Quantity
    const qtyText = this.add.text(x + 30, y + 30, `x${item.quantity}`, {
      fontSize: '11px',
      color: '#c4b59d',
    });

    // Add all to container
    this.itemContainer.add([bg, icon, nameText, qtyText]);

    // Hover effects
    bg.on('pointerover', () => {
      bg.setFillStyle(COLORS.PRIMARY, 1.0);
    });
    bg.on('pointerout', () => {
      bg.setFillStyle(COLORS.SECONDARY, 0.8);
    });

    // Click to gift
    bg.on('pointerdown', () => {
      this.giveGiftToNPC(item.itemId);
    });
  }

  /**
   * Format an item ID into a readable display name
   */
  private formatItemName(itemId: string): string {
    // Convert snake_case or camelCase to Title Case
    return itemId
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ')
      .substring(0, 14); // Truncate for display
  }

  /**
   * Give an item to the NPC via RelationshipSystem
   */
  private giveGiftToNPC(itemId: string): void {
    // Check inventory has the item
    if (!this.inventoryManager.hasItem(itemId, 1)) {
      this.showFeedback('No items remaining!', '#cc4125');
      return;
    }

    // Remove item from inventory
    const removed = this.inventoryManager.removeItem(itemId, 1);
    if (!removed) {
      this.showFeedback('Failed to gift item.', '#cc4125');
      return;
    }

    // Call RelationshipSystem.giveGift()
    const result: GiftResult = this.relationshipSystem.giveGift(this.npcId, itemId);

    // Show result animation
    this.showGiftResultAnimation(result);
  }

  /**
   * Display the gift result with points animation
   */
  private showGiftResultAnimation(result: GiftResult): void {
    const { width, height } = this.cameras.main;

    // Disable further input during animation
    this.panel.disableInteractive();

    // Determine message and color based on preference
    const messages: Record<GiftPreference, string> = {
      loved: `${this.npcName} loves it!`,
      liked: `${this.npcName} likes it!`,
      neutral: `${this.npcName} accepts it.`,
      disliked: `${this.npcName} doesn't like that...`,
    };

    const colors: Record<GiftPreference, string> = {
      loved: '#ff6b8a',
      liked: '#6bb5ff',
      neutral: '#cccccc',
      disliked: '#888888',
    };

    // Reaction text
    const reactionText = this.add.text(width / 2, height / 2, messages[result.preference], {
      fontSize: '20px',
      color: colors[result.preference],
      fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0);

    // Points text (floats up)
    const pointsColor = result.pointsAwarded > 0 ? '#6aa84f' : '#cc4125';
    const pointsStr = result.pointsAwarded > 0 ? `+${result.pointsAwarded}` : `${result.pointsAwarded}`;
    const pointsText = this.add.text(width / 2, height / 2 + 35, `${pointsStr} RP`, {
      fontSize: '18px',
      color: pointsColor,
      fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0);

    // Level up indicator
    let levelUpText: Phaser.GameObjects.Text | undefined;
    if (result.leveledUp) {
      levelUpText = this.add.text(width / 2, height / 2 + 65, `⬆️ Level Up! Now Level ${result.newLevel}`, {
        fontSize: '16px',
        color: '#f1c232',
        fontStyle: 'bold',
      }).setOrigin(0.5).setAlpha(0);
    }

    // Animate reaction
    this.tweens.add({
      targets: reactionText,
      alpha: 1,
      duration: 300,
      ease: 'Power2',
    });

    // Animate points floating up
    this.tweens.add({
      targets: pointsText,
      alpha: 1,
      y: height / 2 + 20,
      duration: 600,
      ease: 'Power2',
      delay: 200,
    });

    // Animate level up if applicable
    if (levelUpText) {
      this.tweens.add({
        targets: levelUpText,
        alpha: 1,
        duration: 400,
        ease: 'Power2',
        delay: 500,
      });
    }

    // After animation, close scene
    this.time.delayedCall(1800, () => {
      this.tweens.add({
        targets: [reactionText, pointsText, ...(levelUpText ? [levelUpText] : [])],
        alpha: 0,
        duration: 300,
        onComplete: () => {
          reactionText.destroy();
          pointsText.destroy();
          if (levelUpText) levelUpText.destroy();
          this.closeScene();
        },
      });
    });
  }

  /**
   * Show brief feedback text
   */
  private showFeedback(message: string, color: string): void {
    const { width, height } = this.cameras.main;
    const text = this.add.text(width / 2, height / 2 + 80, message, {
      fontSize: '14px',
      color,
    }).setOrigin(0.5);

    this.tweens.add({
      targets: text,
      alpha: 0,
      y: height / 2 + 60,
      duration: 1000,
      delay: 500,
      onComplete: () => text.destroy(),
    });
  }

  /**
   * Close the overlay scene
   */
  private closeScene(): void {
    if (this.onCloseCallback) {
      this.onCloseCallback();
    }
    this.scene.stop();
  }
}
