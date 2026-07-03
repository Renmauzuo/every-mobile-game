/**
 * Quest Arc Data Definitions
 * 
 * Requirements covered:
 * - 14.1: Optional Quest_Arc content spanning multiple objectives
 * - 14.2: Community_Center restoration Quest_Arc
 * - 14.3: Abandoned_Mine mystery Quest_Arc
 * - 14.4: Town_Festival Quest_Arc
 * - 14.5: Ancient_Tree restoration Quest_Arc
 * - 14.6: Significant rewards on Quest_Arc completion
 */

import { QuestArc } from '../../types';

/**
 * Community Center Restoration Arc
 * Requirement 14.2: Unlocks new areas or Mini_Game variants
 * 
 * Players restore the abandoned community center by gathering resources
 * and building relationships with townsfolk. Completion unlocks an
 * enhanced version of the Town Hub with additional features.
 */
export const COMMUNITY_CENTER_ARC: QuestArc = {
  id: 'community_center',
  title: 'Community Center Restoration',
  description: 'Restore the abandoned community center to bring the town together. Gather materials and earn the trust of the townsfolk to rebuild this beloved gathering place.',
  status: 'available',
  currentStepIndex: 0,
  unlocksAt: {},
  steps: [
    {
      id: 'cc_step_1',
      title: 'Survey the Damage',
      description: 'Visit the community center ruins and assess what materials are needed for repairs.',
      requirements: [
        { type: 'resource', resourceId: 'journals', quantity: 2 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_aldous', relationshipIncrease: 25 }
      ],
      completed: false
    },
    {
      id: 'cc_step_2',
      title: 'Gather Building Materials',
      description: 'Collect the raw materials needed to begin structural repairs.',
      requirements: [
        { type: 'resource', resourceId: 'copper_ore', quantity: 15 },
        { type: 'resource', resourceId: 'iron_ore', quantity: 10 }
      ],
      rewards: [
        { type: 'resource', resourceId: 'silver_ore', quantity: 5 }
      ],
      completed: false
    },
    {
      id: 'cc_step_3',
      title: 'Recruit Volunteers',
      description: 'Build relationships with townsfolk to recruit volunteers for the restoration.',
      requirements: [
        { type: 'relationship', npcId: 'npc_bjorn', relationshipLevel: 2 },
        { type: 'relationship', npcId: 'npc_rosemary', relationshipLevel: 2 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_bjorn', relationshipIncrease: 30 },
        { type: 'relationship', npcId: 'npc_rosemary', relationshipIncrease: 30 }
      ],
      completed: false
    },
    {
      id: 'cc_step_4',
      title: 'Furnish the Interior',
      description: 'Craft furniture and decorations to make the community center welcoming.',
      requirements: [
        { type: 'resource', resourceId: 'charcoal', quantity: 10 },
        { type: 'resource', resourceId: 'basic_pigments', quantity: 8 },
        { type: 'resource', resourceId: 'canvas', quantity: 5 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_celeste', relationshipIncrease: 40 }
      ],
      completed: false
    },
    {
      id: 'cc_step_5',
      title: 'Grand Opening',
      description: 'Host the grand opening celebration to officially open the community center.',
      requirements: [
        { type: 'resource', resourceId: 'carrots', quantity: 10 },
        { type: 'resource', resourceId: 'bass', quantity: 5 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_marina', relationshipIncrease: 25 }
      ],
      completed: false
    }
  ],
  completionRewards: [
    { type: 'stat', statType: 'strength', statIncrease: 10 },
    { type: 'stat', statType: 'charisma', statIncrease: 10 },
    { type: 'resource', resourceId: 'gold_ore', quantity: 20 },
    { type: 'resource', resourceId: 'legendary_tome', quantity: 1 }
  ]
};

/**
 * Abandoned Mine Mystery Arc
 * Requirement 14.3: Unlocks rare Resources
 * 
 * Players explore deeper mine levels by solving mysteries and
 * overcoming challenges. Completion unlocks access to rare ores
 * and gem deposits.
 */
export const ABANDONED_MINE_ARC: QuestArc = {
  id: 'abandoned_mine',
  title: 'Secrets of the Deep Mine',
  description: 'Strange sounds echo from the abandoned lower levels of the mine. Investigate the mystery and unlock forgotten ore deposits that lie deep beneath the earth.',
  status: 'locked',
  currentStepIndex: 0,
  unlocksAt: {
    relationshipLevel: 3,
    npcId: 'npc_bjorn'
  },
  steps: [
    {
      id: 'am_step_1',
      title: 'The Old Maps',
      description: 'Find old mining maps in the library that show the abandoned sections.',
      requirements: [
        { type: 'resource', resourceId: 'ancient_texts', quantity: 3 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_aldous', relationshipIncrease: 20 }
      ],
      completed: false
    },
    {
      id: 'am_step_2',
      title: 'Reinforce the Tunnels',
      description: 'Craft support beams to make the abandoned tunnels safe for exploration.',
      requirements: [
        { type: 'resource', resourceId: 'iron_ore', quantity: 20 },
        { type: 'resource', resourceId: 'coal', quantity: 15 }
      ],
      rewards: [
        { type: 'resource', resourceId: 'silver_ore', quantity: 8 }
      ],
      completed: false
    },
    {
      id: 'am_step_3',
      title: 'The Collapsed Chamber',
      description: 'Clear the collapse blocking access to the deepest levels.',
      requirements: [
        { type: 'resource', resourceId: 'silver_ore', quantity: 10 },
        { type: 'resource', resourceId: 'sapphire', quantity: 3 }
      ],
      rewards: [
        { type: 'stat', statType: 'strength', statIncrease: 5 }
      ],
      completed: false
    },
    {
      id: 'am_step_4',
      title: 'The Hidden Vein',
      description: 'Discover and document the legendary ore vein rumored to exist in the deepest shaft.',
      requirements: [
        { type: 'resource', resourceId: 'gold_ore', quantity: 5 },
        { type: 'relationship', npcId: 'npc_bjorn', relationshipLevel: 4 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_bjorn', relationshipIncrease: 50 }
      ],
      completed: false
    }
  ],
  completionRewards: [
    { type: 'stat', statType: 'strength', statIncrease: 15 },
    { type: 'stat', statType: 'luck', statIncrease: 10 },
    { type: 'resource', resourceId: 'ruby', quantity: 5 },
    { type: 'resource', resourceId: 'emerald', quantity: 5 },
    { type: 'resource', resourceId: 'gold_ore', quantity: 30 }
  ]
};

/**
 * Town Festival Arc
 * Requirement 14.4: Provides Relationship_Meter boosts for all NPCs
 * 
 * Players organize a town festival by coordinating contributions
 * from all NPCs. Completion provides relationship boosts with everyone.
 */
export const TOWN_FESTIVAL_ARC: QuestArc = {
  id: 'town_festival',
  title: 'The Grand Town Festival',
  description: 'Organize the annual town festival! Coordinate with all townsfolk to create a celebration that brings everyone together and strengthens community bonds.',
  status: 'locked',
  currentStepIndex: 0,
  unlocksAt: {
    relationshipLevel: 2,
    npcId: 'npc_marina'
  },
  steps: [
    {
      id: 'tf_step_1',
      title: 'Festival Planning',
      description: 'Gather ideas and plan the festival activities with the town leaders.',
      requirements: [
        { type: 'resource', resourceId: 'journals', quantity: 3 },
        { type: 'resource', resourceId: 'novels', quantity: 2 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_aldous', relationshipIncrease: 15 }
      ],
      completed: false
    },
    {
      id: 'tf_step_2',
      title: 'Prepare the Feast',
      description: 'Gather ingredients for the festival feast.',
      requirements: [
        { type: 'resource', resourceId: 'carrots', quantity: 15 },
        { type: 'resource', resourceId: 'bass', quantity: 10 },
        { type: 'resource', resourceId: 'mushrooms', quantity: 8 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_rosemary', relationshipIncrease: 20 },
        { type: 'relationship', npcId: 'npc_marina', relationshipIncrease: 20 }
      ],
      completed: false
    },
    {
      id: 'tf_step_3',
      title: 'Decorations and Entertainment',
      description: 'Create decorations and plan entertainment for the festival.',
      requirements: [
        { type: 'resource', resourceId: 'basic_pigments', quantity: 12 },
        { type: 'resource', resourceId: 'canvas', quantity: 6 },
        { type: 'resource', resourceId: 'charcoal', quantity: 8 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_celeste', relationshipIncrease: 25 }
      ],
      completed: false
    },
    {
      id: 'tf_step_4',
      title: 'The Festival Day',
      description: 'Host the grand festival and celebrate with all townsfolk!',
      requirements: [
        { type: 'relationship', npcId: 'npc_bjorn', relationshipLevel: 2 },
        { type: 'relationship', npcId: 'npc_finn', relationshipLevel: 2 }
      ],
      rewards: [
        { type: 'resource', resourceId: 'inspiration_tokens', quantity: 5 }
      ],
      completed: false
    }
  ],
  completionRewards: [
    { type: 'relationship', npcId: 'npc_bjorn', relationshipIncrease: 50 },
    { type: 'relationship', npcId: 'npc_rosemary', relationshipIncrease: 50 },
    { type: 'relationship', npcId: 'npc_aldous', relationshipIncrease: 50 },
    { type: 'relationship', npcId: 'npc_marina', relationshipIncrease: 50 },
    { type: 'relationship', npcId: 'npc_finn', relationshipIncrease: 50 },
    { type: 'relationship', npcId: 'npc_celeste', relationshipIncrease: 50 },
    { type: 'stat', statType: 'charisma', statIncrease: 10 }
  ]
};

/**
 * Ancient Tree Restoration Arc
 * Requirement 14.5: Provides permanent Player_Stats boosts or special abilities
 * 
 * Players restore the ancient tree at the heart of the forest by
 * gathering rare ingredients and performing nature rituals. Completion
 * provides permanent stat boosts.
 */
export const ANCIENT_TREE_ARC: QuestArc = {
  id: 'ancient_tree',
  title: 'The Ancient Tree Awakens',
  description: 'The ancient tree at the forest\'s heart is dying. Gather rare materials and learn forgotten rituals to restore its power, and it will bestow permanent blessings upon you.',
  status: 'locked',
  currentStepIndex: 0,
  unlocksAt: {
    relationshipLevel: 3,
    npcId: 'npc_finn'
  },
  steps: [
    {
      id: 'at_step_1',
      title: 'Signs of Decay',
      description: 'Investigate the ancient tree and identify what is causing its decline.',
      requirements: [
        { type: 'resource', resourceId: 'rare_mushrooms', quantity: 5 },
        { type: 'resource', resourceId: 'medicinal_herbs', quantity: 5 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_finn', relationshipIncrease: 25 }
      ],
      completed: false
    },
    {
      id: 'at_step_2',
      title: 'The Forest Remedy',
      description: 'Brew a healing remedy using rare forest ingredients.',
      requirements: [
        { type: 'resource', resourceId: 'rare_berries', quantity: 8 },
        { type: 'resource', resourceId: 'special_herbs', quantity: 5 },
        { type: 'resource', resourceId: 'truffles', quantity: 3 }
      ],
      rewards: [
        { type: 'stat', statType: 'intelligence', statIncrease: 5 }
      ],
      completed: false
    },
    {
      id: 'at_step_3',
      title: 'The Restoration Ritual',
      description: 'Gather magical components for the restoration ritual.',
      requirements: [
        { type: 'resource', resourceId: 'sapphire', quantity: 2 },
        { type: 'resource', resourceId: 'rare_flowers', quantity: 10 },
        { type: 'resource', resourceId: 'ancient_texts', quantity: 2 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_rosemary', relationshipIncrease: 30 }
      ],
      completed: false
    },
    {
      id: 'at_step_4',
      title: 'Awakening',
      description: 'Perform the final ritual to awaken the ancient tree\'s power.',
      requirements: [
        { type: 'resource', resourceId: 'legendary_mushrooms', quantity: 1 },
        { type: 'resource', resourceId: 'ancient_herbs', quantity: 1 },
        { type: 'relationship', npcId: 'npc_finn', relationshipLevel: 5 }
      ],
      rewards: [
        { type: 'relationship', npcId: 'npc_finn', relationshipIncrease: 50 }
      ],
      completed: false
    }
  ],
  completionRewards: [
    { type: 'stat', statType: 'strength', statIncrease: 10 },
    { type: 'stat', statType: 'intelligence', statIncrease: 10 },
    { type: 'stat', statType: 'speed', statIncrease: 10 },
    { type: 'stat', statType: 'luck', statIncrease: 10 },
    { type: 'stat', statType: 'charisma', statIncrease: 5 }
  ]
};

/**
 * All quest arcs in the game
 */
export const ALL_QUEST_ARCS: QuestArc[] = [
  COMMUNITY_CENTER_ARC,
  ABANDONED_MINE_ARC,
  TOWN_FESTIVAL_ARC,
  ANCIENT_TREE_ARC
];
