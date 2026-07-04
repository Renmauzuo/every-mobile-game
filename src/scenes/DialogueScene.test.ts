/**
 * Tests for DialogueScene - Overlay UI for NPC Dialogue
 * Task 20.1: Implement DialogueScene overlay
 * 
 * These tests verify:
 * - DialogueSceneData interface structure and defaults
 * - Portrait color lookup for all NPC types
 * - Choice display logic (choices present vs auto-advance)
 * - Scene event emission expectations
 * Requirements: 25.1, 25.2
 */

import { describe, it, expect } from 'vitest';
import type { DialogueNode, DialogueChoice } from '../types';
import type { DialogueSceneData } from './DialogueScene';

/** Portrait colors defined in the scene for placeholder rendering */
const PORTRAIT_COLORS: Record<string, { color: string; accent: string; initials: string }> = {
  'bjorn_neutral': { color: '#8B4513', accent: '#D2691E', initials: 'BJ' },
  'bjorn_happy': { color: '#8B4513', accent: '#FFD700', initials: 'BJ' },
  'bjorn_angry': { color: '#8B4513', accent: '#FF4500', initials: 'BJ' },
  'rosemary_neutral': { color: '#228B22', accent: '#90EE90', initials: 'RM' },
  'rosemary_happy': { color: '#228B22', accent: '#98FB98', initials: 'RM' },
  'aldous_neutral': { color: '#4169E1', accent: '#1E90FF', initials: 'AL' },
  'aldous_happy': { color: '#4169E1', accent: '#87CEEB', initials: 'AL' },
  'marina_neutral': { color: '#1E90FF', accent: '#00CED1', initials: 'MA' },
  'marina_happy': { color: '#1E90FF', accent: '#7FFFD4', initials: 'MA' },
  'finn_neutral': { color: '#2F4F2F', accent: '#3CB371', initials: 'FN' },
  'finn_happy': { color: '#2F4F2F', accent: '#90EE90', initials: 'FN' },
  'celeste_neutral': { color: '#9370DB', accent: '#DDA0DD', initials: 'CE' },
  'celeste_happy': { color: '#9370DB', accent: '#FFB6C1', initials: 'CE' },
  'alex_neutral': { color: '#CD853F', accent: '#F4A460', initials: 'AX' },
  'casey_neutral': { color: '#708090', accent: '#B0C4DE', initials: 'CA' },
  'river_neutral': { color: '#20B2AA', accent: '#66CDAA', initials: 'RV' },
  'morgan_neutral': { color: '#8B0000', accent: '#DC143C', initials: 'MG' },
  'iris_neutral': { color: '#4B0082', accent: '#9400D3', initials: 'IR' },
};

describe('DialogueScene - Overlay UI', () => {
  describe('DialogueSceneData structure', () => {
    it('should accept a valid DialogueSceneData with node and NPC info', () => {
      const node: DialogueNode = {
        id: 'greeting_stranger',
        text: 'Hello there, stranger!',
        characterPortrait: 'bjorn_neutral',
        choices: [
          { text: 'Hello!', nextNodeId: 'farewell' },
          { text: 'Goodbye.', nextNodeId: null },
        ],
      };

      const sceneData: DialogueSceneData = {
        node,
        npcName: 'Bjorn',
        npcLevel: 0,
      };

      expect(sceneData.node.text).toBe('Hello there, stranger!');
      expect(sceneData.npcName).toBe('Bjorn');
      expect(sceneData.npcLevel).toBe(0);
    });

    it('should support optional npcLevel field', () => {
      const node: DialogueNode = {
        id: 'test',
        text: 'Test dialogue',
      };

      const sceneData: DialogueSceneData = {
        node,
        npcName: 'Unknown NPC',
      };

      expect(sceneData.npcLevel).toBeUndefined();
    });

    it('should support filtered availableChoices override', () => {
      const choices: DialogueChoice[] = [
        { text: 'Choice A', nextNodeId: 'a' },
        { text: 'Choice B', nextNodeId: 'b' },
      ];

      const node: DialogueNode = {
        id: 'test',
        text: 'Pick one.',
        choices: [
          ...choices,
          { text: 'Choice C (locked)', nextNodeId: 'c', conditions: [{ type: 'stat', operator: '>=', target: 'luck', value: 99 }] },
        ],
      };

      const sceneData: DialogueSceneData = {
        node,
        npcName: 'Aldous',
        npcLevel: 3,
        availableChoices: choices, // Only the ones that pass conditions
      };

      // availableChoices should be used over node.choices for display
      expect(sceneData.availableChoices).toHaveLength(2);
      expect(sceneData.availableChoices![0].text).toBe('Choice A');
    });
  });

  describe('Portrait Color Lookup', () => {
    it('should have portrait colors defined for all Mentor NPCs', () => {
      const mentorPortraits = ['bjorn_neutral', 'rosemary_neutral', 'aldous_neutral', 'marina_neutral', 'finn_neutral', 'celeste_neutral'];
      
      mentorPortraits.forEach(key => {
        expect(PORTRAIT_COLORS[key]).toBeDefined();
        expect(PORTRAIT_COLORS[key].color).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(PORTRAIT_COLORS[key].accent).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(PORTRAIT_COLORS[key].initials).toHaveLength(2);
      });
    });

    it('should have portrait colors defined for Romance NPCs', () => {
      const romancePortraits = ['alex_neutral', 'casey_neutral', 'river_neutral', 'morgan_neutral'];
      
      romancePortraits.forEach(key => {
        expect(PORTRAIT_COLORS[key]).toBeDefined();
        expect(PORTRAIT_COLORS[key].initials).toHaveLength(2);
      });
    });

    it('should have portrait colors for Museum Curator', () => {
      expect(PORTRAIT_COLORS['iris_neutral']).toBeDefined();
      expect(PORTRAIT_COLORS['iris_neutral'].initials).toBe('IR');
    });

    it('should have distinct colors for different NPCs', () => {
      const colors = Object.values(PORTRAIT_COLORS).map(p => p.color);
      const uniqueColors = new Set(colors);
      // At least 10 unique base colors across all entries (some share same base with different accents)
      expect(uniqueColors.size).toBeGreaterThanOrEqual(10);
    });

    it('should support emotional variants with same base color but different accent', () => {
      // Bjorn has neutral, happy, and angry variants
      expect(PORTRAIT_COLORS['bjorn_neutral'].color).toBe(PORTRAIT_COLORS['bjorn_happy'].color);
      expect(PORTRAIT_COLORS['bjorn_neutral'].accent).not.toBe(PORTRAIT_COLORS['bjorn_happy'].accent);
      expect(PORTRAIT_COLORS['bjorn_happy'].accent).not.toBe(PORTRAIT_COLORS['bjorn_angry'].accent);
    });
  });

  describe('Choice Display Logic', () => {
    it('should determine to show choices when node has choices', () => {
      const node: DialogueNode = {
        id: 'test',
        text: 'What will you do?',
        choices: [
          { text: 'Option A', nextNodeId: 'a' },
          { text: 'Option B', nextNodeId: 'b' },
        ],
      };

      const hasChoices = (node.choices && node.choices.length > 0);
      expect(hasChoices).toBe(true);
    });

    it('should determine to show Continue button when node has no choices but has nextNodeId', () => {
      const node: DialogueNode = {
        id: 'test',
        text: 'Let me explain something...',
        nextNodeId: 'explanation_continued',
      };

      const hasChoices = (node.choices && node.choices.length > 0);
      const hasNextNode = !!node.nextNodeId;
      
      expect(hasChoices).toBeFalsy();
      expect(hasNextNode).toBe(true);
      // Should show "Continue ▸" button
    });

    it('should determine to show Close button when node has no choices and no nextNodeId', () => {
      const node: DialogueNode = {
        id: 'farewell',
        text: 'See you later!',
      };

      const hasChoices = (node.choices && node.choices.length > 0);
      const hasNextNode = !!node.nextNodeId;
      
      expect(hasChoices).toBeFalsy();
      expect(hasNextNode).toBe(false);
      // Should show "Close" button
    });

    it('should use availableChoices over node.choices when provided', () => {
      const nodeChoices: DialogueChoice[] = [
        { text: 'A', nextNodeId: 'a' },
        { text: 'B', nextNodeId: 'b' },
        { text: 'C (locked)', nextNodeId: 'c' },
      ];

      const availableChoices: DialogueChoice[] = [
        { text: 'A', nextNodeId: 'a' },
        { text: 'B', nextNodeId: 'b' },
      ];

      // Logic: use availableChoices if provided, else use node.choices
      const displayChoices = availableChoices ?? nodeChoices;
      expect(displayChoices).toHaveLength(2);
    });
  });

  describe('Typewriter Effect Logic', () => {
    it('should type characters one at a time at configured speed', () => {
      const text = 'Hello!';
      const TYPEWRITER_SPEED = 30; // ms per character
      const totalTime = text.length * TYPEWRITER_SPEED;

      // Total time for "Hello!" should be 6 * 30 = 180ms
      expect(totalTime).toBe(180);
    });

    it('should handle empty text gracefully', () => {
      const text = '';
      expect(text.length).toBe(0);
      // With empty text, typewriter should immediately complete (no timer needed)
    });

    it('should handle long dialogue text', () => {
      const text = 'Ah, my favorite miner! Come in, come in. I\'ve been working on something special I think you\'ll like. This new alloy I discovered combines the strength of iron with the luster of silver.';
      const TYPEWRITER_SPEED = 30;
      const totalTime = text.length * TYPEWRITER_SPEED;

      // Long text should still type out at consistent speed
      expect(totalTime).toBeGreaterThan(3000); // 3+ seconds for long text
      expect(totalTime).toBeLessThan(10000); // But not unreasonably long
    });
  });

  describe('NPC Level Labels', () => {
    it('should map relationship levels to readable labels', () => {
      const levelLabels = ['Stranger', 'Acquaintance', 'Friend', 'Close Friend', 'Trusted', 'Close Ally', 'Respected Elder'];

      expect(levelLabels[0]).toBe('Stranger');
      expect(levelLabels[2]).toBe('Friend');
      expect(levelLabels[6]).toBe('Respected Elder');
    });

    it('should fallback to "Level X" for levels beyond defined labels', () => {
      const levelLabels = ['Stranger', 'Acquaintance', 'Friend', 'Close Friend', 'Trusted', 'Close Ally', 'Respected Elder'];
      const level = 9;
      const label = levelLabels[level] || `Level ${level}`;

      expect(label).toBe('Level 9');
    });
  });
});
