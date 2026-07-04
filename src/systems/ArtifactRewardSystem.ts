/**
 * ArtifactRewardSystem - Manages artifact discovery and collection completion
 * 
 * Handles awarding artifacts on puzzle completion, tracking collections,
 * and granting permanent stat bonuses when collections are completed.
 * 
 * Requirements covered:
 * - 21.7: Award artifact from dig site pool on puzzle completion
 * - 21.8: Unlock dig sites through relationship progression
 * - 21.9: Unlock Underwater Temple through quest completion
 * - 22.4: Touch input for tile dragging (handled by scene)
 * - 22.5: Mouse input for tile dragging (handled by scene)
 * - 23.1: Categorize artifacts (collectible, quest_item, functional, lore)
 * - 23.7: Award permanent stat bonuses on collection completion
 * 
 * Tasks: 22.2
 */

import { type PlayerStats, type Artifact, type DigSiteCollection } from '../types';
import { type DigSiteData, type DigSiteArtifact, getRandomArtifact } from '../data/digSites';

/**
 * Result of awarding an artifact on puzzle completion
 */
export interface ArtifactAwardResult {
  /** The artifact that was awarded */
  artifact: DigSiteArtifact;
  /** Whether this artifact was already discovered (duplicate) */
  isDuplicate: boolean;
  /** Whether this artifact completes the collection */
  completesCollection: boolean;
  /** Collection bonus if collection was just completed, or null */
  collectionBonus: { statType: keyof PlayerStats; statIncrease: number } | null;
  /** Lore text to display (artifact description) */
  loreText: string;
}

/**
 * ArtifactRewardSystem manages all artifact discovery, collection tracking,
 * and stat bonus application logic. It's stateless and operates on provided
 * save data arrays, making it easy to test and integrate.
 */
export class ArtifactRewardSystem {
  /**
   * Award an artifact from a dig site after puzzle completion.
   * Selects an undiscovered artifact if available, using luck to bias rarity.
   * If all artifacts are discovered, awards a random duplicate.
   * 
   * @param siteData - The dig site data (contains collection and artifact definitions)
   * @param discoveredArtifactIds - Array of already-discovered artifact IDs from save data
   * @param luckStat - Player's luck stat (affects rarity weighting)
   * @returns ArtifactAwardResult with the awarded artifact and collection status
   */
  awardArtifact(
    siteData: DigSiteData,
    discoveredArtifactIds: string[],
    luckStat: number
  ): ArtifactAwardResult {
    const collection = siteData.collection;
    const allArtifacts = collection.artifacts;

    // Find undiscovered artifacts for this site
    const undiscovered = allArtifacts.filter(
      a => !discoveredArtifactIds.includes(a.id)
    );

    let awardedArtifact: DigSiteArtifact;
    let isDuplicate = false;

    if (undiscovered.length > 0) {
      // Award an undiscovered artifact, weighted by luck toward rarer ones
      awardedArtifact = this.selectWeightedArtifact(undiscovered, luckStat);
    } else {
      // All discovered - award a random duplicate
      awardedArtifact = getRandomArtifact(siteData.siteId, luckStat) ?? allArtifacts[0]!;
      isDuplicate = true;
    }

    // Check if this new discovery completes the collection
    const newDiscoveredIds = isDuplicate
      ? discoveredArtifactIds
      : [...discoveredArtifactIds, awardedArtifact.id];

    const completesCollection = !isDuplicate && this.isCollectionComplete(
      collection,
      newDiscoveredIds
    );

    const collectionBonus = completesCollection
      ? collection.completionBonus
      : null;

    return {
      artifact: awardedArtifact,
      isDuplicate,
      completesCollection,
      collectionBonus,
      loreText: awardedArtifact.description,
    };
  }

  /**
   * Check if a collection is complete (all artifacts discovered)
   * 
   * @param collection - The collection definition
   * @param discoveredIds - Array of discovered artifact IDs
   * @returns true if all artifacts in the collection are discovered
   */
  isCollectionComplete(
    collection: { artifacts: DigSiteArtifact[] },
    discoveredIds: string[]
  ): boolean {
    return collection.artifacts.every(a => discoveredIds.includes(a.id));
  }

  /**
   * Get the number of discovered artifacts in a collection
   * 
   * @param collection - The collection definition
   * @param discoveredIds - Array of discovered artifact IDs
   * @returns Count of discovered artifacts in this collection
   */
  getCollectionProgress(
    collection: { artifacts: DigSiteArtifact[] },
    discoveredIds: string[]
  ): { discovered: number; total: number } {
    const discovered = collection.artifacts.filter(
      a => discoveredIds.includes(a.id)
    ).length;
    return { discovered, total: collection.artifacts.length };
  }

  /**
   * Select an artifact from a list weighted by rarity, biased by luck stat.
   * Higher luck increases the probability of getting rarer artifacts.
   * 
   * @param artifacts - Pool of artifacts to select from
   * @param luckStat - Player's luck stat (0-100)
   * @returns Selected artifact
   */
  private selectWeightedArtifact(
    artifacts: DigSiteArtifact[],
    luckStat: number
  ): DigSiteArtifact {
    if (artifacts.length === 1) return artifacts[0]!;

    const luckBonus = luckStat / 100; // 0.0 to 1.0

    // Rarity weights: luck increases chance of rarer items
    const rarityWeights: Record<string, number> = {
      common: 50 - (luckBonus * 15),
      uncommon: 30 + (luckBonus * 5),
      rare: 15 + (luckBonus * 7),
      very_rare: 5 + (luckBonus * 3),
    };

    // Build weighted pool from available artifacts
    const pool = artifacts.map(artifact => ({
      artifact,
      weight: rarityWeights[artifact.rarity] ?? 25,
    }));

    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalWeight;

    for (const item of pool) {
      roll -= item.weight;
      if (roll <= 0) return item.artifact;
    }

    // Fallback: return last item
    return artifacts[artifacts.length - 1]!;
  }

  /**
   * Create an Artifact save data object from a DigSiteArtifact definition.
   * Used to add newly discovered artifacts to the save data.
   * 
   * @param digSiteArtifact - The artifact definition from dig site data
   * @param collectionId - The collection this artifact belongs to
   * @param digSiteId - The dig site where it was found
   * @returns Artifact object for save data
   */
  createSaveArtifact(
    digSiteArtifact: DigSiteArtifact,
    collectionId: string,
    digSiteId: string
  ): Artifact {
    return {
      id: digSiteArtifact.id,
      name: digSiteArtifact.name,
      description: digSiteArtifact.description,
      collectionId,
      digSiteId,
      rarity: digSiteArtifact.rarity,
      iconKey: `artifact_${digSiteArtifact.id}`,
      discovered: true,
    };
  }

  /**
   * Create or update a DigSiteCollection save data object.
   * 
   * @param collectionData - The collection definition from dig site data
   * @param discoveredIds - All currently discovered artifact IDs
   * @returns DigSiteCollection object for save data
   */
  createSaveCollection(
    collectionData: { id: string; name: string; digSiteId: string; artifacts: DigSiteArtifact[]; completionBonus: { statType: keyof PlayerStats; statIncrease: number } },
    discoveredIds: string[]
  ): DigSiteCollection {
    const artifacts: Artifact[] = collectionData.artifacts.map(a => ({
      id: a.id,
      name: a.name,
      description: a.description,
      collectionId: collectionData.id,
      digSiteId: collectionData.digSiteId,
      rarity: a.rarity,
      iconKey: `artifact_${a.id}`,
      discovered: discoveredIds.includes(a.id),
    }));

    const isComplete = collectionData.artifacts.every(
      a => discoveredIds.includes(a.id)
    );

    return {
      id: collectionData.id,
      name: collectionData.name,
      digSiteId: collectionData.digSiteId,
      artifacts,
      completionBonus: collectionData.completionBonus,
      isComplete,
    };
  }
}
