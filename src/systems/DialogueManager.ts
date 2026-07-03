/**
 * DialogueManager - Manages NPC dialogue with condition evaluation
 * 
 * Requirements covered:
 * - 26.1: Load and manage dialogue data from JSON files
 * - 26.2: Parse JSON into DialogueFile objects
 * - 26.3: Cache loaded dialogue files
 * - 26.4: Evaluate dialogue conditions
 * - 26.5: Support multiple condition types and operators
 * 
 * Task 9.2: Implement dialogue condition evaluation
 * - checkConditions(conditions) method
 * - Support condition types: relationship, quest_flag, inventory, stat, time, other_npc
 * - Support operators: ==, !=, >=, <=, >, <, has, not_has
 * - Query game state systems
 * - Return true if all conditions met, false otherwise
 */

import { DialogueFile, DialogueNode, DialogueCondition, PlayerStats } from '../types';
import { StatSystem } from './StatSystem';
import { InventoryManager } from '../managers/InventoryManager';

/**
 * Interface for systems that provide relationship data
 */
export interface RelationshipProvider {
  getRelationshipLevel(npcId: string): number;
}

/**
 * Interface for systems that provide quest flag data
 */
export interface QuestProvider {
  getQuestFlag(flagName: string): boolean | number | string;
}

/**
 * DialogueManager handles loading, caching, and condition evaluation for NPC dialogues
 */
export class DialogueManager {
  private dialogueFiles: Map<string, DialogueFile> = new Map();
  private currentFile: DialogueFile | null = null;
  private currentNode: DialogueNode | null = null;
  
  // Game state dependencies
  private statSystem: StatSystem;
  private inventoryManager: InventoryManager;
  private relationshipProvider: RelationshipProvider | null = null;
  private questProvider: QuestProvider | null = null;

  /**
   * Initialize DialogueManager with required game systems
   * 
   * @param statSystem - StatSystem for stat condition checks
   * @param inventoryManager - InventoryManager for inventory condition checks
   */
  constructor(
    statSystem: StatSystem,
    inventoryManager: InventoryManager
  ) {
    this.statSystem = statSystem;
    this.inventoryManager = inventoryManager;
  }

  /**
   * Set the relationship provider (optional, but needed for relationship conditions)
   * 
   * @param provider - Object implementing RelationshipProvider interface
   */
  setRelationshipProvider(provider: RelationshipProvider): void {
    this.relationshipProvider = provider;
  }

  /**
   * Set the quest provider (optional, but needed for quest_flag conditions)
   * 
   * @param provider - Object implementing QuestProvider interface
   */
  setQuestProvider(provider: QuestProvider): void {
    this.questProvider = provider;
  }

  /**
   * Load dialogue data from JSON file
   * Requirement 26.1: Load dialogue data
   * Requirement 26.2: Parse JSON into DialogueFile
   * Requirement 26.3: Cache loaded dialogue files
   * 
   * @param npcId - NPC identifier for dialogue file
   */
  async loadDialogue(npcId: string): Promise<void> {
    // Return cached dialogue if already loaded
    if (this.dialogueFiles.has(npcId)) {
      this.currentFile = this.dialogueFiles.get(npcId)!;
      if (__DEV__) console.log(`[DialogueManager] Using cached dialogue for NPC: ${npcId}`);
      return;
    }

    // Load from file
    try {
      const response = await fetch(`dialogues/npcs/${npcId}.json`);
      if (!response.ok) {
        throw new Error(`Failed to load dialogue for ${npcId}: ${response.statusText}`);
      }
      
      const file: DialogueFile = await response.json();
      
      // Validate dialogue file structure
      if (!file.npcId || !file.dialogueNodes || !file.defaultNodeId) {
        throw new Error(`Invalid dialogue file structure for ${npcId}`);
      }
      
      // Cache and set as current
      this.dialogueFiles.set(npcId, file);
      this.currentFile = file;
      
      if (__DEV__) console.log(`[DialogueManager] Loaded dialogue for NPC: ${npcId}`);
    } catch (error) {
      console.error(`[DialogueManager] Error loading dialogue for ${npcId}:`, error);
      throw error;
    }
  }

  /**
   * Check if all conditions in an array are met
   * Requirement 26.4: Evaluate dialogue conditions
   * Requirement 26.5: Support multiple condition types and operators
   * 
   * Task 9.2: Core implementation
   * - Evaluates each condition in the array
   * - Returns true only if ALL conditions are met (AND logic)
   * - Returns true for empty or undefined condition arrays
   * 
   * @param conditions - Array of conditions to check (optional)
   * @returns true if all conditions met, false otherwise
   */
  checkConditions(conditions?: DialogueCondition[]): boolean {
    // No conditions means always available
    if (!conditions || conditions.length === 0) {
      return true;
    }

    // All conditions must be met (AND logic)
    return conditions.every(condition => this.checkCondition(condition));
  }

  /**
   * Check a single dialogue condition
   * Task 9.2: Support all condition types and operators
   * 
   * Supported condition types:
   * - relationship: Check NPC relationship level
   * - quest_flag: Check quest flag state
   * - inventory: Check inventory item count
   * - stat: Check player stat value
   * - time: Check in-game time (stub for now)
   * - other_npc: Check other NPC's relationship level
   * 
   * Supported operators:
   * - ==, !=, >=, <=, >, <: Numeric/equality comparisons
   * - has: Check if value exists or count > 0
   * - not_has: Check if value doesn't exist or count == 0
   * 
   * @param condition - Single condition to evaluate
   * @returns true if condition is met, false otherwise
   */
  private checkCondition(condition: DialogueCondition): boolean {
    try {
      // Get the actual value from game state
      const actualValue = this.getConditionValue(condition.type, condition.target);

      // Apply operator
      switch (condition.operator) {
        case '==':
          return actualValue === condition.value;
        
        case '!=':
          return actualValue !== condition.value;
        
        case '>=':
          return actualValue >= condition.value;
        
        case '<=':
          return actualValue <= condition.value;
        
        case '>':
          return actualValue > condition.value;
        
        case '<':
          return actualValue < condition.value;
        
        case 'has':
          // For has operator, check if value exists and is truthy/positive
          if (condition.type === 'inventory') {
            return this.inventoryManager.hasItem(condition.target, condition.value || 1);
          }
          // For other types, check if value is truthy
          return Boolean(actualValue);
        
        case 'not_has':
          // For not_has operator, check if value doesn't exist or is falsy/zero
          if (condition.type === 'inventory') {
            return !this.inventoryManager.hasItem(condition.target, condition.value || 1);
          }
          // For other types, check if value is falsy
          return !Boolean(actualValue);
        
        default:
          console.warn(`[DialogueManager] Unknown operator: ${condition.operator}`);
          return false;
      }
    } catch (error) {
      console.error(`[DialogueManager] Error checking condition:`, condition, error);
      return false;
    }
  }

  /**
   * Get the actual value for a condition from game state
   * Task 9.2: Query game state (RelationshipSystem, QuestSystem, InventoryManager, StatSystem)
   * 
   * @param type - Type of condition
   * @param target - Target identifier (NPC ID, stat name, item ID, etc.)
   * @returns The actual value from game state
   */
  private getConditionValue(type: string, target: string): any {
    switch (type) {
      case 'relationship':
        // Query relationship level for NPC
        if (!this.relationshipProvider) {
          console.warn('[DialogueManager] RelationshipProvider not set, returning 0 for relationship check');
          return 0;
        }
        return this.relationshipProvider.getRelationshipLevel(target);
      
      case 'other_npc':
        // Same as relationship, but clarifies it's checking another NPC
        if (!this.relationshipProvider) {
          console.warn('[DialogueManager] RelationshipProvider not set, returning 0 for other_npc check');
          return 0;
        }
        return this.relationshipProvider.getRelationshipLevel(target);
      
      case 'quest_flag':
        // Query quest flag state
        if (!this.questProvider) {
          console.warn('[DialogueManager] QuestProvider not set, returning false for quest_flag check');
          return false;
        }
        return this.questProvider.getQuestFlag(target);
      
      case 'stat':
        // Query player stat value
        const stats = this.statSystem.getStats();
        if (!(target in stats)) {
          console.warn(`[DialogueManager] Unknown stat: ${target}`);
          return 0;
        }
        return stats[target as keyof PlayerStats];
      
      case 'inventory':
        // Query inventory item count
        return this.inventoryManager.getItemCount(target);
      
      case 'time':
        // Time checking not implemented yet (stub)
        console.warn('[DialogueManager] Time conditions not yet implemented');
        return 0;
      
      default:
        console.warn(`[DialogueManager] Unknown condition type: ${type}`);
        return null;
    }
  }

  /**
   * Get the currently loaded dialogue file
   * 
   * @returns Current DialogueFile or null if none loaded
   */
  getCurrentFile(): DialogueFile | null {
    return this.currentFile;
  }

  /**
   * Get the current dialogue node
   * 
   * @returns Current DialogueNode or null
   */
  getCurrentNode(): DialogueNode | null {
    return this.currentNode;
  }

  /**
   * Clear all cached dialogue files
   * Useful for testing or memory management
   */
  clearCache(): void {
    this.dialogueFiles.clear();
    this.currentFile = null;
    this.currentNode = null;
    if (__DEV__) console.log('[DialogueManager] Dialogue cache cleared');
  }
}
