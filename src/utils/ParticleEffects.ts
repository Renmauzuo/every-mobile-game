/**
 * ParticleEffects - Reusable particle effect utilities for visual polish
 *
 * Task 28.3: Add particle effects and visual polish
 *
 * Provides static methods for spawning various particle effects using
 * Phaser's particle emitter system. Each method returns a configuration
 * object or spawns particles directly on a given scene.
 *
 * Effects:
 * - Resource collection burst (coins/items flying up)
 * - Match-3 explosion (radial burst when tiles are cleared)
 * - Sparkle effect (for crafting success, quest completion)
 * - Screen flash (complement to existing fade transitions)
 *
 * Requirements: Polish and player experience
 */

import Phaser from 'phaser';
import { Z_LAYERS } from './constants';

// ============================================================================
// Particle Configuration Types
// ============================================================================

/**
 * Configuration for a resource collection particle burst effect.
 * Emits particles upward in an arc, simulating items being collected.
 */
export interface ResourceCollectionConfig {
  /** Number of particles to emit */
  quantity: number;
  /** Particle speed range */
  speed: { min: number; max: number };
  /** Particle scale range */
  scale: { start: number; end: number };
  /** Particle lifespan in ms */
  lifespan: number;
  /** Gravity applied to particles (positive = downward) */
  gravityY: number;
  /** Tint color for particles */
  tint: number;
  /** Emission angle range in degrees (upward arc) */
  angle: { min: number; max: number };
  /** Alpha fade */
  alpha: { start: number; end: number };
}

/**
 * Configuration for a match-3 explosion particle burst.
 * Emits particles radially outward from the match center.
 */
export interface MatchExplosionConfig {
  /** Number of particles to emit */
  quantity: number;
  /** Particle speed range (radial) */
  speed: { min: number; max: number };
  /** Particle scale range */
  scale: { start: number; end: number };
  /** Particle lifespan in ms */
  lifespan: number;
  /** Tint color for particles */
  tint: number;
  /** Full 360-degree emission */
  angle: { min: number; max: number };
  /** Alpha fade */
  alpha: { start: number; end: number };
  /** Whether to add rotation to particles */
  rotate: { min: number; max: number };
}

/**
 * Configuration for a sparkle/shimmer effect.
 * Emits particles with twinkle-like behavior for success feedback.
 */
export interface SparkleConfig {
  /** Number of particles to emit */
  quantity: number;
  /** Particle speed range (gentle drift) */
  speed: { min: number; max: number };
  /** Particle scale range (small twinkles) */
  scale: { start: number; end: number };
  /** Particle lifespan in ms */
  lifespan: number;
  /** Tint color for sparkles */
  tint: number;
  /** Emission angle range */
  angle: { min: number; max: number };
  /** Alpha flicker pattern */
  alpha: { start: number; end: number };
  /** Spread area radius */
  emitZone: { radius: number };
  /** Gravity (slight upward float for sparkles) */
  gravityY: number;
}

/**
 * Configuration for a screen flash overlay effect.
 * Complements the existing SceneTransitionManager fade transitions.
 */
export interface ScreenFlashConfig {
  /** Flash color */
  color: number;
  /** Flash duration in ms */
  duration: number;
  /** Maximum alpha of the flash */
  maxAlpha: number;
}

// ============================================================================
// Default Configurations
// ============================================================================

/**
 * Returns the default configuration for a resource collection burst.
 * Gold-tinted particles arc upward with gravity pulling them back down.
 */
export function getResourceCollectionConfig(overrides?: Partial<ResourceCollectionConfig>): ResourceCollectionConfig {
  return {
    quantity: 8,
    speed: { min: 100, max: 200 },
    scale: { start: 0.6, end: 0.1 },
    lifespan: 800,
    gravityY: 300,
    tint: 0xffd700,
    angle: { min: -120, max: -60 },
    alpha: { start: 1, end: 0 },
    ...overrides,
  };
}

/**
 * Returns the default configuration for a match-3 explosion.
 * Particles burst radially outward in all directions.
 */
export function getMatchExplosionConfig(overrides?: Partial<MatchExplosionConfig>): MatchExplosionConfig {
  return {
    quantity: 12,
    speed: { min: 150, max: 300 },
    scale: { start: 0.8, end: 0 },
    lifespan: 600,
    tint: 0xff6600,
    angle: { min: 0, max: 360 },
    alpha: { start: 1, end: 0 },
    rotate: { min: 0, max: 360 },
    ...overrides,
  };
}

/**
 * Returns the default configuration for a sparkle effect.
 * Gentle, twinkling particles that float slightly upward.
 */
export function getSparkleConfig(overrides?: Partial<SparkleConfig>): SparkleConfig {
  return {
    quantity: 15,
    speed: { min: 20, max: 60 },
    scale: { start: 0.4, end: 0 },
    lifespan: 1200,
    tint: 0xffffaa,
    angle: { min: 0, max: 360 },
    alpha: { start: 1, end: 0 },
    emitZone: { radius: 40 },
    gravityY: -30,
    ...overrides,
  };
}

/**
 * Returns the default configuration for a screen flash.
 * A brief white flash overlay to punctuate important moments.
 */
export function getScreenFlashConfig(overrides?: Partial<ScreenFlashConfig>): ScreenFlashConfig {
  return {
    color: 0xffffff,
    duration: 200,
    maxAlpha: 0.4,
    ...overrides,
  };
}

// ============================================================================
// Ore-Type Color Mapping (for Match-3 explosions)
// ============================================================================

/** Maps ore type identifiers to tint colors for match explosions */
export const ORE_EXPLOSION_COLORS: Record<string, number> = {
  copper: 0xb87333,
  iron: 0x8a8a8a,
  silver: 0xc0c0c0,
  gold: 0xffd700,
  gems: 0x9b59b6,
};

// ============================================================================
// ParticleEffects Utility Class
// ============================================================================

/**
 * ParticleEffects provides static methods for spawning particle effects
 * in Phaser 3 scenes. All methods accept a scene reference and spawn
 * position, and return the emitter for optional further control.
 *
 * Usage:
 * ```typescript
 * // In a scene's create() or during gameplay:
 * ParticleEffects.emitResourceCollection(this, x, y);
 * ParticleEffects.emitMatchExplosion(this, x, y, 'gold');
 * ParticleEffects.emitSparkle(this, x, y);
 * ParticleEffects.flashScreen(this);
 * ```
 */
export class ParticleEffects {
  /**
   * Emit a resource collection burst at the given position.
   * Particles arc upward then fall with gravity, simulating item pickup.
   *
   * @param scene - The Phaser scene to emit in
   * @param x - X position to emit from
   * @param y - Y position to emit from
   * @param config - Optional configuration overrides
   * @returns The particle emitter instance
   */
  static emitResourceCollection(
    scene: Phaser.Scene,
    x: number,
    y: number,
    config?: Partial<ResourceCollectionConfig>
  ): Phaser.GameObjects.Particles.ParticleEmitter {
    const cfg = getResourceCollectionConfig(config);

    const emitter = scene.add.particles(x, y, 'particle', {
      speed: cfg.speed,
      scale: cfg.scale,
      lifespan: cfg.lifespan,
      gravityY: cfg.gravityY,
      tint: cfg.tint,
      angle: cfg.angle,
      alpha: cfg.alpha,
      quantity: cfg.quantity,
      emitting: false,
    });

    emitter.setDepth(Z_LAYERS.PARTICLES);
    emitter.explode(cfg.quantity);

    // Auto-destroy after particles expire
    scene.time.delayedCall(cfg.lifespan + 100, () => {
      emitter.destroy();
    });

    return emitter;
  }

  /**
   * Emit a match explosion burst at the given position.
   * Particles radiate outward in all directions, suitable for tile clearing.
   *
   * @param scene - The Phaser scene to emit in
   * @param x - X position to emit from
   * @param y - Y position to emit from
   * @param oreType - Optional ore type for color mapping (copper, iron, silver, gold, gems)
   * @param config - Optional configuration overrides
   * @returns The particle emitter instance
   */
  static emitMatchExplosion(
    scene: Phaser.Scene,
    x: number,
    y: number,
    oreType?: string,
    config?: Partial<MatchExplosionConfig>
  ): Phaser.GameObjects.Particles.ParticleEmitter {
    const tintOverride = oreType ? ORE_EXPLOSION_COLORS[oreType] : undefined;
    const cfg = getMatchExplosionConfig({
      ...config,
      ...(tintOverride ? { tint: tintOverride } : {}),
    });

    const emitter = scene.add.particles(x, y, 'particle', {
      speed: cfg.speed,
      scale: cfg.scale,
      lifespan: cfg.lifespan,
      tint: cfg.tint,
      angle: cfg.angle,
      alpha: cfg.alpha,
      rotate: cfg.rotate,
      quantity: cfg.quantity,
      emitting: false,
    });

    emitter.setDepth(Z_LAYERS.PARTICLES);
    emitter.explode(cfg.quantity);

    // Auto-destroy after particles expire
    scene.time.delayedCall(cfg.lifespan + 100, () => {
      emitter.destroy();
    });

    return emitter;
  }

  /**
   * Emit sparkle particles at the given position.
   * Gentle twinkling effect for crafting success, quest completion, etc.
   *
   * @param scene - The Phaser scene to emit in
   * @param x - X position to emit from
   * @param y - Y position to emit from
   * @param config - Optional configuration overrides
   * @returns The particle emitter instance
   */
  static emitSparkle(
    scene: Phaser.Scene,
    x: number,
    y: number,
    config?: Partial<SparkleConfig>
  ): Phaser.GameObjects.Particles.ParticleEmitter {
    const cfg = getSparkleConfig(config);

    const emitter = scene.add.particles(x, y, 'particle', {
      speed: cfg.speed,
      scale: cfg.scale,
      lifespan: cfg.lifespan,
      tint: cfg.tint,
      angle: cfg.angle,
      alpha: cfg.alpha,
      gravityY: cfg.gravityY,
      quantity: cfg.quantity,
      emitting: false,
      emitZone: {
        type: 'random' as const,
        source: new Phaser.Geom.Circle(0, 0, cfg.emitZone.radius),
      } as Phaser.Types.GameObjects.Particles.EmitZoneData,
    });

    emitter.setDepth(Z_LAYERS.PARTICLES);
    emitter.explode(cfg.quantity);

    // Auto-destroy after particles expire
    scene.time.delayedCall(cfg.lifespan + 100, () => {
      emitter.destroy();
    });

    return emitter;
  }

  /**
   * Flash the screen with a brief color overlay.
   * Complements the SceneTransitionManager's fade effects for
   * impactful moments (big match combos, level ups, etc.)
   *
   * @param scene - The Phaser scene to flash
   * @param config - Optional configuration overrides
   */
  static flashScreen(
    scene: Phaser.Scene,
    config?: Partial<ScreenFlashConfig>
  ): void {
    const cfg = getScreenFlashConfig(config);
    const camera = scene.cameras.main;

    camera.flash(cfg.duration, 
      (cfg.color >> 16) & 0xff,
      (cfg.color >> 8) & 0xff,
      cfg.color & 0xff,
      false,
      undefined,
      cfg.maxAlpha
    );
  }

  /**
   * Create a continuous sparkle emitter that persists until manually stopped.
   * Useful for highlighting interactive elements or active buffs.
   *
   * @param scene - The Phaser scene to emit in
   * @param x - X position to emit from
   * @param y - Y position to emit from
   * @param config - Optional configuration overrides
   * @returns The particle emitter instance (caller must destroy when done)
   */
  static createContinuousSparkle(
    scene: Phaser.Scene,
    x: number,
    y: number,
    config?: Partial<SparkleConfig>
  ): Phaser.GameObjects.Particles.ParticleEmitter {
    const cfg = getSparkleConfig(config);

    const emitter = scene.add.particles(x, y, 'particle', {
      speed: cfg.speed,
      scale: cfg.scale,
      lifespan: cfg.lifespan,
      tint: cfg.tint,
      angle: cfg.angle,
      alpha: cfg.alpha,
      gravityY: cfg.gravityY,
      frequency: 150,
      quantity: 2,
      emitZone: {
        type: 'random' as const,
        source: new Phaser.Geom.Circle(0, 0, cfg.emitZone.radius),
      } as Phaser.Types.GameObjects.Particles.EmitZoneData,
    });

    emitter.setDepth(Z_LAYERS.PARTICLES);

    return emitter;
  }
}
