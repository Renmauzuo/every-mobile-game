/**
 * DialogueManager - Manages NPC dialogue with condition evaluation and effects execution
 * 
 * Requirements covered:
 * - 26.1: Load and manage dialogue data from JSON files
 * - 26.2: Parse JSON into DialogueFile objects
 * - 26.3: Cache loaded dialogue files
 * - 26.4: Evaluate dialogue conditions
 * - 26.5: Support multiple condition types and operators
 * - 26.7: Priority-based node selection
 * - 26.8: Default node fallback
 * - 26.9: Apply dialogue effects when node/choice selected
 * - 26.10: Support effect types: set_flag, modify_relationship, give_item, take_item, start_quest, unlock_feature
 * 
 * Task 9.2: Implement dialogue condition evaluation
 * - checkConditions(conditions) method
 * - Support condition types: relationship, quest_flag, inventory, stat, time, other_npc
 * - Support operators: ==, !=, >=, <=, >, <, has, not_has
 * - Query game state systems
 * - Return true if all conditions met, false otherwise
 * 
 * Task 9.3: Implement dialogue node selection and priority
 * - getFirstValidNode() method
 * - Priority order: quest-urgent flags (100) > quest flags (50) > relationship level > default
 * - Filter nodes by conditions, sort by priority
 * - Return highest priority valid node or default node
 * 
 * Task 9.4: Implement dialogue effects execution
 * - applyEffects(effects) method
 * - Support effect types: set_flag, modify_relationship, give_item, take_item, start_quest, unlock_feature
 * - Modify game state through appropriate managers
 * - Execute all effects when node/choice selected
 */

import { DialogueFile, DialogueNode, DialogueChoice, DialogueCondition, DialogueEffect, PlayerStats } from '../types';
import { StatSystem } from './StatSystem';
import { InventoryManager } from '../managers/InventoryManager';

/**
 * Interface for systems that provide relationship data
 */
export interface RelationshipProvider {
  getRelationshipLevel(npcId: string): number;
}

/**
 * Interface for systems that can modify relationship points
 */
export interface RelationshipModifier {
  addPoints(npcId: string, points: number): number;
}

/**
 * Interface for systems that provide quest flag data
 */
export interface QuestProvider {
  getQuestFlag(flagName: string): boolean | number | string;
}

/**
 * Interface for systems that can start quests
 */
export interface QuestStarter {
  startQuest(questId: string): { success: boolean; message: string };
}

/**
 * Interface for managing game flags (set_flag effect)
 */
export interface FlagManager {
  setFlag(flagName: string, value: any): void;
}

/**
 * Interface for unlocking game features
 */
export interface FeatureUnlocker {
  unlockFeature(featureId: string): void;
}

/**
 * DialogueManager handles loading, caching, condition evaluation, and effects execution for NPC dialogues
 */
export class DialogueManager {
  private dialogueFiles: Map<string, DialogueFile> = new Map();
  private currentFile: DialogueFile | null = null;
  private currentNode: DialogueNode | null = null;
  
  // Game state dependencies
  private statSystem: StatSystem;
  private inventoryManager: InventoryManager;
  private relationshipProvider: RelationshipProvider | null = null;
  private relationshipModifier: RelationshipModifier | null = null;
  private questProvider: QuestProvider | null = null;
  private questStarter: QuestStarter | null = null;
  private flagManager: FlagManager | null = null;
  private featureUnlocker: FeatureUnlocker | null = null;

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
   * Set the relationship modifier (optional, but needed for modify_relationship effects)
   * 
   * @param modifier - Object implementing RelationshipModifier interface
   */
  setRelationshipModifier(modifier: RelationshipModifier): void {
    this.relationshipModifier = modifier;
  }

  /**
   * Set the quest starter (optional, but needed for start_quest effects)
   * 
   * @param starter - Object implementing QuestStarter interface
   */
  setQuestStarter(starter: QuestStarter): void {
    this.questStarter = starter;
  }

  /**
   * Set the flag manager (optional, but needed for set_flag effects)
   * 
   * @param manager - Object implementing FlagManager interface
   */
  setFlagManager(manager: FlagManager): void {
    this.flagManager = manager;
  }

  /**
   * Set the feature unlocker (optional, but needed for unlock_feature effects)
   * 
   * @param unlocker - Object implementing FeatureUnlocker interface
   */
  setFeatureUnlocker(unlocker: FeatureUnlocker): void {
    this.featureUnlocker = unlocker;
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
   * Get available choices for the current dialogue node, filtered by conditions
   * Requirement 26.5: Support conditional player choice options
   * 
   * Evaluates each choice's conditions and returns only those that pass.
   * If the node has no choices, returns an empty array.
   * 
   * @returns Array of DialogueChoice objects whose conditions are met
   */
  getAvailableChoices(): DialogueChoice[] {
    if (!this.currentNode || !this.currentNode.choices) {
      return [];
    }

    return this.currentNode.choices.filter(
      (choice, _index) => this.checkConditions(choice.conditions)
    );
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

  /**
   * Start a dialogue interaction with the currently loaded NPC
   * Selects the highest priority valid node based on game state
   * 
   * Task 9.3: Uses getFirstValidNode() to select appropriate starting node
   * 
   * @returns The selected DialogueNode to display
   * @throws Error if no dialogue file is loaded
   */
  startDialogue(): DialogueNode {
    if (!this.currentFile) {
      throw new Error('[DialogueManager] No dialogue file loaded. Call loadDialogue() first.');
    }

    this.currentNode = this.getFirstValidNode();
    return this.currentNode;
  }

  /**
   * Apply all effects from a dialogue node or choice
   * 
   * Task 9.4: Core implementation
   * Requirement 26.9: Apply dialogue effects when node/choice selected
   * Requirement 26.10: Support all effect types
   * 
   * Supported effect types:
   * - set_flag: Set a game flag to a value (target=flagName, value=flagValue)
   * - modify_relationship: Change NPC relationship points (target=npcId, value=pointDelta)
   * - give_item: Add item to player inventory (target=itemId, value=quantity)
   * - take_item: Remove item from player inventory (target=itemId, value=quantity)
   * - start_quest: Begin a quest (target=questId)
   * - unlock_feature: Unlock a game feature (target=featureId)
   * 
   * @param effects - Array of DialogueEffect objects to execute
   * @returns Array of result messages for each effect applied
   */
  applyEffects(effects?: DialogueEffect[]): string[] {
    if (!effects || effects.length === 0) {
      return [];
    }

    const results: string[] = [];

    for (const effect of effects) {
      const result = this.applyEffect(effect);
      results.push(result);
    }

    return results;
  }

  /**
   * Apply a single dialogue effect
   * 
   * Task 9.4: Execute individual effects through appropriate managers
   * 
   * @param effect - Single DialogueEffect to execute
   * @returns Result message describing what happened
   */
  private applyEffect(effect: DialogueEffect): string {
    try {
      switch (effect.type) {
        case 'set_flag':
          return this.applySetFlag(effect.target, effect.value);

        case 'modify_relationship':
          return this.applyModifyRelationship(effect.target, effect.value);

        case 'give_item':
          return this.applyGiveItem(effect.target, effect.value);

        case 'take_item':
          return this.applyTakeItem(effect.target, effect.value);

        case 'start_quest':
          return this.applyStartQuest(effect.target);

        case 'unlock_feature':
          return this.applyUnlockFeature(effect.target);

        default:
          console.warn(`[DialogueManager] Unknown effect type: ${(effect as any).type}`);
          return `Unknown effect type: ${(effect as any).type}`;
      }
    } catch (error) {
      console.error(`[DialogueManager] Error applying effect:`, effect, error);
      return `Error applying effect: ${effect.type} on ${effect.target}`;
    }
  }

  /**
   * Set a game flag to a value
   * 
   * @param flagName - Name of the flag to set
   * @param value - Value to set the flag to
   * @returns Result message
   */
  private applySetFlag(flagName: string, value: any): string {
    if (!this.flagManager) {
      console.warn('[DialogueManager] FlagManager not set, cannot apply set_flag effect');
      return `Failed to set flag "${flagName}": no FlagManager configured`;
    }

    this.flagManager.setFlag(flagName, value);
    if (__DEV__) console.log(`[DialogueManager] Set flag "${flagName}" = ${value}`);
    return `Set flag "${flagName}" to ${value}`;
  }

  /**
   * Modify an NPC's relationship points
   * 
   * @param npcId - NPC identifier whose relationship to modify
   * @param points - Point delta (positive to increase, negative to decrease)
   * @returns Result message
   */
  private applyModifyRelationship(npcId: string, points: number): string {
    if (!this.relationshipModifier) {
      console.warn('[DialogueManager] RelationshipModifier not set, cannot apply modify_relationship effect');
      return `Failed to modify relationship for "${npcId}": no RelationshipModifier configured`;
    }

    const newTotal = this.relationshipModifier.addPoints(npcId, points);
    if (__DEV__) console.log(`[DialogueManager] Modified relationship for "${npcId}" by ${points} (new total: ${newTotal})`);
    return `Modified relationship for "${npcId}" by ${points} points`;
  }

  /**
   * Give items to the player's inventory
   * 
   * @param itemId - Item identifier to give
   * @param quantity - Number of items to give (defaults to 1)
   * @returns Result message
   */
  private applyGiveItem(itemId: string, quantity: any): string {
    const amount = Number(quantity) || 1;

    if (amount <= 0) {
      console.warn(`[DialogueManager] Invalid give_item quantity: ${quantity}`);
      return `Failed to give item "${itemId}": invalid quantity ${quantity}`;
    }

    this.inventoryManager.addItem(itemId, amount);
    if (__DEV__) console.log(`[DialogueManager] Gave ${amount}x "${itemId}" to player`);
    return `Gave ${amount}x "${itemId}"`;
  }

  /**
   * Take items from the player's inventory
   * 
   * @param itemId - Item identifier to take
   * @param quantity - Number of items to take (defaults to 1)
   * @returns Result message
   */
  private applyTakeItem(itemId: string, quantity: any): string {
    const amount = Number(quantity) || 1;

    if (amount <= 0) {
      console.warn(`[DialogueManager] Invalid take_item quantity: ${quantity}`);
      return `Failed to take item "${itemId}": invalid quantity ${quantity}`;
    }

    const success = this.inventoryManager.removeItem(itemId, amount);
    if (!success) {
      if (__DEV__) console.log(`[DialogueManager] Could not take ${amount}x "${itemId}" (insufficient)`);
      return `Could not take ${amount}x "${itemId}" (insufficient quantity)`;
    }

    if (__DEV__) console.log(`[DialogueManager] Took ${amount}x "${itemId}" from player`);
    return `Took ${amount}x "${itemId}"`;
  }

  /**
   * Start a quest for the player
   * 
   * @param questId - Quest identifier to start
   * @returns Result message
   */
  private applyStartQuest(questId: string): string {
    if (!this.questStarter) {
      console.warn('[DialogueManager] QuestStarter not set, cannot apply start_quest effect');
      return `Failed to start quest "${questId}": no QuestStarter configured`;
    }

    const result = this.questStarter.startQuest(questId);
    if (__DEV__) console.log(`[DialogueManager] Start quest "${questId}": ${result.message}`);
    return result.success ? `Started quest "${questId}"` : `Failed to start quest "${questId}": ${result.message}`;
  }

  /**
   * Unlock a game feature
   * 
   * @param featureId - Feature identifier to unlock
   * @returns Result message
   */
  private applyUnlockFeature(featureId: string): string {
    if (!this.featureUnlocker) {
      console.warn('[DialogueManager] FeatureUnlocker not set, cannot apply unlock_feature effect');
      return `Failed to unlock feature "${featureId}": no FeatureUnlocker configured`;
    }

    this.featureUnlocker.unlockFeature(featureId);
    if (__DEV__) console.log(`[DialogueManager] Unlocked feature "${featureId}"`);
    return `Unlocked feature "${featureId}"`;
  }

  /**
   * Get the first valid dialogue node based on priority ordering
   * 
   * Task 9.3: Core implementation
   * - Filters all nodes by their conditions (only nodes whose conditions are met)
   * - Sorts valid nodes by priority (descending)
   * - Returns highest priority valid node, or fallback to default node
   * 
   * Priority order:
   * 1. Quest-urgent flags (priority: 100) - Time-sensitive quest dialogue
   * 2. Quest flags (priority: 50) - Active quest dialogue
   * 3. Relationship level (priority: level value) - Higher relationships matched first
   * 4. Other conditions (priority: 0) - Inventory, stats, time, etc.
   * 5. Default node (fallback) - When no conditions match
   * 
   * Requirement 26.7: Priority-based node selection
   * Requirement 26.8: Default node fallback
   * 
   * @returns The highest priority valid DialogueNode
   */
  getFirstValidNode(): DialogueNode {
    if (!this.currentFile) {
      throw new Error('[DialogueManager] No dialogue file loaded. Call loadDialogue() first.');
    }

    const allNodes = Object.values(this.currentFile.dialogueNodes);

    // Filter nodes by conditions (only include nodes whose conditions are all met)
    // Then sort by priority (descending - highest priority first)
    const validNodes = allNodes
      .filter(node => this.checkConditions(node.conditions))
      .sort((a, b) => this.nodePriority(b) - this.nodePriority(a));

    // Return highest priority valid node, or default node as fallback
    if (validNodes.length > 0) {
      return validNodes[0]!;
    }

    // Fallback to default node
    const defaultNode: DialogueNode | undefined = this.currentFile.dialogueNodes[this.currentFile.defaultNodeId];
    if (!defaultNode) {
      throw new Error(`[DialogueManager] Default node '${this.currentFile.defaultNodeId}' not found in dialogue file.`);
    }
    return defaultNode;
  }

  /**
   * Select a player choice from the current dialogue node
   * 
   * Task 9.5: Core implementation
   * Requirement 26.5: Validate choice conditions before allowing selection
   * Requirement 26.11 (mapped from design): Navigate to next node or end conversation
   * 
   * - Validates that current node has choices
   * - Validates choiceIndex is in bounds
   * - Checks choice conditions before allowing selection
   * - Applies choice effects
   * - Transitions to next node or ends conversation (null)
   * 
   * @param choiceIndex - Index of the choice in the current node's choices array
   * @returns The next DialogueNode, or null if conversation ends
   */
  selectChoice(choiceIndex: number): DialogueNode | null {
    if (!this.currentNode || !this.currentNode.choices) {
      if (__DEV__) console.warn('[DialogueManager] selectChoice called but no current node or no choices available');
      return null;
    }

    // Validate choice index bounds
    if (choiceIndex < 0 || choiceIndex >= this.currentNode.choices.length) {
      if (__DEV__) console.warn(`[DialogueManager] Invalid choice index: ${choiceIndex} (choices: ${this.currentNode.choices.length})`);
      return null;
    }

    const choice = this.currentNode.choices[choiceIndex];
    if (!choice) {
      if (__DEV__) console.warn(`[DialogueManager] Choice at index ${choiceIndex} is undefined`);
      return null;
    }

    // Validate choice conditions before allowing selection
    if (!this.checkConditions(choice.conditions)) {
      if (__DEV__) console.warn(`[DialogueManager] Choice ${choiceIndex} conditions not met`);
      return null;
    }

    // Apply choice effects
    this.applyEffects(choice.effects);

    // Transition to next node or end conversation
    if (choice.nextNodeId === null) {
      this.currentNode = null;
      return null;
    }

    // Look up the next node from the current file
    if (!this.currentFile) {
      if (__DEV__) console.warn('[DialogueManager] No dialogue file loaded during navigation');
      this.currentNode = null;
      return null;
    }

    const nextNode = this.currentFile.dialogueNodes[choice.nextNodeId];
    if (!nextNode) {
      if (__DEV__) console.warn(`[DialogueManager] Next node "${choice.nextNodeId}" not found in dialogue file`);
      this.currentNode = null;
      return null;
    }

    this.currentNode = nextNode;
    return this.currentNode;
  }

  /**
   * Advance dialogue for auto-advance nodes (nodes with nextNodeId but no choices)
   * 
   * Task 9.5: Core implementation
   * Requirement 26.3: Reference next Dialogue_Node identifier for conversation chaining
   * Requirement 26.4: Apply effects before transitioning
   * Requirement 26.12 (mapped from design): Auto-advance when no choices present
   * 
   * - For nodes that have a nextNodeId and no choices, this advances the conversation
   * - Applies the current node's effects before transitioning
   * - Returns the next node, or null if conversation ends
   * 
   * @returns The next DialogueNode, or null if conversation ends or cannot advance
   */
  advanceDialogue(): DialogueNode | null {
    if (!this.currentNode) {
      if (__DEV__) console.warn('[DialogueManager] advanceDialogue called but no current node');
      return null;
    }

    // Cannot auto-advance if the node has choices (player must select one)
    if (this.currentNode.choices && this.currentNode.choices.length > 0) {
      if (__DEV__) console.warn('[DialogueManager] Cannot auto-advance: current node has choices');
      return null;
    }

    // No nextNodeId means conversation ends
    if (!this.currentNode.nextNodeId) {
      // Apply effects of the current (final) node before ending
      this.applyEffects(this.currentNode.effects);
      this.currentNode = null;
      return null;
    }

    // Apply current node's effects before transitioning
    this.applyEffects(this.currentNode.effects);

    // Look up next node
    if (!this.currentFile) {
      if (__DEV__) console.warn('[DialogueManager] No dialogue file loaded during navigation');
      this.currentNode = null;
      return null;
    }

    const nextNode = this.currentFile.dialogueNodes[this.currentNode.nextNodeId];
    if (!nextNode) {
      if (__DEV__) console.warn(`[DialogueManager] Next node "${this.currentNode.nextNodeId}" not found in dialogue file`);
      this.currentNode = null;
      return null;
    }

    this.currentNode = nextNode;
    return this.currentNode;
  }

  /**
   * Calculate priority score for a dialogue node
   * 
   * Task 9.3: Priority calculation
   * - quest_flag conditions with 'urgent' in target: +100
   * - quest_flag conditions (non-urgent): +50
   * - relationship conditions: + relationship value required
   * - All other condition types: +0
   * - Nodes with no conditions: 0
   * 
   * @param node - DialogueNode to calculate priority for
   * @returns Numeric priority score (higher = more important)
   */
  private nodePriority(node: DialogueNode): number {
    if (!node.conditions || node.conditions.length === 0) return 0;

    let priority = 0;
    for (const condition of node.conditions) {
      if (condition.type === 'quest_flag' && condition.target.includes('urgent')) {
        priority += 100;
      } else if (condition.type === 'quest_flag') {
        priority += 50;
      } else if (condition.type === 'relationship') {
        priority += Number(condition.value) || 0;
      }
    }
    return priority;
  }
}
