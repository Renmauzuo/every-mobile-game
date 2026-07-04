import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { InventoryManager } from './InventoryManager';

describe('InventoryManager - Property-Based Tests', () => {
  let inventory: InventoryManager;

  beforeEach(() => {
    inventory = new InventoryManager();
  });

  describe('Property 8: Inventory Resource Addition', () => {
    /**
     * **Validates: Requirements 9.2**
     * Adding resources increases quantity by exact amount.
     * Verify: newQuantity = oldQuantity + rewardQuantity
     */
    it('adding resources increases quantity by exact amount', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          fc.integer({ min: 1, max: 10000 }),
          fc.integer({ min: 1, max: 10000 }),
          (itemId, initialQuantity, addQuantity) => {
            inventory.clear();
            inventory.addItem(itemId, initialQuantity);
            const oldQuantity = inventory.getItemCount(itemId);

            inventory.addItem(itemId, addQuantity);
            const newQuantity = inventory.getItemCount(itemId);

            expect(newQuantity).toBe(oldQuantity + addQuantity);
          }
        )
      );
    });

    it('adding to an empty inventory sets quantity to the added amount', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          fc.integer({ min: 1, max: 10000 }),
          (itemId, quantity) => {
            inventory.clear();
            inventory.addItem(itemId, quantity);
            expect(inventory.getItemCount(itemId)).toBe(quantity);
          }
        )
      );
    });

    it('multiple sequential additions accumulate correctly', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          fc.array(fc.integer({ min: 1, max: 1000 }), { minLength: 1, maxLength: 20 }),
          (itemId, quantities) => {
            inventory.clear();
            let expectedTotal = 0;

            for (const qty of quantities) {
              inventory.addItem(itemId, qty);
              expectedTotal += qty;
            }

            expect(inventory.getItemCount(itemId)).toBe(expectedTotal);
          }
        )
      );
    });
  });

  describe('Property 9: Resource Quantity Non-Negativity', () => {
    /**
     * **Validates: Requirements 9.5**
     * removeItem() prevents negative quantities.
     * Removal fails gracefully when insufficient resources.
     */
    it('removeItem prevents negative quantities - removal never results in negative count', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          fc.integer({ min: 1, max: 10000 }),
          fc.integer({ min: 1, max: 20000 }),
          (itemId, addQuantity, removeQuantity) => {
            inventory.clear();
            inventory.addItem(itemId, addQuantity);

            inventory.removeItem(itemId, removeQuantity);

            // Regardless of whether removal succeeded or failed,
            // quantity must never be negative
            const finalQuantity = inventory.getItemCount(itemId);
            expect(finalQuantity).toBeGreaterThanOrEqual(0);
          }
        )
      );
    });

    it('removeItem returns false when removal exceeds current quantity', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          fc.integer({ min: 1, max: 10000 }),
          fc.integer({ min: 1, max: 10000 }),
          (itemId, currentQuantity, extraAmount) => {
            inventory.clear();
            inventory.addItem(itemId, currentQuantity);

            const removeQuantity = currentQuantity + extraAmount;
            const result = inventory.removeItem(itemId, removeQuantity);

            expect(result).toBe(false);
            // Quantity unchanged after failed removal
            expect(inventory.getItemCount(itemId)).toBe(currentQuantity);
          }
        )
      );
    });

    it('removeItem returns true and reduces quantity when sufficient resources exist', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          fc.integer({ min: 1, max: 10000 }),
          (itemId, currentQuantity) => {
            inventory.clear();
            inventory.addItem(itemId, currentQuantity);

            // Remove a random amount that is <= currentQuantity
            const removeQuantity = Math.max(1, Math.floor(Math.random() * currentQuantity));
            const result = inventory.removeItem(itemId, removeQuantity);

            expect(result).toBe(true);
            expect(inventory.getItemCount(itemId)).toBe(currentQuantity - removeQuantity);
          }
        )
      );
    });

    it('quantity is always non-negative after any sequence of add/remove operations', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          fc.array(
            fc.oneof(
              fc.integer({ min: 1, max: 1000 }).map(n => ({ op: 'add' as const, qty: n })),
              fc.integer({ min: 1, max: 1000 }).map(n => ({ op: 'remove' as const, qty: n }))
            ),
            { minLength: 1, maxLength: 30 }
          ),
          (itemId, operations) => {
            inventory.clear();

            for (const op of operations) {
              if (op.op === 'add') {
                inventory.addItem(itemId, op.qty);
              } else {
                inventory.removeItem(itemId, op.qty);
              }
              // After every operation, quantity is non-negative
              expect(inventory.getItemCount(itemId)).toBeGreaterThanOrEqual(0);
            }
          }
        )
      );
    });
  });
});
