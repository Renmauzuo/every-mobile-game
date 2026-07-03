/**
 * DialogueManager Tests
 * 
 * Tests for task 9.2: Dialogue condition evaluation
 * Validates requirements 26.4 and 26.5
 * 
 * Tests for task 9.3: Dialogue node selection and priority
 * Validates requirements 26.7 and 26.8
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { DialogueManager, RelationshipProvider, QuestProvider } from './DialogueManager';
import { StatSystem } from './StatSystem';
import { InventoryManager } from '../managers/InventoryManager';
import { DialogueCondition, DialogueFile, DialogueNode } from '../types';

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


describe('DialogueManager - Node Selection and Priority (Task 9.3)', () => {
  let dialogueManager: DialogueManager;
  let statSystem: StatSystem;
  let inventoryManager: InventoryManager;
  let relationshipProvider: MockRelationshipProvider;
  let questProvider: MockQuestProvider;

  // Helper to create a minimal DialogueFile for testing
  function createDialogueFile(nodes: DialogueNode[], defaultNodeId: string): DialogueFile {
    const dialogueNodes: Record<string, DialogueNode> = {};
    for (const node of nodes) {
      dialogueNodes[node.id] = node;
    }
    return {
      npcId: 'test_npc',
      dialogueNodes,
      defaultNodeId,
    };
  }

  // Helper to manually set the current file for testing without async fetch
  function setDialogueFile(manager: DialogueManager, file: DialogueFile): void {
    // Use loadDialogueFromData to inject test data
    (manager as any).currentFile = file;
    (manager as any).dialogueFiles.set(file.npcId, file);
  }

  beforeEach(() => {
    statSystem = new StatSystem();
    inventoryManager = new InventoryManager();
    relationshipProvider = new MockRelationshipProvider();
    questProvider = new MockQuestProvider();

    dialogueManager = new DialogueManager(statSystem, inventoryManager);
    dialogueManager.setRelationshipProvider(relationshipProvider);
    dialogueManager.setQuestProvider(questProvider);
  });

  describe('getFirstValidNode - Basic behavior', () => {
    it('should return the default node when no nodes have conditions', () => {
      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello there!',
      };
      const otherNode: DialogueNode = {
        id: 'other',
        text: 'Other greeting',
      };

      const file = createDialogueFile([defaultNode, otherNode], 'default');
      setDialogueFile(dialogueManager, file);

      // Both nodes have no conditions (priority 0), but one of them will be returned
      const result = dialogueManager.getFirstValidNode();
      expect(result).toBeDefined();
      expect(result.text).toBeDefined();
    });

    it('should return the default node when no conditions are met', () => {
      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello stranger.',
      };
      const questNode: DialogueNode = {
        id: 'quest_node',
        text: 'About the quest...',
        conditions: [
          { type: 'quest_flag', target: 'active_quest', operator: '==', value: true },
        ],
      };

      const file = createDialogueFile([defaultNode, questNode], 'default');
      setDialogueFile(dialogueManager, file);

      // quest_flag not set, so questNode conditions fail
      const result = dialogueManager.getFirstValidNode();
      expect(result.id).toBe('default');
    });

    it('should throw error when no dialogue file is loaded', () => {
      expect(() => dialogueManager.getFirstValidNode()).toThrow(
        '[DialogueManager] No dialogue file loaded'
      );
    });
  });

  describe('getFirstValidNode - Priority ordering', () => {
    it('should prioritize quest-urgent flags (100) over quest flags (50)', () => {
      questProvider.setQuestFlag('quest_urgent_deadline', true);
      questProvider.setQuestFlag('active_quest', true);

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const urgentNode: DialogueNode = {
        id: 'urgent',
        text: 'We need to hurry!',
        conditions: [
          { type: 'quest_flag', target: 'quest_urgent_deadline', operator: '==', value: true },
        ],
      };
      const questNode: DialogueNode = {
        id: 'quest',
        text: 'How is the quest going?',
        conditions: [
          { type: 'quest_flag', target: 'active_quest', operator: '==', value: true },
        ],
      };

      const file = createDialogueFile([defaultNode, questNode, urgentNode], 'default');
      setDialogueFile(dialogueManager, file);

      const result = dialogueManager.getFirstValidNode();
      expect(result.id).toBe('urgent');
    });

    it('should prioritize quest flags (50) over relationship conditions', () => {
      questProvider.setQuestFlag('active_quest', true);
      relationshipProvider.setRelationshipLevel('test_npc', 6);

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const questNode: DialogueNode = {
        id: 'quest',
        text: 'About the quest...',
        conditions: [
          { type: 'quest_flag', target: 'active_quest', operator: '==', value: true },
        ],
      };
      const relationshipNode: DialogueNode = {
        id: 'relationship',
        text: 'Good to see you, old friend!',
        conditions: [
          { type: 'relationship', target: 'test_npc', operator: '>=', value: 6 },
        ],
      };

      const file = createDialogueFile([defaultNode, relationshipNode, questNode], 'default');
      setDialogueFile(dialogueManager, file);

      const result = dialogueManager.getFirstValidNode();
      expect(result.id).toBe('quest');
    });

    it('should prioritize higher relationship values over lower ones', () => {
      relationshipProvider.setRelationshipLevel('test_npc', 6);

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const friendNode: DialogueNode = {
        id: 'friend',
        text: 'Hey friend!',
        conditions: [
          { type: 'relationship', target: 'test_npc', operator: '>=', value: 2 },
        ],
      };
      const closeFriendNode: DialogueNode = {
        id: 'close_friend',
        text: 'So glad to see you!',
        conditions: [
          { type: 'relationship', target: 'test_npc', operator: '>=', value: 4 },
        ],
      };
      const respectedElderNode: DialogueNode = {
        id: 'respected_elder',
        text: 'Welcome back, dear friend.',
        conditions: [
          { type: 'relationship', target: 'test_npc', operator: '>=', value: 6 },
        ],
      };

      const file = createDialogueFile(
        [defaultNode, friendNode, closeFriendNode, respectedElderNode],
        'default'
      );
      setDialogueFile(dialogueManager, file);

      const result = dialogueManager.getFirstValidNode();
      expect(result.id).toBe('respected_elder');
    });

    it('should select nodes with conditions over default (no conditions)', () => {
      relationshipProvider.setRelationshipLevel('test_npc', 3);

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello stranger.',
      };
      const friendNode: DialogueNode = {
        id: 'friend',
        text: 'Hey there!',
        conditions: [
          { type: 'relationship', target: 'test_npc', operator: '>=', value: 2 },
        ],
      };

      const file = createDialogueFile([defaultNode, friendNode], 'default');
      setDialogueFile(dialogueManager, file);

      const result = dialogueManager.getFirstValidNode();
      expect(result.id).toBe('friend');
    });

    it('should handle multiple quest-urgent flags accumulating priority', () => {
      questProvider.setQuestFlag('quest_urgent_deadline', true);
      questProvider.setQuestFlag('quest_urgent_danger', true);
      questProvider.setQuestFlag('active_quest', true);

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const singleUrgentNode: DialogueNode = {
        id: 'single_urgent',
        text: 'Hurry!',
        conditions: [
          { type: 'quest_flag', target: 'quest_urgent_deadline', operator: '==', value: true },
        ],
      };
      const doubleUrgentNode: DialogueNode = {
        id: 'double_urgent',
        text: 'Critical emergency!',
        conditions: [
          { type: 'quest_flag', target: 'quest_urgent_deadline', operator: '==', value: true },
          { type: 'quest_flag', target: 'quest_urgent_danger', operator: '==', value: true },
        ],
      };

      const file = createDialogueFile([defaultNode, singleUrgentNode, doubleUrgentNode], 'default');
      setDialogueFile(dialogueManager, file);

      const result = dialogueManager.getFirstValidNode();
      // doubleUrgentNode has priority 200 (100 + 100) vs singleUrgentNode priority 100
      expect(result.id).toBe('double_urgent');
    });
  });

  describe('getFirstValidNode - Condition filtering', () => {
    it('should skip nodes with unmet conditions', () => {
      // quest flag not set
      relationshipProvider.setRelationshipLevel('test_npc', 3);

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const questNode: DialogueNode = {
        id: 'quest',
        text: 'About the quest...',
        conditions: [
          { type: 'quest_flag', target: 'active_quest', operator: '==', value: true },
        ],
      };
      const friendNode: DialogueNode = {
        id: 'friend',
        text: 'Hey friend!',
        conditions: [
          { type: 'relationship', target: 'test_npc', operator: '>=', value: 2 },
        ],
      };

      const file = createDialogueFile([defaultNode, questNode, friendNode], 'default');
      setDialogueFile(dialogueManager, file);

      // questNode should be filtered out (conditions not met)
      // friendNode should be selected (relationship >= 2 met, priority = 2)
      const result = dialogueManager.getFirstValidNode();
      expect(result.id).toBe('friend');
    });

    it('should only return nodes where ALL conditions pass', () => {
      questProvider.setQuestFlag('active_quest', true);
      relationshipProvider.setRelationshipLevel('test_npc', 1); // Too low for the node

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const complexNode: DialogueNode = {
        id: 'complex',
        text: 'Special dialogue',
        conditions: [
          { type: 'quest_flag', target: 'active_quest', operator: '==', value: true },
          { type: 'relationship', target: 'test_npc', operator: '>=', value: 4 }, // Fails!
        ],
      };

      const file = createDialogueFile([defaultNode, complexNode], 'default');
      setDialogueFile(dialogueManager, file);

      // complexNode has quest_flag condition met but relationship fails
      const result = dialogueManager.getFirstValidNode();
      expect(result.id).toBe('default');
    });
  });

  describe('startDialogue', () => {
    it('should set currentNode and return the selected node', () => {
      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };

      const file = createDialogueFile([defaultNode], 'default');
      setDialogueFile(dialogueManager, file);

      const result = dialogueManager.startDialogue();
      expect(result.id).toBe('default');
      expect(dialogueManager.getCurrentNode()).toBe(result);
    });

    it('should throw error when no file is loaded', () => {
      expect(() => dialogueManager.startDialogue()).toThrow(
        '[DialogueManager] No dialogue file loaded'
      );
    });

    it('should select highest priority valid node', () => {
      questProvider.setQuestFlag('quest_urgent_help', true);

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const urgentNode: DialogueNode = {
        id: 'urgent',
        text: 'Please help!',
        conditions: [
          { type: 'quest_flag', target: 'quest_urgent_help', operator: '==', value: true },
        ],
      };

      const file = createDialogueFile([defaultNode, urgentNode], 'default');
      setDialogueFile(dialogueManager, file);

      const result = dialogueManager.startDialogue();
      expect(result.id).toBe('urgent');
    });
  });

  describe('nodePriority - Edge cases', () => {
    it('should assign priority 0 to nodes with no conditions', () => {
      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const nodeWithoutConditions: DialogueNode = {
        id: 'no_conditions',
        text: 'Hey!',
      };

      const file = createDialogueFile([defaultNode, nodeWithoutConditions], 'default');
      setDialogueFile(dialogueManager, file);

      // Both have priority 0, either could be returned
      const result = dialogueManager.getFirstValidNode();
      expect(result).toBeDefined();
    });

    it('should handle mixed condition types in priority calculation', () => {
      questProvider.setQuestFlag('active_quest', true);
      relationshipProvider.setRelationshipLevel('test_npc', 4);

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const mixedNode: DialogueNode = {
        id: 'mixed',
        text: 'Quest and friendship!',
        conditions: [
          { type: 'quest_flag', target: 'active_quest', operator: '==', value: true },
          { type: 'relationship', target: 'test_npc', operator: '>=', value: 4 },
        ],
      };
      const questOnlyNode: DialogueNode = {
        id: 'quest_only',
        text: 'About the quest...',
        conditions: [
          { type: 'quest_flag', target: 'active_quest', operator: '==', value: true },
        ],
      };

      const file = createDialogueFile([defaultNode, mixedNode, questOnlyNode], 'default');
      setDialogueFile(dialogueManager, file);

      // mixedNode: quest_flag(50) + relationship(4) = 54
      // questOnlyNode: quest_flag(50) = 50
      const result = dialogueManager.getFirstValidNode();
      expect(result.id).toBe('mixed');
    });

    it('should handle inventory/stat conditions with priority 0', () => {
      inventoryManager.addItem('special_item', 1);
      statSystem.setStat('strength', 50);

      const defaultNode: DialogueNode = {
        id: 'default',
        text: 'Hello!',
      };
      const inventoryNode: DialogueNode = {
        id: 'inventory',
        text: 'I see you have the item!',
        conditions: [
          { type: 'inventory', target: 'special_item', operator: 'has', value: 1 },
        ],
      };
      const statNode: DialogueNode = {
        id: 'stat',
        text: 'You look strong!',
        conditions: [
          { type: 'stat', target: 'strength', operator: '>=', value: 40 },
        ],
      };

      const file = createDialogueFile([defaultNode, inventoryNode, statNode], 'default');
      setDialogueFile(dialogueManager, file);

      // Both have priority 0 (inventory and stat don't add priority)
      // Any valid node could be returned, both are valid
      const result = dialogueManager.getFirstValidNode();
      expect(['inventory', 'stat', 'default']).toContain(result.id);
    });
  });
});

import { DialogueEffect } from '../types';
import { RelationshipModifier, QuestStarter, FlagManager, FeatureUnlocker } from './DialogueManager';

// Mock RelationshipModifier
class MockRelationshipModifier implements RelationshipModifier {
  public calls: { npcId: string; points: number }[] = [];
  private totals: Map<string, number> = new Map();

  addPoints(npcId: string, points: number): number {
    this.calls.push({ npcId, points });
    const current = this.totals.get(npcId) || 0;
    const newTotal = current + points;
    this.totals.set(npcId, newTotal);
    return newTotal;
  }

  getTotal(npcId: string): number {
    return this.totals.get(npcId) || 0;
  }
}

// Mock QuestStarter
class MockQuestStarter implements QuestStarter {
  public calls: string[] = [];
  private availableQuests: Set<string> = new Set();

  addAvailableQuest(questId: string): void {
    this.availableQuests.add(questId);
  }

  startQuest(questId: string): { success: boolean; message: string } {
    this.calls.push(questId);
    if (this.availableQuests.has(questId)) {
      this.availableQuests.delete(questId);
      return { success: true, message: `Started quest: ${questId}` };
    }
    return { success: false, message: `Quest ${questId} not found or not available` };
  }
}

// Mock FlagManager
class MockFlagManager implements FlagManager {
  public flags: Map<string, any> = new Map();

  setFlag(flagName: string, value: any): void {
    this.flags.set(flagName, value);
  }
}

// Mock FeatureUnlocker
class MockFeatureUnlocker implements FeatureUnlocker {
  public unlockedFeatures: string[] = [];

  unlockFeature(featureId: string): void {
    this.unlockedFeatures.push(featureId);
  }
}


describe('DialogueManager - Effects Execution (Task 9.4)', () => {
  let dialogueManager: DialogueManager;
  let statSystem: StatSystem;
  let inventoryManager: InventoryManager;
  let relationshipModifier: MockRelationshipModifier;
  let questStarter: MockQuestStarter;
  let flagManager: MockFlagManager;
  let featureUnlocker: MockFeatureUnlocker;

  beforeEach(() => {
    statSystem = new StatSystem();
    inventoryManager = new InventoryManager();
    relationshipModifier = new MockRelationshipModifier();
    questStarter = new MockQuestStarter();
    flagManager = new MockFlagManager();
    featureUnlocker = new MockFeatureUnlocker();

    dialogueManager = new DialogueManager(statSystem, inventoryManager);
    dialogueManager.setRelationshipModifier(relationshipModifier);
    dialogueManager.setQuestStarter(questStarter);
    dialogueManager.setFlagManager(flagManager);
    dialogueManager.setFeatureUnlocker(featureUnlocker);
  });

  describe('applyEffects - Basic functionality', () => {
    it('should return empty array for undefined effects', () => {
      const results = dialogueManager.applyEffects(undefined);
      expect(results).toEqual([]);
    });

    it('should return empty array for empty effects array', () => {
      const results = dialogueManager.applyEffects([]);
      expect(results).toEqual([]);
    });

    it('should return one result per effect applied', () => {
      const effects: DialogueEffect[] = [
        { type: 'set_flag', target: 'flag1', value: true },
        { type: 'give_item', target: 'item1', value: 3 },
      ];

      const results = dialogueManager.applyEffects(effects);
      expect(results).toHaveLength(2);
    });

    it('should execute all effects in order', () => {
      const effects: DialogueEffect[] = [
        { type: 'set_flag', target: 'step_1', value: true },
        { type: 'set_flag', target: 'step_2', value: true },
        { type: 'set_flag', target: 'step_3', value: true },
      ];

      dialogueManager.applyEffects(effects);

      expect(flagManager.flags.get('step_1')).toBe(true);
      expect(flagManager.flags.get('step_2')).toBe(true);
      expect(flagManager.flags.get('step_3')).toBe(true);
    });
  });

  describe('applyEffects - set_flag', () => {
    it('should set a boolean flag to true', () => {
      const effects: DialogueEffect[] = [
        { type: 'set_flag', target: 'met_bjorn', value: true },
      ];

      dialogueManager.applyEffects(effects);
      expect(flagManager.flags.get('met_bjorn')).toBe(true);
    });

    it('should set a boolean flag to false', () => {
      const effects: DialogueEffect[] = [
        { type: 'set_flag', target: 'quest_active', value: false },
      ];

      dialogueManager.applyEffects(effects);
      expect(flagManager.flags.get('quest_active')).toBe(false);
    });

    it('should set a string flag value', () => {
      const effects: DialogueEffect[] = [
        { type: 'set_flag', target: 'quest_state', value: 'completed' },
      ];

      dialogueManager.applyEffects(effects);
      expect(flagManager.flags.get('quest_state')).toBe('completed');
    });

    it('should set a numeric flag value', () => {
      const effects: DialogueEffect[] = [
        { type: 'set_flag', target: 'dialogue_progress', value: 3 },
      ];

      dialogueManager.applyEffects(effects);
      expect(flagManager.flags.get('dialogue_progress')).toBe(3);
    });

    it('should return failure message when FlagManager not configured', () => {
      const managerWithoutFlag = new DialogueManager(statSystem, inventoryManager);
      const effects: DialogueEffect[] = [
        { type: 'set_flag', target: 'test_flag', value: true },
      ];

      const results = managerWithoutFlag.applyEffects(effects);
      expect(results[0]).toContain('Failed');
      expect(results[0]).toContain('test_flag');
    });
  });

  describe('applyEffects - modify_relationship', () => {
    it('should increase relationship points for an NPC', () => {
      const effects: DialogueEffect[] = [
        { type: 'modify_relationship', target: 'bjorn', value: 10 },
      ];

      dialogueManager.applyEffects(effects);
      expect(relationshipModifier.calls).toHaveLength(1);
      expect(relationshipModifier.calls[0]).toEqual({ npcId: 'bjorn', points: 10 });
    });

    it('should decrease relationship points with negative value', () => {
      const effects: DialogueEffect[] = [
        { type: 'modify_relationship', target: 'rosemary', value: -5 },
      ];

      dialogueManager.applyEffects(effects);
      expect(relationshipModifier.calls[0]).toEqual({ npcId: 'rosemary', points: -5 });
    });

    it('should handle multiple relationship modifications', () => {
      const effects: DialogueEffect[] = [
        { type: 'modify_relationship', target: 'bjorn', value: 10 },
        { type: 'modify_relationship', target: 'bjorn', value: 5 },
      ];

      dialogueManager.applyEffects(effects);
      expect(relationshipModifier.getTotal('bjorn')).toBe(15);
    });

    it('should return failure message when RelationshipModifier not configured', () => {
      const managerWithoutRelationship = new DialogueManager(statSystem, inventoryManager);
      const effects: DialogueEffect[] = [
        { type: 'modify_relationship', target: 'bjorn', value: 10 },
      ];

      const results = managerWithoutRelationship.applyEffects(effects);
      expect(results[0]).toContain('Failed');
      expect(results[0]).toContain('bjorn');
    });
  });

  describe('applyEffects - give_item', () => {
    it('should add items to player inventory', () => {
      const effects: DialogueEffect[] = [
        { type: 'give_item', target: 'copper_ore', value: 5 },
      ];

      dialogueManager.applyEffects(effects);
      expect(inventoryManager.getItemCount('copper_ore')).toBe(5);
    });

    it('should default to quantity 1 when value not provided', () => {
      const effects: DialogueEffect[] = [
        { type: 'give_item', target: 'rare_gem', value: null },
      ];

      dialogueManager.applyEffects(effects);
      expect(inventoryManager.getItemCount('rare_gem')).toBe(1);
    });

    it('should add to existing inventory quantities', () => {
      inventoryManager.addItem('iron_ore', 3);
      
      const effects: DialogueEffect[] = [
        { type: 'give_item', target: 'iron_ore', value: 2 },
      ];

      dialogueManager.applyEffects(effects);
      expect(inventoryManager.getItemCount('iron_ore')).toBe(5);
    });

    it('should handle giving multiple different items', () => {
      const effects: DialogueEffect[] = [
        { type: 'give_item', target: 'copper_ore', value: 3 },
        { type: 'give_item', target: 'iron_ore', value: 2 },
        { type: 'give_item', target: 'gold_ore', value: 1 },
      ];

      dialogueManager.applyEffects(effects);
      expect(inventoryManager.getItemCount('copper_ore')).toBe(3);
      expect(inventoryManager.getItemCount('iron_ore')).toBe(2);
      expect(inventoryManager.getItemCount('gold_ore')).toBe(1);
    });

    it('should return failure message for invalid quantity', () => {
      const effects: DialogueEffect[] = [
        { type: 'give_item', target: 'item', value: -1 },
      ];

      const results = dialogueManager.applyEffects(effects);
      expect(results[0]).toContain('Failed');
      expect(inventoryManager.getItemCount('item')).toBe(0);
    });
  });

  describe('applyEffects - take_item', () => {
    it('should remove items from player inventory', () => {
      inventoryManager.addItem('copper_ore', 10);
      
      const effects: DialogueEffect[] = [
        { type: 'take_item', target: 'copper_ore', value: 3 },
      ];

      dialogueManager.applyEffects(effects);
      expect(inventoryManager.getItemCount('copper_ore')).toBe(7);
    });

    it('should default to quantity 1 when value not provided', () => {
      inventoryManager.addItem('gem', 5);
      
      const effects: DialogueEffect[] = [
        { type: 'take_item', target: 'gem', value: null },
      ];

      dialogueManager.applyEffects(effects);
      expect(inventoryManager.getItemCount('gem')).toBe(4);
    });

    it('should fail gracefully when inventory is insufficient', () => {
      inventoryManager.addItem('gold_ore', 2);
      
      const effects: DialogueEffect[] = [
        { type: 'take_item', target: 'gold_ore', value: 5 },
      ];

      const results = dialogueManager.applyEffects(effects);
      expect(results[0]).toContain('insufficient');
      // Inventory should remain unchanged
      expect(inventoryManager.getItemCount('gold_ore')).toBe(2);
    });

    it('should fail gracefully when item not in inventory', () => {
      const effects: DialogueEffect[] = [
        { type: 'take_item', target: 'nonexistent_item', value: 1 },
      ];

      const results = dialogueManager.applyEffects(effects);
      expect(results[0]).toContain('insufficient');
    });

    it('should return failure message for invalid quantity', () => {
      const effects: DialogueEffect[] = [
        { type: 'take_item', target: 'item', value: -1 },
      ];

      const results = dialogueManager.applyEffects(effects);
      expect(results[0]).toContain('Failed');
    });
  });

  describe('applyEffects - start_quest', () => {
    it('should start an available quest', () => {
      questStarter.addAvailableQuest('tool_trouble');
      
      const effects: DialogueEffect[] = [
        { type: 'start_quest', target: 'tool_trouble', value: null },
      ];

      const results = dialogueManager.applyEffects(effects);
      expect(results[0]).toContain('Started quest');
      expect(questStarter.calls).toContain('tool_trouble');
    });

    it('should report failure when quest not available', () => {
      const effects: DialogueEffect[] = [
        { type: 'start_quest', target: 'nonexistent_quest', value: null },
      ];

      const results = dialogueManager.applyEffects(effects);
      expect(results[0]).toContain('Failed');
    });

    it('should return failure message when QuestStarter not configured', () => {
      const managerWithoutQuest = new DialogueManager(statSystem, inventoryManager);
      const effects: DialogueEffect[] = [
        { type: 'start_quest', target: 'some_quest', value: null },
      ];

      const results = managerWithoutQuest.applyEffects(effects);
      expect(results[0]).toContain('Failed');
      expect(results[0]).toContain('some_quest');
    });
  });

  describe('applyEffects - unlock_feature', () => {
    it('should unlock a game feature', () => {
      const effects: DialogueEffect[] = [
        { type: 'unlock_feature', target: 'garden_location', value: null },
      ];

      dialogueManager.applyEffects(effects);
      expect(featureUnlocker.unlockedFeatures).toContain('garden_location');
    });

    it('should unlock multiple features', () => {
      const effects: DialogueEffect[] = [
        { type: 'unlock_feature', target: 'garden_location', value: null },
        { type: 'unlock_feature', target: 'library_location', value: null },
      ];

      dialogueManager.applyEffects(effects);
      expect(featureUnlocker.unlockedFeatures).toEqual(['garden_location', 'library_location']);
    });

    it('should return failure message when FeatureUnlocker not configured', () => {
      const managerWithoutFeature = new DialogueManager(statSystem, inventoryManager);
      const effects: DialogueEffect[] = [
        { type: 'unlock_feature', target: 'some_feature', value: null },
      ];

      const results = managerWithoutFeature.applyEffects(effects);
      expect(results[0]).toContain('Failed');
      expect(results[0]).toContain('some_feature');
    });
  });

  describe('applyEffects - Combined effects scenario', () => {
    it('should execute a realistic dialogue effect sequence', () => {
      questStarter.addAvailableQuest('help_bjorn');
      inventoryManager.addItem('copper_ore', 5);

      const effects: DialogueEffect[] = [
        { type: 'set_flag', target: 'met_bjorn', value: true },
        { type: 'modify_relationship', target: 'bjorn', value: 10 },
        { type: 'take_item', target: 'copper_ore', value: 2 },
        { type: 'give_item', target: 'basic_pickaxe', value: 1 },
        { type: 'start_quest', target: 'help_bjorn', value: null },
        { type: 'unlock_feature', target: 'mine_location', value: null },
      ];

      const results = dialogueManager.applyEffects(effects);

      // Verify all effects applied
      expect(results).toHaveLength(6);
      expect(flagManager.flags.get('met_bjorn')).toBe(true);
      expect(relationshipModifier.getTotal('bjorn')).toBe(10);
      expect(inventoryManager.getItemCount('copper_ore')).toBe(3);
      expect(inventoryManager.getItemCount('basic_pickaxe')).toBe(1);
      expect(questStarter.calls).toContain('help_bjorn');
      expect(featureUnlocker.unlockedFeatures).toContain('mine_location');
    });

    it('should continue executing remaining effects even if one fails gracefully', () => {
      // take_item will fail (insufficient), but other effects should still apply
      inventoryManager.addItem('gold_ore', 1);

      const effects: DialogueEffect[] = [
        { type: 'set_flag', target: 'flag1', value: true },
        { type: 'take_item', target: 'gold_ore', value: 100 }, // Will fail
        { type: 'give_item', target: 'reward_item', value: 1 },
      ];

      const results = dialogueManager.applyEffects(effects);

      expect(results).toHaveLength(3);
      expect(flagManager.flags.get('flag1')).toBe(true);
      expect(results[1]).toContain('insufficient');
      expect(inventoryManager.getItemCount('reward_item')).toBe(1);
    });
  });

  describe('applyEffects - Edge cases', () => {
    it('should handle unknown effect types gracefully', () => {
      const effects: DialogueEffect[] = [
        { type: 'unknown_type' as any, target: 'something', value: null },
      ];

      const results = dialogueManager.applyEffects(effects);
      expect(results[0]).toContain('Unknown effect type');
    });

    it('should handle numeric string conversion for give_item', () => {
      const effects: DialogueEffect[] = [
        { type: 'give_item', target: 'item', value: '5' },
      ];

      dialogueManager.applyEffects(effects);
      expect(inventoryManager.getItemCount('item')).toBe(5);
    });

    it('should handle numeric string conversion for take_item', () => {
      inventoryManager.addItem('item', 10);
      
      const effects: DialogueEffect[] = [
        { type: 'take_item', target: 'item', value: '3' },
      ];

      dialogueManager.applyEffects(effects);
      expect(inventoryManager.getItemCount('item')).toBe(7);
    });
  });
});

describe('DialogueManager - Dialogue Navigation (Task 9.5)', () => {
  let dialogueManager: DialogueManager;
  let statSystem: StatSystem;
  let inventoryManager: InventoryManager;
  let relationshipProvider: MockRelationshipProvider;
  let questProvider: MockQuestProvider;

  // Helper to create a minimal DialogueFile for testing
  function createDialogueFile(nodes: DialogueNode[], defaultNodeId: string): DialogueFile {
    const dialogueNodes: Record<string, DialogueNode> = {};
    for (const node of nodes) {
      dialogueNodes[node.id] = node;
    }
    return {
      npcId: 'test_npc',
      dialogueNodes,
      defaultNodeId,
    };
  }

  // Helper to manually set the current file for testing without async fetch
  function setDialogueFile(manager: DialogueManager, file: DialogueFile): void {
    (manager as any).currentFile = file;
    (manager as any).dialogueFiles.set(file.npcId, file);
  }

  beforeEach(() => {
    statSystem = new StatSystem();
    inventoryManager = new InventoryManager();
    relationshipProvider = new MockRelationshipProvider();
    questProvider = new MockQuestProvider();

    dialogueManager = new DialogueManager(statSystem, inventoryManager);
    dialogueManager.setRelationshipProvider(relationshipProvider);
    dialogueManager.setQuestProvider(questProvider);
  });

  describe('selectChoice - Basic behavior', () => {
    it('should return null when no current node exists', () => {
      const result = dialogueManager.selectChoice(0);
      expect(result).toBeNull();
    });

    it('should return null when current node has no choices', () => {
      const node: DialogueNode = {
        id: 'no_choices',
        text: 'No choices available.',
        nextNodeId: 'next',
      };
      const nextNode: DialogueNode = {
        id: 'next',
        text: 'Next node.',
      };

      const file = createDialogueFile([node, nextNode], 'no_choices');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.selectChoice(0);
      expect(result).toBeNull();
    });

    it('should return null for out-of-bounds choice index (negative)', () => {
      const node: DialogueNode = {
        id: 'with_choices',
        text: 'Choose one:',
        choices: [
          { text: 'Option A', nextNodeId: 'node_a' },
        ],
      };
      const nodeA: DialogueNode = { id: 'node_a', text: 'You chose A.' };

      const file = createDialogueFile([node, nodeA], 'with_choices');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.selectChoice(-1);
      expect(result).toBeNull();
    });

    it('should return null for out-of-bounds choice index (too high)', () => {
      const node: DialogueNode = {
        id: 'with_choices',
        text: 'Choose one:',
        choices: [
          { text: 'Option A', nextNodeId: 'node_a' },
        ],
      };
      const nodeA: DialogueNode = { id: 'node_a', text: 'You chose A.' };

      const file = createDialogueFile([node, nodeA], 'with_choices');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.selectChoice(5);
      expect(result).toBeNull();
    });

    it('should transition to the next node on valid choice', () => {
      const startNode: DialogueNode = {
        id: 'start',
        text: 'What will you do?',
        choices: [
          { text: 'Help the blacksmith', nextNodeId: 'help' },
          { text: 'Go to the garden', nextNodeId: 'garden' },
        ],
      };
      const helpNode: DialogueNode = { id: 'help', text: 'Great, let me show you the mine.' };
      const gardenNode: DialogueNode = { id: 'garden', text: 'The garden awaits!' };

      const file = createDialogueFile([startNode, helpNode, gardenNode], 'start');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.selectChoice(0);
      expect(result).not.toBeNull();
      expect(result!.id).toBe('help');
      expect(result!.text).toBe('Great, let me show you the mine.');
      expect(dialogueManager.getCurrentNode()).toBe(result);
    });

    it('should return null when choice nextNodeId is null (end conversation)', () => {
      const startNode: DialogueNode = {
        id: 'start',
        text: 'Goodbye?',
        choices: [
          { text: 'Farewell', nextNodeId: null },
        ],
      };

      const file = createDialogueFile([startNode], 'start');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.selectChoice(0);
      expect(result).toBeNull();
      expect(dialogueManager.getCurrentNode()).toBeNull();
    });

    it('should return null when next node ID does not exist in file', () => {
      const startNode: DialogueNode = {
        id: 'start',
        text: 'Choose:',
        choices: [
          { text: 'Go somewhere', nextNodeId: 'nonexistent_node' },
        ],
      };

      const file = createDialogueFile([startNode], 'start');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.selectChoice(0);
      expect(result).toBeNull();
      expect(dialogueManager.getCurrentNode()).toBeNull();
    });
  });

  describe('selectChoice - Condition validation', () => {
    it('should return null when choice conditions are not met', () => {
      relationshipProvider.setRelationshipLevel('bjorn', 1);

      const startNode: DialogueNode = {
        id: 'start',
        text: 'What do you need?',
        choices: [
          {
            text: 'Craft me a gold pickaxe',
            nextNodeId: 'craft_gold',
            conditions: [
              { type: 'relationship', target: 'bjorn', operator: '>=', value: 6 },
            ],
          },
          {
            text: 'Just chatting',
            nextNodeId: 'chat',
          },
        ],
      };
      const craftNode: DialogueNode = { id: 'craft_gold', text: 'Here is your gold pickaxe!' };
      const chatNode: DialogueNode = { id: 'chat', text: 'Nice weather, eh?' };

      const file = createDialogueFile([startNode, craftNode, chatNode], 'start');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      // Choice 0 requires relationship >= 6, but we only have 1
      const result = dialogueManager.selectChoice(0);
      expect(result).toBeNull();
      // Current node should remain unchanged
      expect(dialogueManager.getCurrentNode()!.id).toBe('start');
    });

    it('should allow choice when conditions are met', () => {
      relationshipProvider.setRelationshipLevel('bjorn', 6);

      const startNode: DialogueNode = {
        id: 'start',
        text: 'What do you need?',
        choices: [
          {
            text: 'Craft me a gold pickaxe',
            nextNodeId: 'craft_gold',
            conditions: [
              { type: 'relationship', target: 'bjorn', operator: '>=', value: 6 },
            ],
          },
        ],
      };
      const craftNode: DialogueNode = { id: 'craft_gold', text: 'Here is your gold pickaxe!' };

      const file = createDialogueFile([startNode, craftNode], 'start');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.selectChoice(0);
      expect(result).not.toBeNull();
      expect(result!.id).toBe('craft_gold');
    });

    it('should check inventory conditions on choices', () => {
      const startNode: DialogueNode = {
        id: 'start',
        text: 'Do you have the ore?',
        choices: [
          {
            text: 'Here, take the ore',
            nextNodeId: 'give_ore',
            conditions: [
              { type: 'inventory', target: 'copper_ore', operator: '>=', value: 5 },
            ],
          },
        ],
      };
      const giveNode: DialogueNode = { id: 'give_ore', text: 'Thanks for the ore!' };

      const file = createDialogueFile([startNode, giveNode], 'start');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      // Without enough ore
      expect(dialogueManager.selectChoice(0)).toBeNull();

      // Add ore and try again
      inventoryManager.addItem('copper_ore', 10);
      const result = dialogueManager.selectChoice(0);
      expect(result).not.toBeNull();
      expect(result!.id).toBe('give_ore');
    });
  });

  describe('selectChoice - Effects application', () => {
    it('should apply choice effects before transitioning', () => {
      const startNode: DialogueNode = {
        id: 'start',
        text: 'I will give you a reward.',
        choices: [
          {
            text: 'Accept the reward',
            nextNodeId: 'accepted',
            effects: [
              { type: 'give_item', target: 'gold_ore', value: 3 },
            ],
          },
        ],
      };
      const acceptedNode: DialogueNode = { id: 'accepted', text: 'Enjoy!' };

      const file = createDialogueFile([startNode, acceptedNode], 'start');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      expect(inventoryManager.getItemCount('gold_ore')).toBe(0);
      dialogueManager.selectChoice(0);
      expect(inventoryManager.getItemCount('gold_ore')).toBe(3);
    });

    it('should apply multiple effects on choice selection', () => {
      const mockFlagManager = {
        flags: new Map<string, any>(),
        setFlag(name: string, value: any) { this.flags.set(name, value); },
      };
      dialogueManager.setFlagManager(mockFlagManager);

      const startNode: DialogueNode = {
        id: 'start',
        text: 'Complete the quest?',
        choices: [
          {
            text: 'Yes, complete it',
            nextNodeId: 'done',
            effects: [
              { type: 'set_flag', target: 'quest_complete', value: true },
              { type: 'give_item', target: 'reward_gem', value: 1 },
            ],
          },
        ],
      };
      const doneNode: DialogueNode = { id: 'done', text: 'Quest complete!' };

      const file = createDialogueFile([startNode, doneNode], 'start');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      dialogueManager.selectChoice(0);
      expect(mockFlagManager.flags.get('quest_complete')).toBe(true);
      expect(inventoryManager.getItemCount('reward_gem')).toBe(1);
    });
  });

  describe('advanceDialogue - Basic behavior', () => {
    it('should return null when no current node exists', () => {
      const result = dialogueManager.advanceDialogue();
      expect(result).toBeNull();
    });

    it('should return null when current node has choices (cannot auto-advance)', () => {
      const node: DialogueNode = {
        id: 'with_choices',
        text: 'Choose:',
        choices: [
          { text: 'Option A', nextNodeId: 'a' },
        ],
      };
      const nodeA: DialogueNode = { id: 'a', text: 'A' };

      const file = createDialogueFile([node, nodeA], 'with_choices');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.advanceDialogue();
      expect(result).toBeNull();
      // Current node remains unchanged
      expect(dialogueManager.getCurrentNode()!.id).toBe('with_choices');
    });

    it('should return null when no nextNodeId (end conversation)', () => {
      const node: DialogueNode = {
        id: 'final',
        text: 'Goodbye!',
      };

      const file = createDialogueFile([node], 'final');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.advanceDialogue();
      expect(result).toBeNull();
      expect(dialogueManager.getCurrentNode()).toBeNull();
    });

    it('should advance to next node when nextNodeId is set and no choices', () => {
      const node1: DialogueNode = {
        id: 'node1',
        text: 'First part of the story...',
        nextNodeId: 'node2',
      };
      const node2: DialogueNode = {
        id: 'node2',
        text: 'Second part of the story...',
        nextNodeId: 'node3',
      };
      const node3: DialogueNode = {
        id: 'node3',
        text: 'The end.',
      };

      const file = createDialogueFile([node1, node2, node3], 'node1');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      // Advance from node1 to node2
      const result1 = dialogueManager.advanceDialogue();
      expect(result1).not.toBeNull();
      expect(result1!.id).toBe('node2');

      // Advance from node2 to node3
      const result2 = dialogueManager.advanceDialogue();
      expect(result2).not.toBeNull();
      expect(result2!.id).toBe('node3');

      // End of conversation
      const result3 = dialogueManager.advanceDialogue();
      expect(result3).toBeNull();
      expect(dialogueManager.getCurrentNode()).toBeNull();
    });

    it('should return null when nextNodeId references non-existent node', () => {
      const node: DialogueNode = {
        id: 'broken',
        text: 'Going somewhere...',
        nextNodeId: 'nonexistent',
      };

      const file = createDialogueFile([node], 'broken');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      const result = dialogueManager.advanceDialogue();
      expect(result).toBeNull();
      expect(dialogueManager.getCurrentNode()).toBeNull();
    });
  });

  describe('advanceDialogue - Effects application', () => {
    it('should apply current node effects before advancing', () => {
      const node1: DialogueNode = {
        id: 'node1',
        text: 'Here is a gift for you.',
        nextNodeId: 'node2',
        effects: [
          { type: 'give_item', target: 'copper_ore', value: 5 },
        ],
      };
      const node2: DialogueNode = {
        id: 'node2',
        text: 'Enjoy the ore!',
      };

      const file = createDialogueFile([node1, node2], 'node1');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      expect(inventoryManager.getItemCount('copper_ore')).toBe(0);
      dialogueManager.advanceDialogue();
      expect(inventoryManager.getItemCount('copper_ore')).toBe(5);
    });

    it('should apply effects of final node when conversation ends', () => {
      const finalNode: DialogueNode = {
        id: 'final',
        text: 'Take this parting gift.',
        effects: [
          { type: 'give_item', target: 'rare_book', value: 1 },
        ],
      };

      const file = createDialogueFile([finalNode], 'final');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      expect(inventoryManager.getItemCount('rare_book')).toBe(0);
      dialogueManager.advanceDialogue();
      expect(inventoryManager.getItemCount('rare_book')).toBe(1);
      expect(dialogueManager.getCurrentNode()).toBeNull();
    });

    it('should apply set_flag effect during advance', () => {
      const mockFlagManager = {
        flags: new Map<string, any>(),
        setFlag(name: string, value: any) { this.flags.set(name, value); },
      };
      dialogueManager.setFlagManager(mockFlagManager);

      const node1: DialogueNode = {
        id: 'node1',
        text: 'I remember you now.',
        nextNodeId: 'node2',
        effects: [
          { type: 'set_flag', target: 'met_bjorn', value: true },
        ],
      };
      const node2: DialogueNode = { id: 'node2', text: 'Welcome back!' };

      const file = createDialogueFile([node1, node2], 'node1');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      dialogueManager.advanceDialogue();
      expect(mockFlagManager.flags.get('met_bjorn')).toBe(true);
    });
  });

  describe('Navigation - Combined selectChoice and advanceDialogue flow', () => {
    it('should support a full conversation flow with choices and auto-advance', () => {
      const greeting: DialogueNode = {
        id: 'greeting',
        text: 'Hello, adventurer!',
        nextNodeId: 'ask_help',
      };
      const askHelp: DialogueNode = {
        id: 'ask_help',
        text: 'Can you help me gather some ore?',
        choices: [
          { text: 'Sure!', nextNodeId: 'accept_quest' },
          { text: 'Maybe later.', nextNodeId: null },
        ],
      };
      const acceptQuest: DialogueNode = {
        id: 'accept_quest',
        text: 'Great! Head to the mine and gather 5 copper ore.',
        nextNodeId: 'farewell',
        effects: [
          { type: 'give_item', target: 'quest_marker', value: 1 },
        ],
      };
      const farewell: DialogueNode = {
        id: 'farewell',
        text: 'Good luck out there!',
      };

      const file = createDialogueFile([greeting, askHelp, acceptQuest, farewell], 'greeting');
      setDialogueFile(dialogueManager, file);

      // Start dialogue
      const startNode = dialogueManager.startDialogue();
      expect(startNode.id).toBe('greeting');

      // Auto-advance from greeting to ask_help
      const node2 = dialogueManager.advanceDialogue();
      expect(node2).not.toBeNull();
      expect(node2!.id).toBe('ask_help');

      // Select choice: "Sure!"
      const node3 = dialogueManager.selectChoice(0);
      expect(node3).not.toBeNull();
      expect(node3!.id).toBe('accept_quest');

      // Auto-advance to farewell (effects should apply)
      expect(inventoryManager.getItemCount('quest_marker')).toBe(0);
      const node4 = dialogueManager.advanceDialogue();
      expect(inventoryManager.getItemCount('quest_marker')).toBe(1);
      expect(node4).not.toBeNull();
      expect(node4!.id).toBe('farewell');

      // End of conversation
      const end = dialogueManager.advanceDialogue();
      expect(end).toBeNull();
      expect(dialogueManager.getCurrentNode()).toBeNull();
    });

    it('should end conversation when player selects choice with null nextNodeId', () => {
      const greeting: DialogueNode = {
        id: 'greeting',
        text: 'Hello!',
        nextNodeId: 'question',
      };
      const question: DialogueNode = {
        id: 'question',
        text: 'Want to chat?',
        choices: [
          { text: 'No thanks, bye!', nextNodeId: null },
          { text: 'Sure', nextNodeId: 'chat' },
        ],
      };
      const chat: DialogueNode = { id: 'chat', text: 'Great, let us talk.' };

      const file = createDialogueFile([greeting, question, chat], 'greeting');
      setDialogueFile(dialogueManager, file);
      dialogueManager.startDialogue();

      // Advance to question
      dialogueManager.advanceDialogue();
      expect(dialogueManager.getCurrentNode()!.id).toBe('question');

      // Select "No thanks, bye!" (ends conversation)
      const result = dialogueManager.selectChoice(0);
      expect(result).toBeNull();
      expect(dialogueManager.getCurrentNode()).toBeNull();
    });
  });
});
