/**
 * TouchFeedback Utility
 * 
 * Provides visual touch feedback for interactive elements across all mini-games.
 * Ensures touch-friendly behavior with visual highlights on touch/press events.
 * 
 * Requirements covered:
 * - 16.2: Support touch input for all interactions
 * 
 * Task: 25.2
 */

import Phaser from 'phaser';

/**
 * Minimum touch target size in CSS pixels per WCAG/mobile guidelines
 */
export const MIN_TOUCH_SIZE = 44;

/**
 * Add touch feedback (visual highlight) to a game object.
 * On pointerdown: applies a brief scale pulse and tint highlight.
 * On pointerup/pointerout: restores original appearance.
 */
export function addTouchFeedback(
  gameObject: Phaser.GameObjects.GameObject & {
    setScale?: (x: number, y?: number) => void;
    setAlpha?: (alpha: number) => void;
    setStrokeStyle?: (lineWidth: number, color: number, alpha?: number) => void;
    scaleX?: number;
    scaleY?: number;
  },
  options?: {
    scaleOnPress?: number;
    tintColor?: number;
    originalStroke?: { width: number; color: number };
    highlightStroke?: { width: number; color: number };
  }
): void {
  const scaleOnPress = options?.scaleOnPress ?? 0.95;
  const highlightStroke = options?.highlightStroke ?? { width: 3, color: 0xffff00 };
  const originalStroke = options?.originalStroke;

  gameObject.on('pointerdown', () => {
    if (gameObject.setScale) {
      gameObject.setScale(scaleOnPress);
    }
    if (gameObject.setStrokeStyle && highlightStroke) {
      gameObject.setStrokeStyle(highlightStroke.width, highlightStroke.color);
    }
  });

  gameObject.on('pointerup', () => {
    if (gameObject.setScale) {
      gameObject.setScale(1.0);
    }
    if (gameObject.setStrokeStyle && originalStroke) {
      gameObject.setStrokeStyle(originalStroke.width, originalStroke.color);
    }
  });

  gameObject.on('pointerout', () => {
    if (gameObject.setScale) {
      gameObject.setScale(1.0);
    }
    if (gameObject.setStrokeStyle && originalStroke) {
      gameObject.setStrokeStyle(originalStroke.width, originalStroke.color);
    }
  });
}

/**
 * Add touch feedback to a text-based button.
 * Text buttons don't have stroke, so we use scale and alpha changes.
 */
export function addTextButtonTouchFeedback(
  textObject: Phaser.GameObjects.Text
): void {
  textObject.on('pointerdown', () => {
    textObject.setScale(0.95);
    textObject.setAlpha(0.8);
  });

  textObject.on('pointerup', () => {
    textObject.setScale(1.0);
    textObject.setAlpha(1.0);
  });

  textObject.on('pointerout', () => {
    textObject.setScale(1.0);
    textObject.setAlpha(1.0);
  });
}

/**
 * Ensures a text-based interactive element has at least 44x44 CSS pixel hit area.
 * Sets the hit area to at least MIN_TOUCH_SIZE in both dimensions.
 */
export function ensureMinTouchArea(
  textObject: Phaser.GameObjects.Text,
  _scene: Phaser.Scene
): void {
  const bounds = textObject.getBounds();
  const hitWidth = Math.max(bounds.width, MIN_TOUCH_SIZE);
  const hitHeight = Math.max(bounds.height, MIN_TOUCH_SIZE);

  textObject.setInteractive({
    hitArea: new Phaser.Geom.Rectangle(
      (bounds.width - hitWidth) / 2,
      (bounds.height - hitHeight) / 2,
      hitWidth,
      hitHeight
    ),
    hitAreaCallback: Phaser.Geom.Rectangle.Contains,
    useHandCursor: true,
  });
}
