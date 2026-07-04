/**
 * UnderwaterTempleScene - Ocean Temple Dig Site (4x4 grid, harder)
 * 
 * Submerged temple of sea gods theme with sacred treasures.
 * Unlocked when Fishing Dock Mentor reaches level 4 and quest completes.
 * 
 * Requirements covered:
 * - 1.3: Underwater Temple dig site
 * - 21.9: Underwater Temple unlocked at Fishing Dock Mentor level 4 + quest
 * - 22.3: Puzzle completes when target arrangement matched
 * 
 * Tasks: 22.3
 */

import DigSiteScene from './DigSiteScene';
import { UNDERWATER_TEMPLE_DATA } from '../data/digSites';

export default class UnderwaterTempleScene extends DigSiteScene {
  constructor() {
    super('UnderwaterTempleScene', UNDERWATER_TEMPLE_DATA.puzzleConfig);
  }

  protected override onPuzzleSolved(): void {
    super.onPuzzleSolved();

    if (__DEV__) {
      console.log('Underwater Temple puzzle solved! Collection: Sea Temple Treasures');
    }
  }
}
