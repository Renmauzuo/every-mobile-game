/**
 * Tutorial Quest Chain Data
 * 
 * Defines the introductory quest sequence that teaches players
 * the core gameplay loop: resource gathering, crafting, relationships
 * 
 * Requirements: 20.1-20.14
 */

import { Quest } from '../../types';
import { TutorialStep } from '../../systems/TutorialSystem';

/**
 * Quest 1: Tool Trouble
 * 
 * First quest that introduces the player to Bjorn (Blacksmith) and
 * teaches the resource gathering + crafting loop.
 * 
 * Steps:
 * 1. Talk to Bjorn (he explains he's out of copper, directs to Mine)
 * 2. Gather 2 Copper Ore from the Mine
 * 3. Craft Copper Pickaxe at Bjorn's forge
 *    (soft-lock safe: if player already has the tool, auto-completes)
 * 
 * The pickaxe isn't a quest reward — it's crafted as part of the quest.
 * Rewards are relationship + stat boosts.
 * 
 * Requirements: 20.2, 20.3, 20.4, 20.5
 */
export const QUEST_TOOL_TROUBLE: Quest = {
  id: 'tutorial_tool_trouble',
  title: 'Tool Trouble',
  description: 'Your inherited tools are rusted and broken. Talk to Bjorn the Blacksmith — maybe he can help.',
  npcId: 'bjorn_blacksmith',
  status: 'available', // Available at game start
  stages: [
    // Stage 0: Talk to Bjorn (he'll direct you to the mine)
    [{ type: 'action', actionId: 'talk_bjorn' }],
    // Stage 1: Gather copper ore from the mine
    [{ type: 'resource', resourceId: 'ore_copper', quantity: 2 }],
    // Stage 2: Craft the pickaxe at Bjorn's forge
    [{ type: 'craft', recipeId: 'tool_copper_pickaxe', outputItemId: 'tool_copper_pickaxe' }],
  ],
  rewards: [
    {
      type: 'relationship',
      npcId: 'bjorn_blacksmith',
      relationshipIncrease: 50,
    },
    {
      type: 'stat',
      statType: 'strength',
      statIncrease: 2,
    },
  ],
  unlocksAt: {
    relationshipLevel: 0, // Available immediately (Stranger level)
  },
};

/**
 * Quest 2: Getting Started
 * 
 * Second quest that unlocks the Garden location and teaches
 * the planting/harvesting mechanic.
 * 
 * Flow:
 * - Bjorn suggests visiting the Garden after crafting basic tools
 * - Player meets Rosemary (Botanist)
 * - Player plants and harvests carrots
 * - Returns to Rosemary to complete quest
 * 
 * Requirements: 20.7, 20.8
 */
export const QUEST_GETTING_STARTED: Quest = {
  id: 'tutorial_getting_started',
  title: 'Getting Started',
  description: 'Rosemary the Botanist has offered to teach you about gardening. Plant and harvest some carrots to get started.',
  npcId: 'rosemary_botanist',
  status: 'locked', // Unlocks after Tool Trouble completes
  stages: [
    // Single stage: gather carrots
    [{ type: 'resource', resourceId: 'carrot', quantity: 3 }],
  ],
  rewards: [
    {
      type: 'resource',
      resourceId: 'carrot_seeds',
      quantity: 5, // Seeds for continued gardening
    },
    {
      type: 'resource',
      resourceId: 'lettuce_seeds',
      quantity: 3, // New seed variety to encourage variety
    },
    {
      type: 'relationship',
      npcId: 'rosemary_botanist',
      relationshipIncrease: 50,
    },
    {
      type: 'stat',
      statType: 'strength',
      statIncrease: 3, // Helps with more plays and plots
    },
  ],
  unlocksAt: {
    relationshipLevel: 0, // Available after previous quest
  },
};

/**
 * Quest 3: Meet Your Neighbors
 * 
 * Third quest that introduces player to additional locations
 * and NPCs, expanding their understanding of the town.
 * 
 * Flow:
 * - Rosemary suggests exploring the town
 * - Player can choose to visit Library OR Fishing Dock
 * - Completing either action satisfies the quest
 * - Unlocks awareness of additional locations
 * 
 * Requirements: 20.12, 20.13, 20.14
 */
export const QUEST_MEET_NEIGHBORS: Quest = {
  id: 'tutorial_meet_neighbors',
  title: 'Meet Your Neighbors',
  description: 'Now that you have basic tools and know how to gather resources, explore the town! Visit the Library or the Fishing Dock to meet more townspeople.',
  npcId: 'rosemary_botanist',
  status: 'locked', // Unlocks after Getting Started completes
  stages: [
    // Single stage: visit either location (OR logic handled by tracker)
    [{ type: 'action', actionId: 'visit_library_or_fishing_dock' }],
  ],
  rewards: [
    {
      // Unlock Town Ruins dig site (archaeology introduction)
      type: 'resource',
      resourceId: 'town_map_fragment',
      quantity: 1,
    },
    {
      // Small coin reward to encourage economy understanding
      type: 'resource',
      resourceId: 'coins',
      quantity: 100,
    },
    {
      type: 'relationship',
      npcId: 'rosemary_botanist',
      relationshipIncrease: 30,
    },
    {
      // Intelligence helps with multiple mini-games
      type: 'stat',
      statType: 'intelligence',
      statIncrease: 3,
    },
  ],
  unlocksAt: {
    relationshipLevel: 0,
  },
};

/**
 * Tutorial Quest Chain
 * 
 * Array of all tutorial quests in sequence order.
 * Used by QuestSystem to initialize tutorial flow.
 */
export const TUTORIAL_QUEST_CHAIN: Quest[] = [
  QUEST_TOOL_TROUBLE,
  QUEST_GETTING_STARTED,
  QUEST_MEET_NEIGHBORS,
];

/**
 * Tutorial Quest Progression Map
 * 
 * Defines which quests unlock after completing prerequisites.
 * Used by QuestSystem to manage quest state transitions.
 */
export const TUTORIAL_QUEST_PROGRESSION: Record<string, string[]> = {
  // After completing Tool Trouble, unlock Getting Started
  'tutorial_tool_trouble': ['tutorial_getting_started'],
  
  // After completing Getting Started, unlock Meet Neighbors
  'tutorial_getting_started': ['tutorial_meet_neighbors'],
  
  // After completing Meet Neighbors, tutorial is complete
  // Additional quests and locations become available
  'tutorial_meet_neighbors': [
    // These would be defined in other quest files
    'archaeology_introduction', // Introduces Archaeologist and Town Ruins
    'library_first_puzzle',     // Optional Library quest
    'fishing_basics',            // Optional Fishing Dock quest
  ],
};

/**
 * Location Unlocks
 * 
 * Maps quest completion to location unlocks.
 * Used by TownHubScene to determine which locations are accessible.
 */
export const TUTORIAL_LOCATION_UNLOCKS: Record<string, string[]> = {
  // Mine is available from game start
  'game_start': ['mine'],
  
  // Garden unlocks after Tool Trouble
  'tutorial_tool_trouble': ['garden'],
  
  // Library and Fishing Dock unlock after Getting Started
  'tutorial_getting_started': ['library', 'fishing_dock'],
  
  // Town Ruins (archaeology) unlocks after Meet Neighbors
  'tutorial_meet_neighbors': ['town_ruins'],
  
  // Forest and Studio unlock after tutorial chain completes
  // (or can be gated behind other criteria)
  'tutorial_complete': ['forest', 'studio'],
};

/**
 * Tutorial Completion Check
 * 
 * Returns true if the player has completed the entire tutorial chain.
 * Used to determine if advanced features should be unlocked.
 * 
 * @param completedQuests - Array of completed quest IDs
 */
export function isTutorialComplete(completedQuests: string[]): boolean {
  return TUTORIAL_QUEST_CHAIN.every(quest => 
    completedQuests.includes(quest.id)
  );
}

/**
 * Get Next Tutorial Quest
 * 
 * Returns the next available tutorial quest based on completed quests.
 * Returns null if tutorial is complete or no quest is available.
 * 
 * @param completedQuests - Array of completed quest IDs
 */
export function getNextTutorialQuest(completedQuests: string[]): Quest | null {
  // Find first quest that isn't completed
  const nextQuest = TUTORIAL_QUEST_CHAIN.find(quest => 
    !completedQuests.includes(quest.id)
  );
  
  return nextQuest || null;
}

/**
 * Get Unlocked Locations
 * 
 * Returns array of location IDs that should be accessible based on
 * completed quests.
 * 
 * @param completedQuests - Array of completed quest IDs
 */
export function getUnlockedLocations(completedQuests: string[]): string[] {
  const unlockedLocations = new Set<string>();
  
  // Always unlocked
  unlockedLocations.add('mine');
  
  // Check each quest completion for location unlocks
  for (const questId of completedQuests) {
    const locations = TUTORIAL_LOCATION_UNLOCKS[questId];
    if (locations) {
      locations.forEach(loc => unlockedLocations.add(loc));
    }
  }
  
  // Check if tutorial is complete for final unlocks
  if (isTutorialComplete(completedQuests)) {
    const finalUnlocks = TUTORIAL_LOCATION_UNLOCKS['tutorial_complete'];
    if (finalUnlocks) {
      finalUnlocks.forEach(loc => unlockedLocations.add(loc));
    }
  }
  
  return Array.from(unlockedLocations);
}


// ============================================================================
// Tutorial Step ↔ Quest Linking (Task 23.2)
// ============================================================================

/**
 * Maps tutorial steps to the quest that should be STARTED when
 * that step begins. This links the narrative tutorial flow to
 * the quest system's tracking.
 *
 * Requirements: 20.1-20.14
 */
export const TUTORIAL_STEP_QUEST_START: Partial<Record<TutorialStep, string>> = {
  // When the player meets Bjorn and is directed to gather copper,
  // the "Tool Trouble" quest starts
  [TutorialStep.MEET_BJORN]: 'tutorial_tool_trouble',

  // When the Garden is unlocked, "Getting Started" quest activates
  [TutorialStep.GARDEN_UNLOCKED]: 'tutorial_getting_started',
};

/**
 * Maps tutorial steps to the quest that should be COMPLETED when
 * that step is finished. Completing a step awards the quest rewards.
 *
 * Requirements: 20.5, 20.6, 20.7, 20.9
 */
export const TUTORIAL_STEP_QUEST_COMPLETE: Partial<Record<TutorialStep, string>> = {
  // When the player crafts their first tool with Bjorn,
  // "Tool Trouble" quest completes and awards rewards
  [TutorialStep.CRAFT_TOOL]: 'tutorial_tool_trouble',
};

/**
 * Maps tutorial completion to the "Meet Your Neighbors" quest.
 * This quest becomes available after the tutorial chain is complete
 * (i.e., after GARDEN_UNLOCKED step finishes) and is completed
 * when the player visits the Library or Fishing Dock.
 */
export const POST_TUTORIAL_QUEST_ACTIVATION = {
  // After tutorial completes (GARDEN_UNLOCKED done), activate Meet Neighbors
  activateOnTutorialComplete: 'tutorial_meet_neighbors',
};

/**
 * Tutorial quest reward summary for reference:
 *
 * Tool Trouble (3-step quest):
 *   Step 1: Talk to Bjorn (action: talk_bjorn)
 *   Step 2: Gather 2 Copper Ore (resource: ore_copper)
 *   Step 3: Craft Copper Pickaxe (craft: tool_copper_pickaxe)
 *   Rewards:
 *     - +50 relationship with Bjorn
 *     - +2 strength stat
 *   Unlocks: Garden location
 *
 * Getting Started (available after Tool Trouble):
 *   - 5x carrot_seeds
 *   - 3x lettuce_seeds
 *   - +50 relationship with Rosemary
 *   - +3 strength stat
 *   - Unlocks: Library, Fishing Dock
 *
 * Meet Your Neighbors (available after Getting Started):
 *   - 1x town_map_fragment
 *   - 100x coins
 *   - +30 relationship with Rosemary
 *   - +3 intelligence stat
 *   - Unlocks: Town Ruins (archaeology)
 */

/**
 * Get the quest ID that should be started for a given tutorial step.
 * Returns null if no quest maps to that step.
 *
 * @param step - The tutorial step being entered
 */
export function getQuestForTutorialStep(step: TutorialStep): string | null {
  return TUTORIAL_STEP_QUEST_START[step] ?? null;
}

/**
 * Get the quest ID that should be completed for a given tutorial step.
 * Returns null if no quest completes at that step.
 *
 * @param step - The tutorial step being completed
 */
export function getQuestToCompleteForStep(step: TutorialStep): string | null {
  return TUTORIAL_STEP_QUEST_COMPLETE[step] ?? null;
}

/**
 * Actions that satisfy the "Meet Your Neighbors" OR requirement.
 * Visiting either location triggers quest completion.
 */
export const MEET_NEIGHBORS_VALID_ACTIONS: string[] = [
  'visit_library',
  'visit_fishing_dock',
];

/**
 * Check if a player action satisfies the Meet Your Neighbors quest requirement.
 *
 * @param actionId - The action performed by the player
 * @returns true if the action satisfies the quest
 */
export function isMeetNeighborsActionValid(actionId: string): boolean {
  return MEET_NEIGHBORS_VALID_ACTIONS.includes(actionId);
}
