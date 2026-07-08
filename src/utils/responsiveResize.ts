/**
 * Responsive Resize Utility
 * 
 * Provides resize/orientation-change handling for Phaser scenes.
 * Two strategies:
 * - Hub scenes: Restart the scene (no gameplay state to lose)
 * - Mini-game scenes: Reposition UI elements without resetting state
 */
import Phaser from 'phaser';

/**
 * Register a scene to automatically restart when the viewport resizes.
 * Best for hub/menu scenes that have no active gameplay state.
 * 
 * Uses a debounce to avoid thrashing during drag-resizes.
 */
export function registerRestartOnResize(scene: Phaser.Scene): void {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const handler = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      // Restart scene with same init data so it rebuilds at the new size
      const initData = scene.scene.settings.data;
      scene.scene.restart(initData);
    }, 150);
  };

  scene.scale.on('resize', handler);

  // Clean up listener when scene shuts down
  scene.events.once('shutdown', () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    scene.scale.off('resize', handler);
  });
  scene.events.once('destroy', () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    scene.scale.off('resize', handler);
  });
}

/**
 * Register a resize callback for scenes that need to reposition elements
 * without restarting (e.g., active mini-games with runtime state).
 * 
 * The callback receives the new width and height.
 */
export function registerResizeCallback(
  scene: Phaser.Scene,
  callback: (width: number, height: number) => void
): void {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const handler = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const { width, height } = scene.cameras.main;
      callback(width, height);
    }, 100);
  };

  scene.scale.on('resize', handler);

  scene.events.once('shutdown', () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    scene.scale.off('resize', handler);
  });
  scene.events.once('destroy', () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    scene.scale.off('resize', handler);
  });
}
