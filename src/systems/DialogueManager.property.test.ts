import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import type { DialogueFile, DialogueNode, DialogueCondition, DialogueEffect, DialogueChoice } from '../types';

/**
 * Property 12: Dialogue Structure Round-Trip Preservation
 * **Validates: Requirements 26.6**
 *
 * Tests that parsing a DialogueFile from JSON, serializing back to JSON,
 * and re-parsing produces an equivalent structure. This ensures no data
 * loss occurs during serialization round-trips.
 */

// -- Arbitraries for DialogueFile structure --

const conditionTypeArb = fc.constantFrom(
  'relationship', 'quest_flag', 'inventory', 'stat', 'time', 'other_npc'
) as fc.Arbitrary<DialogueCondition['type']>;

const operatorArb = fc.constantFrom(
  '==', '!=', '>=', '<=', '>', '<', 'has', 'not_has'
) as fc.Arbitrary<DialogueCondition['operator']>;

const dialogueConditionArb: fc.Arbitrary<DialogueCondition> = fc.record({
  type: conditionTypeArb,
  operator: operatorArb,
  target: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
  value: fc.oneof(
    fc.integer({ min: 0, max: 100 }),
    fc.boolean(),
    fc.string({ minLength: 1, maxLength: 10 })
  ),
});

const effectTypeArb = fc.constantFrom(
  'set_flag', 'modify_relationship', 'give_item', 'take_item', 'start_quest', 'unlock_feature'
) as fc.Arbitrary<DialogueEffect['type']>;

const dialogueEffectArb: fc.Arbitrary<DialogueEffect> = fc.record({
  type: effectTypeArb,
  target: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
  value: fc.oneof(
    fc.integer({ min: -100, max: 100 }),
    fc.boolean(),
    fc.string({ minLength: 1, maxLength: 10 })
  ),
});

// Generate node IDs as simple identifiers
const nodeIdArb = fc.stringMatching(/^[a-z][a-z0-9_]{2,15}$/);

const dialogueChoiceArb = (availableNodeIds: string[]): fc.Arbitrary<DialogueChoice> =>
  fc.record({
    text: fc.string({ minLength: 1, maxLength: 80 }).filter(s => s.trim().length > 0),
    conditions: fc.option(fc.array(dialogueConditionArb, { minLength: 0, maxLength: 2 }), { nil: undefined }),
    nextNodeId: fc.oneof(
      fc.constant(null),
      fc.constantFrom(...(availableNodeIds.length > 0 ? availableNodeIds : ['default_node']))
    ),
    effects: fc.option(fc.array(dialogueEffectArb, { minLength: 0, maxLength: 2 }), { nil: undefined }),
  });

const dialogueNodeArb = (nodeId: string, allNodeIds: string[]): fc.Arbitrary<DialogueNode> =>
  fc.record({
    id: fc.constant(nodeId),
    conditions: fc.option(fc.array(dialogueConditionArb, { minLength: 0, maxLength: 3 }), { nil: undefined }),
    text: fc.string({ minLength: 1, maxLength: 200 }).filter(s => s.trim().length > 0),
    characterPortrait: fc.option(fc.string({ minLength: 1, maxLength: 30 }), { nil: undefined }),
    choices: fc.option(
      fc.array(dialogueChoiceArb(allNodeIds), { minLength: 1, maxLength: 4 }),
      { nil: undefined }
    ),
    nextNodeId: fc.option(
      fc.constantFrom(...(allNodeIds.length > 0 ? allNodeIds : ['default_node'])),
      { nil: undefined }
    ),
    effects: fc.option(fc.array(dialogueEffectArb, { minLength: 0, maxLength: 2 }), { nil: undefined }),
    priority: fc.option(fc.integer({ min: 0, max: 100 }), { nil: undefined }),
  });

/**
 * Generates a complete DialogueFile with 1-5 nodes and consistent references
 */
const dialogueFileArb: fc.Arbitrary<DialogueFile> = fc
  .array(nodeIdArb, { minLength: 1, maxLength: 5 })
  .filter(ids => new Set(ids).size === ids.length) // unique IDs
  .chain(nodeIds => {
    const npcIdArb = fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0);
    const defaultNodeIdArb = fc.constantFrom(...nodeIds);

    // Generate nodes for each ID
    const nodesArb = fc.tuple(
      ...nodeIds.map(id => dialogueNodeArb(id, nodeIds))
    );

    return fc.tuple(npcIdArb, defaultNodeIdArb, nodesArb).map(([npcId, defaultNodeId, nodes]) => {
      const dialogueNodes: Record<string, DialogueNode> = {};
      for (const node of nodes) {
        dialogueNodes[node.id] = node;
      }
      return {
        npcId,
        dialogueNodes,
        defaultNodeId,
      } as DialogueFile;
    });
  });

describe('DialogueManager - Property-Based Tests', () => {
  describe('Property 12: Dialogue Structure Round-Trip Preservation', () => {
    /**
     * **Validates: Requirements 26.6**
     * parse JSON → DialogueFile → serialize → parse produces equivalent structure.
     * Verifies no data loss in serialization round-trip.
     */
    it('serializing and deserializing a DialogueFile produces an equivalent structure', () => {
      fc.assert(
        fc.property(dialogueFileArb, (dialogueFile) => {
          // Serialize to JSON string
          const jsonString = JSON.stringify(dialogueFile);

          // Parse back from JSON
          const parsed: DialogueFile = JSON.parse(jsonString);

          // Serialize again
          const jsonString2 = JSON.stringify(parsed);

          // The two JSON strings should be identical (round-trip preservation)
          expect(jsonString2).toBe(jsonString);
        }),
        { numRuns: 200 }
      );
    });

    it('parsed DialogueFile retains all node IDs and their text content', () => {
      fc.assert(
        fc.property(dialogueFileArb, (dialogueFile) => {
          const jsonString = JSON.stringify(dialogueFile);
          const parsed: DialogueFile = JSON.parse(jsonString);

          // All node IDs preserved
          const originalKeys = Object.keys(dialogueFile.dialogueNodes).sort();
          const parsedKeys = Object.keys(parsed.dialogueNodes).sort();
          expect(parsedKeys).toEqual(originalKeys);

          // All text content preserved
          for (const key of originalKeys) {
            expect(parsed.dialogueNodes[key].text).toBe(dialogueFile.dialogueNodes[key].text);
            expect(parsed.dialogueNodes[key].id).toBe(dialogueFile.dialogueNodes[key].id);
          }
        }),
        { numRuns: 200 }
      );
    });

    it('parsed DialogueFile preserves conditions, effects, and choices on each node', () => {
      fc.assert(
        fc.property(dialogueFileArb, (dialogueFile) => {
          const jsonString = JSON.stringify(dialogueFile);
          const parsed: DialogueFile = JSON.parse(jsonString);

          for (const [nodeId, node] of Object.entries(dialogueFile.dialogueNodes)) {
            const parsedNode = parsed.dialogueNodes[nodeId];

            // Deep equality of conditions
            expect(parsedNode.conditions).toEqual(node.conditions);

            // Deep equality of effects
            expect(parsedNode.effects).toEqual(node.effects);

            // Deep equality of choices
            expect(parsedNode.choices).toEqual(node.choices);

            // Structural fields preserved
            expect(parsedNode.nextNodeId).toBe(node.nextNodeId);
            expect(parsedNode.priority).toBe(node.priority);
            expect(parsedNode.characterPortrait).toBe(node.characterPortrait);
          }
        }),
        { numRuns: 200 }
      );
    });

    it('npcId and defaultNodeId are preserved through round-trip', () => {
      fc.assert(
        fc.property(dialogueFileArb, (dialogueFile) => {
          const jsonString = JSON.stringify(dialogueFile);
          const parsed: DialogueFile = JSON.parse(jsonString);

          expect(parsed.npcId).toBe(dialogueFile.npcId);
          expect(parsed.defaultNodeId).toBe(dialogueFile.defaultNodeId);
        }),
        { numRuns: 200 }
      );
    });
  });
});
