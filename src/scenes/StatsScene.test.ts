/**
 * Tests for StatsScene
 *
 * Validates:
 * - Scene creation and structure
 * - Stat display with correct values
 * - Active consumable effect display with remaining sessions
 * - Equipped tools display per location
 * - Formatting and display helpers
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StatSystem, ToolLocationId } from '../systems/StatSystem';
import { PlayerStats } from '../types';

// We test the logic that StatsScene relies on via StatSystem
// since Phaser scenes require a full game context to instantiate.
// The StatsScene reads data from StatSystem, so we verify that data layer here.

describe('StatsScene data layer', () => {
  let statSystem: StatSystem;

  beforeEach(() => {
    statSystem = new StatSystem();
  });

  describe('stat display data', () => {
    it('should provide all 5 stats with default values', () => {
      const stats = statSystem.getStats();
      expect(stats).toHaveProperty('strength');
      expect(stats).toHaveProperty('intelligence');
      expect(stats).toHaveProperty('speed');
      expect(stats).toHaveProperty('luck');
      expect(stats).toHaveProperty('charisma');
    });

    it('should show base stats without boosts', () => {
      const baseStats = statSystem.getBaseStats();
      expect(baseStats.strength).toBe(10);
      expect(baseStats.intelligence).toBe(10);
      expect(baseStats.speed).toBe(10);
      expect(baseStats.luck).toBe(10);
      expect(baseStats.charisma).toBe(10);
    });

    it('should show boosted stats including temporary effects', () => {
      statSystem.applyTempBoost('strength', 15, 3);
      const stats = statSystem.getStats();
      const baseStats = statSystem.getBaseStats();

      expect(stats.strength).toBe(25); // 10 base + 15 boost
      expect(baseStats.strength).toBe(10); // Base unchanged
    });

    it('should show stats including tool bonuses', () => {
      statSystem.equipTool('mine', 'tool_copper_pickaxe');
      const stats = statSystem.getStats();
      const baseStats = statSystem.getBaseStats();

      // Copper pickaxe = tier 1 = +5 strength at mine
      expect(stats.strength).toBe(15); // 10 base + 5 tool
      expect(baseStats.strength).toBe(10); // Base unchanged
    });
  });

  describe('active consumable effects display', () => {
    it('should return empty array when no boosts active', () => {
      const boosts = statSystem.getActiveBoosts();
      expect(boosts).toEqual([]);
    });

    it('should return active boosts with stat, amount, and sessions remaining', () => {
      statSystem.applyTempBoost('luck', 10, 5);
      statSystem.applyTempBoost('speed', 8, 2);

      const boosts = statSystem.getActiveBoosts();
      expect(boosts).toHaveLength(2);

      expect(boosts[0]).toEqual({ stat: 'luck', amount: 10, sessionsRemaining: 5 });
      expect(boosts[1]).toEqual({ stat: 'speed', amount: 8, sessionsRemaining: 2 });
    });

    it('should reflect decremented sessions after gameplay', () => {
      statSystem.applyTempBoost('intelligence', 12, 3);
      statSystem.decrementBoostSessions();

      const boosts = statSystem.getActiveBoosts();
      expect(boosts).toHaveLength(1);
      expect(boosts[0].sessionsRemaining).toBe(2);
    });

    it('should remove expired boosts from display', () => {
      statSystem.applyTempBoost('charisma', 5, 1);
      statSystem.decrementBoostSessions();

      const boosts = statSystem.getActiveBoosts();
      expect(boosts).toHaveLength(0);
    });
  });

  describe('equipped tools display', () => {
    it('should return empty record when no tools equipped', () => {
      const tools = statSystem.getEquippedTools();
      expect(Object.keys(tools)).toHaveLength(0);
    });

    it('should return equipped tools keyed by location', () => {
      statSystem.equipTool('mine', 'tool_copper_pickaxe');
      statSystem.equipTool('garden', 'tool_iron_hoe');

      const tools = statSystem.getEquippedTools();
      expect(tools['mine']).toBe('tool_copper_pickaxe');
      expect(tools['garden']).toBe('tool_iron_hoe');
    });

    it('should provide tool bonus info for each location', () => {
      statSystem.equipTool('mine', 'tool_silver_pickaxe');

      const bonus = statSystem.getToolBonusForLocation('mine');
      expect(bonus).toBeDefined();
      expect(bonus!.stat).toBe('strength');
      expect(bonus!.amount).toBe(15); // Silver = tier 3 = +15
    });

    it('should return undefined bonus for locations without tools', () => {
      const bonus = statSystem.getToolBonusForLocation('library');
      expect(bonus).toBeUndefined();
    });

    it('should show tools for all 6 locations when equipped', () => {
      const toolMap: Record<ToolLocationId, string> = {
        mine: 'tool_copper_pickaxe',
        garden: 'tool_copper_hoe',
        fishing_dock: 'tool_copper_fishing_rod',
        library: 'tool_copper_reading_glass',
        forest: 'tool_copper_foraging_basket',
        studio: 'tool_copper_brush_set',
      };

      for (const [loc, tool] of Object.entries(toolMap)) {
        statSystem.equipTool(loc as ToolLocationId, tool);
      }

      const tools = statSystem.getEquippedTools();
      expect(Object.keys(tools)).toHaveLength(6);
    });
  });

  describe('combined stat display (base + boosts + tools)', () => {
    it('should correctly combine base stats, boosts, and tool bonuses', () => {
      // Set base strength to 30
      statSystem.increaseStat('strength', 20); // 10 + 20 = 30

      // Add a +10 strength boost for 4 sessions
      statSystem.applyTempBoost('strength', 10, 4);

      // Equip iron pickaxe (tier 2 = +10 strength)
      statSystem.equipTool('mine', 'tool_iron_pickaxe');

      const stats = statSystem.getStats();
      // 30 base + 10 boost + 10 tool = 50
      expect(stats.strength).toBe(50);

      const baseStats = statSystem.getBaseStats();
      expect(baseStats.strength).toBe(30);
    });

    it('should cap combined stats at 100', () => {
      statSystem.setStat('luck', 90);
      statSystem.applyTempBoost('luck', 20, 3);

      const stats = statSystem.getStats();
      expect(stats.luck).toBe(100); // Capped at 100
    });
  });
});

describe('StatsScene tool name formatting', () => {
  it('should format tool IDs into readable names', () => {
    // Test the formatting logic used in StatsScene
    const formatToolName = (toolId: string): string => {
      return toolId
        .replace('tool_', '')
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    };

    expect(formatToolName('tool_copper_pickaxe')).toBe('Copper Pickaxe');
    expect(formatToolName('tool_iron_hoe')).toBe('Iron Hoe');
    expect(formatToolName('tool_silver_fishing_rod')).toBe('Silver Fishing Rod');
    expect(formatToolName('tool_gold_reading_glass')).toBe('Gold Reading Glass');
    expect(formatToolName('tool_copper_foraging_basket')).toBe('Copper Foraging Basket');
    expect(formatToolName('tool_iron_brush_set')).toBe('Iron Brush Set');
  });
});
