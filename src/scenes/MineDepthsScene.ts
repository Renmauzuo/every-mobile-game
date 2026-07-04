/**
 * MineDepthsScene - Deep Mining Dig Site (4x4 grid, harder)
 * 
 * Geological wonders and dwarven relics theme.
 * Unlocked when Blacksmith relationship reaches level 4.
 * 
 * Requirements covered:
 * - 1.3: Mine Depths dig site
 * - 21.8: Mine Depths unlocked at Blacksmith level 4
 * - 22.3: Puzzle completes when target arrangement matched
 * 
 * Tasks: 22.3
 */

import DigSiteScene from './DigSiteScene';
import { MINE_DEPTHS_DATA } from '../data/digSites';

export default class MineDepthsScene extends DigSiteScene {
  constructor() {
    super('MineDepthsScene', MINE_DEPTHS_DATA.puzzleConfig);
  }

  protected override onPuzzleSolved(): void {
    super.onPuzzleSolved();

    if (__DEV__) {
      console.log('Mine Depths puzzle solved! Collection: Dwarven Relics');
    }
  }
}
