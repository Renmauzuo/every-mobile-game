/**
 * Tests for RomanceNPCAdapter - Gender Preference NPC Adaptation System
 *
 * Validates Requirements:
 * - 4.3: Mentor NPCs have fixed gender regardless of preference
 * - 4.4: Romance NPCs adapt names, pronouns, and portraits to match preference
 * - 4.5: Archaeologist Romance NPC adapts presentation
 * - 4.6: Consistent NPC presentation throughout gameplay
 */

import { describe, it, expect } from 'vitest';
import {
  RomanceNPCAdapter,
  ROMANCE_NPC_DEFINITIONS,
  ROMANCE_NPC_IDS,
  MENTOR_NPC_IDS,
  PRONOUN_SETS,
} from './RomanceNPCAdapter';
import type { GenderPreference } from '../types';

describe('RomanceNPCAdapter', () => {
  const preferences: GenderPreference[] = ['men', 'women', 'everyone'];

  describe('Name variants per Romance NPC (Requirement 4.4)', () => {
    it('should return Alex when preference is men', () => {
      const adapter = new RomanceNPCAdapter('men');
      const npc = adapter.getAdaptedNPC('alex');
      expect(npc).not.toBeNull();
      expect(npc!.name).toBe('Alex');
    });

    it('should return Alexis when preference is women', () => {
      const adapter = new RomanceNPCAdapter('women');
      const npc = adapter.getAdaptedNPC('alex');
      expect(npc).not.toBeNull();
      expect(npc!.name).toBe('Alexis');
    });

    it('should return Alex when preference is everyone', () => {
      const adapter = new RomanceNPCAdapter('everyone');
      const npc = adapter.getAdaptedNPC('alex');
      expect(npc).not.toBeNull();
      expect(npc!.name).toBe('Alex');
    });

    it('should return Casey/Cameron name variants', () => {
      expect(new RomanceNPCAdapter('men').getAdaptedNPC('casey')!.name).toBe('Casey');
      expect(new RomanceNPCAdapter('women').getAdaptedNPC('casey')!.name).toBe('Cameron');
      expect(new RomanceNPCAdapter('everyone').getAdaptedNPC('casey')!.name).toBe('Casey');
    });

    it('should return River/Riley name variants', () => {
      expect(new RomanceNPCAdapter('men').getAdaptedNPC('river')!.name).toBe('River');
      expect(new RomanceNPCAdapter('women').getAdaptedNPC('river')!.name).toBe('Riley');
      expect(new RomanceNPCAdapter('everyone').getAdaptedNPC('river')!.name).toBe('River');
    });

    it('should return Morgan/Mercer name variants', () => {
      expect(new RomanceNPCAdapter('men').getAdaptedNPC('morgan')!.name).toBe('Morgan');
      expect(new RomanceNPCAdapter('women').getAdaptedNPC('morgan')!.name).toBe('Mercer');
      expect(new RomanceNPCAdapter('everyone').getAdaptedNPC('morgan')!.name).toBe('Morgan');
    });
  });

  describe('Pronoun sets per variant (Requirement 4.4)', () => {
    it('should assign he/him pronouns for men preference', () => {
      const adapter = new RomanceNPCAdapter('men');
      for (const id of ROMANCE_NPC_IDS) {
        const npc = adapter.getAdaptedNPC(id);
        expect(npc!.pronouns).toEqual(PRONOUN_SETS.male);
      }
    });

    it('should assign she/her pronouns for women preference', () => {
      const adapter = new RomanceNPCAdapter('women');
      for (const id of ROMANCE_NPC_IDS) {
        const npc = adapter.getAdaptedNPC(id);
        expect(npc!.pronouns).toEqual(PRONOUN_SETS.female);
      }
    });

    it('should assign they/them pronouns for everyone preference', () => {
      const adapter = new RomanceNPCAdapter('everyone');
      for (const id of ROMANCE_NPC_IDS) {
        const npc = adapter.getAdaptedNPC(id);
        expect(npc!.pronouns).toEqual(PRONOUN_SETS.nonbinary);
      }
    });

    it('should include complete pronoun set with subject, object, possessive, reflexive', () => {
      const adapter = new RomanceNPCAdapter('men');
      const npc = adapter.getAdaptedNPC('alex')!;
      expect(npc.pronouns.subject).toBe('he');
      expect(npc.pronouns.object).toBe('him');
      expect(npc.pronouns.possessive).toBe('his');
      expect(npc.pronouns.reflexive).toBe('himself');
    });
  });

  describe('Character portraits per gender preference (Requirement 4.4)', () => {
    it('should load male portrait keys for men preference', () => {
      const adapter = new RomanceNPCAdapter('men');
      expect(adapter.getPortraitKey('alex')).toBe('alex_male');
      expect(adapter.getPortraitKey('casey')).toBe('casey_male');
      expect(adapter.getPortraitKey('river')).toBe('river_male');
      expect(adapter.getPortraitKey('morgan')).toBe('morgan_male');
    });

    it('should load female portrait keys for women preference', () => {
      const adapter = new RomanceNPCAdapter('women');
      expect(adapter.getPortraitKey('alex')).toBe('alex_female');
      expect(adapter.getPortraitKey('casey')).toBe('casey_female');
      expect(adapter.getPortraitKey('river')).toBe('river_female');
      expect(adapter.getPortraitKey('morgan')).toBe('morgan_female');
    });

    it('should load nonbinary portrait keys for everyone preference', () => {
      const adapter = new RomanceNPCAdapter('everyone');
      expect(adapter.getPortraitKey('alex')).toBe('alex_nonbinary');
      expect(adapter.getPortraitKey('casey')).toBe('casey_nonbinary');
      expect(adapter.getPortraitKey('river')).toBe('river_nonbinary');
      expect(adapter.getPortraitKey('morgan')).toBe('morgan_nonbinary');
    });
  });

  describe('Mentor NPCs remain fixed (Requirement 4.3)', () => {
    it('should identify Mentor NPCs correctly', () => {
      const adapter = new RomanceNPCAdapter('men');
      for (const id of MENTOR_NPC_IDS) {
        expect(adapter.isMentorNPC(id)).toBe(true);
        expect(adapter.isRomanceNPC(id)).toBe(false);
      }
    });

    it('should return null when trying to adapt a Mentor NPC', () => {
      for (const pref of preferences) {
        const adapter = new RomanceNPCAdapter(pref);
        for (const id of MENTOR_NPC_IDS) {
          expect(adapter.getAdaptedNPC(id)).toBeNull();
          expect(adapter.getPortraitKey(id)).toBeNull();
          expect(adapter.getDisplayName(id)).toBeNull();
          expect(adapter.getPronouns(id)).toBeNull();
        }
      }
    });
  });

  describe('Archaeologist NPC adaptation (Requirement 4.5)', () => {
    it('should adapt the Archaeologist (alex) for all preferences', () => {
      for (const pref of preferences) {
        const adapter = new RomanceNPCAdapter(pref);
        const npc = adapter.getAdaptedNPC('alex');
        expect(npc).not.toBeNull();
        expect(npc!.id).toBe('alex');
        expect(npc!.location).toBe('Dig Sites');
      }
    });
  });

  describe('Consistent presentation (Requirement 4.6)', () => {
    it('should return the same result on multiple calls for the same NPC', () => {
      const adapter = new RomanceNPCAdapter('men');
      const first = adapter.getAdaptedNPC('alex');
      const second = adapter.getAdaptedNPC('alex');
      expect(first).toEqual(second);
      // Same reference from cache
      expect(first).toBe(second);
    });

    it('should return consistent data for all NPCs across multiple calls', () => {
      for (const pref of preferences) {
        const adapter = new RomanceNPCAdapter(pref);
        for (const id of ROMANCE_NPC_IDS) {
          const a = adapter.getAdaptedNPC(id);
          const b = adapter.getAdaptedNPC(id);
          expect(a).toBe(b);
        }
      }
    });
  });

  describe('getAllAdaptedNPCs', () => {
    it('should return all 4 Romance NPCs adapted', () => {
      for (const pref of preferences) {
        const adapter = new RomanceNPCAdapter(pref);
        const all = adapter.getAllAdaptedNPCs();
        expect(all).toHaveLength(4);
        expect(all.map(n => n.id)).toEqual(['alex', 'casey', 'river', 'morgan']);
      }
    });
  });

  describe('getDisplayName', () => {
    it('should return adapted name for Romance NPCs', () => {
      const adapter = new RomanceNPCAdapter('women');
      expect(adapter.getDisplayName('alex')).toBe('Alexis');
      expect(adapter.getDisplayName('casey')).toBe('Cameron');
      expect(adapter.getDisplayName('river')).toBe('Riley');
      expect(adapter.getDisplayName('morgan')).toBe('Mercer');
    });

    it('should return null for unknown NPC IDs', () => {
      const adapter = new RomanceNPCAdapter('men');
      expect(adapter.getDisplayName('unknown')).toBeNull();
    });
  });

  describe('getGenderPreference', () => {
    it('should return the preference the adapter was created with', () => {
      for (const pref of preferences) {
        const adapter = new RomanceNPCAdapter(pref);
        expect(adapter.getGenderPreference()).toBe(pref);
      }
    });
  });

  describe('Romance NPC definitions data integrity', () => {
    it('should have exactly 4 Romance NPC definitions', () => {
      expect(ROMANCE_NPC_DEFINITIONS).toHaveLength(4);
    });

    it('should have all required fields in every definition', () => {
      for (const def of ROMANCE_NPC_DEFINITIONS) {
        expect(def.id).toBeTruthy();
        expect(def.personality).toBeTruthy();
        expect(def.age).toBeTruthy();
        expect(def.location).toBeTruthy();
        expect(def.maleVariant).toBeDefined();
        expect(def.femaleVariant).toBeDefined();
        expect(def.nonbinaryVariant).toBeDefined();

        // Each variant must have complete data
        for (const variant of [def.maleVariant, def.femaleVariant, def.nonbinaryVariant]) {
          expect(variant.name).toBeTruthy();
          expect(variant.gender).toMatch(/^(male|female|nonbinary)$/);
          expect(variant.portraitKey).toBeTruthy();
          expect(variant.pronouns.subject).toBeTruthy();
          expect(variant.pronouns.object).toBeTruthy();
          expect(variant.pronouns.possessive).toBeTruthy();
          expect(variant.pronouns.reflexive).toBeTruthy();
        }
      }
    });

    it('should have unique NPC IDs', () => {
      const ids = ROMANCE_NPC_DEFINITIONS.map(d => d.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });
});
