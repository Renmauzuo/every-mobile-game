/**
 * ForestShrineScene - Nature Spirit Dig Site (3x3 grid)
 * 
 * Forest guardian spirits and nature totems theme.
 * Unlocked through exploration or Mentor NPC relationships.
 * 
 * Requirements covered:
 * - 1.3: Forest Shrine dig site
 * - 21.7: Forest Shrine unlocked through exploration or relationships
 * - 22.3: Puzzle completes when target arrangement matched
 * 
 * Tasks: 22.3
 */

import DigSiteScene from './DigSiteScene';
import { FOREST_SHRINE_DATA } from '../data/digSites';

export default class ForestShrineScene extends DigSiteScene {
  constructor() {
    super('ForestShrineScene', FOREST_SHRINE_DATA.puzzleConfig);
  }

  protected override onPuzzleSolved(): void {
    super.onPuzzleSolved();

    if (__DEV__) {
      console.log('Forest Shrine puzzle solved! Collection: Spirit Totems');
    }
  }
}
