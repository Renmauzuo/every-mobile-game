/**
 * OldLibraryBasementScene - Scholarly Dig Site (3x3 grid)
 * 
 * Knowledge and ancient manuscript theme with lost manuscripts
 * artifact collection.
 * 
 * Requirements covered:
 * - 1.3: Old Library Basement dig site
 * - 22.3: Puzzle completes when target arrangement matched
 * 
 * Tasks: 22.3
 */

import DigSiteScene from './DigSiteScene';
import { OLD_LIBRARY_BASEMENT_DATA } from '../data/digSites';

export default class OldLibraryBasementScene extends DigSiteScene {
  constructor() {
    super('OldLibraryBasementScene', OLD_LIBRARY_BASEMENT_DATA.puzzleConfig);
  }

  protected override onPuzzleSolved(): void {
    super.onPuzzleSolved();

    if (__DEV__) {
      console.log('Old Library Basement puzzle solved! Collection: Lost Manuscripts');
    }
  }
}
