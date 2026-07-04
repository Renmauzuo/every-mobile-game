/**
 * DigSiteUtils - Pure utility functions for dig site archaeology puzzles
 * 
 * Extracted from DigSiteScene for testability without Phaser dependencies.
 * 
 * Requirements covered:
 * - 12.8: Perception (intelligence) improves detection in puzzle mini-games
 * - 12.10: Luck improves drop rate for rare resources
 * - 21.12: Player stats affect archaeology outcomes
 * 
 * Tasks: 22.4
 */

/**
 * Artifact rarity tiers for dig site rewards.
 * Luck stat increases chance of rarer artifacts on puzzle completion.
 * (Requirement 12.10, 21.12)
 */
export type ArtifactRarity = 'common' | 'uncommon' | 'rare' | 'very_rare';

export interface ArtifactDropResult {
  rarity: ArtifactRarity;
  luckApplied: number;
}

/**
 * Calculate artifact rarity based on player luck stat.
 * Higher luck increases chance of rarer artifacts.
 * Base chances: common 50%, uncommon 30%, rare 15%, very_rare 5%
 * Luck shifts probability toward rarer outcomes.
 * (Task 22.4 - Requirement 12.10)
 */
export function calculateArtifactRarity(luck: number): ArtifactDropResult {
  // Luck bonus shifts probability: at 100 luck, +20% rare chance
  const luckBonus = luck / 100; // 0.0 to 1.0

  // Thresholds for rarity (cumulative from very_rare to common)
  const veryRareChance = 0.05 + (luckBonus * 0.15); // 5% base, up to 20% at 100 luck
  const rareChance = 0.15 + (luckBonus * 0.10);     // 15% base, up to 25% at 100 luck
  const uncommonChance = 0.30 + (luckBonus * 0.05); // 30% base, up to 35% at 100 luck
  // common fills the rest

  const roll = Math.random();

  let rarity: ArtifactRarity;
  if (roll < veryRareChance) {
    rarity = 'very_rare';
  } else if (roll < veryRareChance + rareChance) {
    rarity = 'rare';
  } else if (roll < veryRareChance + rareChance + uncommonChance) {
    rarity = 'uncommon';
  } else {
    rarity = 'common';
  }

  return { rarity, luckApplied: luck };
}

/**
 * Determine if perception hints should be shown based on intelligence stat.
 * At 50+ intelligence (perception), visual hints are displayed.
 * (Task 22.4 - Requirement 12.8)
 */
export function shouldShowPerceptionHints(intelligence: number): boolean {
  return intelligence >= 50;
}
