import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { QuestSystem, IInventoryProvider, IRelationshipProvider, IStatProvider } from './QuestSystem';
import { Quest, QuestReward, PlayerStats } from '../types';

/**
 * Property 5: Quest Completion Relationship Increase
 * **Validates: Requirements 3.6**
 * 
 * Test that completing any quest increases relationship meter.
 * Verify points increase is always positive.
 */
describe('QuestSystem - Property-Based Tests', () => {
  let questSystem: QuestSystem;
  let relationshipPoints: Map<string, number>;
  let inventoryItems: Map<string, number>;

  // Mock providers that track state
  let mockInventory: IInventoryProvider;
  let mockRelationship: IRelationshipProvider;
  let mockStats: IStatProvider;

  beforeEach(() => {
    questSystem = new QuestSystem();
    relationshipPoints = new Map();
    inventoryItems = new Map();

    mockInventory = {
      getItemCount: (itemId: string) => inventoryItems.get(itemId) || 0,
      removeItem: (itemId: string, quantity: number) => {
        const current = inventoryItems.get(itemId) || 0;
        if (current < quantity) return false;
        inventoryItems.set(itemId, current - quantity);
        return true;
      },
      addItem: (itemId: string, quantity: number) => {
        const current = inventoryItems.get(itemId) || 0;
        inventoryItems.set(itemId, current + quantity);
      },
    };

    mockRelationship = {
      getLevel: (npcId: string) => 0,
      addPoints: (npcId: string, points: number) => {
        const current = relationshipPoints.get(npcId) || 0;
        relationshipPoints.set(npcId, current + points);
        return current + points;
      },
    };

    mockStats = {
      increaseStat: (_stat: keyof PlayerStats, _amount: number) => {},
      getStat: (_stat: keyof PlayerStats) => 20,
    };

    questSystem.setInventoryProvider(mockInventory);
    questSystem.setRelationshipProvider(mockRelationship);
    questSystem.setStatProvider(mockStats);
  });

  describe('Property 5: Quest Completion Relationship Increase', () => {
    /**
     * **Validates: Requirements 3.6**
     * Completing any quest that has a relationship reward increases the NPC's relationship meter.
     * The increase is always positive.
     */

    // Arbitrary for generating positive relationship point rewards
    const positiveRelationshipIncrease = fc.integer({ min: 1, max: 500 });

    // Arbitrary for generating an NPC ID
    const npcIdArb = fc.stringMatching(/^[a-z]{3,10}$/);

    // Arbitrary for generating a quest ID
    const questIdArb = fc.stringMatching(/^quest_[a-z0-9]{3,10}$/);

    it('completing a quest with relationship reward always increases relationship points', () => {
      fc.assert(
        fc.property(
          questIdArb,
          npcIdArb,
          positiveRelationshipIncrease,
          (questId, npcId, relPoints) => {
            // Reset state
            questSystem.clearQuests();
            relationshipPoints.clear();

            // Create a quest with a relationship reward
            const quest: Quest = {
              id: questId,
              title: `Test Quest ${questId}`,
              description: 'A test quest',
              npcId: npcId,
              status: 'active',
              requirements: [], // No requirements for this test
              rewards: [
                {
                  type: 'relationship',
                  relationshipIncrease: relPoints,
                  npcId: npcId,
                },
              ],
              unlocksAt: { relationshipLevel: 0 },
            };

            questSystem.addQuest(quest);

            // Record initial relationship points
            const initialPoints = relationshipPoints.get(npcId) || 0;

            // Complete the quest
            const result = questSystem.completeQuest(questId);
            expect(result.success).toBe(true);

            // Verify relationship points increased
            const finalPoints = relationshipPoints.get(npcId) || 0;
            const increase = finalPoints - initialPoints;

            // The increase must always be positive
            expect(increase).toBeGreaterThan(0);
            // The increase must match the reward amount
            expect(increase).toBe(relPoints);
          }
        )
      );
    });

    it('quest completion always awards positive relationship increase when reward specifies positive value', () => {
      fc.assert(
        fc.property(
          questIdArb,
          npcIdArb,
          fc.integer({ min: 1, max: 1000 }),
          fc.integer({ min: 0, max: 500 }), // initial points
          (questId, npcId, relPoints, initialPts) => {
            // Reset state
            questSystem.clearQuests();
            relationshipPoints.clear();
            relationshipPoints.set(npcId, initialPts);

            const quest: Quest = {
              id: questId,
              title: `Quest ${questId}`,
              description: 'Test quest',
              npcId: npcId,
              status: 'active',
              requirements: [],
              rewards: [
                {
                  type: 'relationship',
                  relationshipIncrease: relPoints,
                  npcId: npcId,
                },
              ],
              unlocksAt: { relationshipLevel: 0 },
            };

            questSystem.addQuest(quest);

            const result = questSystem.completeQuest(questId);
            expect(result.success).toBe(true);

            const finalPoints = relationshipPoints.get(npcId) || 0;
            // Relationship should have increased by exactly relPoints
            expect(finalPoints).toBe(initialPts + relPoints);
            // The delta is always positive
            expect(finalPoints - initialPts).toBeGreaterThan(0);
          }
        )
      );
    });

    it('quest completion awards relationship points to the correct NPC (quest owner)', () => {
      fc.assert(
        fc.property(
          questIdArb,
          npcIdArb,
          fc.integer({ min: 10, max: 200 }),
          (questId, npcId, relPoints) => {
            questSystem.clearQuests();
            relationshipPoints.clear();

            // Quest with relationship reward that defaults to quest NPC
            const quest: Quest = {
              id: questId,
              title: `Quest ${questId}`,
              description: 'Test quest',
              npcId: npcId,
              status: 'active',
              requirements: [],
              rewards: [
                {
                  type: 'relationship',
                  relationshipIncrease: relPoints,
                  // No explicit npcId in reward - falls back to quest.npcId
                },
              ],
              unlocksAt: { relationshipLevel: 0 },
            };

            questSystem.addQuest(quest);
            const result = questSystem.completeQuest(questId);
            expect(result.success).toBe(true);

            // Points should be on the quest's NPC
            const npcPoints = relationshipPoints.get(npcId) || 0;
            expect(npcPoints).toBe(relPoints);
            expect(npcPoints).toBeGreaterThan(0);
          }
        )
      );
    });
  });
});
