/**
 * DialogueManager Tests
 * 
 * Tests for task 9.2: Dialogue condition evaluation
 * Validates requirements 26.4 and 26.5
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { DialogueManager, RelationshipProvider, QuestProvider } from './DialogueManager';
import { StatSystem } from './StatSystem';
import { InventoryManager } from '../managers/InventoryManager';
import { DialogueCondition } from '../types';

// Mock RelationshipProvider
class MockRelationshipProvider implements RelationshipProvider {
  private relationships: Map<string, number> = new Map();

  setRelationshipLevel(npcId: string, level: number): void {
    this.relationships.set(npcId, level);
  }

  getRelationshipLevel(npcId: string): number {
    return this.relationships.get(npcId) || 0;
  }
}

// Mock QuestProvider
class MockQuestProvider implements QuestProvider {
  private flags: Map<string, boolean | number | string> = new Map();

  setQuestFlag(flagName: string, value: boolean | number | string): void {
    this.flags.set(flagName, value);
  }

  getQuestFlag(flagName: string): boolean | number | string {
    return this.flags.get(flagName) || false;
  }
}

describe('DialogueManager - Condition Evaluation (Task 9.2)', () => {
  let dialogueManager: DialogueManager;
  let statSystem: StatSystem;
  let inventoryManager: InventoryManager;
  let relationshipProvider: MockRelationshipProvider;
  let questProvider: MockQuestProvider;

  beforeEach(() => {
    // Initialize systems
    statSystem = new StatSystem();
    inventoryManager = new InventoryManager();
    relationshipProvider = new MockRelationshipProvider();
    questProvider = new MockQuestProvider();

    // Create DialogueManager
    dialogueManager = new DialogueManager(statSystem, inventoryManager);
    dialogueManager.setRelationshipProvider(relationshipProvider);
    dialogueManager.setQuestProvider(questProvider);
  });

  describe('checkConditions - Basic functionality', () => {
    it('should return true for undefined conditions', () => {
      expect(dialogueManager.checkConditions(undefined)).toBe(true);
    });

    it('should return true for empty conditions array', () => {
      expect(dialogueManager.checkConditions([])).toBe(true);
    });

    it('should return true when all conditions are met', () => {
      statSystem.setStat('strength', 50);
      
      const conditions: DialogueCondition[] = [
        { type: 'stat', target: 'strength', operator: '>=', value: 40 },
        { type: 'stat', target: 'strength', operator: '<=', value: 60 },
      ];

      expect(dialogueManager.checkConditions(conditions)).toBe(true);
    });

    it('should return false when any condition fails', () => {
      statSystem.setStat('strength', 30);
      
      const conditions: DialogueCondition[] = [
        { type: 'stat', target: 'strength', operator: '>=', value: 40 }, // This will fail
        { type: 'stat', target: 'strength', operator: '>=', value: 10 },
      ];

      expect(dialogueManager.checkConditions(conditions)).toBe(false);
    });
  });

  describe('Relationship conditions', () => {
    it('should check relationship level with == operator', () => {
      relationshipProvider.setRelationshipLevel('bjorn', 3);
      
      const condition: DialogueCondition = {
        type: 'relationship',
        target: 'bjorn',
        operator: '==',
        value: 3,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should check relationship level with >= operator', () => {
      relationshipProvider.setRelationshipLevel('bjorn', 5);
      
      const condition: DialogueCondition = {
        type: 'relationship',
        target: 'bjorn',
        operator: '>=',
        value: 4,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should check relationship level with < operator', () => {
      relationshipProvider.setRelationshipLevel('bjorn', 2);
      
      const condition: DialogueCondition = {
        type: 'relationship',
        target: 'bjorn',
        operator: '<',
        value: 3,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should return false for unmet relationship condition', () => {
      relationshipProvider.setRelationshipLevel('bjorn', 1);
      
      const condition: DialogueCondition = {
        type: 'relationship',
        target: 'bjorn',
        operator: '>=',
        value: 3,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(false);
    });
  });

  describe('Quest flag conditions', () => {
    it('should check boolean quest flags', () => {
      questProvider.setQuestFlag('met_bjorn', true);
      
      const condition: DialogueCondition = {
        type: 'quest_flag',
        target: 'met_bjorn',
        operator: '==',
        value: true,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should check numeric quest flags', () => {
      questProvider.setQuestFlag('quest_progress', 5);
      
      const condition: DialogueCondition = {
        type: 'quest_flag',
        target: 'quest_progress',
        operator: '>=',
        value: 3,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should check string quest flags', () => {
      questProvider.setQuestFlag('quest_state', 'completed');
      
      const condition: DialogueCondition = {
        type: 'quest_flag',
        target: 'quest_state',
        operator: '==',
        value: 'completed',
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });
  });

  describe('Inventory conditions', () => {
    it('should check inventory item count with >= operator', () => {
      inventoryManager.addItem('copper_ore', 10);
      
      const condition: DialogueCondition = {
        type: 'inventory',
        target: 'copper_ore',
        operator: '>=',
        value: 5,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should check inventory item count with == operator', () => {
      inventoryManager.addItem('iron_ore', 3);
      
      const condition: DialogueCondition = {
        type: 'inventory',
        target: 'iron_ore',
        operator: '==',
        value: 3,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should check inventory has operator', () => {
      inventoryManager.addItem('gold_ore', 2);
      
      const condition: DialogueCondition = {
        type: 'inventory',
        target: 'gold_ore',
        operator: 'has',
        value: 2,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should check inventory not_has operator', () => {
      const condition: DialogueCondition = {
        type: 'inventory',
        target: 'diamond',
        operator: 'not_has',
        value: 1,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should return false when inventory count insufficient', () => {
      inventoryManager.addItem('silver_ore', 2);
      
      const condition: DialogueCondition = {
        type: 'inventory',
        target: 'silver_ore',
        operator: '>=',
        value: 5,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(false);
    });
  });

  describe('Stat conditions', () => {
    it('should check stat with >= operator', () => {
      statSystem.setStat('strength', 50);
      
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'strength',
        operator: '>=',
        value: 40,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should check stat with <= operator', () => {
      statSystem.setStat('intelligence', 30);
      
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'intelligence',
        operator: '<=',
        value: 50,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should check stat with == operator', () => {
      statSystem.setStat('speed', 45);
      
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'speed',
        operator: '==',
        value: 45,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should include temporary boosts in stat checks', () => {
      statSystem.setStat('luck', 30);
      statSystem.applyTempBoost('luck', 20, 3);
      
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'luck',
        operator: '>=',
        value: 45,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });
  });

  describe('Other NPC conditions', () => {
    it('should check other NPC relationship levels', () => {
      relationshipProvider.setRelationshipLevel('rosemary', 4);
      
      const condition: DialogueCondition = {
        type: 'other_npc',
        target: 'rosemary',
        operator: '>=',
        value: 3,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });
  });

  describe('All operators', () => {
    beforeEach(() => {
      statSystem.setStat('strength', 50);
    });

    it('should support == operator', () => {
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'strength',
        operator: '==',
        value: 50,
      };
      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should support != operator', () => {
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'strength',
        operator: '!=',
        value: 40,
      };
      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should support >= operator', () => {
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'strength',
        operator: '>=',
        value: 50,
      };
      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should support <= operator', () => {
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'strength',
        operator: '<=',
        value: 50,
      };
      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should support > operator', () => {
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'strength',
        operator: '>',
        value: 49,
      };
      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should support < operator', () => {
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'strength',
        operator: '<',
        value: 51,
      };
      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });
  });

  describe('Complex multi-condition scenarios', () => {
    it('should handle multiple conditions with AND logic', () => {
      // Set up game state
      relationshipProvider.setRelationshipLevel('bjorn', 4);
      questProvider.setQuestFlag('tutorial_complete', true);
      inventoryManager.addItem('copper_ore', 10);
      statSystem.setStat('strength', 30);

      const conditions: DialogueCondition[] = [
        { type: 'relationship', target: 'bjorn', operator: '>=', value: 3 },
        { type: 'quest_flag', target: 'tutorial_complete', operator: '==', value: true },
        { type: 'inventory', target: 'copper_ore', operator: '>=', value: 5 },
        { type: 'stat', target: 'strength', operator: '>=', value: 25 },
      ];

      expect(dialogueManager.checkConditions(conditions)).toBe(true);
    });

    it('should fail when one condition in complex set fails', () => {
      relationshipProvider.setRelationshipLevel('bjorn', 2); // Too low!
      questProvider.setQuestFlag('tutorial_complete', true);
      inventoryManager.addItem('copper_ore', 10);
      statSystem.setStat('strength', 30);

      const conditions: DialogueCondition[] = [
        { type: 'relationship', target: 'bjorn', operator: '>=', value: 3 },
        { type: 'quest_flag', target: 'tutorial_complete', operator: '==', value: true },
        { type: 'inventory', target: 'copper_ore', operator: '>=', value: 5 },
        { type: 'stat', target: 'strength', operator: '>=', value: 25 },
      ];

      expect(dialogueManager.checkConditions(conditions)).toBe(false);
    });
  });

  describe('Edge cases and error handling', () => {
    it('should handle unknown stat names gracefully', () => {
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'unknown_stat' as any,
        operator: '>=',
        value: 50,
      };

      // Should return false and log warning
      expect(dialogueManager.checkConditions([condition])).toBe(false);
    });

    it('should handle missing relationship provider', () => {
      const newManager = new DialogueManager(statSystem, inventoryManager);
      // No relationship provider set

      const condition: DialogueCondition = {
        type: 'relationship',
        target: 'bjorn',
        operator: '>=',
        value: 3,
      };

      // Should return false and log warning
      expect(newManager.checkConditions([condition])).toBe(false);
    });

    it('should handle missing quest provider', () => {
      const newManager = new DialogueManager(statSystem, inventoryManager);
      // No quest provider set

      const condition: DialogueCondition = {
        type: 'quest_flag',
        target: 'some_quest',
        operator: '==',
        value: true,
      };

      // Should return false and log warning
      expect(newManager.checkConditions([condition])).toBe(false);
    });

    it('should handle zero inventory counts', () => {
      const condition: DialogueCondition = {
        type: 'inventory',
        target: 'nonexistent_item',
        operator: '==',
        value: 0,
      };

      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });

    it('should handle time conditions (stub)', () => {
      const condition: DialogueCondition = {
        type: 'time',
        target: 'hour',
        operator: '>=',
        value: 10,
      };

      // Time not implemented yet, should return 0 and fail
      expect(dialogueManager.checkConditions([condition])).toBe(false);
    });
  });
});
