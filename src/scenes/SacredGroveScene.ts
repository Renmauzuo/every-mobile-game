/**
 * SacredGroveScene - Ancient Power Dig Site (4x4 grid, harder)
 * 
 * Mystical relics imbued with the grove's ancient magic.
 * Unlocked through Ancient Tree Quest Arc completion.
 * 
 * Requirements covered:
 * - 1.3: Sacred Grove dig site
 * - 21.10: Sacred Grove unlocked through Ancient Tree Quest Arc
 * - 22.3: Puzzle completes when target arrangement matched
 * 
 * Tasks: 22.3
 */

import DigSiteScene from './DigSiteScene';
import { SACRED_GROVE_DATA } from '../data/digSites';

export default class SacredGroveScene extends DigSiteScene {
  constructor() {
    super('SacredGroveScene', SACRED_GROVE_DATA.puzzleConfig);
  }

  protected override onPuzzleSolved(): void {
    super.onPuzzleSolved();

    if (__DEV__) {
      console.log('Sacred Grove puzzle solved! Collection: Ancient Power Relics');
    }
  }
}
