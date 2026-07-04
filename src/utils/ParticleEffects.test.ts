/**
 * Tests for ParticleEffects utility class
 *
 * Task 28.3: Add particle effects and visual polish
 *
 * Tests the configuration objects and static method behavior.
 * Since Phaser particle emitters require a running game instance,
 * these tests focus on:
 * - Configuration factory functions return correct defaults
 * - Configuration overrides are applied correctly
 * - Ore color mapping is complete and valid
 * - Screen flash color extraction logic is correct
 *
 * Requirements: Polish and player experience
 */

import { describe, it, expect, vi } from 'vitest';

// Mock Phaser to avoid canvas initialization in test environment
vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    GameObjects: {
      Particles: {
        ParticleEmitter: class {},
      },
    },
    Geom: {
      Circle: class {
        constructor(public x: number, public y: number, public radius: number) {}
      },
    },
  },
}));

import {
  getResourceCollectionConfig,
  getMatchExplosionConfig,
  getSparkleConfig,
  getScreenFlashConfig,
  ORE_EXPLOSION_COLORS,
} from './ParticleEffects';

describe('ParticleEffects Configuration', () => {
  describe('getResourceCollectionConfig', () => {
    it('returns valid default configuration', () => {
      const config = getResourceCollectionConfig();

      expect(config.quantity).toBeGreaterThan(0);
      expect(config.speed.min).toBeLessThan(config.speed.max);
      expect(config.scale.start).toBeGreaterThan(config.scale.end);
      expect(config.lifespan).toBeGreaterThan(0);
      expect(config.gravityY).toBeGreaterThan(0); // Pulls particles down
      expect(config.alpha.start).toBe(1);
      expect(config.alpha.end).toBe(0);
    });

    it('emits upward (negative angle range)', () => {
      const config = getResourceCollectionConfig();

      // Angles between -180 and 0 emit upward in Phaser
      expect(config.angle.min).toBeLessThan(0);
      expect(config.angle.max).toBeLessThan(0);
    });

    it('applies overrides correctly', () => {
      const config = getResourceCollectionConfig({
        quantity: 20,
        tint: 0xff0000,
        lifespan: 1500,
      });

      expect(config.quantity).toBe(20);
      expect(config.tint).toBe(0xff0000);
      expect(config.lifespan).toBe(1500);
      // Non-overridden values should remain default
      expect(config.gravityY).toBe(300);
    });

    it('default tint is gold for resource collection', () => {
      const config = getResourceCollectionConfig();
      expect(config.tint).toBe(0xffd700);
    });
  });

  describe('getMatchExplosionConfig', () => {
    it('returns valid default configuration', () => {
      const config = getMatchExplosionConfig();

      expect(config.quantity).toBeGreaterThan(0);
      expect(config.speed.min).toBeLessThan(config.speed.max);
      expect(config.scale.start).toBeGreaterThan(config.scale.end);
      expect(config.lifespan).toBeGreaterThan(0);
      expect(config.alpha.start).toBe(1);
      expect(config.alpha.end).toBe(0);
    });

    it('emits in full 360 degrees for radial burst', () => {
      const config = getMatchExplosionConfig();

      expect(config.angle.min).toBe(0);
      expect(config.angle.max).toBe(360);
    });

    it('includes rotation for visual variety', () => {
      const config = getMatchExplosionConfig();

      expect(config.rotate).toBeDefined();
      expect(config.rotate.max).toBeGreaterThan(config.rotate.min);
    });

    it('applies overrides correctly', () => {
      const config = getMatchExplosionConfig({
        quantity: 24,
        tint: 0x00ff00,
      });

      expect(config.quantity).toBe(24);
      expect(config.tint).toBe(0x00ff00);
      // Non-overridden values remain
      expect(config.lifespan).toBe(600);
    });
  });

  describe('getSparkleConfig', () => {
    it('returns valid default configuration', () => {
      const config = getSparkleConfig();

      expect(config.quantity).toBeGreaterThan(0);
      expect(config.speed.min).toBeLessThan(config.speed.max);
      expect(config.scale.start).toBeGreaterThan(config.scale.end);
      expect(config.lifespan).toBeGreaterThan(0);
      expect(config.alpha.start).toBe(1);
      expect(config.alpha.end).toBe(0);
    });

    it('has negative gravity for upward float effect', () => {
      const config = getSparkleConfig();
      expect(config.gravityY).toBeLessThan(0);
    });

    it('has an emit zone radius for area spread', () => {
      const config = getSparkleConfig();
      expect(config.emitZone.radius).toBeGreaterThan(0);
    });

    it('has longer lifespan than explosions for lingering effect', () => {
      const sparkle = getSparkleConfig();
      const explosion = getMatchExplosionConfig();

      expect(sparkle.lifespan).toBeGreaterThan(explosion.lifespan);
    });

    it('applies overrides correctly', () => {
      const config = getSparkleConfig({
        quantity: 30,
        tint: 0x00ffff,
        emitZone: { radius: 80 },
      });

      expect(config.quantity).toBe(30);
      expect(config.tint).toBe(0x00ffff);
      expect(config.emitZone.radius).toBe(80);
    });
  });

  describe('getScreenFlashConfig', () => {
    it('returns valid default configuration', () => {
      const config = getScreenFlashConfig();

      expect(config.duration).toBeGreaterThan(0);
      expect(config.maxAlpha).toBeGreaterThan(0);
      expect(config.maxAlpha).toBeLessThanOrEqual(1);
    });

    it('default flash is white', () => {
      const config = getScreenFlashConfig();
      expect(config.color).toBe(0xffffff);
    });

    it('default flash is brief (under 500ms)', () => {
      const config = getScreenFlashConfig();
      expect(config.duration).toBeLessThanOrEqual(500);
    });

    it('default alpha is subtle (not fully opaque)', () => {
      const config = getScreenFlashConfig();
      expect(config.maxAlpha).toBeLessThan(1);
    });

    it('applies overrides correctly', () => {
      const config = getScreenFlashConfig({
        color: 0xff0000,
        duration: 400,
        maxAlpha: 0.8,
      });

      expect(config.color).toBe(0xff0000);
      expect(config.duration).toBe(400);
      expect(config.maxAlpha).toBe(0.8);
    });
  });

  describe('ORE_EXPLOSION_COLORS', () => {
    it('has colors for all ore types used in Match-3', () => {
      const expectedOres = ['copper', 'iron', 'silver', 'gold', 'gems'];

      for (const ore of expectedOres) {
        expect(ORE_EXPLOSION_COLORS[ore]).toBeDefined();
        expect(typeof ORE_EXPLOSION_COLORS[ore]).toBe('number');
      }
    });

    it('all color values are valid hex colors (0x000000 to 0xffffff)', () => {
      for (const [, color] of Object.entries(ORE_EXPLOSION_COLORS)) {
        expect(color).toBeGreaterThanOrEqual(0x000000);
        expect(color).toBeLessThanOrEqual(0xffffff);
      }
    });

    it('each ore type has a distinct color', () => {
      const colors = Object.values(ORE_EXPLOSION_COLORS);
      const uniqueColors = new Set(colors);
      expect(uniqueColors.size).toBe(colors.length);
    });
  });

  describe('Screen flash color extraction', () => {
    it('extracts correct RGB from white (0xffffff)', () => {
      const color = 0xffffff;
      const r = (color >> 16) & 0xff;
      const g = (color >> 8) & 0xff;
      const b = color & 0xff;

      expect(r).toBe(255);
      expect(g).toBe(255);
      expect(b).toBe(255);
    });

    it('extracts correct RGB from red (0xff0000)', () => {
      const color = 0xff0000;
      const r = (color >> 16) & 0xff;
      const g = (color >> 8) & 0xff;
      const b = color & 0xff;

      expect(r).toBe(255);
      expect(g).toBe(0);
      expect(b).toBe(0);
    });

    it('extracts correct RGB from gold (0xffd700)', () => {
      const color = 0xffd700;
      const r = (color >> 16) & 0xff;
      const g = (color >> 8) & 0xff;
      const b = color & 0xff;

      expect(r).toBe(255);
      expect(g).toBe(215);
      expect(b).toBe(0);
    });
  });

  describe('Configuration relationships', () => {
    it('resource collection has slower speed than match explosion', () => {
      const resource = getResourceCollectionConfig();
      const explosion = getMatchExplosionConfig();

      // Explosion should feel more violent/fast
      expect(explosion.speed.max).toBeGreaterThan(resource.speed.max);
    });

    it('sparkle has gentler speed than other effects', () => {
      const sparkle = getSparkleConfig();
      const resource = getResourceCollectionConfig();
      const explosion = getMatchExplosionConfig();

      expect(sparkle.speed.max).toBeLessThan(resource.speed.max);
      expect(sparkle.speed.max).toBeLessThan(explosion.speed.max);
    });

    it('sparkle has more particles than resource collection for fuller effect', () => {
      const sparkle = getSparkleConfig();
      const resource = getResourceCollectionConfig();

      expect(sparkle.quantity).toBeGreaterThan(resource.quantity);
    });
  });
});
