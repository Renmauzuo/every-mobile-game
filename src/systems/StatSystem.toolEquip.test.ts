/**
 * Unit tests for StatSystem tool equipping functionality
 * 
 * Validates Requirements:
 * - 13.1: Track equipped Tools for each Mini_Game type
 * - 13.2: Apply Tool performance bonuses during Mini_Game sessions
 * - 13.4: Better Tools improve Drop_Rate or performance (higher tier replaces lower)
 * - 13.5: Tools have multiple quality tiers with increasing benefits
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { StatSystem, getToolTier, getToolStatBonus, getLocationToolStat, ToolLocationId } from './StatSystem';

describe('StatSystem - Tool Equipping', () => {
  let statSystem: StatSystem;

  beforeEach(() => {
    statSystem = new StatSystem();
  });

  describe('getToolTier', () => {
    it('should return tier 1 for copper tools', () => {
      expect(getToolTier('tool_copper_pickaxe')).toBe(1);
      expect(getToolTier('tool_copper_hoe')).toBe(1);
      expect(getToolTier('tool_copper_fishing_rod')).toBe(1);
    });

    it('should return tier 2 for iron tools', () => {
      expect(getToolTier('tool_iron_pickaxe')).toBe(2);
      expect(getToolTier('tool_iron_hoe')).toBe(2);
    });

    it('should return tier 3 for silver tools', () => {
      expect(getToolTier('tool_silver_pickaxe')).toBe(3);
      expect(getToolTier('tool_silver_reading_glass')).toBe(3);
    });

    it('should return tier 4 for gold tools', () => {
      expect(getToolTier('tool_gold_pickaxe')).toBe(4);
      expect(getToolTier('tool_gold_brush_set')).toBe(4);
    });

    it('should return 0 for unrecognized tool IDs', () => {
      expect(getToolTier('unknown_tool')).toBe(0);
      expect(getToolTier('')).toBe(0);
    });
  });

  describe('getToolStatBonus', () => {
    it('should return +5 for tier 1', () => {
      expect(getToolStatBonus(1)).toBe(5);
    });

    it('should return +10 for tier 2', () => {
      expect(getToolStatBonus(2)).toBe(10);
    });

    it('should return +15 for tier 3', () => {
      expect(getToolStatBonus(3)).toBe(15);
    });

    it('should return +20 for tier 4', () => {
      expect(getToolStatBonus(4)).toBe(20);
    });

    it('should return 0 for invalid tiers', () => {
      expect(getToolStatBonus(0)).toBe(0);
      expect(getToolStatBonus(5)).toBe(0);
    });
  });

  describe('getLocationToolStat', () => {
    it('should map mine to strength', () => {
      expect(getLocationToolStat('mine')).toBe('strength');
    });

    it('should map garden to strength', () => {
      expect(getLocationToolStat('garden')).toBe('strength');
    });

    it('should map fishing_dock to speed', () => {
      expect(getLocationToolStat('fishing_dock')).toBe('speed');
    });

    it('should map library to intelligence', () => {
      expect(getLocationToolStat('library')).toBe('intelligence');
    });

    it('should map forest to strength', () => {
      expect(getLocationToolStat('forest')).toBe('strength');
    });

    it('should map studio to intelligence', () => {
      expect(getLocationToolStat('studio')).toBe('intelligence');
    });
  });

  describe('equipTool', () => {
    it('should equip a valid tool to a location', () => {
      const result = statSystem.equipTool('mine', 'tool_copper_pickaxe');
      expect(result).toBe(true);
      expect(statSystem.getEquippedTool('mine')).toBe('tool_copper_pickaxe');
    });

    it('should allow equipping tools to all locations', () => {
      expect(statSystem.equipTool('mine', 'tool_copper_pickaxe')).toBe(true);
      expect(statSystem.equipTool('garden', 'tool_copper_hoe')).toBe(true);
      expect(statSystem.equipTool('fishing_dock', 'tool_copper_fishing_rod')).toBe(true);
      expect(statSystem.equipTool('library', 'tool_copper_reading_glass')).toBe(true);
      expect(statSystem.equipTool('forest', 'tool_copper_foraging_basket')).toBe(true);
      expect(statSystem.equipTool('studio', 'tool_copper_brush_set')).toBe(true);
    });

    it('should reject a tool that does not match the location type', () => {
      // Trying to equip a pickaxe at the garden
      const result = statSystem.equipTool('garden', 'tool_copper_pickaxe');
      expect(result).toBe(false);
      expect(statSystem.getEquippedTool('garden')).toBeUndefined();
    });

    it('should reject a tool with unrecognized tier', () => {
      const result = statSystem.equipTool('mine', 'tool_unknown_pickaxe');
      expect(result).toBe(false);
    });

    it('should replace lower tier tool with higher tier tool', () => {
      statSystem.equipTool('mine', 'tool_copper_pickaxe');
      expect(statSystem.getEquippedTool('mine')).toBe('tool_copper_pickaxe');

      const result = statSystem.equipTool('mine', 'tool_iron_pickaxe');
      expect(result).toBe(true);
      expect(statSystem.getEquippedTool('mine')).toBe('tool_iron_pickaxe');
    });

    it('should not replace a tool with the same tier', () => {
      statSystem.equipTool('mine', 'tool_copper_pickaxe');
      // Try equipping another copper pickaxe (same tier)
      const result = statSystem.equipTool('mine', 'tool_copper_pickaxe');
      expect(result).toBe(false);
    });

    it('should not replace higher tier tool with lower tier tool', () => {
      statSystem.equipTool('mine', 'tool_gold_pickaxe');
      const result = statSystem.equipTool('mine', 'tool_copper_pickaxe');
      expect(result).toBe(false);
      expect(statSystem.getEquippedTool('mine')).toBe('tool_gold_pickaxe');
    });

    it('should handle progressive tier upgrades', () => {
      expect(statSystem.equipTool('library', 'tool_copper_reading_glass')).toBe(true);
      expect(statSystem.equipTool('library', 'tool_iron_reading_glass')).toBe(true);
      expect(statSystem.equipTool('library', 'tool_silver_reading_glass')).toBe(true);
      expect(statSystem.equipTool('library', 'tool_gold_reading_glass')).toBe(true);
      expect(statSystem.getEquippedTool('library')).toBe('tool_gold_reading_glass');
    });
  });

  describe('stat bonus application', () => {
    it('should apply copper tool bonus (+5) to stats', () => {
      const baseStat = statSystem.getStat('strength');
      statSystem.equipTool('mine', 'tool_copper_pickaxe');
      expect(statSystem.getStat('strength')).toBe(baseStat + 5);
    });

    it('should apply iron tool bonus (+10) to stats', () => {
      const baseStat = statSystem.getStat('strength');
      statSystem.equipTool('mine', 'tool_iron_pickaxe');
      expect(statSystem.getStat('strength')).toBe(baseStat + 10);
    });

    it('should apply silver tool bonus (+15) to stats', () => {
      const baseStat = statSystem.getStat('strength');
      statSystem.equipTool('mine', 'tool_silver_pickaxe');
      expect(statSystem.getStat('strength')).toBe(baseStat + 15);
    });

    it('should apply gold tool bonus (+20) to stats', () => {
      const baseStat = statSystem.getStat('strength');
      statSystem.equipTool('mine', 'tool_gold_pickaxe');
      expect(statSystem.getStat('strength')).toBe(baseStat + 20);
    });

    it('should apply tool bonuses to the correct stat per location', () => {
      statSystem.equipTool('fishing_dock', 'tool_copper_fishing_rod');
      expect(statSystem.getStat('speed')).toBe(15); // 10 base + 5 tool

      statSystem.equipTool('library', 'tool_iron_reading_glass');
      expect(statSystem.getStat('intelligence')).toBe(20); // 10 base + 10 tool
    });

    it('should stack tool bonuses from multiple locations affecting the same stat', () => {
      // mine, garden, and forest all give strength
      statSystem.equipTool('mine', 'tool_copper_pickaxe');       // +5 strength
      statSystem.equipTool('garden', 'tool_copper_hoe');          // +5 strength
      statSystem.equipTool('forest', 'tool_copper_foraging_basket'); // +5 strength
      expect(statSystem.getStat('strength')).toBe(25); // 10 base + 5 + 5 + 5
    });

    it('should cap stats at 100 even with tool bonuses', () => {
      statSystem.setStat('strength', 95);
      statSystem.equipTool('mine', 'tool_gold_pickaxe'); // +20 would be 115
      expect(statSystem.getStat('strength')).toBe(100);
    });

    it('should combine tool bonuses with temporary boosts', () => {
      statSystem.equipTool('mine', 'tool_copper_pickaxe'); // +5 strength
      statSystem.applyTempBoost('strength', 10, 3);        // +10 strength temp
      expect(statSystem.getStat('strength')).toBe(25);     // 10 base + 10 temp + 5 tool
    });

    it('should not affect base stats when equipping tools', () => {
      statSystem.equipTool('mine', 'tool_gold_pickaxe');
      expect(statSystem.getBaseStats().strength).toBe(10); // base unchanged
    });

    it('should update stats when tool is upgraded', () => {
      statSystem.equipTool('mine', 'tool_copper_pickaxe'); // +5
      expect(statSystem.getStat('strength')).toBe(15);

      statSystem.equipTool('mine', 'tool_iron_pickaxe');   // +10 (replaces +5)
      expect(statSystem.getStat('strength')).toBe(20);
    });
  });

  describe('unequipTool', () => {
    it('should remove an equipped tool', () => {
      statSystem.equipTool('mine', 'tool_copper_pickaxe');
      const unequipped = statSystem.unequipTool('mine');
      expect(unequipped).toBe('tool_copper_pickaxe');
      expect(statSystem.getEquippedTool('mine')).toBeUndefined();
    });

    it('should return undefined if no tool is equipped', () => {
      const unequipped = statSystem.unequipTool('mine');
      expect(unequipped).toBeUndefined();
    });

    it('should remove the stat bonus when tool is unequipped', () => {
      statSystem.equipTool('mine', 'tool_copper_pickaxe');
      expect(statSystem.getStat('strength')).toBe(15);

      statSystem.unequipTool('mine');
      expect(statSystem.getStat('strength')).toBe(10);
    });
  });

  describe('getEquippedTools', () => {
    it('should return empty record when no tools equipped', () => {
      expect(statSystem.getEquippedTools()).toEqual({});
    });

    it('should return all equipped tools as a record', () => {
      statSystem.equipTool('mine', 'tool_copper_pickaxe');
      statSystem.equipTool('garden', 'tool_iron_hoe');
      
      const tools = statSystem.getEquippedTools();
      expect(tools).toEqual({
        mine: 'tool_copper_pickaxe',
        garden: 'tool_iron_hoe',
      });
    });
  });

  describe('loadEquippedTools', () => {
    it('should load equipped tools from save data', () => {
      statSystem.loadEquippedTools({
        mine: 'tool_silver_pickaxe',
        library: 'tool_gold_reading_glass',
      });

      expect(statSystem.getEquippedTool('mine')).toBe('tool_silver_pickaxe');
      expect(statSystem.getEquippedTool('library')).toBe('tool_gold_reading_glass');
    });

    it('should ignore invalid location keys in save data', () => {
      statSystem.loadEquippedTools({
        mine: 'tool_copper_pickaxe',
        invalid_location: 'tool_copper_something',
      });

      expect(statSystem.getEquippedTool('mine')).toBe('tool_copper_pickaxe');
      expect(Object.keys(statSystem.getEquippedTools())).toHaveLength(1);
    });

    it('should clear previously equipped tools when loading', () => {
      statSystem.equipTool('mine', 'tool_gold_pickaxe');
      statSystem.loadEquippedTools({ garden: 'tool_iron_hoe' });

      expect(statSystem.getEquippedTool('mine')).toBeUndefined();
      expect(statSystem.getEquippedTool('garden')).toBe('tool_iron_hoe');
    });
  });

  describe('getToolBonusForLocation', () => {
    it('should return undefined if no tool equipped at location', () => {
      expect(statSystem.getToolBonusForLocation('mine')).toBeUndefined();
    });

    it('should return correct stat and amount for equipped tool', () => {
      statSystem.equipTool('mine', 'tool_silver_pickaxe');
      const bonus = statSystem.getToolBonusForLocation('mine');
      expect(bonus).toEqual({ stat: 'strength', amount: 15 });
    });

    it('should return correct bonus for fishing dock', () => {
      statSystem.equipTool('fishing_dock', 'tool_gold_fishing_rod');
      const bonus = statSystem.getToolBonusForLocation('fishing_dock');
      expect(bonus).toEqual({ stat: 'speed', amount: 20 });
    });
  });

  describe('resetToDefaults clears tools', () => {
    it('should clear all equipped tools on reset', () => {
      statSystem.equipTool('mine', 'tool_gold_pickaxe');
      statSystem.equipTool('garden', 'tool_silver_hoe');
      
      statSystem.resetToDefaults();
      
      expect(statSystem.getEquippedTool('mine')).toBeUndefined();
      expect(statSystem.getEquippedTool('garden')).toBeUndefined();
      expect(statSystem.getEquippedTools()).toEqual({});
    });
  });
});
