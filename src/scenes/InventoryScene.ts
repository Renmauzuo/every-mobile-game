/**
 * InventoryScene - Overlay scene for resource and seed inventory management
 *
 * Requirements covered:
 * - 9.3: Display current inventory contents to the player organized by item category
 *
 * This scene is launched as an overlay on top of the current scene.
 * It displays all resources organized by category (ore, plant, fish, etc.)
 * and provides a separate Seeds tab with sort/filter options leveraging
 * the SeedInventoryManager API.
 */

import Phaser from 'phaser';
import { InventoryManager } from '../managers/InventoryManager';
import { SeedInventoryManager, StoredSeed, SeedSortField, SortDirection, SeedFilter } from '../managers/SeedInventoryManager';
import { COLORS } from '../utils/constants';
import { groupItemsByCategory, RESOURCE_CATEGORIES } from '../utils/inventoryUtils';
import { registerRestartOnResize } from '../utils/responsiveResize';

/**
 * Data passed to InventoryScene when launched
 */
export interface InventorySceneData {
  inventoryManager: InventoryManager;
  seedInventoryManager: SeedInventoryManager;
  /** Optional callback when scene is closed */
  onClose?: () => void;
}

// Re-export for backwards compatibility
export { inferCategory, RESOURCE_CATEGORIES } from '../utils/inventoryUtils';

type InventoryTab = 'resources' | 'seeds';

export default class InventoryScene extends Phaser.Scene {
  private inventoryManager!: InventoryManager;
  private seedInventoryManager!: SeedInventoryManager;
  private onCloseCallback?: () => void;

  // State
  private activeTab: InventoryTab = 'resources';
  private seedSortField: SeedSortField = 'yield';
  private seedSortDirection: SortDirection = 'desc';
  private seedFilter: SeedFilter = {};
  private seedScrollOffset: number = 0;
  private resourceScrollOffset: number = 0;

  // UI containers
  private overlay!: Phaser.GameObjects.Rectangle;
  private panelContainer!: Phaser.GameObjects.Container;
  private contentContainer!: Phaser.GameObjects.Container;
  private tabButtons: Phaser.GameObjects.Text[] = [];

  constructor() {
    super({ key: 'InventoryScene' });
  }

  init(data: InventorySceneData & { saveData?: any }): void {
    this.inventoryManager = data.inventoryManager ?? new InventoryManager();
    this.seedInventoryManager = data.seedInventoryManager ?? new SeedInventoryManager();
    this.onCloseCallback = data.onClose;
    this.activeTab = 'resources';
    this.seedScrollOffset = 0;
    this.resourceScrollOffset = 0;
    this.seedSortField = 'yield';
    this.seedSortDirection = 'desc';
    this.seedFilter = {};

    // If launched without explicit managers (e.g. from PauseScene), populate from saveData
    if (!data.inventoryManager && data.saveData?.inventory?.items) {
      for (const [id, item] of data.saveData.inventory.items) {
        if (item.quantity > 0) {
          this.inventoryManager.addItem(id, item.quantity);
        }
      }
    }
  }

  create(): void {
    const { width, height } = this.cameras.main;

    // Re-layout on resize/orientation change
    registerRestartOnResize(this);

    // Semi-transparent overlay background
    this.overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
    this.overlay.setInteractive();
    this.overlay.on('pointerdown', () => this.closeScene());

    // Main panel
    const panelWidth = Math.min(width * 0.9, 750);
    const panelHeight = Math.min(height * 0.85, 550);
    const panelX = (width - panelWidth) / 2;
    const panelY = (height - panelHeight) / 2;

    this.panelContainer = this.add.container(panelX, panelY);

    // Panel background
    const panelBg = this.add.graphics();
    panelBg.fillStyle(COLORS.BACKGROUND, 1);
    panelBg.fillRoundedRect(0, 0, panelWidth, panelHeight, 12);
    panelBg.lineStyle(3, COLORS.ACCENT, 1);
    panelBg.strokeRoundedRect(0, 0, panelWidth, panelHeight, 12);
    panelBg.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, panelWidth, panelHeight),
      Phaser.Geom.Rectangle.Contains
    );
    this.panelContainer.add(panelBg);

    // Title
    const title = this.add.text(panelWidth / 2, 25, 'Inventory', {
      fontFamily: 'Georgia, serif',
      fontSize: '24px',
      color: '#f4e4c1',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.panelContainer.add(title);

    // Close button
    this.createCloseButton(panelWidth);

    // Tab buttons
    this.createTabs(panelWidth);

    // Content container
    this.contentContainer = this.add.container(0, 100);
    this.panelContainer.add(this.contentContainer);

    // Render content
    this.renderActiveTab(panelWidth, panelHeight - 110);

    // Escape key to close
    this.input.keyboard?.on('keydown-ESC', () => this.closeScene());
  }

  /**
   * Create the close button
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
   * Create tab buttons for Resources and Seeds
   */
  private createTabs(panelWidth: number): void {
    const tabs: { key: InventoryTab; label: string }[] = [
      { key: 'resources', label: '📦 Resources' },
      { key: 'seeds', label: '🌾 Seeds' },
    ];

    const tabWidth = 140;
    const startX = panelWidth / 2 - ((tabs.length * tabWidth) / 2) + tabWidth / 2;

    this.tabButtons = [];
    tabs.forEach((tab, index) => {
      const x = startX + index * tabWidth;
      const isActive = this.activeTab === tab.key;

      const tabText = this.add.text(x, 65, tab.label, {
        fontFamily: 'Arial',
        fontSize: '15px',
        color: isActive ? '#f4e4c1' : '#8b7355',
        fontStyle: isActive ? 'bold' : 'normal',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      tabText.on('pointerdown', () => {
        this.activeTab = tab.key;
        this.renderActiveTab(panelWidth, 440);
        this.updateTabStyles();
      });

      tabText.on('pointerover', () => {
        if (this.activeTab !== tab.key) tabText.setColor('#c4b59d');
      });
      tabText.on('pointerout', () => {
        if (this.activeTab !== tab.key) tabText.setColor('#8b7355');
      });

      this.panelContainer.add(tabText);
      this.tabButtons.push(tabText);
    });
  }

  /**
   * Update tab button styles based on active tab
   */
  private updateTabStyles(): void {
    const tabs: InventoryTab[] = ['resources', 'seeds'];
    this.tabButtons.forEach((btn, index) => {
      const isActive = this.activeTab === tabs[index];
      btn.setColor(isActive ? '#f4e4c1' : '#8b7355');
      btn.setFontStyle(isActive ? 'bold' : 'normal');
    });
  }

  /**
   * Render the active tab's content
   */
  private renderActiveTab(panelWidth: number, contentHeight: number): void {
    this.contentContainer.removeAll(true);

    if (this.activeTab === 'resources') {
      this.renderResourcesTab(panelWidth, contentHeight);
    } else {
      this.renderSeedsTab(panelWidth, contentHeight);
    }
  }

  /**
   * Render the Resources tab - items organized by category
   */
  private renderResourcesTab(panelWidth: number, contentHeight: number): void {
    const allItems = this.inventoryManager.getAll();

    if (allItems.size === 0) {
      const emptyText = this.add.text(panelWidth / 2, contentHeight / 2 - 20,
        'Your inventory is empty.\nGather resources from locations!', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#c4b59d',
        align: 'center',
      }).setOrigin(0.5);
      this.contentContainer.add(emptyText);
      return;
    }

    // Group items by category
    const grouped = groupItemsByCategory(allItems);

    // Render categorized items
    let yOffset = 10;
    const maxY = contentHeight - 20;
    const itemsStartIndex = this.resourceScrollOffset;
    let renderedCategories = 0;

    const categoryKeys = RESOURCE_CATEGORIES.filter(c => grouped.has(c.key));

    for (let ci = itemsStartIndex; ci < categoryKeys.length && yOffset < maxY; ci++) {
      const cat = categoryKeys[ci]!;
      const items = grouped.get(cat.key)!;
      renderedCategories++;

      // Category header
      const header = this.add.text(20, yOffset, `${cat.icon} ${cat.label}`, {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#d4a574',
        fontStyle: 'bold',
      });
      this.contentContainer.add(header);
      yOffset += 24;

      // Items in this category as a grid
      const columns = Math.max(1, Math.floor((panelWidth - 40) / 180));
      items.forEach((item, index) => {
        if (yOffset >= maxY) return;
        const col = index % columns;
        const x = 20 + col * 180;

        if (col === 0 && index > 0) {
          yOffset += 32;
          if (yOffset >= maxY) return;
        }

        const itemName = this.formatItemName(item.id);
        const itemText = this.add.text(x, yOffset, `${itemName}`, {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: '#f4e4c1',
        });
        this.contentContainer.add(itemText);

        const qtyText = this.add.text(x + 130, yOffset, `×${item.qty}`, {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: '#c4b59d',
        });
        this.contentContainer.add(qtyText);
      });

      yOffset += 40;
    }

    // Scroll indicators
    if (this.resourceScrollOffset > 0) {
      const upArrow = this.add.text(panelWidth / 2, 0, '▲ More', {
        fontFamily: 'Arial', fontSize: '13px', color: '#d4a574',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      upArrow.on('pointerup', () => {
        this.resourceScrollOffset = Math.max(0, this.resourceScrollOffset - 1);
        this.renderActiveTab(panelWidth, contentHeight);
      });
      this.contentContainer.add(upArrow);
    }

    if (renderedCategories < categoryKeys.length - this.resourceScrollOffset) {
      const downArrow = this.add.text(panelWidth / 2, contentHeight - 10, '▼ More', {
        fontFamily: 'Arial', fontSize: '13px', color: '#d4a574',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      downArrow.on('pointerup', () => {
        this.resourceScrollOffset++;
        this.renderActiveTab(panelWidth, contentHeight);
      });
      this.contentContainer.add(downArrow);
    }
  }

  /**
   * Render the Seeds tab - seeds with sort/filter options
   */
  private renderSeedsTab(panelWidth: number, contentHeight: number): void {
    const allSeeds = this.seedInventoryManager.getAllSeeds();

    if (allSeeds.length === 0) {
      const emptyText = this.add.text(panelWidth / 2, contentHeight / 2 - 20,
        'No seeds in inventory.\nHarvest crops in the Garden to collect seeds!', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#c4b59d',
        align: 'center',
      }).setOrigin(0.5);
      this.contentContainer.add(emptyText);
      return;
    }

    // Sort/Filter controls
    this.renderSeedControls(panelWidth);

    // Apply filter and sort
    let displaySeeds: StoredSeed[];
    const hasFilter = Object.keys(this.seedFilter).length > 0;
    if (hasFilter) {
      displaySeeds = this.seedInventoryManager.filterSeeds(this.seedFilter);
    } else {
      displaySeeds = allSeeds;
    }
    displaySeeds = this.seedInventoryManager.sortSeeds(
      displaySeeds, this.seedSortField, this.seedSortDirection
    );

    // Seed count display
    const countText = this.add.text(panelWidth - 30, 5,
      `${displaySeeds.length} seed${displaySeeds.length !== 1 ? 's' : ''}`, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#8b7355',
    }).setOrigin(1, 0);
    this.contentContainer.add(countText);

    // Seed list
    const listStartY = 40;
    const rowHeight = 44;
    const maxRows = Math.floor((contentHeight - listStartY - 20) / rowHeight);
    const visibleSeeds = displaySeeds.slice(
      this.seedScrollOffset, this.seedScrollOffset + maxRows
    );

    if (visibleSeeds.length === 0 && hasFilter) {
      const noMatch = this.add.text(panelWidth / 2, listStartY + 60,
        'No seeds match the current filter.', {
        fontFamily: 'Arial', fontSize: '14px', color: '#8b7355',
      }).setOrigin(0.5);
      this.contentContainer.add(noMatch);
      return;
    }

    visibleSeeds.forEach((seed, index) => {
      const y = listStartY + index * rowHeight;
      this.renderSeedRow(seed, 15, y, panelWidth - 30);
    });

    // Scroll indicators for seeds
    if (this.seedScrollOffset > 0) {
      const upArrow = this.add.text(panelWidth / 2, listStartY - 15, '▲', {
        fontFamily: 'Arial', fontSize: '14px', color: '#d4a574',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      upArrow.on('pointerup', () => {
        this.seedScrollOffset = Math.max(0, this.seedScrollOffset - 1);
        this.renderActiveTab(panelWidth, contentHeight);
      });
      this.contentContainer.add(upArrow);
    }

    if (this.seedScrollOffset + maxRows < displaySeeds.length) {
      const downArrow = this.add.text(panelWidth / 2, contentHeight - 10, '▼', {
        fontFamily: 'Arial', fontSize: '14px', color: '#d4a574',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      downArrow.on('pointerup', () => {
        this.seedScrollOffset++;
        this.renderActiveTab(panelWidth, contentHeight);
      });
      this.contentContainer.add(downArrow);
    }
  }

  /**
   * Render seed sort/filter controls
   */
  private renderSeedControls(panelWidth: number): void {
    const sortOptions: { field: SeedSortField; label: string }[] = [
      { field: 'yield', label: 'Yield' },
      { field: 'variety', label: 'Variety' },
      { field: 'generation', label: 'Gen' },
      { field: 'growthTime', label: 'Growth' },
      { field: 'color', label: 'Color' },
    ];

    // Sort label
    const sortLabel = this.add.text(15, 5, 'Sort:', {
      fontFamily: 'Arial', fontSize: '12px', color: '#8b7355',
    });
    this.contentContainer.add(sortLabel);

    let sortX = 50;
    sortOptions.forEach((opt) => {
      const isActive = this.seedSortField === opt.field;
      const btn = this.add.text(sortX, 5, opt.label, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: isActive ? '#f4e4c1' : '#8b7355',
        fontStyle: isActive ? 'bold' : 'normal',
      }).setInteractive({ useHandCursor: true });

      btn.on('pointerdown', () => {
        if (this.seedSortField === opt.field) {
          // Toggle direction
          this.seedSortDirection = this.seedSortDirection === 'desc' ? 'asc' : 'desc';
        } else {
          this.seedSortField = opt.field;
          this.seedSortDirection = 'desc';
        }
        this.seedScrollOffset = 0;
        const pw = Math.min(this.cameras.main.width * 0.9, 750);
        const ph = Math.min(this.cameras.main.height * 0.85, 550) - 110;
        this.renderActiveTab(pw, ph);
      });
      btn.on('pointerover', () => { if (!isActive) btn.setColor('#c4b59d'); });
      btn.on('pointerout', () => { if (!isActive) btn.setColor('#8b7355'); });

      this.contentContainer.add(btn);
      sortX += btn.width + 15;
    });

    // Direction indicator
    const dirText = this.add.text(sortX, 5, this.seedSortDirection === 'desc' ? '↓' : '↑', {
      fontFamily: 'Arial', fontSize: '12px', color: '#d4a574',
    });
    this.contentContainer.add(dirText);

    // Filter: Favorites only toggle
    const favActive = this.seedFilter.favoritesOnly === true;
    const favBtn = this.add.text(panelWidth - 120, 5, favActive ? '⭐ Favorites' : '☆ Favorites', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: favActive ? '#f1c232' : '#8b7355',
    }).setInteractive({ useHandCursor: true });
    favBtn.on('pointerdown', () => {
      if (this.seedFilter.favoritesOnly) {
        this.seedFilter = {};
      } else {
        this.seedFilter = { favoritesOnly: true };
      }
      this.seedScrollOffset = 0;
      const pw = Math.min(this.cameras.main.width * 0.9, 750);
      const ph = Math.min(this.cameras.main.height * 0.85, 550) - 110;
      this.renderActiveTab(pw, ph);
    });
    this.contentContainer.add(favBtn);
  }

  /**
   * Render a single seed row with attributes
   */
  private renderSeedRow(seed: StoredSeed, x: number, y: number, rowWidth: number): void {
    const attrs = seed.attributes;

    // Row background
    const rowBg = this.add.graphics();
    rowBg.fillStyle(COLORS.SECONDARY, 0.5);
    rowBg.fillRoundedRect(x, y, rowWidth, 38, 6);
    this.contentContainer.add(rowBg);

    // Favorite indicator
    const favIcon = seed.isFavorite ? '⭐' : '☆';
    const favText = this.add.text(x + 8, y + 10, favIcon, {
      fontFamily: 'Arial', fontSize: '14px',
      color: seed.isFavorite ? '#f1c232' : '#555555',
    }).setInteractive({ useHandCursor: true });
    favText.on('pointerdown', () => {
      this.seedInventoryManager.toggleFavorite(seed.id);
      const pw = Math.min(this.cameras.main.width * 0.9, 750);
      const ph = Math.min(this.cameras.main.height * 0.85, 550) - 110;
      this.renderActiveTab(pw, ph);
    });
    this.contentContainer.add(favText);

    // Variety name
    const variety = this.add.text(x + 30, y + 4, attrs.variety, {
      fontFamily: 'Arial', fontSize: '13px', color: '#f4e4c1', fontStyle: 'bold',
    });
    this.contentContainer.add(variety);

    // Generation
    const genText = this.add.text(x + 30, y + 22, `Gen ${attrs.generation}`, {
      fontFamily: 'Arial', fontSize: '10px', color: '#8b7355',
    });
    this.contentContainer.add(genText);

    // Yield multiplier
    const yieldColor = attrs.yieldMultiplier >= 1.3 ? '#6aa84f' :
                       attrs.yieldMultiplier >= 1.1 ? '#f4e4c1' : '#cc4125';
    const yieldText = this.add.text(x + 160, y + 10,
      `Yield: ${attrs.yieldMultiplier.toFixed(2)}×`, {
      fontFamily: 'Arial', fontSize: '12px', color: yieldColor,
    });
    this.contentContainer.add(yieldText);

    // Growth time
    const growthText = this.add.text(x + 290, y + 10,
      `Growth: ${attrs.growthTime.toFixed(1)}s`, {
      fontFamily: 'Arial', fontSize: '12px', color: '#c4b59d',
    });
    this.contentContainer.add(growthText);

    // Color swatch (RGB tint)
    const swatchX = x + 420;
    const swatch = this.add.graphics();
    const color = Phaser.Display.Color.GetColor(
      attrs.rgbTint.r, attrs.rgbTint.g, attrs.rgbTint.b
    );
    swatch.fillStyle(color, 1);
    swatch.fillRoundedRect(swatchX, y + 8, 22, 22, 4);
    swatch.lineStyle(1, 0xffffff, 0.3);
    swatch.strokeRoundedRect(swatchX, y + 8, 22, 22, 4);
    this.contentContainer.add(swatch);

    // Visual variant label
    if (attrs.visualVariant > 0) {
      const variantText = this.add.text(swatchX + 30, y + 12, `v${attrs.visualVariant}`, {
        fontFamily: 'Arial', fontSize: '10px', color: '#8b7355',
      });
      this.contentContainer.add(variantText);
    }
  }

  /**
   * Format an item ID into a readable display name
   */
  private formatItemName(itemId: string): string {
    return itemId
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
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
