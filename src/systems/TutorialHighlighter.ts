/**
 * TutorialHighlighter - Guides players to specific UI elements by highlighting them
 *
 * If the target element isn't on the current screen, highlights the navigation path
 * to get there (e.g., highlight the "Outskirts" tab first, then the actual target).
 *
 * Features:
 * - Pulsing golden ring around the target
 * - Bouncing arrow indicator above the target
 * - Semi-transparent dark overlay with spotlight cutout
 * - Click-blocking except on the highlighted area
 * - Scene-aware routing via navigation graph
 * - Optional hint text near the highlight
 */

import Phaser from 'phaser';

// ============================================================================
// Types
// ============================================================================

export interface HighlightTarget {
  /** Unique ID for this target */
  id: string;
  /** Scene key where this target lives */
  scene: string;
  /** Position/size of the target on that scene. Returns null if element not available. */
  getPosition: () => { x: number; y: number; width: number; height: number } | null;
  /** Optional hint text to show near the highlight */
  hintText?: string;
}

export interface TargetPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ============================================================================
// Scene Navigation Graph
// ============================================================================

/**
 * Defines how scenes connect via the bottom nav bar.
 * Each entry maps a scene to the nav targets that lead to other scenes.
 */
export const SCENE_NAV_GRAPH: Record<string, { navTarget: string; leadsTo: string }[]> = {
  'TownHubScene': [
    { navTarget: 'nav-town', leadsTo: 'TownProperScene' },
    { navTarget: 'nav-home', leadsTo: 'PlayerHomeScene' },
  ],
  'TownProperScene': [
    { navTarget: 'nav-outskirts', leadsTo: 'TownHubScene' },
    { navTarget: 'nav-home', leadsTo: 'PlayerHomeScene' },
  ],
  'PlayerHomeScene': [
    { navTarget: 'nav-outskirts', leadsTo: 'TownHubScene' },
    { navTarget: 'nav-town', leadsTo: 'TownProperScene' },
  ],
};

// ============================================================================
// Constants
// ============================================================================

const HIGHLIGHT_DEPTH = 999;
const OVERLAY_ALPHA = 0.6;
const RING_COLOR = 0xffd700;
const RING_LINE_WIDTH = 3;
const ARROW_COLOR = '#ffd700';
const HINT_COLOR = '#ffd700';
const PULSE_DURATION = 800;
const ARROW_BOUNCE_DURATION = 600;
const NAV_BAR_HEIGHT = 60;

// ============================================================================
// TutorialHighlighter Class
// ============================================================================

export class TutorialHighlighter {
  private scene: Phaser.Scene;
  private targets: Map<string, HighlightTarget> = new Map();
  private activeTargetId: string | null = null;
  private currentSceneKey: string;

  // Visual elements
  private container: Phaser.GameObjects.Container | null = null;
  private overlay: Phaser.GameObjects.Graphics | null = null;
  private ring: Phaser.GameObjects.Graphics | null = null;
  private arrow: Phaser.GameObjects.Text | null = null;
  private hintText: Phaser.GameObjects.Text | null = null;
  private cutoutZone: Phaser.GameObjects.Rectangle | null = null;
  private pulseTween: Phaser.Tweens.Tween | null = null;
  private arrowTween: Phaser.Tweens.Tween | null = null;

  /** Optional callback fired when the highlighted cutout is tapped */
  private onTargetTapped?: () => void;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.currentSceneKey = scene.scene.key;
    this.registerDefaultNavTargets();
  }

  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------

  /** Register a highlightable target */
  registerTarget(target: HighlightTarget): void {
    this.targets.set(target.id, target);
  }

  /** Set the callback for when a highlighted target is tapped */
  setOnTargetTapped(callback: () => void): void {
    this.onTargetTapped = callback;
  }

  /** Remove a registered target */
  unregisterTarget(id: string): void {
    this.targets.delete(id);
    if (this.activeTargetId === id) {
      this.clearHighlight();
    }
  }

  /** Clear all registered targets */
  clearTargets(): void {
    this.targets.clear();
    this.clearHighlight();
  }

  /**
   * Highlight a specific target. If not on current scene, highlights the nav path.
   */
  highlightTarget(targetId: string): void {
    this.activeTargetId = targetId;
    const target = this.targets.get(targetId);

    if (!target) {
      if (__DEV__) {
        console.warn(`[TutorialHighlighter] Target "${targetId}" not registered`);
      }
      return;
    }

    // Check if target is on the current scene
    if (target.scene === this.currentSceneKey) {
      // Target is on this scene — highlight it directly
      const position = target.getPosition();
      if (position) {
        this.showHighlight(position, target.hintText);
      } else if (__DEV__) {
        console.warn(`[TutorialHighlighter] Target "${targetId}" returned null position`);
      }
    } else {
      // Target is on a different scene — highlight the nav tab to get there
      const navTargetId = this.findNavTarget(this.currentSceneKey, target.scene);
      if (navTargetId) {
        const navTarget = this.targets.get(navTargetId);
        if (navTarget) {
          const position = navTarget.getPosition();
          if (position) {
            const navHint = navTarget.hintText || 'Tap here!';
            this.showHighlight(position, navHint);
          }
        }
      } else if (__DEV__) {
        console.warn(
          `[TutorialHighlighter] No nav path from "${this.currentSceneKey}" to "${target.scene}"`
        );
      }
    }
  }

  /** Remove the current highlight */
  clearHighlight(): void {
    this.activeTargetId = null;
    this.destroyVisuals();
  }

  /**
   * Called when the scene changes — re-evaluates if the target is now reachable.
   */
  onSceneChange(newSceneKey: string): void {
    this.currentSceneKey = newSceneKey;
    this.destroyVisuals();

    // Re-evaluate the active target on the new scene
    if (this.activeTargetId) {
      this.highlightTarget(this.activeTargetId);
    }
  }

  /** Destroy and clean up all visuals */
  destroy(): void {
    this.clearHighlight();
    this.targets.clear();
  }

  // --------------------------------------------------------------------------
  // Navigation Logic (exported for testing)
  // --------------------------------------------------------------------------

  /**
   * Find the nav target to tap from `currentScene` to reach `targetScene`.
   * Uses BFS to handle indirect routes (though current graph is fully connected).
   */
  findNavTarget(currentScene: string, targetScene: string): string | null {
    if (currentScene === targetScene) return null;

    const routes = SCENE_NAV_GRAPH[currentScene];
    if (!routes) return null;

    // Direct connection
    const direct = routes.find((r) => r.leadsTo === targetScene);
    if (direct) return direct.navTarget;

    // BFS for indirect routes (one hop in current graph)
    const visited = new Set<string>([currentScene]);
    const queue: { scene: string; firstNavTarget: string }[] = routes.map((r) => ({
      scene: r.leadsTo,
      firstNavTarget: r.navTarget,
    }));

    while (queue.length > 0) {
      const { scene, firstNavTarget } = queue.shift()!;
      if (visited.has(scene)) continue;
      visited.add(scene);

      if (scene === targetScene) return firstNavTarget;

      const nextRoutes = SCENE_NAV_GRAPH[scene];
      if (nextRoutes) {
        for (const r of nextRoutes) {
          if (!visited.has(r.leadsTo)) {
            queue.push({ scene: r.leadsTo, firstNavTarget });
          }
        }
      }
    }

    return null;
  }

  // --------------------------------------------------------------------------
  // Private: Visual Highlight
  // --------------------------------------------------------------------------

  private showHighlight(position: TargetPosition, hintText?: string): void {
    this.destroyVisuals();

    const { width: screenW, height: screenH } = this.scene.cameras.main;
    this.container = this.scene.add.container(0, 0).setDepth(HIGHLIGHT_DEPTH);

    // 1. Dark overlay with spotlight cutout
    this.overlay = this.scene.add.graphics();
    this.overlay.fillStyle(0x000000, OVERLAY_ALPHA);
    this.overlay.fillRect(0, 0, screenW, screenH);

    // Clear a rounded rect "hole" for the spotlight
    const padding = 8;
    const holeX = position.x - padding;
    const holeY = position.y - padding;
    const holeW = position.width + padding * 2;
    const holeH = position.height + padding * 2;

    this.overlay.fillStyle(0x000000, 0); // Transparent fill for the hole
    // Use blendMode to cut out the hole
    this.overlay.setBlendMode(Phaser.BlendModes.NORMAL);
    // We need to use a different approach: draw the overlay with a hole
    // Redraw using the "fill everything then clear" approach
    this.overlay.clear();
    this.overlay.fillStyle(0x000000, OVERLAY_ALPHA);

    // Draw overlay in 4 rectangles around the cutout
    // Top section
    this.overlay.fillRect(0, 0, screenW, holeY);
    // Bottom section
    this.overlay.fillRect(0, holeY + holeH, screenW, screenH - (holeY + holeH));
    // Left section
    this.overlay.fillRect(0, holeY, holeX, holeH);
    // Right section
    this.overlay.fillRect(holeX + holeW, holeY, screenW - (holeX + holeW), holeH);

    this.container.add(this.overlay);

    // Add a full-screen hit zone that blocks all clicks except the cutout
    const blocker = this.scene.add.rectangle(screenW / 2, screenH / 2, screenW, screenH);
    blocker.setInteractive();
    blocker.setAlpha(0.001); // Nearly invisible but interactive
    this.container.add(blocker);

    // 2. Pulsing golden ring
    this.ring = this.scene.add.graphics();
    this.drawRing(position, 1.0);
    this.container.add(this.ring);

    // Pulse animation using a dummy object for tween
    const pulseTarget = { scale: 1.0 };
    this.pulseTween = this.scene.tweens.add({
      targets: pulseTarget,
      scale: 1.15,
      duration: PULSE_DURATION,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (this.ring) {
          this.ring.clear();
          this.drawRing(position, pulseTarget.scale);
        }
      },
    });

    // 3. Bouncing arrow above target
    const arrowX = position.x + position.width / 2;
    const arrowY = position.y - 20;
    this.arrow = this.scene.add.text(arrowX, arrowY, '▼', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: ARROW_COLOR,
      fontStyle: 'bold',
    }).setOrigin(0.5, 1);
    this.container.add(this.arrow);

    this.arrowTween = this.scene.tweens.add({
      targets: this.arrow,
      y: arrowY - 10,
      duration: ARROW_BOUNCE_DURATION,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 4. Hint text below target
    if (hintText) {
      const hintY = position.y + position.height + 16;
      this.hintText = this.scene.add.text(
        position.x + position.width / 2,
        hintY,
        hintText,
        {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: HINT_COLOR,
          fontStyle: 'bold',
          align: 'center',
        }
      ).setOrigin(0.5, 0);
      this.container.add(this.hintText);
    }

    // 5. Clickable cutout zone — allows interaction with the highlighted element
    this.cutoutZone = this.scene.add.rectangle(
      position.x + position.width / 2,
      position.y + position.height / 2,
      holeW,
      holeH
    );
    this.cutoutZone.setInteractive({ useHandCursor: true });
    this.cutoutZone.setAlpha(0.001);
    this.container.add(this.cutoutZone);

    // When the cutout is tapped, auto-clear the highlight
    this.cutoutZone.on('pointerup', () => {
      this.clearHighlight();
      if (this.onTargetTapped) {
        this.onTargetTapped();
      }
    });
  }

  private drawRing(position: TargetPosition, scale: number): void {
    if (!this.ring) return;

    const centerX = position.x + position.width / 2;
    const centerY = position.y + position.height / 2;
    const radiusX = (position.width / 2 + 12) * scale;
    const radiusY = (position.height / 2 + 12) * scale;

    this.ring.lineStyle(RING_LINE_WIDTH, RING_COLOR, 1);
    this.ring.strokeEllipse(centerX, centerY, radiusX * 2, radiusY * 2);
  }

  // --------------------------------------------------------------------------
  // Private: Cleanup
  // --------------------------------------------------------------------------

  private destroyVisuals(): void {
    if (this.pulseTween) {
      this.pulseTween.destroy();
      this.pulseTween = null;
    }
    if (this.arrowTween) {
      this.arrowTween.destroy();
      this.arrowTween = null;
    }
    if (this.container) {
      this.container.destroy(true);
      this.container = null;
    }
    this.overlay = null;
    this.ring = null;
    this.arrow = null;
    this.hintText = null;
    this.cutoutZone = null;
  }

  // --------------------------------------------------------------------------
  // Private: Default Nav Targets
  // --------------------------------------------------------------------------

  /**
   * Pre-registers the bottom nav bar tab targets.
   * The nav bar is 60px tall at the bottom, tabs are evenly split across width.
   */
  private registerDefaultNavTargets(): void {
    const { width, height } = this.scene.cameras.main;
    const tabWidth = width / 3;
    const navY = height - NAV_BAR_HEIGHT;

    // All three nav tabs exist on all three hub scenes
    const navScenes = ['TownHubScene', 'TownProperScene', 'PlayerHomeScene'];

    this.registerTarget({
      id: 'nav-outskirts',
      scene: this.currentSceneKey,
      getPosition: () => ({
        x: 0,
        y: navY,
        width: tabWidth,
        height: NAV_BAR_HEIGHT,
      }),
      hintText: 'Tap to go to Outskirts',
    });

    this.registerTarget({
      id: 'nav-town',
      scene: this.currentSceneKey,
      getPosition: () => ({
        x: tabWidth,
        y: navY,
        width: tabWidth,
        height: NAV_BAR_HEIGHT,
      }),
      hintText: 'Tap to go to Town',
    });

    this.registerTarget({
      id: 'nav-home',
      scene: this.currentSceneKey,
      getPosition: () => ({
        x: tabWidth * 2,
        y: navY,
        width: tabWidth,
        height: NAV_BAR_HEIGHT,
      }),
      hintText: 'Tap to go to Home',
    });
  }
}
