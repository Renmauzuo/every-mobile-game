/**
 * Quest Data Module
 * 
 * Exports all quest data for the game, including tutorial quests,
 * mentor quests, romance quests, and quest arc data.
 */

export {
  QUEST_TOOL_TROUBLE,
  QUEST_GETTING_STARTED,
  QUEST_MEET_NEIGHBORS,
  TUTORIAL_QUEST_CHAIN,
  TUTORIAL_QUEST_PROGRESSION,
  TUTORIAL_LOCATION_UNLOCKS,
  isTutorialComplete,
  getNextTutorialQuest,
  getUnlockedLocations,
} from './tutorialQuests';

// Future exports:
// export * from './mentorQuests';
// export * from './romanceQuests';
// export * from './questArcs';
