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

// Future exports:
// export * from './mentorQuests';
// export * from './romanceQuests';

export {
  COMMUNITY_CENTER_ARC,
  ABANDONED_MINE_ARC,
  TOWN_FESTIVAL_ARC,
  ANCIENT_TREE_ARC,
  ALL_QUEST_ARCS
} from './questArcs';
