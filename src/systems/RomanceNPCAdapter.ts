/**
 * RomanceNPCAdapter - Adapts Romance NPC presentation based on player's Gender Preference
 *
 * Requirements covered:
 * - 4.3: Mentor_NPCs SHALL have fixed gender, age, and presentation regardless of Gender_Preference
 * - 4.4: Romance_NPCs SHALL adapt names, pronouns, and character portraits to match Gender_Preference
 * - 4.5: The Archaeologist Romance_NPC SHALL adapt presentation to match Gender_Preference
 * - 4.6: Consistent NPC presentation throughout gameplay based on initial Gender_Preference selection
 *
 * Design:
 * - Player selects preference at game start: "Interested in: Men / Women / Everyone"
 * - Romance NPCs adapt presentation: name variant, pronouns (he/she/they), character portrait
 * - Base personality and dialogue content remains consistent across presentations
 * - Mentor NPCs do not adapt (fixed characters)
 */

import { GenderPreference } from '../types';

// ============================================================================
// Pronoun Set Definition
// ============================================================================

/**
 * Complete pronoun set for an NPC presentation
 */
export interface PronounSet {
  subject: string;   // he, she, they
  object: string;    // him, her, them
  possessive: string; // his, her, their
  reflexive: string;  // himself, herself, themself
}

export const PRONOUN_SETS: Record<'male' | 'female' | 'nonbinary', PronounSet> = {
  male: { subject: 'he', object: 'him', possessive: 'his', reflexive: 'himself' },
  female: { subject: 'she', object: 'her', possessive: 'her', reflexive: 'herself' },
  nonbinary: { subject: 'they', object: 'them', possessive: 'their', reflexive: 'themself' },
};

// ============================================================================
// Romance NPC Variant Definitions
// ============================================================================

/**
 * A single presentation variant of a Romance NPC
 */
export interface RomanceNPCVariant {
  name: string;
  gender: 'male' | 'female' | 'nonbinary';
  pronouns: PronounSet;
  portraitKey: string;
}

/**
 * Complete definition of a Romance NPC with all presentation variants
 */
export interface RomanceNPCDefinition {
  id: string;
  personality: string;
  age: string;
  location: string;
  /** Variant shown when player is interested in men */
  maleVariant: RomanceNPCVariant;
  /** Variant shown when player is interested in women */
  femaleVariant: RomanceNPCVariant;
  /** Variant shown when player is interested in everyone (nonbinary presentation) */
  nonbinaryVariant: RomanceNPCVariant;
}

/**
 * The adapted presentation of a Romance NPC for the current player's preference
 */
export interface AdaptedRomanceNPC {
  id: string;
  name: string;
  gender: 'male' | 'female' | 'nonbinary';
  pronouns: PronounSet;
  portraitKey: string;
  personality: string;
  age: string;
  location: string;
}

// ============================================================================
// Romance NPC Roster Data
// ============================================================================

/**
 * All Romance NPC definitions with their presentation variants.
 *
 * Name variants per the design doc:
 * - Alex/Alexis (Archaeologist) - Dig Sites
 * - Casey/Cameron (Writer) - Library/Studio
 * - River/Riley (Wildlife Photographer) - Garden/Forest
 * - Morgan/Mercer (Traveling Merchant) - Town/Mine
 */
export const ROMANCE_NPC_DEFINITIONS: RomanceNPCDefinition[] = [
  {
    id: 'alex',
    personality: 'Adventurous, curious, intellectual',
    age: 'Late 20s',
    location: 'Dig Sites',
    maleVariant: {
      name: 'Alex',
      gender: 'male',
      pronouns: PRONOUN_SETS.male,
      portraitKey: 'alex_male',
    },
    femaleVariant: {
      name: 'Alexis',
      gender: 'female',
      pronouns: PRONOUN_SETS.female,
      portraitKey: 'alex_female',
    },
    nonbinaryVariant: {
      name: 'Alex',
      gender: 'nonbinary',
      pronouns: PRONOUN_SETS.nonbinary,
      portraitKey: 'alex_nonbinary',
    },
  },
  {
    id: 'casey',
    personality: 'Thoughtful, artistic, introverted',
    age: 'Early 30s',
    location: 'Library/Studio',
    maleVariant: {
      name: 'Casey',
      gender: 'male',
      pronouns: PRONOUN_SETS.male,
      portraitKey: 'casey_male',
    },
    femaleVariant: {
      name: 'Cameron',
      gender: 'female',
      pronouns: PRONOUN_SETS.female,
      portraitKey: 'casey_female',
    },
    nonbinaryVariant: {
      name: 'Casey',
      gender: 'nonbinary',
      pronouns: PRONOUN_SETS.nonbinary,
      portraitKey: 'casey_nonbinary',
    },
  },
  {
    id: 'river',
    personality: 'Free-spirited, nature-loving, optimistic',
    age: 'Mid 20s',
    location: 'Garden/Forest',
    maleVariant: {
      name: 'River',
      gender: 'male',
      pronouns: PRONOUN_SETS.male,
      portraitKey: 'river_male',
    },
    femaleVariant: {
      name: 'Riley',
      gender: 'female',
      pronouns: PRONOUN_SETS.female,
      portraitKey: 'river_female',
    },
    nonbinaryVariant: {
      name: 'River',
      gender: 'nonbinary',
      pronouns: PRONOUN_SETS.nonbinary,
      portraitKey: 'river_nonbinary',
    },
  },
  {
    id: 'morgan',
    personality: 'Charismatic, worldly, mysterious',
    age: 'Early 30s',
    location: 'Town/Mine',
    maleVariant: {
      name: 'Morgan',
      gender: 'male',
      pronouns: PRONOUN_SETS.male,
      portraitKey: 'morgan_male',
    },
    femaleVariant: {
      name: 'Mercer',
      gender: 'female',
      pronouns: PRONOUN_SETS.female,
      portraitKey: 'morgan_female',
    },
    nonbinaryVariant: {
      name: 'Morgan',
      gender: 'nonbinary',
      pronouns: PRONOUN_SETS.nonbinary,
      portraitKey: 'morgan_nonbinary',
    },
  },
];

// ============================================================================
// Mentor NPC IDs (for reference - these are NEVER adapted)
// ============================================================================

export const MENTOR_NPC_IDS = ['bjorn', 'rosemary', 'aldous', 'marina', 'finn', 'celeste'] as const;

export const ROMANCE_NPC_IDS = ['alex', 'casey', 'river', 'morgan'] as const;

// ============================================================================
// RomanceNPCAdapter Class
// ============================================================================

/**
 * Adapts Romance NPC data based on the player's gender preference.
 *
 * Usage:
 *   const adapter = new RomanceNPCAdapter(saveData.genderPreference);
 *   const npc = adapter.getAdaptedNPC('alex');
 *   console.log(npc.name); // "Alex", "Alexis", or "Alex" depending on preference
 *   console.log(npc.pronouns.subject); // "he", "she", or "they"
 *   console.log(npc.portraitKey); // "alex_male", "alex_female", or "alex_nonbinary"
 */
export class RomanceNPCAdapter {
  private genderPreference: GenderPreference;
  private adaptedCache: Map<string, AdaptedRomanceNPC> = new Map();

  constructor(genderPreference: GenderPreference) {
    this.genderPreference = genderPreference;
  }

  /**
   * Get the adapted presentation of a Romance NPC based on gender preference.
   * Returns null if the NPC ID is not a Romance NPC.
   *
   * @param npcId - Romance NPC identifier (e.g., 'alex', 'casey', 'river', 'morgan')
   * @returns Adapted NPC data or null if not a Romance NPC
   */
  getAdaptedNPC(npcId: string): AdaptedRomanceNPC | null {
    // Check cache first for consistent presentation (Requirement 4.6)
    if (this.adaptedCache.has(npcId)) {
      return this.adaptedCache.get(npcId)!;
    }

    const definition = ROMANCE_NPC_DEFINITIONS.find(def => def.id === npcId);
    if (!definition) {
      return null;
    }

    const variant = this.selectVariant(definition);
    const adapted: AdaptedRomanceNPC = {
      id: definition.id,
      name: variant.name,
      gender: variant.gender,
      pronouns: variant.pronouns,
      portraitKey: variant.portraitKey,
      personality: definition.personality,
      age: definition.age,
      location: definition.location,
    };

    this.adaptedCache.set(npcId, adapted);
    return adapted;
  }

  /**
   * Get all adapted Romance NPCs for the current preference.
   * @returns Array of all adapted Romance NPCs
   */
  getAllAdaptedNPCs(): AdaptedRomanceNPC[] {
    return ROMANCE_NPC_DEFINITIONS.map(def => this.getAdaptedNPC(def.id)!);
  }

  /**
   * Check if a given NPC ID is a Romance NPC (adaptable).
   * @param npcId - NPC identifier
   * @returns true if NPC is a Romance NPC
   */
  isRomanceNPC(npcId: string): boolean {
    return (ROMANCE_NPC_IDS as readonly string[]).includes(npcId);
  }

  /**
   * Check if a given NPC ID is a Mentor NPC (fixed, never adapted).
   * Requirement 4.3: Mentor NPCs have fixed gender regardless of preference.
   *
   * @param npcId - NPC identifier
   * @returns true if NPC is a Mentor NPC
   */
  isMentorNPC(npcId: string): boolean {
    return (MENTOR_NPC_IDS as readonly string[]).includes(npcId);
  }

  /**
   * Get the portrait key for a Romance NPC, adapted to the current preference.
   * Returns null if not a Romance NPC.
   *
   * @param npcId - Romance NPC identifier
   * @returns Portrait asset key or null
   */
  getPortraitKey(npcId: string): string | null {
    const adapted = this.getAdaptedNPC(npcId);
    return adapted ? adapted.portraitKey : null;
  }

  /**
   * Get the adapted display name for a Romance NPC.
   * Returns null if not a Romance NPC.
   *
   * @param npcId - Romance NPC identifier
   * @returns Adapted name or null
   */
  getDisplayName(npcId: string): string | null {
    const adapted = this.getAdaptedNPC(npcId);
    return adapted ? adapted.name : null;
  }

  /**
   * Get the pronoun set for a Romance NPC.
   * Returns null if not a Romance NPC.
   *
   * @param npcId - Romance NPC identifier
   * @returns Pronoun set or null
   */
  getPronouns(npcId: string): PronounSet | null {
    const adapted = this.getAdaptedNPC(npcId);
    return adapted ? adapted.pronouns : null;
  }

  /**
   * Get the current gender preference setting.
   */
  getGenderPreference(): GenderPreference {
    return this.genderPreference;
  }

  /**
   * Select the appropriate variant based on gender preference.
   *
   * Mapping:
   * - 'men' → maleVariant (player attracted to men, show male presentation)
   * - 'women' → femaleVariant (player attracted to women, show female presentation)
   * - 'everyone' → nonbinaryVariant (player attracted to everyone, show nonbinary presentation)
   */
  private selectVariant(definition: RomanceNPCDefinition): RomanceNPCVariant {
    switch (this.genderPreference) {
      case 'men':
        return definition.maleVariant;
      case 'women':
        return definition.femaleVariant;
      case 'everyone':
        return definition.nonbinaryVariant;
    }
  }
}
