/**
 * Dig Site Data - Artifact Collections and Site Configurations
 * 
 * Defines artifact collections for each dig site with themes, rarities,
 * and completion stat bonuses.
 * 
 * Requirements covered:
 * - 1.3: Multiple dig sites (Town Ruins, Old Library Basement, Forest Shrine, Mine Depths, Underwater Temple, Sacred Grove)
 * - 21.10: Sacred Grove unlock through Ancient Tree Quest Arc
 * - 21.11: (implied) Artifact collections per site
 * - 22.6: Track move count and completion time
 * - 23.6: Themed collections with stat bonuses
 * - 23.7: Collection completion awards permanent stat bonuses
 * 
 * Tasks: 22.3
 */

import { type PlayerStats, type ResourceRarity } from '../types';
import { type DigSitePuzzleConfig } from '../scenes/DigSiteScene';

// ============================================================================
// Artifact and Collection Interfaces
// ============================================================================

export interface DigSiteArtifact {
  id: string;
  name: string;
  description: string;
  rarity: ResourceRarity;
  type: 'collectible' | 'quest_item' | 'functional' | 'lore';
}

export interface DigSiteCollectionData {
  id: string;
  name: string;
  theme: string;
  digSiteId: string;
  artifacts: DigSiteArtifact[];
  completionBonus: {
    statType: keyof PlayerStats;
    statIncrease: number;
  };
}

export interface DigSiteData {
  siteId: string;
  siteName: string;
  sceneKey: string;
  puzzleConfig: DigSitePuzzleConfig;
  collection: DigSiteCollectionData;
}

// ============================================================================
// Town Ruins - Starter site (Requirement 21.2: available at game start)
// Theme: Ancient Civilization Artifacts
// ============================================================================

export const TOWN_RUINS_DATA: DigSiteData = {
  siteId: 'town_ruins',
  siteName: 'Town Ruins',
  sceneKey: 'TownRuinsScene',
  puzzleConfig: {
    siteId: 'town_ruins',
    siteName: 'Town Ruins',
    gridSize: 3,
    tileColors: [
      0xc9a55a, 0xb8944a, 0xa7833a,
      0x967230, 0x856126, 0x74501c,
      0x634012, 0x523008, 0x412000,
    ],
    tileSymbols: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
    backgroundColor: '#3d2b1f',
    accentColor: 0xc9a55a,
  },
  collection: {
    id: 'ancient_coins_set',
    name: 'Ancient Coins Collection',
    theme: 'Coins and currency from the town\'s founding era',
    digSiteId: 'town_ruins',
    artifacts: [
      { id: 'tr_copper_coin', name: 'Copper Founder\'s Coin', description: 'A worn copper coin bearing the town founder\'s likeness.', rarity: 'common', type: 'collectible' },
      { id: 'tr_silver_denarius', name: 'Silver Denarius', description: 'A silver trade coin used in the town\'s early markets.', rarity: 'common', type: 'collectible' },
      { id: 'tr_merchant_token', name: 'Merchant\'s Token', description: 'A brass token granting access to the old trading guild.', rarity: 'common', type: 'collectible' },
      { id: 'tr_gold_sovereign', name: 'Gold Sovereign', description: 'A rare gold coin minted for the town\'s centennial celebration.', rarity: 'uncommon', type: 'collectible' },
      { id: 'tr_tax_seal', name: 'Tax Collector\'s Seal', description: 'An official seal used to mark tax payments in the old records.', rarity: 'uncommon', type: 'collectible' },
      { id: 'tr_jeweled_medallion', name: 'Jeweled Medallion', description: 'An ornate medallion worn by the town council members.', rarity: 'rare', type: 'collectible' },
      { id: 'tr_treasury_key', name: 'Treasury Key Fragment', description: 'Part of the key to the old town treasury vault.', rarity: 'rare', type: 'quest_item' },
    ],
    completionBonus: { statType: 'luck', statIncrease: 5 },
  },
};

// ============================================================================
// Old Library Basement - Knowledge and Scrolls theme
// ============================================================================

export const OLD_LIBRARY_BASEMENT_DATA: DigSiteData = {
  siteId: 'old_library_basement',
  siteName: 'Old Library Basement',
  sceneKey: 'OldLibraryBasementScene',
  puzzleConfig: {
    siteId: 'old_library_basement',
    siteName: 'Old Library Basement',
    gridSize: 3,
    tileColors: [
      0x4a3728, 0x5c4a3a, 0x6e5d4c,
      0x3b2d20, 0x2d2118, 0x8b7355,
      0x7a6245, 0x695138, 0x58402b,
    ],
    tileSymbols: ['📜', '📖', '🔮', '🕯️', '📚', '🗝️', '🪶', '📿', '⚗️'],
    backgroundColor: '#1a1410',
    accentColor: 0x8b7355,
  },
  collection: {
    id: 'lost_manuscripts',
    name: 'Lost Manuscripts Collection',
    theme: 'Ancient texts and scholarly artifacts from the original library',
    digSiteId: 'old_library_basement',
    artifacts: [
      { id: 'lb_torn_scroll', name: 'Torn Alchemist\'s Scroll', description: 'A fragmented scroll containing partial alchemical formulas.', rarity: 'common', type: 'lore' },
      { id: 'lb_inkwell', name: 'Crystal Inkwell', description: 'A delicate inkwell once used by the head librarian.', rarity: 'common', type: 'collectible' },
      { id: 'lb_quill_set', name: 'Phoenix Feather Quill Set', description: 'Three ornate quills said to never run dry.', rarity: 'common', type: 'collectible' },
      { id: 'lb_cipher_disc', name: 'Cipher Disc', description: 'A brass disc used to decode encrypted library records.', rarity: 'uncommon', type: 'functional' },
      { id: 'lb_bound_journal', name: 'Leather-Bound Journal', description: 'A personal journal of the library\'s founder with town secrets.', rarity: 'uncommon', type: 'lore' },
      { id: 'lb_star_map', name: 'Celestial Star Map', description: 'An ancient map showing constellations visible from the town.', rarity: 'uncommon', type: 'collectible' },
      { id: 'lb_grimoire_page', name: 'Grimoire Page', description: 'A page from a legendary grimoire, still faintly glowing.', rarity: 'rare', type: 'collectible' },
      { id: 'lb_sealing_wax', name: 'Enchanted Sealing Wax', description: 'Wax that reveals hidden messages when warmed.', rarity: 'rare', type: 'quest_item' },
    ],
    completionBonus: { statType: 'intelligence', statIncrease: 5 },
  },
};

// ============================================================================
// Forest Shrine - Nature and Spirit theme (Requirement 21.7)
// ============================================================================

export const FOREST_SHRINE_DATA: DigSiteData = {
  siteId: 'forest_shrine',
  siteName: 'Forest Shrine',
  sceneKey: 'ForestShrineScene',
  puzzleConfig: {
    siteId: 'forest_shrine',
    siteName: 'Forest Shrine',
    gridSize: 3,
    tileColors: [
      0x2d5a27, 0x3d7a37, 0x4d9a47,
      0x1d4a17, 0x5dba57, 0x6dca67,
      0x0d3a07, 0x7dda77, 0x8dea87,
    ],
    tileSymbols: ['🌿', '🍃', '🌸', '🦌', '🌳', '🍄', '🦉', '💧', '🌙'],
    backgroundColor: '#0f2a0f',
    accentColor: 0x4d9a47,
  },
  collection: {
    id: 'spirit_totems',
    name: 'Spirit Totems Collection',
    theme: 'Carved totems representing forest guardian spirits',
    digSiteId: 'forest_shrine',
    artifacts: [
      { id: 'fs_deer_totem', name: 'Deer Spirit Totem', description: 'A small wooden carving of a deer with antlers entwined in vines.', rarity: 'common', type: 'collectible' },
      { id: 'fs_owl_totem', name: 'Owl Spirit Totem', description: 'A stone owl figure with eyes of polished amber.', rarity: 'common', type: 'collectible' },
      { id: 'fs_fox_totem', name: 'Fox Spirit Totem', description: 'A clay fox figure in mid-leap, painted in natural dyes.', rarity: 'common', type: 'collectible' },
      { id: 'fs_wolf_totem', name: 'Wolf Spirit Totem', description: 'A carved wolf howling at an invisible moon.', rarity: 'uncommon', type: 'collectible' },
      { id: 'fs_bear_totem', name: 'Bear Spirit Totem', description: 'A large wooden bear carved from ancient heartwood.', rarity: 'uncommon', type: 'collectible' },
      { id: 'fs_spirit_bell', name: 'Spirit Summoning Bell', description: 'A small bronze bell that rings with an ethereal tone.', rarity: 'rare', type: 'functional' },
      { id: 'fs_grove_map', name: 'Sacred Grove Map', description: 'A bark-cloth map showing the path to the Sacred Grove.', rarity: 'rare', type: 'quest_item' },
    ],
    completionBonus: { statType: 'speed', statIncrease: 5 },
  },
};

// ============================================================================
// Mine Depths - Geological and Dwarven theme (Requirement 21.8)
// ============================================================================

export const MINE_DEPTHS_DATA: DigSiteData = {
  siteId: 'mine_depths',
  siteName: 'Mine Depths',
  sceneKey: 'MineDepthsScene',
  puzzleConfig: {
    siteId: 'mine_depths',
    siteName: 'Mine Depths',
    gridSize: 4,
    tileColors: [
      0x4a4a5a, 0x5a5a6a, 0x6a6a7a, 0x7a7a8a,
      0x3a3a4a, 0x8a8a9a, 0x2a2a3a, 0x9a9aaa,
      0x1a1a2a, 0xaaaabc, 0x0a0a1a, 0xbbbbcc,
      0x606078, 0x707088, 0x808098, 0x9090a8,
    ],
    tileSymbols: [
      '⛏️', '💎', '🪨', '⚒️',
      '🔦', '💰', '🧱', '🪙',
      '⚙️', '🔩', '🗡️', '🛡️',
      '🏺', '⚱️', '🪬', '🔶',
    ],
    backgroundColor: '#0a0a14',
    accentColor: 0x7a7a8a,
  },
  collection: {
    id: 'dwarven_relics',
    name: 'Dwarven Relics Collection',
    theme: 'Ancient mining tools and treasures from deep tunnels',
    digSiteId: 'mine_depths',
    artifacts: [
      { id: 'md_ore_sample', name: 'Prismatic Ore Sample', description: 'A chunk of ore that shimmers with multiple colors under light.', rarity: 'common', type: 'collectible' },
      { id: 'md_iron_helmet', name: 'Rusted Miner\'s Helmet', description: 'A helmet with a faded lantern bracket, worn by deep miners.', rarity: 'common', type: 'collectible' },
      { id: 'md_chisel_set', name: 'Master Carver\'s Chisels', description: 'A set of precision chisels used for gem cutting.', rarity: 'common', type: 'collectible' },
      { id: 'md_geode_heart', name: 'Geode Heart', description: 'A perfectly split geode revealing amethyst crystals within.', rarity: 'uncommon', type: 'collectible' },
      { id: 'md_map_fragment', name: 'Deep Tunnel Map Fragment', description: 'Part of a map showing tunnels below the known mine levels.', rarity: 'uncommon', type: 'lore' },
      { id: 'md_golden_pick', name: 'Golden Pickaxe Head', description: 'An ornamental pickaxe head awarded to the mine\'s champion.', rarity: 'uncommon', type: 'collectible' },
      { id: 'md_crystal_lamp', name: 'Eternal Crystal Lamp', description: 'A crystal that glows faintly without any power source.', rarity: 'rare', type: 'functional' },
      { id: 'md_forge_blueprint', name: 'Ancient Forge Blueprint', description: 'Plans for a legendary forge capable of working star-metal.', rarity: 'rare', type: 'quest_item' },
    ],
    completionBonus: { statType: 'strength', statIncrease: 5 },
  },
};

// ============================================================================
// Underwater Temple - Oceanic and Mystical theme (Requirement 21.9)
// ============================================================================

export const UNDERWATER_TEMPLE_DATA: DigSiteData = {
  siteId: 'underwater_temple',
  siteName: 'Underwater Temple',
  sceneKey: 'UnderwaterTempleScene',
  puzzleConfig: {
    siteId: 'underwater_temple',
    siteName: 'Underwater Temple',
    gridSize: 4,
    tileColors: [
      0x1a4a7a, 0x2a5a8a, 0x3a6a9a, 0x4a7aaa,
      0x0a3a6a, 0x5a8aba, 0x6a9aca, 0x7aaada,
      0x003060, 0x8abaea, 0x9acafa, 0xaadaff,
      0x205080, 0x306090, 0x4070a0, 0x5080b0,
    ],
    tileSymbols: [
      '🐚', '🐠', '🦈', '🐙',
      '🪸', '🌊', '⚓', '🔱',
      '🧜', '💠', '🫧', '🦪',
      '🐋', '🏛️', '🗿', '🌀',
    ],
    backgroundColor: '#0a1a2a',
    accentColor: 0x4a7aaa,
  },
  collection: {
    id: 'sea_temple_treasures',
    name: 'Sea Temple Treasures Collection',
    theme: 'Sacred objects from a submerged temple of the sea gods',
    digSiteId: 'underwater_temple',
    artifacts: [
      { id: 'ut_coral_idol', name: 'Coral Sea Idol', description: 'A small idol carved from living coral, still faintly warm.', rarity: 'common', type: 'collectible' },
      { id: 'ut_pearl_rosary', name: 'Pearl Prayer Beads', description: 'A string of perfectly matched pearls used in temple rituals.', rarity: 'common', type: 'collectible' },
      { id: 'ut_shell_horn', name: 'Conch Shell Horn', description: 'A large conch that produces a haunting melody when blown.', rarity: 'common', type: 'collectible' },
      { id: 'ut_tide_glass', name: 'Tideglass Lens', description: 'A lens that reveals hidden currents and underwater paths.', rarity: 'uncommon', type: 'functional' },
      { id: 'ut_barnacle_chest', name: 'Barnacle-Encrusted Chest', description: 'A small chest covered in centuries of sea growth.', rarity: 'uncommon', type: 'collectible' },
      { id: 'ut_trident_shard', name: 'Trident Shard', description: 'A broken piece of a legendary trident, still crackling with energy.', rarity: 'uncommon', type: 'collectible' },
      { id: 'ut_water_crystal', name: 'Abyssal Water Crystal', description: 'A crystal containing water from the deepest ocean trench.', rarity: 'rare', type: 'collectible' },
      { id: 'ut_sea_crown', name: 'Crown of the Tide Priest', description: 'A coral and gold crown worn by the temple\'s high priest.', rarity: 'rare', type: 'quest_item' },
    ],
    completionBonus: { statType: 'speed', statIncrease: 5 },
  },
};

// ============================================================================
// Sacred Grove - Mystical/Ancient Power theme (Requirement 21.10)
// Unlocked through Ancient Tree Quest Arc
// ============================================================================

export const SACRED_GROVE_DATA: DigSiteData = {
  siteId: 'sacred_grove',
  siteName: 'Sacred Grove',
  sceneKey: 'SacredGroveScene',
  puzzleConfig: {
    siteId: 'sacred_grove',
    siteName: 'Sacred Grove',
    gridSize: 4,
    tileColors: [
      0xd4af37, 0xe4bf47, 0xf4cf57, 0xc49f27,
      0xb48f17, 0xa47f07, 0xffd700, 0xeec900,
      0xdab800, 0xc9a700, 0xb89600, 0xa78500,
      0x967400, 0x856300, 0x745200, 0x634100,
    ],
    tileSymbols: [
      '🌟', '✨', '🌺', '🦋',
      '🌙', '☀️', '🌈', '🔮',
      '🪷', '🕊️', '💫', '🌀',
      '🏵️', '⭐', '🌠', '🍀',
    ],
    backgroundColor: '#1a0f2e',
    accentColor: 0xd4af37,
  },
  collection: {
    id: 'ancient_power_relics',
    name: 'Ancient Power Relics Collection',
    theme: 'Relics imbued with the Sacred Grove\'s ancient magic',
    digSiteId: 'sacred_grove',
    artifacts: [
      { id: 'sg_seed_of_life', name: 'Seed of Life', description: 'A golden seed that pulses with vital energy.', rarity: 'common', type: 'collectible' },
      { id: 'sg_moon_stone', name: 'Moonstone Fragment', description: 'A piece of stone that glows softly under moonlight.', rarity: 'common', type: 'collectible' },
      { id: 'sg_vine_bracelet', name: 'Living Vine Bracelet', description: 'A bracelet woven from vines that still grow slowly.', rarity: 'common', type: 'collectible' },
      { id: 'sg_sun_dial', name: 'Ancient Sun Dial', description: 'A sundial that casts shadows pointing to hidden places.', rarity: 'uncommon', type: 'collectible' },
      { id: 'sg_spirit_gem', name: 'Spirit Resonance Gem', description: 'A gem that vibrates in the presence of spiritual energy.', rarity: 'uncommon', type: 'functional' },
      { id: 'sg_tree_ring', name: 'Heartwood Ring', description: 'A ring carved from the heartwood of the Ancient Tree itself.', rarity: 'uncommon', type: 'collectible' },
      { id: 'sg_star_map', name: 'Celestial Convergence Map', description: 'A map showing the alignment of stars during the grove\'s creation.', rarity: 'rare', type: 'lore' },
      { id: 'sg_crown_of_thorns', name: 'Crown of the Grove Guardian', description: 'A crown of living thorns and flowers, worn by the grove\'s protector.', rarity: 'rare', type: 'quest_item' },
    ],
    completionBonus: { statType: 'charisma', statIncrease: 5 },
  },
};

// ============================================================================
// All Dig Sites Export
// ============================================================================

/** All dig site data indexed by site ID */
export const ALL_DIG_SITES: Record<string, DigSiteData> = {
  town_ruins: TOWN_RUINS_DATA,
  old_library_basement: OLD_LIBRARY_BASEMENT_DATA,
  forest_shrine: FOREST_SHRINE_DATA,
  mine_depths: MINE_DEPTHS_DATA,
  underwater_temple: UNDERWATER_TEMPLE_DATA,
  sacred_grove: SACRED_GROVE_DATA,
};

/** Get dig site data by ID */
export function getDigSiteData(siteId: string): DigSiteData | undefined {
  return ALL_DIG_SITES[siteId];
}

/** Get all artifact IDs for a dig site */
export function getArtifactIds(siteId: string): string[] {
  const site = ALL_DIG_SITES[siteId];
  if (!site) return [];
  return site.collection.artifacts.map(a => a.id);
}

/** Get a random artifact from a dig site based on rarity weights */
export function getRandomArtifact(siteId: string, luckStat: number = 10): DigSiteArtifact | undefined {
  const site = ALL_DIG_SITES[siteId];
  if (!site) return undefined;

  const artifacts = site.collection.artifacts;
  // Weight by rarity - luck increases chance of rarer items
  const luckBonus = luckStat / 100; // 0.0 to 1.0
  const weights: Record<ResourceRarity, number> = {
    common: 50 - (luckBonus * 15),
    uncommon: 30 + (luckBonus * 5),
    rare: 15 + (luckBonus * 7),
    very_rare: 5 + (luckBonus * 3),
  };

  // Build weighted pool
  const pool: { artifact: DigSiteArtifact; weight: number }[] = artifacts.map(a => ({
    artifact: a,
    weight: weights[a.rarity],
  }));

  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;

  for (const item of pool) {
    roll -= item.weight;
    if (roll <= 0) return item.artifact;
  }

  return artifacts[0];
}
