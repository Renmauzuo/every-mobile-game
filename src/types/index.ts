/**
 * Core type definitions for Cozy Town Life Sim
 * This file contains all TypeScript interfaces and types used throughout the game
 * 
 * Requirements covered:
 * - 12.1: Player Stats (strength, intelligence, speed, luck, charisma)
 * - 2.2: Garden breeding system with SeedAttributes
 * - 3.3, 3.4: Relationship levels for Mentor and Romance NPCs
 * - 26.1: Dialogue system interfaces (Node, Condition, Effect, Choice)
 */

// ============================================================================
// Player Stats (Requirement 12.1)
// ============================================================================

/**
 * Five core player stats that affect mini-game performance
 * Each stat ranges from 0-100
 */
export interface PlayerStats {
  strength: number;    // Physical: moves, time, resource yields
  intelligence: number; // Mental: puzzles, detection, deduction
  speed: number;       // Timing, precision, reaction-based challenges
  luck: number;        // Rare drops, lucky events, random bonuses
  charisma: number;    // Social: NPC relationships, gift effectiveness
}

export const DEFAULT_STATS: PlayerStats = {
  strength: 10,
  intelligence: 10,
  speed: 10,
  luck: 10,
  charisma: 10,
};

// ============================================================================
// Garden Breeding System (Requirement 2.2)
// ============================================================================

/**
 * Attributes for seeds used in the selective breeding system
 * Seeds can be store-bought (consistent attributes) or harvested (variable attributes)
 */
export interface SeedAttributes {
  variety: string;           // e.g., "Tomato", "Carrot"
  yieldMultiplier: number;   // 0.8 to 1.5 (store = 1.0)
  growthTime: number;        // 8 to 12 seconds (store = 10s)
  visualVariant: number;     // 0-7 (cosmetic only)
  rgbTint: { r: number; g: number; b: number }; // 0-255 each
  generation: number;        // Breeding depth tracker
  parentIds?: [string, string]; // UUID references for bred seeds
}

/**
 * Seed item with attributes for planting in garden
 */
export interface Seed {
  id: string;
  name: string;
  baseResourceId: string; // The resource this plant produces
  attributes: SeedAttributes;
}

// ============================================================================
// Relationship System (Requirements 3.3, 3.4)
// ============================================================================

/**
 * Relationship level for Mentor NPCs
 * Levels: 0 (Stranger), 1, 2 (Friend), 3, 4 (Close Friend), 5, 6 (Respected Elder - cap)
 */
export interface MentorRelationshipLevel {
  level: number;              // 0-6
  pointsRequired: number;     // Points needed to reach this level
  totalPointsFromStart: number; // Cumulative points from level 0
}

/**
 * Relationship level for Romance NPCs
 * Levels: 0 (Stranger), 1-3, 4 (Friend), 5 (Close Friend), 6-8 (Romantic Interest), 9+ (Partner)
 */
export interface RomanceRelationshipLevel {
  level: number;              // 0-10+
  pointsRequired: number;     // Points needed to reach this level
  totalPointsFromStart: number; // Cumulative points from level 0
}

/**
 * Defines relationship progression for Mentor NPCs (cap at level 6)
 */
export const MENTOR_LEVELS: MentorRelationshipLevel[] = [
  { level: 0, pointsRequired: 0, totalPointsFromStart: 0 },      // Stranger
  { level: 1, pointsRequired: 100, totalPointsFromStart: 100 },
  { level: 2, pointsRequired: 150, totalPointsFromStart: 250 },  // Friend
  { level: 3, pointsRequired: 200, totalPointsFromStart: 450 },
  { level: 4, pointsRequired: 250, totalPointsFromStart: 700 },  // Close Friend
  { level: 5, pointsRequired: 300, totalPointsFromStart: 1000 },
  { level: 6, pointsRequired: 350, totalPointsFromStart: 1350 }, // Respected Elder (cap)
];

/**
 * Defines relationship progression for Romance NPCs (can reach level 9+)
 */
export const ROMANCE_LEVELS: RomanceRelationshipLevel[] = [
  { level: 0, pointsRequired: 0, totalPointsFromStart: 0 },      // Stranger
  { level: 1, pointsRequired: 100, totalPointsFromStart: 100 },
  { level: 2, pointsRequired: 150, totalPointsFromStart: 250 },
  { level: 3, pointsRequired: 200, totalPointsFromStart: 450 },
  { level: 4, pointsRequired: 250, totalPointsFromStart: 700 },  // Friend
  { level: 5, pointsRequired: 300, totalPointsFromStart: 1000 }, // Close Friend
  { level: 6, pointsRequired: 400, totalPointsFromStart: 1400 }, // Romantic Interest
  { level: 7, pointsRequired: 400, totalPointsFromStart: 1800 }, // Romantic Interest
  { level: 8, pointsRequired: 400, totalPointsFromStart: 2200 }, // Romantic Interest
  { level: 9, pointsRequired: 500, totalPointsFromStart: 2700 }, // Partner
  { level: 10, pointsRequired: 500, totalPointsFromStart: 3200 }, // Partner+
];

// ============================================================================
// Dialogue System (Requirement 26.1)
// ============================================================================

/**
 * Represents a complete dialogue file for an NPC
 */
export interface DialogueFile {
  npcId: string;
  dialogueNodes: Record<string, DialogueNode>;
  defaultNodeId: string;
}

/**
 * A single dialogue node with conditions, text, choices, and effects
 */
export interface DialogueNode {
  id: string;
  conditions?: DialogueCondition[];
  text: string;                    // Dialogue text with {{variable}} support
  characterPortrait?: string;      // Portrait sprite key
  choices?: DialogueChoice[];
  nextNodeId?: string;            // Auto-advance if no choices
  effects?: DialogueEffect[];
  priority?: number;              // For node selection ordering
}

/**
 * Condition that must be met for a dialogue node or choice to be available
 * Supports checking: relationship, quest flags, inventory, stats, time, other NPCs
 */
export interface DialogueCondition {
  type: 'relationship' | 'quest_flag' | 'inventory' | 'stat' | 'time' | 'other_npc';
  operator: '==' | '!=' | '>=' | '<=' | '>' | '<' | 'has' | 'not_has';
  target: string;                 // What to check (NPC ID, flag name, item ID, stat name)
  value: any;                     // Expected value
}

/**
 * Player choice in a dialogue node
 */
export interface DialogueChoice {
  text: string;
  conditions?: DialogueCondition[];
  nextNodeId: string | null;      // null = end conversation
  effects?: DialogueEffect[];
}

/**
 * Effect triggered when a dialogue node or choice is executed
 * Supports: set flags, modify relationships, give/take items, start quests, unlock features
 */
export interface DialogueEffect {
  type: 'set_flag' | 'modify_relationship' | 'give_item' | 'take_item' | 'start_quest' | 'unlock_feature';
  target: string;                 // Flag name, NPC ID, item ID, quest ID, feature ID
  value: any;                     // Value to set, amount to modify, quantity
}

// ============================================================================
// NPC System
// ============================================================================

export type NPCType = 'mentor' | 'romance' | 'curator';

export type GenderPresentation = 'male' | 'female' | 'nonbinary';

export type GenderPreference = 'men' | 'women' | 'everyone';

export interface NPC {
  id: string;
  name: string;
  type: NPCType;
  gender: GenderPresentation;
  age: string;
  personality: string;
  location: string;
  relationshipLevel: number; // Current level (0-6 for Mentor, 0-10+ for Romance)
  relationshipPoints: number; // Current points toward next level
  isRomanceable: boolean;
  maxRelationshipCap: number; // 6 for Mentor, 10+ for Romance
  giftPreferences: {
    loved: string[];      // Item IDs
    liked: string[];      // Item IDs
    neutral: string[];    // Item IDs (default for unlisted)
    disliked: string[];   // Item IDs
  };
  questsAvailable: string[]; // Quest IDs
  craftingSpecialization?: string; // For Mentor NPCs
  portraitKey: string; // Asset key for portrait image
  dialogueKey: string; // Key for dialogue data
}

// ============================================================================
// Resource Drop and Reward Tier System
// ============================================================================

/**
 * Rarity types for resources
 */
export type ResourceRarity = 'common' | 'uncommon' | 'rare' | 'very_rare';

/**
 * Resource drop configuration for reward tiers
 */
export interface ResourceDrop {
  type: ResourceRarity;
  count: { min: number; max: number };
  chance: number; // 0.0 to 1.0 probability
}

/**
 * Performance-based reward tier that determines resource drops
 */
export interface RewardTier {
  name: string;
  threshold: { min: number; max: number }; // Percentage (0-100)
  resources: ResourceDrop[];
  guaranteedCommon: number; // Minimum common resources (accessibility floor)
}

// ============================================================================
// Relationship System
// ============================================================================

export type RelationshipTier = 'Stranger' | 'Acquaintance' | 'Friend' | 'Close Friend' | 'Best Friend' | 'Respected Elder' | 'Crush' | 'Dating' | 'Partner';

export interface RelationshipMilestone {
  level: number;
  tier: RelationshipTier;
  threshold: number;
  unlocksDialogue: string[];
  unlocksQuests: string[];
  unlocksHeartEvent?: string; // For Romance NPCs
}

// ============================================================================
// Inventory System
// ============================================================================

export type ResourceCategory = 'ore' | 'plant' | 'book' | 'fish' | 'forage' | 'art' | 'artifact' | 'tool' | 'consumable' | 'gift';

export interface InventoryItem {
  id: string;
  name: string;
  category: ResourceCategory;
  description: string;
  quantity: number;
  iconKey: string; // Asset key for icon
  rarity: ResourceRarity;
}

export interface Inventory {
  items: Map<string, InventoryItem>;
}

// ============================================================================
// Quest System
// ============================================================================

export type QuestStatus = 'locked' | 'available' | 'active' | 'completed';

export interface QuestRequirement {
  type: 'resource' | 'action' | 'relationship' | 'collection' | 'craft';
  resourceId?: string;
  quantity?: number;
  actionId?: string;
  npcId?: string;
  relationshipLevel?: number;
  collectionId?: string;
  /** For 'craft' type: the recipe ID that must be crafted (or item already owned) */
  recipeId?: string;
  /** For 'craft' type: the output item ID to check if already owned (soft-lock prevention) */
  outputItemId?: string;
}

/**
 * A quest stage: an array of requirements that must ALL be completed
 * before the next stage unlocks. Stages are processed sequentially.
 *
 * Example: [[talk_bjorn], [get_2_copper], [craft_pickaxe]]
 *   - Stage 0: Talk to Bjorn (single step)
 *   - Stage 1: Get 2 copper ore (single step, unlocks after stage 0)
 *   - Stage 2: Craft pickaxe (single step, unlocks after stage 1)
 *
 * Future multi-objective stage: [[get_5_iron, get_3_coal]]
 *   - Both requirements must be met to advance
 */
export type QuestStage = QuestRequirement[];

export interface QuestReward {
  type: 'resource' | 'tool' | 'stat' | 'relationship';
  resourceId?: string;
  quantity?: number;
  toolId?: string;
  statType?: keyof PlayerStats;
  statIncrease?: number;
  npcId?: string;
  relationshipIncrease?: number;
}

/**
 * Quest offered by an NPC
 */
export interface Quest {
  id: string;
  title: string;
  description: string;
  npcId: string;
  status: QuestStatus;
  /**
   * Staged requirements: an array of stages processed sequentially.
   * Each stage is an array of requirements that must ALL be met before
   * the next stage becomes active. Only the current stage is tracked/displayed.
   *
   * For simple quests with no sequential gating, use a single stage:
   *   stages: [[req1, req2]]  — both tracked simultaneously
   *
   * For sequential quests:
   *   stages: [[talk_npc], [get_items], [craft_tool]]
   */
  stages: QuestStage[];
  rewards: QuestReward[];
  unlocksAt: {
    relationshipLevel: number;
  };
}

// ============================================================================
// Quest Arc System (Requirements 14.1-14.6)
// ============================================================================

export type QuestArcId = 'community_center' | 'abandoned_mine' | 'town_festival' | 'ancient_tree';

export type QuestArcStatus = 'locked' | 'available' | 'in_progress' | 'completed';

/**
 * A single step within a Quest Arc
 * Each step has its own requirements and optional intermediate rewards
 */
export interface QuestArcStep {
  id: string;
  title: string;
  description: string;
  requirements: QuestRequirement[];
  rewards: QuestReward[];  // Intermediate rewards for completing this step
  completed: boolean;
}

/**
 * A long-term quest arc spanning multiple objectives
 * Requirements 14.1-14.6: Optional multi-objective quest sequences
 */
export interface QuestArc {
  id: QuestArcId;
  title: string;
  description: string;
  steps: QuestArcStep[];
  completionRewards: QuestReward[];  // Significant rewards on full arc completion
  status: QuestArcStatus;
  currentStepIndex: number;
  unlocksAt: {
    relationshipLevel?: number;
    npcId?: string;
    questCompleted?: string;  // Prerequisite quest ID
  };
}

// ============================================================================
// Crafting System
// ============================================================================

/**
 * Recipe for crafting items via Mentor NPCs
 */
export interface CraftingRecipe {
  id: string;
  name: string;
  description: string;
  mentorNPCId: string;
  ingredients: {
    resourceId: string;
    quantity: number;
  }[];
  output: {
    resourceId: string;
    quantity: number;
  };
  unlocksAt: {
    relationshipLevel: number;
  };
}

/**
 * Tool item that provides permanent performance upgrades
 */
export interface Tool {
  id: string;
  name: string;
  description: string;
  tier: number; // 1=Copper, 2=Iron, 3=Silver, 4=Gold
  location: string; // Which mini-game location this tool is for
  statBonus: {
    stat: keyof PlayerStats;
    amount: number;
  };
  specialEffect?: string; // Description of special bonus (e.g., "10% rare ore boost")
}

/**
 * Consumable item that provides temporary stat boosts
 */
export interface Consumable {
  id: string;
  name: string;
  description: string;
  statBonus: {
    stat: keyof PlayerStats;
    amount: number;
  };
  duration: number; // Number of mini-game sessions
}

// ============================================================================
// Archaeology System
// ============================================================================

export interface Artifact {
  id: string;
  name: string;
  description: string;
  collectionId: string;
  digSiteId: string;
  rarity: ResourceRarity;
  iconKey: string;
  discovered: boolean;
}

export interface DigSiteCollection {
  id: string;
  name: string;
  digSiteId: string;
  artifacts: Artifact[];
  completionBonus: {
    statType: keyof PlayerStats;
    statIncrease: number;
  };
  isComplete: boolean;
}

// ============================================================================
// Audio System
// ============================================================================

/**
 * Audio settings stored in SaveData for persistence
 */
export interface AudioSettings {
  masterVolume: number;  // 0.0 to 1.0
  musicVolume: number;   // 0.0 to 1.0
  sfxVolume: number;     // 0.0 to 1.0
  isMuted: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterVolume: 1.0,
  musicVolume: 0.7,
  sfxVolume: 1.0,
  isMuted: false,
};

/**
 * Scene music keys for background music per scene
 */
export type SceneMusicKey =
  | 'music_main_menu'
  | 'music_town_hub'
  | 'music_mine'
  | 'music_garden'
  | 'music_library'
  | 'music_fishing_dock'
  | 'music_forest'
  | 'music_studio'
  | 'music_dig_site'
  | 'music_museum'
  | 'music_player_home'
  | 'music_dialogue';

/**
 * Sound effect keys for interaction feedback
 */
export type SoundEffectKey =
  | 'sfx_button_click'
  | 'sfx_button_hover'
  | 'sfx_resource_collect'
  | 'sfx_match_3'
  | 'sfx_match_4'
  | 'sfx_match_5'
  | 'sfx_combo'
  | 'sfx_tile_swap'
  | 'sfx_tile_land'
  | 'sfx_plant_seed'
  | 'sfx_harvest'
  | 'sfx_word_valid'
  | 'sfx_word_invalid'
  | 'sfx_fish_bite'
  | 'sfx_fish_catch'
  | 'sfx_fish_escape'
  | 'sfx_reel_tick'
  | 'sfx_card_flip'
  | 'sfx_card_match'
  | 'sfx_card_mismatch'
  | 'sfx_pattern_place'
  | 'sfx_pattern_correct'
  | 'sfx_dig_brush'
  | 'sfx_artifact_found'
  | 'sfx_quest_complete'
  | 'sfx_quest_start'
  | 'sfx_craft_success'
  | 'sfx_gift_give'
  | 'sfx_relationship_up'
  | 'sfx_level_up'
  | 'sfx_save'
  | 'sfx_error'
  | 'sfx_open_menu'
  | 'sfx_close_menu'
  | 'sfx_reward_reveal'
  | 'sfx_coin_collect';

/**
 * Union type for all audio keys
 */
export type AudioKey = SceneMusicKey | SoundEffectKey;

// ============================================================================
// Save Data
// ============================================================================

export interface SaveData {
  version: string;
  timestamp: number;
  playerName: string;
  genderPreference: GenderPreference;
  playTime: number; // in seconds
  stats: PlayerStats;
  // Accessibility settings (Requirement: Accessibility best practices)
  colorblindMode: 'off' | 'deuteranopia' | 'protanopia' | 'tritanopia';
  // Audio settings (Requirement: Polish and player experience)
  audioSettings: AudioSettings;
  inventory: {
    items: [string, InventoryItem][]; // Serialized Map
  };
  npcs: NPC[];
  quests: Quest[];
  artifacts: Artifact[];
  collections: DigSiteCollection[];
  seeds: Seed[];
  equippedTools: Record<string, string>; // location -> tool ID
  activeConsumables: {
    consumableId: string;
    sessionsRemaining: number;
  }[];
  gameFlags: Record<string, boolean>;
  giftFatigue: Record<string, Record<string, number>>; // npcId -> itemId -> count today
  tutorialCompleted: boolean;
  lastDailyReset: number; // Timestamp of last daily reset
  // Relationship system data (Requirements 6.1-6.10)
  relationshipPoints: [string, number][]; // Serialized Map<npcId, points>
  romanceMilestones: [string, any[]][]; // Serialized Map<npcId, milestones>
  partnerId: string | null; // Current Partner NPC ID if chosen
  dailyGiftCounts: [string, [string, number][]][]; // Serialized Map<npcId, Map<itemId, count>>
  // Location unlock tracking (Requirements 19.2, 20.14)
  unlockedLocations: string[]; // Array of unlocked location IDs (e.g., 'mine', 'garden', 'library')
  // Diminishing returns tracking data (Requirements 8.1-8.6)
  diminishingReturns: {
    playCountsByLocation: [string, number][]; // Serialized Map<locationId, playCount>
    lastResetTimestamp: number;
  };
  // Garden state for idle farming (persistent across sessions)
  gardenState?: {
    plots: {
      row: number;
      col: number;
      isEmpty: boolean;
      seedAttributes?: SeedAttributes;
      growthStage: string;
      plantedTimestamp: number;
      maturityTimestamp: number;
    }[];
    coins: number;
    activeSeedId: string;
  };
}

// ============================================================================
// Game Configuration
// ============================================================================

export interface GameConfig {
  version: string;
  targetFPS: number;
  autoSaveInterval: number; // in seconds
  maxSaveSlots: number;
}

// ============================================================================
// Scene Data Transfer
// ============================================================================

export interface SceneData {
  [key: string]: any;
}

// ============================================================================
// Mini-Game Performance
// ============================================================================

export interface MiniGamePerformance {
  baseScore: number;
  statBonuses: Partial<PlayerStats>;
  toolBonuses: number[];
  consumableBonuses: number[];
  finalScore: number;
  normalizedScore: number; // 0.0 to 1.0
  rewardTier: string;
  rewardsEarned: {
    resourceId: string;
    quantity: number;
  }[];
}

