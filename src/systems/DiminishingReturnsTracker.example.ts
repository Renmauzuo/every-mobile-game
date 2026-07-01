/**
 * Example usage of DiminishingReturnsTracker
 * 
 * This file demonstrates how to integrate the DiminishingReturnsTracker
 * with the game's mini-game systems and save/load functionality.
 */

import { DiminishingReturnsTracker } from './DiminishingReturnsTracker';
import { RelationshipSystem } from './RelationshipSystem';

/**
 * Example 1: Basic usage in a mini-game session
 */
function exampleMiniGameSession() {
  const tracker = new DiminishingReturnsTracker();
  const relationshipSystem = new RelationshipSystem();
  
  // Player is playing at the Mine location
  const locationId = 'mine';
  const mentorNpcId = 'bjorn'; // Blacksmith NPC
  
  // Get the Mentor NPC's relationship level
  const npcLevel = relationshipSystem.getMentorLevel(mentorNpcId);
  
  // Check current drop rate modifier before playing
  const dropRateModifier = tracker.getDropRateModifier(locationId, npcLevel);
  console.log(`Current drop rate: ${dropRateModifier}%`);
  
  // Record the play session
  tracker.recordPlay(locationId);
  
  // The drop rate modifier can be used to scale rewards
  // For example, if base rewards are [5, 10, 15] resources:
  const baseRewards = [5, 10, 15];
  const actualRewards = baseRewards.map(r => Math.floor(r * (dropRateModifier / 100)));
  console.log(`Actual rewards: ${actualRewards}`);
}

/**
 * Example 2: Daily reset at game startup
 */
function exampleDailyReset() {
  const tracker = new DiminishingReturnsTracker();
  
  // Load saved data
  const savedData = {
    playCountsByLocation: [['mine', 8], ['garden', 5]],
    lastResetTimestamp: Date.now() - 86400000, // 24 hours ago
  };
  tracker.importData(savedData);
  
  // Check if a day has passed (simplified example)
  const oneDayInMs = 86400000;
  const timeSinceReset = Date.now() - tracker.getLastResetTimestamp();
  
  if (timeSinceReset >= oneDayInMs) {
    console.log('A day has passed, performing daily reset...');
    tracker.dailyReset();
  }
}

/**
 * Example 3: Integration with save system
 */
function exampleSaveLoad() {
  const tracker = new DiminishingReturnsTracker();
  
  // Simulate some gameplay
  tracker.recordPlay('mine');
  tracker.recordPlay('mine');
  tracker.recordPlay('mine');
  tracker.recordPlay('garden');
  
  // Export data for saving
  const saveData = tracker.exportData();
  console.log('Save data:', saveData);
  
  // Save to localStorage (in actual implementation, this would be part of SaveSystem)
  localStorage.setItem('diminishingReturns', JSON.stringify(saveData));
  
  // Load from localStorage
  const loadedData = JSON.parse(localStorage.getItem('diminishingReturns') || '{}');
  
  // Create a new tracker and import the saved data
  const newTracker = new DiminishingReturnsTracker();
  newTracker.importData(loadedData);
  
  console.log('Loaded play counts:');
  console.log('Mine:', newTracker.getPlayCount('mine'));
  console.log('Garden:', newTracker.getPlayCount('garden'));
}

/**
 * Example 4: Showing progression through relationship levels
 */
function exampleRelationshipProgression() {
  const tracker = new DiminishingReturnsTracker();
  const locationId = 'mine';
  
  console.log('=== Relationship Level Progression ===');
  
  // Simulate plays at different relationship levels
  for (let level = 0; level <= 6; level++) {
    tracker.dailyReset(); // Reset for new example
    
    console.log(`\nRelationship Level ${level}:`);
    
    // Play until we hit the 25% tier
    let playCount = 0;
    let previousModifier = 100;
    
    while (playCount < 40) { // Arbitrary limit
      const currentModifier = tracker.getDropRateModifier(locationId, level);
      
      if (currentModifier !== previousModifier) {
        console.log(`  After ${playCount} plays: ${currentModifier}% drop rate`);
        previousModifier = currentModifier;
      }
      
      tracker.recordPlay(locationId);
      playCount++;
      
      // Stop after hitting 25% tier
      if (currentModifier === 25 && playCount > 20) {
        break;
      }
    }
  }
}

/**
 * Example 5: Multiple locations simultaneously
 */
function exampleMultipleLocations() {
  const tracker = new DiminishingReturnsTracker();
  const relationshipSystem = new RelationshipSystem();
  
  // Different locations with different Mentor NPCs
  const locations = [
    { id: 'mine', npcId: 'bjorn', name: 'Mine' },
    { id: 'garden', npcId: 'rosemary', name: 'Garden' },
    { id: 'library', npcId: 'aldous', name: 'Library' },
  ];
  
  console.log('=== Multiple Locations ===');
  
  // Simulate varied play patterns
  tracker.recordPlay('mine');
  tracker.recordPlay('mine');
  tracker.recordPlay('mine');
  tracker.recordPlay('mine');
  tracker.recordPlay('mine');
  tracker.recordPlay('mine'); // 6 plays - should hit 50% tier
  
  tracker.recordPlay('garden');
  tracker.recordPlay('garden'); // 2 plays - still at 100%
  
  tracker.recordPlay('library'); // 1 play - 100%
  
  // Display status for all locations
  locations.forEach(location => {
    const npcLevel = relationshipSystem.getMentorLevel(location.npcId);
    const playCount = tracker.getPlayCount(location.id);
    const dropRate = tracker.getDropRateModifier(location.id, npcLevel);
    
    console.log(`${location.name}: ${playCount} plays, ${dropRate}% drop rate (NPC level ${npcLevel})`);
  });
}

// Run examples (commented out to avoid execution during import)
// exampleMiniGameSession();
// exampleDailyReset();
// exampleSaveLoad();
// exampleRelationshipProgression();
// exampleMultipleLocations();
