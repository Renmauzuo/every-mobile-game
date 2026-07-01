/**
 * QuestSystem Unit Tests
 * 
 * Tests the quest state tracking, activation, and completion flow
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { QuestSystem } from './QuestSystem';
import { Quest, QuestStatus } from '../types';

// Mock providers
class MockInventoryProvider {
  private inventory = new Map<string, number>();

  getItemCount(itemId: string): number {
    return this.inventory.get(itemId) || 0;
  }

  addItem(itemId: string, quantity: number): void {
    const current = this.getItemCount(itemId);
    this.inventory.set(itemId, current + quantity);
  }

  removeItem(itemId: string, quantity: number): boolean {
    const current = this.getItemCount(itemId);
    if (current < quantity) {
      return false;
    }
    this.inventory.set(itemId, current - quantity);
    return true;
  }

  clear(): void {
    this.inventory.clear();
  }
}

class MockRelationshipProvider {
  private levels = new Map<string, number>();
  private points = new Map<string, number>();

  getLevel(npcId: string): number {
    return this.levels.get(npcId) || 0;
  }

  setLevel(npcId: string, level: number): void {
    this.levels.set(npcId, level);
  }

  addPoints(npcId: string, points: number): number {
    const current = this.points.get(npcId) || 0;
    const newPoints = current + points;
    this.points.set(npcId, newPoints);
    return newPoints;
  }

  getPoints(npcId: string): number {
    return this.points.get(npcId) || 0;
  }

  clear(): void {
    this.levels.clear();
    this.points.clear();
  }
}

class MockStatProvider {
  private stats = new Map<string, number>();

  increaseStat(stat: string, amount: number): void {
    const current = this.stats.get(stat) || 20;
    this.stats.set(stat, current + amount);
  }

  getStat(stat: string): number {
    return this.stats.get(stat) || 20;
  }

  clear(): void {
    this.stats.clear();
  }
}

describe('QuestSystem', () => {
  let questSystem: QuestSystem;
  let mockInventory: MockInventoryProvider;
  let mockRelationship: MockRelationshipProvider;
  let mockStats: MockStatProvider;

  beforeEach(() => {
    questSystem = new QuestSystem();
    mockInventory = new MockInventoryProvider();
    mockRelationship = new MockRelationshipProvider();
    mockStats = new MockStatProvider();

    questSystem.setInventoryProvider(mockInventory);
    questSystem.setRelationshipProvider(mockRelationship);
    questSystem.setStatProvider(mockStats);
  });

  describe('Quest Registration', () => {
    it('should register a quest', () => {
      const quest: Quest = {
        id: 'test_quest_1',
        title: 'Test Quest',
        description: 'A test quest',
        npcId: 'npc_test',
        status: 'locked',
        requirements: [],
        rewards: [],
        unlocksAt: { relationshipLevel: 0 }
      };

      questSystem.addQuest(quest);

      expect(questSystem.hasQuest('test_quest_1')).toBe(true);
      expect(questSystem.getQuest('test_quest_1')).toEqual(quest);
      expect(questSystem.getQuestCount()).toBe(1);
    });

    it('should register multiple quests', () => {
      const quests: Quest[] = [
        {
          id: 'quest_1',
          title: 'Quest 1',
          description: 'First quest',
          npcId: 'npc_test',
          status: 'locked',
          requirements: [],
          rewards: [],
          unlocksAt: { relationshipLevel: 0 }
        },
        {
          id: 'quest_2',
          title: 'Quest 2',
          description: 'Second quest',
          npcId: 'npc_test',
          status: 'locked',
          requirements: [],
          rewards: [],
          unlocksAt: { relationshipLevel: 1 }
        }
      ];

      questSystem.addQuests(quests);

      expect(questSystem.getQuestCount()).toBe(2);
      expect(questSystem.hasQuest('quest_1')).toBe(true);
      expect(questSystem.hasQuest('quest_2')).toBe(true);
    });
  });

  describe('Quest Availability', () => {
    it('should unlock quest when relationship level is met', () => {
      const quest: Quest = {
        id: 'locked_quest',
        title: 'Locked Quest',
        description: 'Requires level 2',
        npcId: 'npc_bjorn',
        status: 'locked',
        requirements: [],
        rewards: [],
        unlocksAt: { relationshipLevel: 2 }
      };

      questSystem.addQuest(quest);

      // Quest should be locked initially
      expect(quest.status).toBe('locked');

      // Set relationship level to 2
      mockRelationship.setLevel('npc_bjorn', 2);

      // Update availability
      questSystem.updateQuestAvailability();

      // Quest should now be available
      const updatedQuest = questSystem.getQuest('locked_quest');
      expect(updatedQuest?.status).toBe('available');
    });

    it('should not unlock quest if relationship level is insufficient', () => {
      const quest: Quest = {
        id: 'locked_quest',
        title: 'Locked Quest',
        description: 'Requires level 2',
        npcId: 'npc_bjorn',
        status: 'locked',
        requirements: [],
        rewards: [],
        unlocksAt: { relationshipLevel: 2 }
      };

      questSystem.addQuest(quest);

      // Set relationship level to 1 (insufficient)
      mockRelationship.setLevel('npc_bjorn', 1);

      // Update availability
      questSystem.updateQuestAvailability();

      // Quest should still be locked
      const updatedQuest = questSystem.getQuest('locked_quest');
      expect(updatedQuest?.status).toBe('locked');
    });
  });

  describe('Starting Quests', () => {
    it('should start an available quest', () => {
      const quest: Quest = {
        id: 'available_quest',
        title: 'Available Quest',
        description: 'Ready to start',
        npcId: 'npc_test',
        status: 'available',
        requirements: [],
        rewards: [],
        unlocksAt: { relationshipLevel: 0 }
      };

      questSystem.addQuest(quest);

      const result = questSystem.startQuest('available_quest');

      expect(result.success).toBe(true);
      expect(questSystem.getQuest('available_quest')?.status).toBe('active');
    });

    it('should not start a locked quest', () => {
      const quest: Quest = {
        id: 'locked_quest',
        title: 'Locked Quest',
        description: 'Not available yet',
        npcId: 'npc_test',
        status: 'locked',
        requirements: [],
        rewards: [],
        unlocksAt: { relationshipLevel: 2 }
      };

      questSystem.addQuest(quest);

      const result = questSystem.startQuest('locked_quest');

      expect(result.success).toBe(false);
      expect(questSystem.getQuest('locked_quest')?.status).toBe('locked');
    });

    it('should not start a completed quest', () => {
      const quest: Quest = {
        id: 'completed_quest',
        title: 'Completed Quest',
        description: 'Already done',
        npcId: 'npc_test',
        status: 'completed',
        requirements: [],
        rewards: [],
        unlocksAt: { relationshipLevel: 0 }
      };

      questSystem.addQuest(quest);

      const result = questSystem.startQuest('completed_quest');

      expect(result.success).toBe(false);
    });
  });

  describe('Quest Requirements', () => {
    it('should check resource requirements', () => {
      const quest: Quest = {
        id: 'resource_quest',
        title: 'Resource Quest',
        description: 'Gather resources',
        npcId: 'npc_test',
        status: 'active',
        requirements: [
          {
            type: 'resource',
            resourceId: 'copper_ore',
            quantity: 5
          }
        ],
        rewards: [],
        unlocksAt: { relationshipLevel: 0 }
      };

      questSystem.addQuest(quest);

      // Without resources
      let canComplete = questSystem.canCompleteQuest('resource_quest');
      expect(canComplete.canComplete).toBe(false);

      // Add resources
      mockInventory.addItem('copper_ore', 5);

      // With resources
      canComplete = questSystem.canCompleteQuest('resource_quest');
      expect(canComplete.canComplete).toBe(true);
    });

    it('should check relationship requirements', () => {
      const quest: Quest = {
        id: 'relationship_quest',
        title: 'Relationship Quest',
        description: 'Build friendship',
        npcId: 'npc_test',
        status: 'active',
        requirements: [
          {
            type: 'relationship',
            npcId: 'npc_bjorn',
            relationshipLevel: 3
          }
        ],
        rewards: [],
        unlocksAt: { relationshipLevel: 0 }
      };

      questSystem.addQuest(quest);

      // Without sufficient relationship
      let canComplete = questSystem.canCompleteQuest('relationship_quest');
      expect(canComplete.canComplete).toBe(false);

      // Set relationship level
      mockRelationship.setLevel('npc_bjorn', 3);

      // With sufficient relationship
      canComplete = questSystem.canCompleteQuest('relationship_quest');
      expect(canComplete.canComplete).toBe(true);
    });
  });

  describe('Completing Quests', () => {
    it('should complete a quest and award rewards', () => {
      const quest: Quest = {
        id: 'simple_quest',
        title: 'Simple Quest',
        description: 'Complete me',
        npcId: 'npc_bjorn',
        status: 'active',
        requirements: [],
        rewards: [
          {
            type: 'resource',
            resourceId: 'gold',
            quantity: 100
          },
          {
            type: 'relationship',
            npcId: 'npc_bjorn',
            relationshipIncrease: 50
          }
        ],
        unlocksAt: { relationshipLevel: 0 }
      };

      questSystem.addQuest(quest);

      const result = questSystem.completeQuest('simple_quest');

      expect(result.success).toBe(true);
      expect(questSystem.getQuest('simple_quest')?.status).toBe('completed');
      expect(mockInventory.getItemCount('gold')).toBe(100);
      expect(mockRelationship.getPoints('npc_bjorn')).toBe(50);
    });

    it('should deduct resources on completion', () => {
      const quest: Quest = {
        id: 'deduct_quest',
        title: 'Deduct Quest',
        description: 'Uses resources',
        npcId: 'npc_test',
        status: 'active',
        requirements: [
          {
            type: 'resource',
            resourceId: 'copper_ore',
            quantity: 3
          }
        ],
        rewards: [
          {
            type: 'resource',
            resourceId: 'tool_copper_pickaxe',
            quantity: 1
          }
        ],
        unlocksAt: { relationshipLevel: 0 }
      };

      questSystem.addQuest(quest);

      // Add resources
      mockInventory.addItem('copper_ore', 5);

      // Complete quest
      const result = questSystem.completeQuest('deduct_quest');

      expect(result.success).toBe(true);
      expect(mockInventory.getItemCount('copper_ore')).toBe(2); // 5 - 3
      expect(mockInventory.getItemCount('tool_copper_pickaxe')).toBe(1);
    });

    it('should award stat increases', () => {
      const quest: Quest = {
        id: 'stat_quest',
        title: 'Stat Quest',
        description: 'Gain stats',
        npcId: 'npc_test',
        status: 'active',
        requirements: [],
        rewards: [
          {
            type: 'stat',
            statType: 'strength',
            statIncrease: 5
          }
        ],
        unlocksAt: { relationshipLevel: 0 }
      };

      questSystem.addQuest(quest);

      const result = questSystem.completeQuest('stat_quest');

      expect(result.success).toBe(true);
      expect(mockStats.getStat('strength')).toBe(25); // 20 + 5
    });

    it('should not complete quest without meeting requirements', () => {
      const quest: Quest = {
        id: 'incomplete_quest',
        title: 'Incomplete Quest',
        description: 'Missing requirements',
        npcId: 'npc_test',
        status: 'active',
        requirements: [
          {
            type: 'resource',
            resourceId: 'copper_ore',
            quantity: 10
          }
        ],
        rewards: [],
        unlocksAt: { relationshipLevel: 0 }
      };

      questSystem.addQuest(quest);

      // Try to complete without resources
      const result = questSystem.completeQuest('incomplete_quest');

      expect(result.success).toBe(false);
      expect(questSystem.getQuest('incomplete_quest')?.status).toBe('active');
    });
  });

  describe('Quest Queries', () => {
    beforeEach(() => {
      const quests: Quest[] = [
        {
          id: 'quest_active',
          title: 'Active Quest',
          description: 'Active',
          npcId: 'npc_1',
          status: 'active',
          requirements: [],
          rewards: [],
          unlocksAt: { relationshipLevel: 0 }
        },
        {
          id: 'quest_completed',
          title: 'Completed Quest',
          description: 'Done',
          npcId: 'npc_1',
          status: 'completed',
          requirements: [],
          rewards: [],
          unlocksAt: { relationshipLevel: 0 }
        },
        {
          id: 'quest_available',
          title: 'Available Quest',
          description: 'Ready',
          npcId: 'npc_2',
          status: 'available',
          requirements: [],
          rewards: [],
          unlocksAt: { relationshipLevel: 0 }
        }
      ];

      questSystem.addQuests(quests);
    });

    it('should get quests by status', () => {
      const active = questSystem.getQuestsByStatus('active');
      const completed = questSystem.getQuestsByStatus('completed');
      const available = questSystem.getQuestsByStatus('available');

      expect(active).toHaveLength(1);
      expect(completed).toHaveLength(1);
      expect(available).toHaveLength(1);
    });

    it('should get quests by NPC', () => {
      const npc1Quests = questSystem.getQuestsByNPC('npc_1');
      const npc2Quests = questSystem.getQuestsByNPC('npc_2');

      expect(npc1Quests).toHaveLength(2);
      expect(npc2Quests).toHaveLength(1);
    });

    it('should get active quests', () => {
      const active = questSystem.getActiveQuests();
      expect(active).toHaveLength(1);
      expect(active[0].id).toBe('quest_active');
    });

    it('should get completed quests', () => {
      const completed = questSystem.getCompletedQuests();
      expect(completed).toHaveLength(1);
      expect(completed[0].id).toBe('quest_completed');
    });

    it('should get available quests', () => {
      const available = questSystem.getAvailableQuests();
      expect(available).toHaveLength(1);
      expect(available[0].id).toBe('quest_available');
    });
  });

  describe('Save/Load', () => {
    it('should export and import quest data', () => {
      const quests: Quest[] = [
        {
          id: 'quest_1',
          title: 'Quest 1',
          description: 'First',
          npcId: 'npc_test',
          status: 'active',
          requirements: [],
          rewards: [],
          unlocksAt: { relationshipLevel: 0 }
        },
        {
          id: 'quest_2',
          title: 'Quest 2',
          description: 'Second',
          npcId: 'npc_test',
          status: 'completed',
          requirements: [],
          rewards: [],
          unlocksAt: { relationshipLevel: 0 }
        }
      ];

      questSystem.addQuests(quests);

      // Export
      const exported = questSystem.exportData();
      expect(exported).toHaveLength(2);

      // Create new system and import
      const newSystem = new QuestSystem();
      newSystem.importData(exported);

      expect(newSystem.getQuestCount()).toBe(2);
      expect(newSystem.getQuest('quest_1')?.status).toBe('active');
      expect(newSystem.getQuest('quest_2')?.status).toBe('completed');
    });
  });
});
