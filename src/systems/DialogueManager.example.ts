/**
 * DialogueManager Usage Example
 * 
 * This file demonstrates how to use the DialogueManager's checkConditions method
 * in a real game scenario with dialogue branching based on game state.
 */

import { DialogueManager } from './DialogueManager';
import { StatSystem } from './StatSystem';
import { InventoryManager } from '../managers/InventoryManager';
import { DialogueCondition } from '../types';

/**
 * Example: Tutorial dialogue with Bjorn the Blacksmith
 * 
 * This shows how dialogue conditions can gate different conversation paths
 * based on the player's progress, stats, and inventory.
 */
export function exampleBjornDialogue() {
  // Initialize game systems
  const statSystem = new StatSystem();
  const inventoryManager = new InventoryManager();
  const dialogueManager = new DialogueManager(statSystem, inventoryManager);

  // Mock relationship system
  const relationshipLevels = new Map<string, number>();
  dialogueManager.setRelationshipProvider({
    getRelationshipLevel: (npcId: string) => relationshipLevels.get(npcId) || 0,
  });

  // Mock quest system
  const questFlags = new Map<string, boolean | number | string>();
  dialogueManager.setQuestProvider({
    getQuestFlag: (flagName: string) => questFlags.get(flagName) || false,
  });

  console.log('=== Bjorn Dialogue Example ===\n');

  // Scenario 1: First meeting (no relationship, no quest progress)
  console.log('Scenario 1: First meeting with Bjorn');
  const firstMeetingConditions: DialogueCondition[] = [
    { type: 'relationship', target: 'bjorn', operator: '==', value: 0 },
    { type: 'quest_flag', target: 'met_bjorn', operator: '==', value: false },
  ];

  if (dialogueManager.checkConditions(firstMeetingConditions)) {
    console.log('✓ Shows first meeting dialogue: "Aye, new face in town..."');
  }
  console.log('');

  // Scenario 2: Player has gathered ore but hasn't delivered it yet
  console.log('Scenario 2: Player gathered ore from mine');
  inventoryManager.addItem('copper_ore', 5);
  questFlags.set('gathered_ore', true);
  questFlags.set('delivered_ore', false);

  const hasOreConditions: DialogueCondition[] = [
    { type: 'quest_flag', target: 'gathered_ore', operator: '==', value: true },
    { type: 'quest_flag', target: 'delivered_ore', operator: '==', value: false },
    { type: 'inventory', target: 'copper_ore', operator: '>=', value: 2 },
  ];

  if (dialogueManager.checkConditions(hasOreConditions)) {
    console.log('✓ Shows quest completion dialogue: "Ye got the ore! Let me take a look..."');
  }
  console.log('');

  // Scenario 3: Friendship level unlocks special dialogue
  console.log('Scenario 3: After building friendship (level 2+)');
  relationshipLevels.set('bjorn', 2);
  questFlags.set('delivered_ore', true);

  const friendshipConditions: DialogueCondition[] = [
    { type: 'relationship', target: 'bjorn', operator: '>=', value: 2 },
    { type: 'quest_flag', target: 'delivered_ore', operator: '==', value: true },
  ];

  if (dialogueManager.checkConditions(friendshipConditions)) {
    console.log('✓ Shows friendship dialogue: "Good to see ye, friend..."');
  }
  console.log('');

  // Scenario 4: Advanced crafting unlock (high stats + friendship)
  console.log('Scenario 4: High-level crafting dialogue');
  relationshipLevels.set('bjorn', 4);
  statSystem.setStat('strength', 40);
  inventoryManager.addItem('silver_ore', 10);

  const advancedCraftingConditions: DialogueCondition[] = [
    { type: 'relationship', target: 'bjorn', operator: '>=', value: 4 },
    { type: 'stat', target: 'strength', operator: '>=', value: 30 },
    { type: 'inventory', target: 'silver_ore', operator: '>=', value: 5 },
  ];

  if (dialogueManager.checkConditions(advancedCraftingConditions)) {
    console.log('✓ Shows advanced crafting dialogue: "Yer strong enough fer the good tools now..."');
  }
  console.log('');

  // Scenario 5: Cross-NPC dialogue reference
  console.log('Scenario 5: Bjorn mentions another NPC');
  relationshipLevels.set('rosemary', 3);

  const crossNpcConditions: DialogueCondition[] = [
    { type: 'relationship', target: 'bjorn', operator: '>=', value: 2 },
    { type: 'other_npc', target: 'rosemary', operator: '>=', value: 3 },
  ];

  if (dialogueManager.checkConditions(crossNpcConditions)) {
    console.log('✓ Shows cross-NPC dialogue: "Rosemary mentioned ye been helpin in the garden..."');
  }
  console.log('');

  // Scenario 6: Multiple stat requirements for special dialogue
  console.log('Scenario 6: Master craftsman dialogue');
  relationshipLevels.set('bjorn', 6);
  statSystem.setStat('strength', 70);
  statSystem.setStat('intelligence', 50);
  questFlags.set('master_quest_complete', true);

  const masterConditions: DialogueCondition[] = [
    { type: 'relationship', target: 'bjorn', operator: '==', value: 6 },
    { type: 'stat', target: 'strength', operator: '>=', value: 60 },
    { type: 'stat', target: 'intelligence', operator: '>=', value: 40 },
    { type: 'quest_flag', target: 'master_quest_complete', operator: '==', value: true },
  ];

  if (dialogueManager.checkConditions(masterConditions)) {
    console.log('✓ Shows master craftsman dialogue: "Ye\'ve become a true artisan..."');
  }
  console.log('');

  // Scenario 7: Negative conditions (checking for absence)
  console.log('Scenario 7: Warning about missing tools');
  inventoryManager.clear(); // Remove all items

  const noToolsConditions: DialogueCondition[] = [
    { type: 'quest_flag', target: 'tutorial_complete', operator: '==', value: true },
    { type: 'inventory', target: 'pickaxe', operator: 'not_has', value: 1 },
  ];

  questFlags.set('tutorial_complete', true);

  if (dialogueManager.checkConditions(noToolsConditions)) {
    console.log('✓ Shows warning dialogue: "Where\'s yer pickaxe? Ye can\'t mine without one!"');
  }
  console.log('');

  console.log('=== Example Complete ===');
}

/**
 * Example: Choice-based dialogue with conditions
 */
export function exampleDialogueChoices() {
  const statSystem = new StatSystem();
  const inventoryManager = new InventoryManager();
  const dialogueManager = new DialogueManager(statSystem, inventoryManager);

  // Set up game state
  statSystem.setStat('strength', 50);
  inventoryManager.addItem('gold_coin', 100);

  console.log('\n=== Dialogue Choice Example ===\n');
  console.log('Player talks to merchant. Available choices depend on conditions:\n');

  // Choice 1: Always available
  const choice1Conditions: DialogueCondition[] = [];
  console.log('Choice 1: "What do you sell?" - Always available');
  console.log(`  Available: ${dialogueManager.checkConditions(choice1Conditions) ? '✓' : '✗'}\n`);

  // Choice 2: Requires gold
  const choice2Conditions: DialogueCondition[] = [
    { type: 'inventory', target: 'gold_coin', operator: '>=', value: 50 },
  ];
  console.log('Choice 2: "I\'ll buy a weapon" - Requires 50 gold');
  console.log(`  Available: ${dialogueManager.checkConditions(choice2Conditions) ? '✓' : '✗'}\n`);

  // Choice 3: Requires high strength
  const choice3Conditions: DialogueCondition[] = [
    { type: 'stat', target: 'strength', operator: '>=', value: 60 },
  ];
  console.log('Choice 3: "Show me legendary weapons" - Requires 60+ strength');
  console.log(`  Available: ${dialogueManager.checkConditions(choice3Conditions) ? '✗' : '✓'} (strength only 50)\n`);

  // Choice 4: Complex requirements
  const choice4Conditions: DialogueCondition[] = [
    { type: 'inventory', target: 'gold_coin', operator: '>=', value: 100 },
    { type: 'stat', target: 'strength', operator: '>=', value: 40 },
  ];
  console.log('Choice 4: "I want the best you have" - Requires 100 gold AND 40+ strength');
  console.log(`  Available: ${dialogueManager.checkConditions(choice4Conditions) ? '✓' : '✗'}\n`);

  console.log('=== Example Complete ===');
}

// Run examples if this file is executed directly
if (require.main === module) {
  exampleBjornDialogue();
  exampleDialogueChoices();
}
