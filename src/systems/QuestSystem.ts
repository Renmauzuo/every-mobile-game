/**
 * QuestSystem - Manages quest state tracking and quest completion flow
 * 
 * Requirements covered:
 * - 10.1: Track quest state (locked, available, active, completed)
 * - 10.2: Allow player to start available quests
 * - 10.3: Allow player to complete quests when requirements are met
 * - 10.4: Award rewards (items, stats, relationship points) on completion
 * - 10.5: Deduct required resources from inventory if applicable
 * 
 * Architecture: Core Systems Layer
 */

import { Quest, QuestStatus, QuestRequirement, QuestReward, PlayerStats, QuestArc, QuestArcId, QuestArcStatus, QuestArcStep } from '../types';

/**
 * Result of attempting to start or complete a quest
 */
export interface QuestActionResult {
  success: boolean;
  message: string;
  questId?: string;
}

/**
 * Interface for checking inventory resources
 */
export interface IInventoryProvider {
  getItemCount(itemId: string): number;
  removeItem(itemId: string, quantity: number): boolean;
  addItem(itemId: string, quantity: number): void;
}

/**
 * Interface for checking and modifying relationship levels
 */
export interface IRelationshipProvider {
  getLevel(npcId: string): number;
  addPoints(npcId: string, points: number): number;
}

/**
 * Interface for checking and modifying player stats
 */
export interface IStatProvider {
  increaseStat(stat: keyof PlayerStats, amount: number): void;
  getStat(stat: keyof PlayerStats): number;
}

/**
 * QuestSystem manages all quest state and progression
 * Handles quest availability, activation, completion, and reward distribution
 */
export class QuestSystem {
  private quests: Map<string, Quest> = new Map();
  private inventoryProvider: IInventoryProvider | null = null;
  private relationshipProvider: IRelationshipProvider | null = null;
  private statProvider: IStatProvider | null = null;

  /**
   * Set the inventory provider for resource checking and modification
   * Must be called before quest operations that involve resources
   * 
   * @param provider - Implementation of IInventoryProvider
   */
  setInventoryProvider(provider: IInventoryProvider): void {
    this.inventoryProvider = provider;
  }

  /**
   * Set the relationship provider for NPC level checking and modification
   * Must be called before quest operations that involve relationships
   * 
   * @param provider - Implementation of IRelationshipProvider
   */
  setRelationshipProvider(provider: IRelationshipProvider): void {
    this.relationshipProvider = provider;
  }

  /**
   * Set the stat provider for player stat modification
   * Must be called before quest operations that award stat increases
   * 
   * @param provider - Implementation of IStatProvider
   */
  setStatProvider(provider: IStatProvider): void {
    this.statProvider = provider;
  }

  /**
   * Register a quest in the system
   * 
   * @param quest - Quest to register
   */
  addQuest(quest: Quest): void {
    this.quests.set(quest.id, { ...quest });
    if (__DEV__) console.log(`[QuestSystem] Registered quest: ${quest.title} (ID: ${quest.id})`);
  }

  /**
   * Register multiple quests at once
   * 
   * @param quests - Array of quests to register
   */
  addQuests(quests: Quest[]): void {
    quests.forEach(quest => this.addQuest(quest));
    if (__DEV__) console.log(`[QuestSystem] Registered ${quests.length} quests`);
  }

  /**
   * Get a quest by its ID
   * 
   * @param questId - Quest ID to retrieve
   * @returns Quest or undefined if not found
   */
  getQuest(questId: string): Quest | undefined {
    return this.quests.get(questId);
  }

  /**
   * Get all quests with a specific status
   * 
   * @param status - Quest status to filter by
   * @returns Array of quests with matching status
   */
  getQuestsByStatus(status: QuestStatus): Quest[] {
    return Array.from(this.quests.values()).filter(q => q.status === status);
  }

  /**
   * Get all quests offered by a specific NPC
   * 
   * @param npcId - ID of the NPC
   * @returns Array of quests from that NPC
   */
  getQuestsByNPC(npcId: string): Quest[] {
    return Array.from(this.quests.values()).filter(q => q.npcId === npcId);
  }

  /**
   * Get all active quests
   * 
   * @returns Array of active quests
   */
  getActiveQuests(): Quest[] {
    return this.getQuestsByStatus('active');
  }

  /**
   * Get all completed quests
   * 
   * @returns Array of completed quests
   */
  getCompletedQuests(): Quest[] {
    return this.getQuestsByStatus('completed');
  }

  /**
   * Get all available quests (not locked, not active, not completed)
   * 
   * @returns Array of available quests
   */
  getAvailableQuests(): Quest[] {
    return this.getQuestsByStatus('available');
  }

  /**
   * Update quest availability based on relationship level
   * Locked quests become available when player reaches required relationship level
   * 
   * Requirement 10.1: Track quest state
   */
  updateQuestAvailability(): void {
    if (!this.relationshipProvider) {
      console.warn('[QuestSystem] Cannot update quest availability: relationship provider not set');
      return;
    }

    for (const quest of this.quests.values()) {
      if (quest.status === 'locked') {
        const npcLevel = this.relationshipProvider.getLevel(quest.npcId);
        if (npcLevel >= quest.unlocksAt.relationshipLevel) {
          quest.status = 'available';
          if (__DEV__) console.log(`[QuestSystem] Quest unlocked: ${quest.title}`);
        }
      }
    }
  }

  /**
   * Start a quest
   * Requirement 10.2: Allow player to start available quests
   * 
   * @param questId - ID of the quest to start
   * @returns Result of the start attempt
   */
  startQuest(questId: string): QuestActionResult {
    const quest = this.quests.get(questId);

    if (!quest) {
      return {
        success: false,
        message: `Quest ${questId} not found`
      };
    }

    if (quest.status !== 'available') {
      return {
        success: false,
        message: `Quest "${quest.title}" is not available (status: ${quest.status})`
      };
    }

    // Mark quest as active
    quest.status = 'active';
    if (__DEV__) console.log(`[QuestSystem] Started quest: ${quest.title}`);

    return {
      success: true,
      message: `Started quest: ${quest.title}`,
      questId: quest.id
    };
  }

  /**
   * Check if a quest's requirements are met
   * 
   * @param questId - ID of the quest to check
   * @returns Object with canComplete boolean and reason if false
   */
  canCompleteQuest(questId: string): { canComplete: boolean; reason?: string } {
    const quest = this.quests.get(questId);

    if (!quest) {
      return { canComplete: false, reason: `Quest ${questId} not found` };
    }

    if (quest.status !== 'active') {
      return { canComplete: false, reason: `Quest "${quest.title}" is not active` };
    }

    // Check all requirements across all stages
    for (const stage of quest.stages) {
      for (const requirement of stage) {
        const checkResult = this.checkRequirement(requirement);
        if (!checkResult.met) {
          return { canComplete: false, reason: checkResult.reason };
        }
      }
    }

    return { canComplete: true };
  }

  /**
   * Check if a single quest requirement is met
   * 
   * @param requirement - The requirement to check
   * @returns Object with met boolean and reason if not met
   */
  private checkRequirement(requirement: QuestRequirement): { met: boolean; reason?: string } {
    switch (requirement.type) {
      case 'resource':
        if (!this.inventoryProvider) {
          return { met: false, reason: 'Inventory system not initialized' };
        }
        const available = this.inventoryProvider.getItemCount(requirement.resourceId!);
        const required = requirement.quantity || 0;
        if (available < required) {
          return {
            met: false,
            reason: `Need ${required} ${requirement.resourceId}, have ${available}`
          };
        }
        return { met: true };

      case 'relationship':
        if (!this.relationshipProvider) {
          return { met: false, reason: 'Relationship system not initialized' };
        }
        const npcLevel = this.relationshipProvider.getLevel(requirement.npcId!);
        const requiredLevel = requirement.relationshipLevel || 0;
        if (npcLevel < requiredLevel) {
          return {
            met: false,
            reason: `Need relationship level ${requiredLevel} with ${requirement.npcId}, current: ${npcLevel}`
          };
        }
        return { met: true };

      case 'action':
        // Action requirements are typically tracked via game flags
        // For now, assume action requirements are met via other means
        return { met: true };

      case 'collection':
        // Collection requirements are tracked in archaeology system
        // For now, assume collection requirements are met via other means
        return { met: true };

      case 'craft':
        // Craft requirements: check if the output item is in inventory
        // (either crafted during the quest or already owned)
        if (!this.inventoryProvider) {
          return { met: false, reason: 'Inventory system not initialized' };
        }
        if (requirement.outputItemId) {
          const hasItem = this.inventoryProvider.getItemCount(requirement.outputItemId);
          if (hasItem > 0) {
            return { met: true };
          }
          return { met: false, reason: `Need to craft ${requirement.outputItemId}` };
        }
        return { met: true };

      default:
        console.warn(`[QuestSystem] Unknown requirement type: ${requirement.type}`);
        return { met: true };
    }
  }

  /**
   * Complete a quest
   * Requirement 10.3: Allow player to complete quests when requirements met
   * Requirement 10.4: Award rewards on completion
   * Requirement 10.5: Deduct required resources if applicable
   * 
   * @param questId - ID of the quest to complete
   * @returns Result of the completion attempt
   */
  completeQuest(questId: string): QuestActionResult {
    const quest = this.quests.get(questId);

    if (!quest) {
      return {
        success: false,
        message: `Quest ${questId} not found`
      };
    }

    // Check if quest can be completed
    const canComplete = this.canCompleteQuest(questId);
    if (!canComplete.canComplete) {
      return {
        success: false,
        message: canComplete.reason || 'Quest cannot be completed'
      };
    }

    // Deduct required resources (Requirement 10.5)
    for (const stage of quest.stages) {
      for (const requirement of stage) {
        if (requirement.type === 'resource' && this.inventoryProvider) {
          const success = this.inventoryProvider.removeItem(
            requirement.resourceId!,
            requirement.quantity || 0
          );

          if (!success) {
            console.error(`[QuestSystem] Failed to remove ${requirement.resourceId} during quest completion`);
            return {
              success: false,
              message: `Failed to deduct required resource: ${requirement.resourceId}`
            };
          }
        }
      }
    }

    // Award rewards (Requirement 10.4)
    const rewardResults: string[] = [];
    for (const reward of quest.rewards) {
      const result = this.awardReward(reward, quest.npcId);
      if (result) {
        rewardResults.push(result);
      }
    }

    // Mark quest as completed
    quest.status = 'completed';
    if (__DEV__) console.log(`[QuestSystem] Completed quest: ${quest.title}`);
    if (__DEV__) console.log(`[QuestSystem] Rewards: ${rewardResults.join(', ')}`);

    return {
      success: true,
      message: `Completed quest: ${quest.title}\nRewards: ${rewardResults.join(', ')}`,
      questId: quest.id
    };
  }

  /**
   * Award a single quest reward
   * 
   * @param reward - The reward to award
   * @param questNpcId - ID of the NPC who gave the quest (for relationship rewards)
   * @returns String description of the reward, or null if failed
   */
  private awardReward(reward: QuestReward, questNpcId: string): string | null {
    switch (reward.type) {
      case 'resource':
        if (!this.inventoryProvider) {
          console.error('[QuestSystem] Cannot award resource: inventory provider not set');
          return null;
        }
        this.inventoryProvider.addItem(reward.resourceId!, reward.quantity || 1);
        return `${reward.quantity || 1}x ${reward.resourceId}`;

      case 'tool':
        if (!this.inventoryProvider) {
          console.error('[QuestSystem] Cannot award tool: inventory provider not set');
          return null;
        }
        this.inventoryProvider.addItem(reward.toolId!, 1);
        return `Tool: ${reward.toolId}`;

      case 'stat':
        if (!this.statProvider) {
          console.error('[QuestSystem] Cannot award stat: stat provider not set');
          return null;
        }
        this.statProvider.increaseStat(reward.statType!, reward.statIncrease || 0);
        return `+${reward.statIncrease} ${reward.statType}`;

      case 'relationship':
        if (!this.relationshipProvider) {
          console.error('[QuestSystem] Cannot award relationship: relationship provider not set');
          return null;
        }
        const targetNpcId = reward.npcId || questNpcId;
        this.relationshipProvider.addPoints(targetNpcId, reward.relationshipIncrease || 0);
        return `+${reward.relationshipIncrease} relationship with ${targetNpcId}`;

      default:
        console.warn(`[QuestSystem] Unknown reward type: ${reward.type}`);
        return null;
    }
  }

  /**
   * Get quest progress summary
   * 
   * @param questId - ID of the quest
   * @returns Progress information for the quest
   */
  getQuestProgress(questId: string): {
    quest: Quest;
    requirementsMet: { requirement: QuestRequirement; met: boolean; reason?: string }[];
  } | null {
    const quest = this.quests.get(questId);
    if (!quest) {
      return null;
    }

    const requirementsMet = quest.stages.flat().map(req => ({
      requirement: req,
      ...this.checkRequirement(req)
    }));

    return {
      quest,
      requirementsMet
    };
  }

  /**
   * Get all quests
   * 
   * @returns Array of all quests
   */
  getAllQuests(): Quest[] {
    return Array.from(this.quests.values());
  }

  /**
   * Clear all quests
   * Useful for testing or loading saved state
   */
  clearQuests(): void {
    this.quests.clear();
    if (__DEV__) console.log('[QuestSystem] All quests cleared');
  }

  /**
   * Export quest data for saving
   * 
   * @returns Serializable quest data
   */
  exportData(): Quest[] {
    return Array.from(this.quests.values()).map(quest => ({ ...quest }));
  }

  /**
   * Import quest data from save
   * 
   * @param quests - Array of saved quest data
   */
  importData(quests: Quest[]): void {
    this.quests.clear();
    quests.forEach(quest => this.quests.set(quest.id, { ...quest }));
    if (__DEV__) console.log(`[QuestSystem] Imported ${quests.length} quests`);
  }

  /**
   * Reset all quest states to default
   * Useful for testing or new game
   */
  resetAllQuests(): void {
    for (const quest of this.quests.values()) {
      quest.status = 'locked';
    }
    if (__DEV__) console.log('[QuestSystem] All quest states reset to locked');
  }

  /**
   * Get total number of quests
   * 
   * @returns Count of registered quests
   */
  getQuestCount(): number {
    return this.quests.size;
  }

  /**
   * Check if a quest exists
   * 
   * @param questId - Quest ID to check
   * @returns true if quest exists
   */
  hasQuest(questId: string): boolean {
    return this.quests.has(questId);
  }

  // ==========================================================================
  // Quest Arc System (Requirements 14.1-14.6)
  // ==========================================================================

  private questArcs: Map<QuestArcId, QuestArc> = new Map();

  /**
   * Register a quest arc in the system
   * Requirement 14.1: Provide optional Quest_Arc content
   * 
   * @param arc - Quest arc to register
   */
  addQuestArc(arc: QuestArc): void {
    this.questArcs.set(arc.id, { ...arc, steps: arc.steps.map(s => ({ ...s })) });
    if (__DEV__) console.log(`[QuestSystem] Registered quest arc: ${arc.title} (ID: ${arc.id})`);
  }

  /**
   * Register multiple quest arcs at once
   * 
   * @param arcs - Array of quest arcs to register
   */
  addQuestArcs(arcs: QuestArc[]): void {
    arcs.forEach(arc => this.addQuestArc(arc));
    if (__DEV__) console.log(`[QuestSystem] Registered ${arcs.length} quest arcs`);
  }

  /**
   * Get a quest arc by its ID
   * 
   * @param arcId - Quest arc ID to retrieve
   * @returns QuestArc or undefined if not found
   */
  getQuestArc(arcId: QuestArcId): QuestArc | undefined {
    return this.questArcs.get(arcId);
  }

  /**
   * Get all quest arcs
   * 
   * @returns Array of all quest arcs
   */
  getAllQuestArcs(): QuestArc[] {
    return Array.from(this.questArcs.values());
  }

  /**
   * Get all quest arcs with a specific status
   * 
   * @param status - Quest arc status to filter by
   * @returns Array of quest arcs with matching status
   */
  getQuestArcsByStatus(status: QuestArcStatus): QuestArc[] {
    return Array.from(this.questArcs.values()).filter(arc => arc.status === status);
  }

  /**
   * Update quest arc availability based on prerequisites
   * Locked arcs become available when unlock conditions are met
   */
  updateQuestArcAvailability(): void {
    for (const arc of this.questArcs.values()) {
      if (arc.status === 'locked') {
        if (this.checkArcUnlockConditions(arc)) {
          arc.status = 'available';
          if (__DEV__) console.log(`[QuestSystem] Quest arc unlocked: ${arc.title}`);
        }
      }
    }
  }

  /**
   * Check if a quest arc's unlock conditions are met
   * 
   * @param arc - The quest arc to check
   * @returns true if all unlock conditions are satisfied
   */
  private checkArcUnlockConditions(arc: QuestArc): boolean {
    const unlock = arc.unlocksAt;

    // Check relationship level requirement
    if (unlock.relationshipLevel !== undefined && unlock.npcId) {
      if (!this.relationshipProvider) return false;
      const npcLevel = this.relationshipProvider.getLevel(unlock.npcId);
      if (npcLevel < unlock.relationshipLevel) return false;
    }

    // Check prerequisite quest completion
    if (unlock.questCompleted) {
      const prereqQuest = this.quests.get(unlock.questCompleted);
      if (!prereqQuest || prereqQuest.status !== 'completed') return false;
    }

    return true;
  }

  /**
   * Start a quest arc
   * 
   * @param arcId - ID of the quest arc to start
   * @returns Result of the start attempt
   */
  startQuestArc(arcId: QuestArcId): QuestActionResult {
    const arc = this.questArcs.get(arcId);

    if (!arc) {
      return { success: false, message: `Quest arc ${arcId} not found` };
    }

    if (arc.status !== 'available') {
      return {
        success: false,
        message: `Quest arc "${arc.title}" is not available (status: ${arc.status})`
      };
    }

    arc.status = 'in_progress';
    arc.currentStepIndex = 0;
    if (__DEV__) console.log(`[QuestSystem] Started quest arc: ${arc.title}`);

    return {
      success: true,
      message: `Started quest arc: ${arc.title}`,
      questId: arc.id
    };
  }

  /**
   * Get the current step of a quest arc
   * 
   * @param arcId - ID of the quest arc
   * @returns Current step or null if arc not found or completed
   */
  getCurrentArcStep(arcId: QuestArcId): QuestArcStep | null {
    const arc = this.questArcs.get(arcId);
    if (!arc || arc.status !== 'in_progress') return null;
    if (arc.currentStepIndex >= arc.steps.length) return null;
    return arc.steps[arc.currentStepIndex] ?? null;
  }

  /**
   * Check if the current step of a quest arc can be completed
   * 
   * @param arcId - ID of the quest arc
   * @returns Object with canComplete boolean and reason if false
   */
  canCompleteArcStep(arcId: QuestArcId): { canComplete: boolean; reason?: string } {
    const arc = this.questArcs.get(arcId);

    if (!arc) {
      return { canComplete: false, reason: `Quest arc ${arcId} not found` };
    }

    if (arc.status !== 'in_progress') {
      return { canComplete: false, reason: `Quest arc "${arc.title}" is not in progress` };
    }

    if (arc.currentStepIndex >= arc.steps.length) {
      return { canComplete: false, reason: `Quest arc "${arc.title}" has no more steps` };
    }

    const currentStep = arc.steps[arc.currentStepIndex]!;

    for (const requirement of currentStep.requirements) {
      const checkResult = this.checkRequirement(requirement);
      if (!checkResult.met) {
        return { canComplete: false, reason: checkResult.reason };
      }
    }

    return { canComplete: true };
  }

  /**
   * Complete the current step of a quest arc
   * If this is the final step, also completes the arc and awards completion rewards
   * Requirement 14.6: Significant rewards on arc completion
   * 
   * @param arcId - ID of the quest arc
   * @returns Result of the step completion attempt
   */
  completeArcStep(arcId: QuestArcId): QuestActionResult {
    const arc = this.questArcs.get(arcId);

    if (!arc) {
      return { success: false, message: `Quest arc ${arcId} not found` };
    }

    const canComplete = this.canCompleteArcStep(arcId);
    if (!canComplete.canComplete) {
      return { success: false, message: canComplete.reason || 'Cannot complete step' };
    }

    const currentStep = arc.steps[arc.currentStepIndex]!;

    // Deduct required resources for this step
    for (const requirement of currentStep.requirements) {
      if (requirement.type === 'resource' && this.inventoryProvider) {
        const success = this.inventoryProvider.removeItem(
          requirement.resourceId!,
          requirement.quantity || 0
        );
        if (!success) {
          return {
            success: false,
            message: `Failed to deduct required resource: ${requirement.resourceId}`
          };
        }
      }
    }

    // Award step rewards
    const rewardResults: string[] = [];
    for (const reward of currentStep.rewards) {
      const result = this.awardReward(reward, '');
      if (result) rewardResults.push(result);
    }

    // Mark step as completed
    currentStep.completed = true;
    arc.currentStepIndex++;

    if (__DEV__) console.log(`[QuestSystem] Completed arc step: ${currentStep.title} (${arc.currentStepIndex}/${arc.steps.length})`);

    // Check if arc is fully completed
    if (arc.currentStepIndex >= arc.steps.length) {
      return this.finalizeArcCompletion(arc, rewardResults);
    }

    return {
      success: true,
      message: `Completed step: ${currentStep.title}\nRewards: ${rewardResults.join(', ')}\nNext step: ${arc.steps[arc.currentStepIndex]!.title}`,
      questId: arc.id
    };
  }

  /**
   * Finalize a quest arc completion and award significant completion rewards
   * Requirement 14.6: Significant rewards on arc completion
   * 
   * @param arc - The completed quest arc
   * @param stepRewardResults - Reward descriptions from the final step
   * @returns Result of the arc completion
   */
  private finalizeArcCompletion(arc: QuestArc, stepRewardResults: string[]): QuestActionResult {
    arc.status = 'completed';

    // Award completion rewards (the significant ones)
    const completionRewardResults: string[] = [];
    for (const reward of arc.completionRewards) {
      const result = this.awardReward(reward, '');
      if (result) completionRewardResults.push(result);
    }

    if (__DEV__) console.log(`[QuestSystem] Quest arc completed: ${arc.title}`);
    if (__DEV__) console.log(`[QuestSystem] Arc completion rewards: ${completionRewardResults.join(', ')}`);

    return {
      success: true,
      message: `Quest arc completed: ${arc.title}\nStep rewards: ${stepRewardResults.join(', ')}\nArc completion rewards: ${completionRewardResults.join(', ')}`,
      questId: arc.id
    };
  }

  /**
   * Get progress info for a quest arc
   * 
   * @param arcId - ID of the quest arc
   * @returns Progress information including step completion status
   */
  getArcProgress(arcId: QuestArcId): {
    arc: QuestArc;
    completedSteps: number;
    totalSteps: number;
    percentComplete: number;
    currentStep: QuestArcStep | null;
  } | null {
    const arc = this.questArcs.get(arcId);
    if (!arc) return null;

    const completedSteps = arc.steps.filter(s => s.completed).length;
    const totalSteps = arc.steps.length;
    const currentStep = arc.status === 'in_progress' && arc.currentStepIndex < arc.steps.length
      ? (arc.steps[arc.currentStepIndex] ?? null)
      : null;

    return {
      arc,
      completedSteps,
      totalSteps,
      percentComplete: totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0,
      currentStep
    };
  }

  /**
   * Export quest arc data for saving
   * 
   * @returns Serializable quest arc data
   */
  exportArcData(): QuestArc[] {
    return Array.from(this.questArcs.values()).map(arc => ({
      ...arc,
      steps: arc.steps.map(s => ({ ...s }))
    }));
  }

  /**
   * Import quest arc data from save
   * 
   * @param arcs - Array of saved quest arc data
   */
  importArcData(arcs: QuestArc[]): void {
    this.questArcs.clear();
    arcs.forEach(arc => this.questArcs.set(arc.id, {
      ...arc,
      steps: arc.steps.map(s => ({ ...s }))
    }));
    if (__DEV__) console.log(`[QuestSystem] Imported ${arcs.length} quest arcs`);
  }

  /**
   * Clear all quest arcs
   */
  clearQuestArcs(): void {
    this.questArcs.clear();
    if (__DEV__) console.log('[QuestSystem] All quest arcs cleared');
  }

  /**
   * Get total number of quest arcs
   */
  getQuestArcCount(): number {
    return this.questArcs.size;
  }

  /**
   * Check if a quest arc exists
   */
  hasQuestArc(arcId: QuestArcId): boolean {
    return this.questArcs.has(arcId);
  }
}
