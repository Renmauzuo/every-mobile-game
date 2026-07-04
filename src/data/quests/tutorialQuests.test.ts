/**
 * Tutorial Quest Chain Tests
 * 
 * Unit tests validating the tutorial quest data structure and
 * helper functions for quest progression and location unlocking.
 */

import { describe, it, expect } from 'vitest';
import {
  QUEST_TOOL_TROUBLE,
  QUEST_GETTING_STARTED,
  QUEST_MEET_NEIGHBORS,
  TUTORIAL_QUEST_CHAIN,
  TUTORIAL_QUEST_PROGRESSION,
  TUTORIAL_LOCATION_UNLOCKS,
  TUTORIAL_STEP_QUEST_START,
  TUTORIAL_STEP_QUEST_COMPLETE,
  POST_TUTORIAL_QUEST_ACTIVATION,
  MEET_NEIGHBORS_VALID_ACTIONS,
  isTutorialComplete,
  getNextTutorialQuest,
  getUnlockedLocations,
  getQuestForTutorialStep,
  getQuestToCompleteForStep,
  isMeetNeighborsActionValid,
} from './tutorialQuests';
import { TutorialStep } from '../../systems/TutorialSystem';

describe('Tutorial Quest Data', () => {
  describe('Quest Structure', () => {
    it('should have valid Tool Trouble quest', () => {
      expect(QUEST_TOOL_TROUBLE.id).toBe('tutorial_tool_trouble');
      expect(QUEST_TOOL_TROUBLE.title).toBe('Tool Trouble');
      expect(QUEST_TOOL_TROUBLE.npcId).toBe('bjorn_blacksmith');
      expect(QUEST_TOOL_TROUBLE.status).toBe('available');
      
      // Check requirements
      expect(QUEST_TOOL_TROUBLE.requirements).toHaveLength(1);
      expect(QUEST_TOOL_TROUBLE.requirements[0].type).toBe('resource');
      expect(QUEST_TOOL_TROUBLE.requirements[0].resourceId).toBe('copper_ore');
      expect(QUEST_TOOL_TROUBLE.requirements[0].quantity).toBe(2);
      
      // Check rewards
      expect(QUEST_TOOL_TROUBLE.rewards.length).toBeGreaterThan(0);
      const toolReward = QUEST_TOOL_TROUBLE.rewards.find(r => r.type === 'tool');
      expect(toolReward).toBeDefined();
      expect(toolReward?.toolId).toBe('copper_pickaxe');
    });

    it('should have valid Getting Started quest', () => {
      expect(QUEST_GETTING_STARTED.id).toBe('tutorial_getting_started');
      expect(QUEST_GETTING_STARTED.title).toBe('Getting Started');
      expect(QUEST_GETTING_STARTED.npcId).toBe('rosemary_botanist');
      expect(QUEST_GETTING_STARTED.status).toBe('locked');
      
      // Check requirements
      expect(QUEST_GETTING_STARTED.requirements).toHaveLength(1);
      expect(QUEST_GETTING_STARTED.requirements[0].resourceId).toBe('carrot');
      expect(QUEST_GETTING_STARTED.requirements[0].quantity).toBe(3);
    });

    it('should have valid Meet Your Neighbors quest', () => {
      expect(QUEST_MEET_NEIGHBORS.id).toBe('tutorial_meet_neighbors');
      expect(QUEST_MEET_NEIGHBORS.title).toBe('Meet Your Neighbors');
      expect(QUEST_MEET_NEIGHBORS.npcId).toBe('rosemary_botanist');
      expect(QUEST_MEET_NEIGHBORS.status).toBe('locked');
      
      // Check requirements - single OR action requirement
      expect(QUEST_MEET_NEIGHBORS.requirements).toHaveLength(1);
      expect(QUEST_MEET_NEIGHBORS.requirements[0].type).toBe('action');
      expect(QUEST_MEET_NEIGHBORS.requirements[0].actionId).toBe('visit_library_or_fishing_dock');
    });
  });

  describe('Tutorial Quest Chain', () => {
    it('should contain all three tutorial quests in order', () => {
      expect(TUTORIAL_QUEST_CHAIN).toHaveLength(3);
      expect(TUTORIAL_QUEST_CHAIN[0].id).toBe('tutorial_tool_trouble');
      expect(TUTORIAL_QUEST_CHAIN[1].id).toBe('tutorial_getting_started');
      expect(TUTORIAL_QUEST_CHAIN[2].id).toBe('tutorial_meet_neighbors');
    });
  });

  describe('Quest Progression', () => {
    it('should define progression from Tool Trouble to Getting Started', () => {
      const nextQuests = TUTORIAL_QUEST_PROGRESSION['tutorial_tool_trouble'];
      expect(nextQuests).toContain('tutorial_getting_started');
    });

    it('should define progression from Getting Started to Meet Neighbors', () => {
      const nextQuests = TUTORIAL_QUEST_PROGRESSION['tutorial_getting_started'];
      expect(nextQuests).toContain('tutorial_meet_neighbors');
    });

    it('should define post-tutorial quests after Meet Neighbors', () => {
      const nextQuests = TUTORIAL_QUEST_PROGRESSION['tutorial_meet_neighbors'];
      expect(nextQuests.length).toBeGreaterThan(0);
      expect(nextQuests).toContain('archaeology_introduction');
    });
  });

  describe('Location Unlocks', () => {
    it('should unlock Mine at game start', () => {
      const startLocations = TUTORIAL_LOCATION_UNLOCKS['game_start'];
      expect(startLocations).toContain('mine');
    });

    it('should unlock Garden after Tool Trouble', () => {
      const locations = TUTORIAL_LOCATION_UNLOCKS['tutorial_tool_trouble'];
      expect(locations).toContain('garden');
    });

    it('should unlock Library and Fishing Dock after Getting Started', () => {
      const locations = TUTORIAL_LOCATION_UNLOCKS['tutorial_getting_started'];
      expect(locations).toContain('library');
      expect(locations).toContain('fishing_dock');
    });

    it('should unlock Town Ruins after Meet Neighbors', () => {
      const locations = TUTORIAL_LOCATION_UNLOCKS['tutorial_meet_neighbors'];
      expect(locations).toContain('town_ruins');
    });
  });

  describe('isTutorialComplete', () => {
    it('should return false when no quests completed', () => {
      expect(isTutorialComplete([])).toBe(false);
    });

    it('should return false when only some quests completed', () => {
      expect(isTutorialComplete(['tutorial_tool_trouble'])).toBe(false);
      expect(isTutorialComplete([
        'tutorial_tool_trouble',
        'tutorial_getting_started',
      ])).toBe(false);
    });

    it('should return true when all tutorial quests completed', () => {
      expect(isTutorialComplete([
        'tutorial_tool_trouble',
        'tutorial_getting_started',
        'tutorial_meet_neighbors',
      ])).toBe(true);
    });

    it('should return true even if other quests are also completed', () => {
      expect(isTutorialComplete([
        'tutorial_tool_trouble',
        'tutorial_getting_started',
        'tutorial_meet_neighbors',
        'some_other_quest',
      ])).toBe(true);
    });
  });

  describe('getNextTutorialQuest', () => {
    it('should return Tool Trouble when no quests completed', () => {
      const next = getNextTutorialQuest([]);
      expect(next?.id).toBe('tutorial_tool_trouble');
    });

    it('should return Getting Started after Tool Trouble', () => {
      const next = getNextTutorialQuest(['tutorial_tool_trouble']);
      expect(next?.id).toBe('tutorial_getting_started');
    });

    it('should return Meet Neighbors after Getting Started', () => {
      const next = getNextTutorialQuest([
        'tutorial_tool_trouble',
        'tutorial_getting_started',
      ]);
      expect(next?.id).toBe('tutorial_meet_neighbors');
    });

    it('should return null when tutorial is complete', () => {
      const next = getNextTutorialQuest([
        'tutorial_tool_trouble',
        'tutorial_getting_started',
        'tutorial_meet_neighbors',
      ]);
      expect(next).toBeNull();
    });
  });

  describe('getUnlockedLocations', () => {
    it('should always include Mine', () => {
      const locations = getUnlockedLocations([]);
      expect(locations).toContain('mine');
    });

    it('should include Garden after Tool Trouble', () => {
      const locations = getUnlockedLocations(['tutorial_tool_trouble']);
      expect(locations).toContain('mine');
      expect(locations).toContain('garden');
    });

    it('should include Library and Fishing Dock after Getting Started', () => {
      const locations = getUnlockedLocations([
        'tutorial_tool_trouble',
        'tutorial_getting_started',
      ]);
      expect(locations).toContain('mine');
      expect(locations).toContain('garden');
      expect(locations).toContain('library');
      expect(locations).toContain('fishing_dock');
    });

    it('should include Town Ruins after Meet Neighbors', () => {
      const locations = getUnlockedLocations([
        'tutorial_tool_trouble',
        'tutorial_getting_started',
        'tutorial_meet_neighbors',
      ]);
      expect(locations).toContain('mine');
      expect(locations).toContain('garden');
      expect(locations).toContain('library');
      expect(locations).toContain('fishing_dock');
      expect(locations).toContain('town_ruins');
    });

    it('should include Forest and Studio after tutorial complete', () => {
      const locations = getUnlockedLocations([
        'tutorial_tool_trouble',
        'tutorial_getting_started',
        'tutorial_meet_neighbors',
      ]);
      expect(locations).toContain('forest');
      expect(locations).toContain('studio');
    });

    it('should not include duplicate locations', () => {
      const locations = getUnlockedLocations([
        'tutorial_tool_trouble',
        'tutorial_getting_started',
      ]);
      const uniqueLocations = new Set(locations);
      expect(locations.length).toBe(uniqueLocations.size);
    });
  });

  describe('Quest Rewards Validation', () => {
    it('should provide relationship rewards for each quest', () => {
      TUTORIAL_QUEST_CHAIN.forEach(quest => {
        const relationshipReward = quest.rewards.find(r => r.type === 'relationship');
        expect(relationshipReward).toBeDefined();
        expect(relationshipReward?.relationshipIncrease).toBeGreaterThan(0);
      });
    });

    it('should provide stat rewards for each quest', () => {
      TUTORIAL_QUEST_CHAIN.forEach(quest => {
        const statReward = quest.rewards.find(r => r.type === 'stat');
        expect(statReward).toBeDefined();
        expect(statReward?.statIncrease).toBeGreaterThan(0);
      });
    });

    it('should provide Tool Trouble with tool reward', () => {
      const toolReward = QUEST_TOOL_TROUBLE.rewards.find(r => r.type === 'tool');
      expect(toolReward).toBeDefined();
      expect(toolReward?.toolId).toBeDefined();
    });

    it('should provide Getting Started with seed rewards', () => {
      const resourceRewards = QUEST_GETTING_STARTED.rewards.filter(
        r => r.type === 'resource'
      );
      expect(resourceRewards.length).toBeGreaterThan(0);
      
      // Should include carrot seeds and another seed variety
      const seedRewards = resourceRewards.filter(
        r => r.resourceId?.includes('seeds')
      );
      expect(seedRewards.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Quest Requirements Validation', () => {
    it('should have reasonable resource requirements', () => {
      // Tool Trouble: 2 copper ore (achievable in 1-2 mine plays)
      expect(QUEST_TOOL_TROUBLE.requirements[0].quantity).toBeLessThanOrEqual(3);
      
      // Getting Started: 3 carrots (achievable in 1 garden session)
      expect(QUEST_GETTING_STARTED.requirements[0].quantity).toBeLessThanOrEqual(5);
    });

    it('should have proper requirement types', () => {
      TUTORIAL_QUEST_CHAIN.forEach(quest => {
        quest.requirements.forEach(req => {
          expect(['resource', 'action', 'relationship', 'collection']).toContain(req.type);
        });
      });
    });
  });

  describe('Tutorial Step ↔ Quest Linking', () => {
    it('should map MEET_BJORN step to Tool Trouble quest start', () => {
      expect(TUTORIAL_STEP_QUEST_START[TutorialStep.MEET_BJORN]).toBe('tutorial_tool_trouble');
    });

    it('should map GARDEN_UNLOCKED step to Getting Started quest start', () => {
      expect(TUTORIAL_STEP_QUEST_START[TutorialStep.GARDEN_UNLOCKED]).toBe('tutorial_getting_started');
    });

    it('should map CRAFT_TOOL step to Tool Trouble quest completion', () => {
      expect(TUTORIAL_STEP_QUEST_COMPLETE[TutorialStep.CRAFT_TOOL]).toBe('tutorial_tool_trouble');
    });

    it('should activate Meet Neighbors after tutorial completes', () => {
      expect(POST_TUTORIAL_QUEST_ACTIVATION.activateOnTutorialComplete).toBe('tutorial_meet_neighbors');
    });

    it('getQuestForTutorialStep returns quest for mapped steps', () => {
      expect(getQuestForTutorialStep(TutorialStep.MEET_BJORN)).toBe('tutorial_tool_trouble');
      expect(getQuestForTutorialStep(TutorialStep.GARDEN_UNLOCKED)).toBe('tutorial_getting_started');
    });

    it('getQuestForTutorialStep returns null for unmapped steps', () => {
      expect(getQuestForTutorialStep(TutorialStep.ARRIVAL)).toBeNull();
      expect(getQuestForTutorialStep(TutorialStep.BROKEN_TOOLS)).toBeNull();
      expect(getQuestForTutorialStep(TutorialStep.FIRST_MINE)).toBeNull();
      expect(getQuestForTutorialStep(TutorialStep.COMPLETE)).toBeNull();
    });

    it('getQuestToCompleteForStep returns quest for CRAFT_TOOL', () => {
      expect(getQuestToCompleteForStep(TutorialStep.CRAFT_TOOL)).toBe('tutorial_tool_trouble');
    });

    it('getQuestToCompleteForStep returns null for other steps', () => {
      expect(getQuestToCompleteForStep(TutorialStep.ARRIVAL)).toBeNull();
      expect(getQuestToCompleteForStep(TutorialStep.MEET_BJORN)).toBeNull();
      expect(getQuestToCompleteForStep(TutorialStep.GARDEN_UNLOCKED)).toBeNull();
    });
  });

  describe('Meet Neighbors OR Requirement', () => {
    it('should define valid actions for Meet Neighbors quest', () => {
      expect(MEET_NEIGHBORS_VALID_ACTIONS).toContain('visit_library');
      expect(MEET_NEIGHBORS_VALID_ACTIONS).toContain('visit_fishing_dock');
      expect(MEET_NEIGHBORS_VALID_ACTIONS).toHaveLength(2);
    });

    it('isMeetNeighborsActionValid returns true for library visit', () => {
      expect(isMeetNeighborsActionValid('visit_library')).toBe(true);
    });

    it('isMeetNeighborsActionValid returns true for fishing dock visit', () => {
      expect(isMeetNeighborsActionValid('visit_fishing_dock')).toBe(true);
    });

    it('isMeetNeighborsActionValid returns false for other actions', () => {
      expect(isMeetNeighborsActionValid('visit_forest')).toBe(false);
      expect(isMeetNeighborsActionValid('visit_mine')).toBe(false);
      expect(isMeetNeighborsActionValid('')).toBe(false);
    });
  });
});
