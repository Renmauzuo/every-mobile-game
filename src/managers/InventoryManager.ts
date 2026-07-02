/**
 * InventoryManager - Manages resource inventory with unlimited capacity
 * 
 * Requirements validated:
 * - 9.1: Maintains inventory tracking all collected resources with unlimited capacity
 * - 9.2: Adds earned resources to inventory when mini-games complete
 * - 9.4: Deducts resources when used for quests, gifts, or crafting
 * - 9.5: Prevents resource quantities from becoming negative
 * - 9.6: No inventory slot limits, weight limits, or capacity restrictions
 */
export class InventoryManager {
  private inventory: Map<string, number>;
  private lockedItems: Set<string>; // Track which items are locked from auto-sell

  constructor() {
    this.inventory = new Map<string, number>();
    this.lockedItems = new Set<string>();
  }

  /**
   * Add items to inventory
   * @param itemId - Unique identifier for the resource/item
   * @param quantity - Amount to add (must be positive)
   */
  addItem(itemId: string, quantity: number): void {
    if (quantity <= 0) {
      throw new Error(`Cannot add non-positive quantity: ${quantity}`);
    }

    const currentQuantity = this.inventory.get(itemId) || 0;
    this.inventory.set(itemId, currentQuantity + quantity);
  }

  /**
   * Remove items from inventory
   * @param itemId - Unique identifier for the resource/item
   * @param quantity - Amount to remove (must be positive)
   * @returns true if removal successful, false if insufficient resources
   */
  removeItem(itemId: string, quantity: number): boolean {
    if (quantity <= 0) {
      throw new Error(`Cannot remove non-positive quantity: ${quantity}`);
    }

    const currentQuantity = this.inventory.get(itemId) || 0;

    // Prevent resource quantities from becoming negative (Requirement 9.5)
    if (currentQuantity < quantity) {
      return false;
    }

    const newQuantity = currentQuantity - quantity;
    
    if (newQuantity === 0) {
      // Clean up zero quantities
      this.inventory.delete(itemId);
    } else {
      this.inventory.set(itemId, newQuantity);
    }

    return true;
  }

  /**
   * Get the quantity of a specific item
   * @param itemId - Unique identifier for the resource/item
   * @returns Current quantity (0 if item not in inventory)
   */
  getItemCount(itemId: string): number {
    return this.inventory.get(itemId) || 0;
  }

  /**
   * Get all inventory contents
   * @returns Map of all items and their quantities
   */
  getAll(): Map<string, number> {
    // Return a copy to prevent external modification
    return new Map(this.inventory);
  }

  /**
   * Check if inventory contains at least the specified quantity of an item
   * @param itemId - Unique identifier for the resource/item
   * @param quantity - Required quantity
   * @returns true if inventory has at least the specified quantity
   */
  hasItem(itemId: string, quantity: number = 1): boolean {
    return this.getItemCount(itemId) >= quantity;
  }

  /**
   * Clear all inventory contents (useful for testing or new game)
   */
  clear(): void {
    this.inventory.clear();
  }

  /**
   * Load inventory state from saved data
   * @param data - Serialized inventory data
   */
  loadFromData(data: Record<string, number>): void {
    this.inventory.clear();
    for (const [itemId, quantity] of Object.entries(data)) {
      if (quantity > 0) {
        this.inventory.set(itemId, quantity);
      }
    }
  }

  /**
   * Serialize inventory for saving
   * @returns Plain object representation of inventory
   */
  toJSON(): Record<string, number> {
    const result: Record<string, number> = {};
    for (const [itemId, quantity] of this.inventory.entries()) {
      result[itemId] = quantity;
    }
    return result;
  }

  /**
   * Lock an item to prevent auto-selling
   * @param itemId - Unique identifier for the resource/item
   */
  lockItem(itemId: string): void {
    this.lockedItems.add(itemId);
  }

  /**
   * Unlock an item to allow auto-selling
   * @param itemId - Unique identifier for the resource/item
   */
  unlockItem(itemId: string): void {
    this.lockedItems.delete(itemId);
  }

  /**
   * Check if an item is locked
   * @param itemId - Unique identifier for the resource/item
   * @returns true if item is locked
   */
  isLocked(itemId: string): boolean {
    return this.lockedItems.has(itemId);
  }

  /**
   * Toggle lock status of an item
   * @param itemId - Unique identifier for the resource/item
   * @returns new lock status (true if now locked, false if unlocked)
   */
  toggleLock(itemId: string): boolean {
    if (this.lockedItems.has(itemId)) {
      this.lockedItems.delete(itemId);
      return false;
    } else {
      this.lockedItems.add(itemId);
      return true;
    }
  }

  /**
   * Get all unlocked items (for auto-sell feature)
   * @returns Map of unlocked items and their quantities
   */
  getUnlockedItems(): Map<string, number> {
    const unlocked = new Map<string, number>();
    for (const [itemId, quantity] of this.inventory.entries()) {
      if (!this.lockedItems.has(itemId)) {
        unlocked.set(itemId, quantity);
      }
    }
    return unlocked;
  }
}
