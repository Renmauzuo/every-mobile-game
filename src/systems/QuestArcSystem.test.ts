/**
 * Quest Arc System Tests
 * 
 * Tests the Quest Arc functionality added to QuestSystem
 * Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { QuestSystem } from './QuestSystem';
import { QuestArc } from '../types';
import {
  COMMUNITY_CENTER_ARC,
  ABANDONED_MINE_ARC,
  TOWN_FESTIVAL_ARC,
  ANCIENT_TREE_ARC,
  ALL_QUEST_ARCS
} from '../data/quests/questArcs';

// Mock providers (same as QuestSystem tests)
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
    if (current < quantity) return false;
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

describe('QuestArcSystem', () => {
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

  describe('Quest Arc Registration', () => {
    it('should register a quest arc', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);

      expect(questSystem.hasQuestArc('community_center')).toBe(true);
      expect(questSystem.getQuestArcCount()).toBe(1);
    });

    it('should register multiple quest arcs', () => {
      questSystem.addQuestArcs(ALL_QUEST_ARCS);

      expect(questSystem.getQuestArcCount()).toBe(4);
      expect(questSystem.hasQuestArc('community_center')).toBe(true);
      expect(questSystem.hasQuestArc('abandoned_mine')).toBe(true);
      expect(questSystem.hasQuestArc('town_festival')).toBe(true);
      expect(questSystem.hasQuestArc('ancient_tree')).toBe(true);
    });

    it('should get a quest arc by ID', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);
      const arc = questSystem.getQuestArc('community_center');

      expect(arc).toBeDefined();
      expect(arc!.title).toBe('Community Center Restoration');
      expect(arc!.steps.length).toBe(5);
    });

    it('should return undefined for unknown arc ID', () => {
      const arc = questSystem.getQuestArc('community_center');
      expect(arc).toBeUndefined();
    });
  });

  describe('Quest Arc Availability (Req 14.1)', () => {
    it('should unlock arc when relationship requirement is met', () => {
      questSystem.addQuestArc(ABANDONED_MINE_ARC);

      // Initially locked
      expect(questSystem.getQuestArc('abandoned_mine')!.status).toBe('locked');

      // Set relationship to required level
      mockRelationship.setLevel('npc_bjorn', 3);
      questSystem.updateQuestArcAvailability();

      expect(questSystem.getQuestArc('abandoned_mine')!.status).toBe('available');
    });

    it('should not unlock arc when relationship is insufficient', () => {
      questSystem.addQuestArc(ABANDONED_MINE_ARC);

      mockRelationship.setLevel('npc_bjorn', 2);
      questSystem.updateQuestArcAvailability();

      expect(questSystem.getQuestArc('abandoned_mine')!.status).toBe('locked');
    });

    it('should unlock arc when prerequisite quest is completed', () => {
      const arcWithPrereq: QuestArc = {
        id: 'community_center',
        title: 'Test Arc',
        description: 'Test',
        status: 'locked',
        currentStepIndex: 0,
        unlocksAt: { questCompleted: 'prereq_quest' },
        steps: [],
        completionRewards: []
      };

      questSystem.addQuestArc(arcWithPrereq);
      questSystem.addQuest({
        id: 'prereq_quest',
        title: 'Prereq',
        description: 'Prereq quest',
        npcId: 'npc_test',
        status: 'completed',
        requirements: [],
        rewards: [],
        unlocksAt: { relationshipLevel: 0 }
      });

      questSystem.updateQuestArcAvailability();
      expect(questSystem.getQuestArc('community_center')!.status).toBe('available');
    });

    it('should not unlock arc when prerequisite quest is not completed', () => {
      const arcWithPrereq: QuestArc = {
        id: 'community_center',
        title: 'Test Arc',
        description: 'Test',
        status: 'locked',
        currentStepIndex: 0,
        unlocksAt: { questCompleted: 'prereq_quest' },
        steps: [],
        completionRewards: []
      };

      questSystem.addQuestArc(arcWithPrereq);
      questSystem.addQuest({
        id: 'prereq_quest',
        title: 'Prereq',
        description: 'Prereq quest',
        npcId: 'npc_test',
        status: 'active',
        requirements: [],
        rewards: [],
        unlocksAt: { relationshipLevel: 0 }
      });

      questSystem.updateQuestArcAvailability();
      expect(questSystem.getQuestArc('community_center')!.status).toBe('locked');
    });

    it('Community Center arc should be available by default (Req 14.2)', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);
      expect(questSystem.getQuestArc('community_center')!.status).toBe('available');
    });
  });

  describe('Starting Quest Arcs', () => {
    it('should start an available quest arc', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);

      const result = questSystem.startQuestArc('community_center');

      expect(result.success).toBe(true);
      expect(questSystem.getQuestArc('community_center')!.status).toBe('in_progress');
      expect(questSystem.getQuestArc('community_center')!.currentStepIndex).toBe(0);
    });

    it('should not start a locked quest arc', () => {
      questSystem.addQuestArc(ABANDONED_MINE_ARC);

      const result = questSystem.startQuestArc('abandoned_mine');

      expect(result.success).toBe(false);
      expect(questSystem.getQuestArc('abandoned_mine')!.status).toBe('locked');
    });

    it('should not start an already in-progress arc', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);
      questSystem.startQuestArc('community_center');

      const result = questSystem.startQuestArc('community_center');
      expect(result.success).toBe(false);
    });

    it('should return failure for non-existent arc', () => {
      const result = questSystem.startQuestArc('ancient_tree');
      expect(result.success).toBe(false);
    });
  });

  describe('Arc Step Progression', () => {
    it('should get the current step of an in-progress arc', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);
      questSystem.startQuestArc('community_center');

      const step = questSystem.getCurrentArcStep('community_center');

      expect(step).not.toBeNull();
      expect(step!.id).toBe('cc_step_1');
      expect(step!.title).toBe('Survey the Damage');
    });

    it('should return null for non-started arc', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);

      const step = questSystem.getCurrentArcStep('community_center');
      expect(step).toBeNull();
    });

    it('should check if current step can be completed', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);
      questSystem.startQuestArc('community_center');

      // Without resources
      let check = questSystem.canCompleteArcStep('community_center');
      expect(check.canComplete).toBe(false);

      // Add required resources for step 1
      mockInventory.addItem('journals', 2);

      check = questSystem.canCompleteArcStep('community_center');
      expect(check.canComplete).toBe(true);
    });

    it('should complete a step and advance to the next', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);
      questSystem.startQuestArc('community_center');

      // Add resources for step 1
      mockInventory.addItem('journals', 2);

      const result = questSystem.completeArcStep('community_center');

      expect(result.success).toBe(true);
      expect(questSystem.getQuestArc('community_center')!.currentStepIndex).toBe(1);

      // Step rewards should be awarded
      expect(mockRelationship.getPoints('npc_aldous')).toBe(25);

      // Resources should be deducted
      expect(mockInventory.getItemCount('journals')).toBe(0);
    });

    it('should deduct resources when completing a step', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);
      questSystem.startQuestArc('community_center');

      // Advance to step 2 by completing step 1
      mockInventory.addItem('journals', 2);
      questSystem.completeArcStep('community_center');

      // Add resources for step 2 (with extra)
      mockInventory.addItem('copper_ore', 20);
      mockInventory.addItem('iron_ore', 15);

      questSystem.completeArcStep('community_center');

      expect(mockInventory.getItemCount('copper_ore')).toBe(5); // 20 - 15
      expect(mockInventory.getItemCount('iron_ore')).toBe(5);   // 15 - 10
    });

    it('should not complete step without meeting requirements', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);
      questSystem.startQuestArc('community_center');

      // No resources added
      const result = questSystem.completeArcStep('community_center');

      expect(result.success).toBe(false);
      expect(questSystem.getQuestArc('community_center')!.currentStepIndex).toBe(0);
    });

    it('should handle relationship requirements in arc steps', () => {
      questSystem.addQuestArc(COMMUNITY_CENTER_ARC);
      questSystem.startQuestArc('community_center');

      // Complete steps 1 and 2 first
      mockInventory.addItem('journals', 2);
      questSystem.completeArcStep('community_center');
      mockInventory.addItem('copper_ore', 15);
      mockInventory.addItem('iron_ore', 10);
      questSystem.completeArcStep('community_center');

      // Step 3 requires relationship levels
      let check = questSystem.canCompleteArcStep('community_center');
      expect(check.canComplete).toBe(false);

      mockRelationship.setLevel('npc_bjorn', 2);
      mockRelationship.setLevel('npc_rosemary', 2);

      check = questSystem.canCompleteArcStep('community_center');
      expect(check.canComplete).toBe(true);
    });
  });

  describe('Arc Completion (Req 14.6)', () => {
    it('should complete arc and award significant rewards when final step is done', () => {
      // Use a simple arc for testing full completion
      const simpleArc: QuestArc = {
        id: 'community_center',
        title: 'Simple Test Arc',
        description: 'A simple arc for testing',
        status: 'available',
        currentStepIndex: 0,
        unlocksAt: {},
        steps: [
          {
            id: 'step_1',
            title: 'Step 1',
            description: 'First step',
            requirements: [{ type: 'resource', resourceId: 'ore', quantity: 5 }],
            rewards: [{ type: 'resource', resourceId: 'gold', quantity: 10 }],
            completed: false
          },
          {
            id: 'step_2',
            title: 'Step 2',
            description: 'Final step',
            requirements: [{ type: 'resource', resourceId: 'gems', quantity: 3 }],
            rewards: [{ type: 'resource', resourceId: 'gold', quantity: 20 }],
            completed: false
          }
        ],
        completionRewards: [
          { type: 'stat', statType: 'strength', statIncrease: 15 },
          { type: 'stat', statType: 'luck', statIncrease: 10 },
          { type: 'resource', resourceId: 'legendary_item', quantity: 1 }
        ]
      };

      questSystem.addQuestArc(simpleArc);
      questSystem.startQuestArc('community_center');

      // Complete step 1
      mockInventory.addItem('ore', 5);
      questSystem.completeArcStep('community_center');

      // Complete step 2 (final)
      mockInventory.addItem('gems', 3);
      const result = questSystem.completeArcStep('community_center');

      expect(result.success).toBe(true);
      expect(questSystem.getQuestArc('community_center')!.status).toBe('completed');

      // Step rewards awarded
      expect(mockInventory.getItemCount('gold')).toBe(30); // 10 + 20

      // Completion rewards awarded (significant rewards - Req 14.6)
      expect(mockStats.getStat('strength')).toBe(35);  // 20 + 15
      expect(mockStats.getStat('luck')).toBe(30);      // 20 + 10
      expect(mockInventory.getItemCount('legendary_item')).toBe(1);
    });

    it('should mark arc as completed after final step', () => {
      const oneStepArc: QuestArc = {
        id: 'community_center',
        title: 'One Step Arc',
        description: 'Arc with one step',
        status: 'available',
        currentStepIndex: 0,
        unlocksAt: {},
        steps: [
          {
            id: 'only_step',
            title: 'Only Step',
            description: 'The only step',
            requirements: [],
            rewards: [],
            completed: false
          }
        ],
        completionRewards: [
          { type: 'stat', statType: 'luck', statIncrease: 5 }
        ]
      };

      questSystem.addQuestArc(oneStepArc);
      questSystem.startQuestArc('community_center');
      questSystem.completeArcStep('community_center');

      expect(questSystem.getQuestArc('community_center')!.status).toBe('completed');
    });
  });

  describe('Arc Progress Tracking', () => {
    it('should track arc progress accurately', () => {
      const arc: QuestArc = {
        id: 'community_center',
        title: 'Progress Test',
        description: 'Testing progress',
        status: 'available',
        currentStepIndex: 0,
        unlocksAt: {},
        steps: [
          { id: 's1', title: 'S1', description: '', requirements: [], rewards: [], completed: false },
          { id: 's2', title: 'S2', description: '', requirements: [], rewards: [], completed: false },
          { id: 's3', title: 'S3', description: '', requirements: [], rewards: [], completed: false },
          { id: 's4', title: 'S4', description: '', requirements: [], rewards: [], completed: false }
        ],
        completionRewards: []
      };

      questSystem.addQuestArc(arc);
      questSystem.startQuestArc('community_center');

      let progress = questSystem.getArcProgress('community_center');
      expect(progress!.completedSteps).toBe(0);
      expect(progress!.totalSteps).toBe(4);
      expect(progress!.percentComplete).toBe(0);
      expect(progress!.currentStep!.id).toBe('s1');

      // Complete first step
      questSystem.completeArcStep('community_center');
      progress = questSystem.getArcProgress('community_center');
      expect(progress!.completedSteps).toBe(1);
      expect(progress!.percentComplete).toBe(25);
      expect(progress!.currentStep!.id).toBe('s2');

      // Complete second step
      questSystem.completeArcStep('community_center');
      progress = questSystem.getArcProgress('community_center');
      expect(progress!.completedSteps).toBe(2);
      expect(progress!.percentComplete).toBe(50);
    });

    it('should return null for non-existent arc progress', () => {
      const progress = questSystem.getArcProgress('community_center');
      expect(progress).toBeNull();
    });
  });

  describe('Arc Queries', () => {
    beforeEach(() => {
      questSystem.addQuestArcs(ALL_QUEST_ARCS);
    });

    it('should get all arcs', () => {
      const arcs = questSystem.getAllQuestArcs();
      expect(arcs.length).toBe(4);
    });

    it('should filter arcs by status', () => {
      const available = questSystem.getQuestArcsByStatus('available');
      const locked = questSystem.getQuestArcsByStatus('locked');

      // Community Center starts available, others are locked
      expect(available.length).toBe(1);
      expect(available[0]!.id).toBe('community_center');
      expect(locked.length).toBe(3);
    });

    it('should get in-progress arcs after starting one', () => {
      questSystem.startQuestArc('community_center');
      const inProgress = questSystem.getQuestArcsByStatus('in_progress');
      expect(inProgress.length).toBe(1);
      expect(inProgress[0]!.id).toBe('community_center');
    });
  });

  describe('Arc Save/Load', () => {
    it('should export and import arc data preserving state', () => {
      questSystem.addQuestArcs(ALL_QUEST_ARCS);
      questSystem.startQuestArc('community_center');

      // Complete first step
      mockInventory.addItem('journals', 2);
      questSystem.completeArcStep('community_center');

      // Export
      const exported = questSystem.exportArcData();
      expect(exported.length).toBe(4);

      // Create new system and import
      const newSystem = new QuestSystem();
      newSystem.setInventoryProvider(mockInventory);
      newSystem.setRelationshipProvider(mockRelationship);
      newSystem.setStatProvider(mockStats);
      newSystem.importArcData(exported);

      expect(newSystem.getQuestArcCount()).toBe(4);

      const arc = newSystem.getQuestArc('community_center');
      expect(arc!.status).toBe('in_progress');
      expect(arc!.currentStepIndex).toBe(1);
      expect(arc!.steps[0]!.completed).toBe(true);
      expect(arc!.steps[1]!.completed).toBe(false);
    });

    it('should clear quest arcs', () => {
      questSystem.addQuestArcs(ALL_QUEST_ARCS);
      expect(questSystem.getQuestArcCount()).toBe(4);

      questSystem.clearQuestArcs();
      expect(questSystem.getQuestArcCount()).toBe(0);
    });
  });

  describe('Quest Arc Data Validation (Req 14.2-14.5)', () => {
    it('Community Center arc has correct structure (Req 14.2)', () => {
      expect(COMMUNITY_CENTER_ARC.id).toBe('community_center');
      expect(COMMUNITY_CENTER_ARC.steps.length).toBeGreaterThan(0);
      expect(COMMUNITY_CENTER_ARC.completionRewards.length).toBeGreaterThan(0);
      expect(COMMUNITY_CENTER_ARC.status).toBe('available');
    });

    it('Abandoned Mine arc has correct structure (Req 14.3)', () => {
      expect(ABANDONED_MINE_ARC.id).toBe('abandoned_mine');
      expect(ABANDONED_MINE_ARC.steps.length).toBeGreaterThan(0);
      expect(ABANDONED_MINE_ARC.completionRewards.length).toBeGreaterThan(0);
      // Should unlock rare resources
      const hasRareResources = ABANDONED_MINE_ARC.completionRewards.some(
        r => r.type === 'resource' && (r.resourceId === 'ruby' || r.resourceId === 'emerald')
      );
      expect(hasRareResources).toBe(true);
    });

    it('Town Festival arc provides relationship boosts for all NPCs (Req 14.4)', () => {
      expect(TOWN_FESTIVAL_ARC.id).toBe('town_festival');
      expect(TOWN_FESTIVAL_ARC.steps.length).toBeGreaterThan(0);
      // Completion rewards should include relationship boosts for multiple NPCs
      const relationshipRewards = TOWN_FESTIVAL_ARC.completionRewards.filter(
        r => r.type === 'relationship'
      );
      expect(relationshipRewards.length).toBeGreaterThanOrEqual(6);
    });

    it('Ancient Tree arc provides permanent stat boosts (Req 14.5)', () => {
      expect(ANCIENT_TREE_ARC.id).toBe('ancient_tree');
      expect(ANCIENT_TREE_ARC.steps.length).toBeGreaterThan(0);
      // Completion rewards should include stat boosts
      const statRewards = ANCIENT_TREE_ARC.completionRewards.filter(
        r => r.type === 'stat'
      );
      expect(statRewards.length).toBeGreaterThanOrEqual(4);
      // Total stat increase should be significant
      const totalStatIncrease = statRewards.reduce(
        (sum, r) => sum + (r.statIncrease || 0), 0
      );
      expect(totalStatIncrease).toBeGreaterThanOrEqual(30);
    });

    it('All arcs have multiple steps (multi-objective)', () => {
      for (const arc of ALL_QUEST_ARCS) {
        expect(arc.steps.length).toBeGreaterThanOrEqual(3);
      }
    });

    it('All arcs have significant completion rewards (Req 14.6)', () => {
      for (const arc of ALL_QUEST_ARCS) {
        expect(arc.completionRewards.length).toBeGreaterThanOrEqual(2);
      }
    });
  });
});
