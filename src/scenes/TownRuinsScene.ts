/**
 * TownRuinsScene - Starter Dig Site (3x3 grid)
 * 
 * Available at game start. Ancient civilization theme with
 * coins and currency artifacts.
 * 
 * Requirements covered:
 * - 1.3: Town Ruins dig site
 * - 21.2: Town Ruins available at game start
 * - 22.3: Puzzle completes when target arrangement matched
 * 
 * Tasks: 22.3
 */

import DigSiteScene from './DigSiteScene';
import { TOWN_RUINS_DATA } from '../data/digSites';

export default class TownRuinsScene extends DigSiteScene {
  constructor() {
    super('TownRuinsScene', TOWN_RUINS_DATA.puzzleConfig);
  }

  protected override onPuzzleSolved(): void {
    super.onPuzzleSolved();

    if (__DEV__) {
      console.log('Town Ruins puzzle solved! Collection: Ancient Coins');
    }
  }
}
