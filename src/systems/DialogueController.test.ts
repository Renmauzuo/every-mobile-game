/**
 * Tests for DialogueController - Integration between DialogueManager and DialogueScene
 * Task 20.2: Integrate DialogueManager with DialogueScene
 *
 * These tests verify:
 * - DialogueController correctly loads dialogue via DialogueManager
 * - Available choices are filtered by conditions
 * - Choice selection calls DialogueManager.selectChoice()
 * - Advance calls DialogueManager.advanceDialogue()
 * - Dialogue closes when conversation ends (null node)
 * - DialogueScene launch data is correctly constructed
 *
 * Requirements: 26.1, 26.11, 26.12
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DialogueController, NPCDialogueInfo } from './DialogueController';
import { DialogueManager } from './DialogueManager';
import { StatSystem } from './StatSystem';
import { InventoryManager } from '../managers/InventoryManager';
import type { DialogueNode, DialogueChoice, DialogueFile } from '../types';

// Mock Phaser Scene with minimal interface needed by DialogueController
function createMockScene() {
  const dialogueSceneInstance = {
    updateNode: vi.fn(),
    displayNode: vi.fn(),
    closeDialogue: vi.fn(),
    dialogueData: {} as any,
  };

  const scene = {
    scene: {
      launch: vi.fn(),
      get: vi.fn().mockReturnValue(dialogueSceneInstance),
      isActive: vi.fn().mockReturnValue(false),
    },
  } as any;

  return { scene, dialogueSceneInstance };
}

// Create a minimal dialogue file for testing
function createTestDialogueFile(): DialogueFile {
  return {
    npcId: 'bjorn',
    defaultNodeId: 'greeting',
    dialogueNodes: {
      greeting: {
        id: 'greeting',
        text: 'Hello there! What can I do for you?',
        characterPortrait: 'bjorn_neutral',
        choices: [
          { text: 'I need crafting.', nextNodeId: 'crafting' },
          { text: 'Just saying hi.', nextNodeId: 'farewell' },
          {
            text: 'Special option (locked)',
            nextNodeId: 'special',
            conditions: [{ type: 'stat', operator: '>=', target: 'luck', value: 99 }],
          },
        ],
      },
      crafting: {
        id: 'crafting',
        text: 'Let me show you what I can make.',
        characterPortrait: 'bjorn_neutral',
        nextNodeId: 'crafting_end',
        effects: [{ type: 'set_flag', target: 'viewed_crafting', value: true }],
      },
      crafting_end: {
        id: 'crafting_end',
        text: 'Come back when you have materials!',
        characterPortrait: 'bjorn_neutral',
      },
      farewell: {
        id: 'farewell',
        text: 'Take care out there!',
        characterPortrait: 'bjorn_neutral',
      },
      special: {
        id: 'special',
        text: 'You found the secret!',
        characterPortrait: 'bjorn_happy',
      },
    },
  };
}

describe('DialogueController - Integration', () => {
  let statSystem: StatSystem;
  let inventoryManager: InventoryManager;
  let dialogueManager: DialogueManager;

  beforeEach(() => {
    statSystem = new StatSystem();
    inventoryManager = new InventoryManager();
    dialogueManager = new DialogueManager(statSystem, inventoryManager);
  });

  describe('startDialogue', () => {
    it('should load dialogue and launch DialogueScene with first valid node', async () => {
      const { scene } = createMockScene();
      const controller = new DialogueController(scene, dialogueManager);

      // Mock loadDialogue to inject test data directly
      const testFile = createTestDialogueFile();
      vi.spyOn(dialogueManager, 'loadDialogue').mockImplementation(async () => {
        (dialogueManager as any).dialogueFiles.set('bjorn', testFile);
        (dialogueManager as any).currentFile = testFile;
      });

      const npcInfo: NPCDialogueInfo = {
        npcId: 'bjorn',
        npcName: 'Bjorn',
        portraitKey: 'bjorn_neutral',
        npcLevel: 2,
      };

      await controller.startDialogue(npcInfo);

      // Should have called loadDialogue
      expect(dialogueManager.loadDialogue).toHaveBeenCalledWith('bjorn');

      // Should have launched the DialogueScene
      expect(scene.scene.launch).toHaveBeenCalled();
      const launchArgs = scene.scene.launch.mock.calls[0];
      expect(launchArgs[0]).toBe('DialogueScene');

      // The scene data should contain the NPC info and node
      const sceneData = launchArgs[1];
      expect(sceneData.npcId).toBe('bjorn');
      expect(sceneData.npcName).toBe('Bjorn');
      expect(sceneData.node.text).toBe('Hello there! What can I do for you?');
    });

    it('should filter choices by conditions (excluding locked choices)', async () => {
      const { scene } = createMockScene();
      const controller = new DialogueController(scene, dialogueManager);

      const testFile = createTestDialogueFile();
      vi.spyOn(dialogueManager, 'loadDialogue').mockImplementation(async () => {
        (dialogueManager as any).dialogueFiles.set('bjorn', testFile);
        (dialogueManager as any).currentFile = testFile;
      });

      const npcInfo: NPCDialogueInfo = {
        npcId: 'bjorn',
        npcName: 'Bjorn',
        npcLevel: 0,
      };

      await controller.startDialogue(npcInfo);

      const sceneData = scene.scene.launch.mock.calls[0][1];
      // Player has luck=10 (default), the "Special option" requires luck >= 99
      // So availableChoices should only have 2 items (the locked one is filtered out)
      expect(sceneData.availableChoices).toHaveLength(2);
      expect(sceneData.availableChoices[0].text).toBe('I need crafting.');
      expect(sceneData.availableChoices[1].text).toBe('Just saying hi.');
    });

    it('should not start a new dialogue if one is already active', async () => {
      const { scene } = createMockScene();
      const controller = new DialogueController(scene, dialogueManager);

      const testFile = createTestDialogueFile();
      vi.spyOn(dialogueManager, 'loadDialogue').mockImplementation(async () => {
        (dialogueManager as any).dialogueFiles.set('bjorn', testFile);
        (dialogueManager as any).currentFile = testFile;
      });

      const npcInfo: NPCDialogueInfo = {
        npcId: 'bjorn',
        npcName: 'Bjorn',
        npcLevel: 0,
      };

      await controller.startDialogue(npcInfo);
      expect(scene.scene.launch).toHaveBeenCalledTimes(1);

      // Try starting again while active
      await controller.startDialogue(npcInfo);
      // Should still be 1 launch call (second was ignored)
      expect(scene.scene.launch).toHaveBeenCalledTimes(1);
    });
  });

  describe('handleChoice (via onChoice callback)', () => {
    it('should call DialogueManager.selectChoice() and update scene with next node', async () => {
      const { scene, dialogueSceneInstance } = createMockScene();
      // Initially false so launch happens, then true for update flow
      let isActiveState = false;
      scene.scene.isActive.mockImplementation(() => isActiveState);

      const controller = new DialogueController(scene, dialogueManager);

      const testFile = createTestDialogueFile();
      vi.spyOn(dialogueManager, 'loadDialogue').mockImplementation(async () => {
        (dialogueManager as any).dialogueFiles.set('bjorn', testFile);
        (dialogueManager as any).currentFile = testFile;
      });

      await controller.startDialogue({
        npcId: 'bjorn',
        npcName: 'Bjorn',
        npcLevel: 0,
      });

      // Now scene is "active" after launch
      isActiveState = true;

      // Get the onChoice callback from launch args
      const sceneData = scene.scene.launch.mock.calls[0][1];
      const onChoice = sceneData.onChoice;
      expect(onChoice).toBeDefined();

      // Simulate selecting choice 0 ("I need crafting." -> nextNodeId: 'crafting')
      onChoice(0);

      // The dialogueScene should have displayNode called with the 'crafting' node
      expect(dialogueSceneInstance.displayNode).toHaveBeenCalled();
      const displayedNode = dialogueSceneInstance.displayNode.mock.calls[0][0];
      expect(displayedNode.id).toBe('crafting');
      expect(displayedNode.text).toBe('Let me show you what I can make.');
    });

    it('should close dialogue when selectChoice returns null (conversation ends)', async () => {
      const { scene, dialogueSceneInstance } = createMockScene();
      let isActiveState = false;
      scene.scene.isActive.mockImplementation(() => isActiveState);

      const controller = new DialogueController(scene, dialogueManager);

      // Create a simple file where choice ends conversation
      const simpleFile: DialogueFile = {
        npcId: 'test',
        defaultNodeId: 'start',
        dialogueNodes: {
          start: {
            id: 'start',
            text: 'Hello!',
            choices: [
              { text: 'Goodbye', nextNodeId: null },
            ],
          },
        },
      };

      vi.spyOn(dialogueManager, 'loadDialogue').mockImplementation(async () => {
        (dialogueManager as any).dialogueFiles.set('test', simpleFile);
        (dialogueManager as any).currentFile = simpleFile;
      });

      await controller.startDialogue({
        npcId: 'test',
        npcName: 'Test NPC',
        npcLevel: 0,
      });

      isActiveState = true;

      const sceneData = scene.scene.launch.mock.calls[0][1];
      const onChoice = sceneData.onChoice;

      // Select "Goodbye" (nextNodeId: null -> ends conversation)
      onChoice(0);

      // Should call closeDialogue
      expect(dialogueSceneInstance.closeDialogue).toHaveBeenCalled();
    });
  });

  describe('handleAdvance (via onAdvance callback)', () => {
    it('should call DialogueManager.advanceDialogue() and show next node', async () => {
      const { scene, dialogueSceneInstance } = createMockScene();
      let isActiveState = false;
      scene.scene.isActive.mockImplementation(() => isActiveState);

      const controller = new DialogueController(scene, dialogueManager);

      // File with auto-advance nodes (nextNodeId but no choices)
      const advanceFile: DialogueFile = {
        npcId: 'test',
        defaultNodeId: 'step1',
        dialogueNodes: {
          step1: {
            id: 'step1',
            text: 'First thing...',
            nextNodeId: 'step2',
          },
          step2: {
            id: 'step2',
            text: 'And second thing.',
          },
        },
      };

      vi.spyOn(dialogueManager, 'loadDialogue').mockImplementation(async () => {
        (dialogueManager as any).dialogueFiles.set('test', advanceFile);
        (dialogueManager as any).currentFile = advanceFile;
      });

      await controller.startDialogue({
        npcId: 'test',
        npcName: 'Test',
        npcLevel: 0,
      });

      isActiveState = true;

      const sceneData = scene.scene.launch.mock.calls[0][1];
      const onAdvance = sceneData.onAdvance;
      expect(onAdvance).toBeDefined();

      // Simulate tap-to-continue
      onAdvance();

      // Should display the second node
      expect(dialogueSceneInstance.displayNode).toHaveBeenCalled();
      const displayedNode = dialogueSceneInstance.displayNode.mock.calls[0][0];
      expect(displayedNode.id).toBe('step2');
      expect(displayedNode.text).toBe('And second thing.');
    });

    it('should close dialogue when advanceDialogue returns null', async () => {
      const { scene, dialogueSceneInstance } = createMockScene();
      let isActiveState = false;
      scene.scene.isActive.mockImplementation(() => isActiveState);

      const controller = new DialogueController(scene, dialogueManager);

      // File with a single terminal node (no nextNodeId)
      const terminalFile: DialogueFile = {
        npcId: 'test',
        defaultNodeId: 'end',
        dialogueNodes: {
          end: {
            id: 'end',
            text: 'That is all.',
          },
        },
      };

      vi.spyOn(dialogueManager, 'loadDialogue').mockImplementation(async () => {
        (dialogueManager as any).dialogueFiles.set('test', terminalFile);
        (dialogueManager as any).currentFile = terminalFile;
      });

      await controller.startDialogue({
        npcId: 'test',
        npcName: 'Test',
        npcLevel: 0,
      });

      isActiveState = true;

      const sceneData = scene.scene.launch.mock.calls[0][1];
      const onAdvance = sceneData.onAdvance;

      // Advance on terminal node -> should end conversation
      onAdvance();

      expect(dialogueSceneInstance.closeDialogue).toHaveBeenCalled();
    });
  });

  describe('onDialogueEnd callback', () => {
    it('should fire onDialogueEnd when dialogue closes', async () => {
      const { scene, dialogueSceneInstance } = createMockScene();
      let isActiveState = false;
      scene.scene.isActive.mockImplementation(() => isActiveState);

      const controller = new DialogueController(scene, dialogueManager);
      const endCallback = vi.fn();
      controller.onDialogueEnd = endCallback;

      const simpleFile: DialogueFile = {
        npcId: 'test',
        defaultNodeId: 'start',
        dialogueNodes: {
          start: {
            id: 'start',
            text: 'Bye!',
          },
        },
      };

      vi.spyOn(dialogueManager, 'loadDialogue').mockImplementation(async () => {
        (dialogueManager as any).dialogueFiles.set('test', simpleFile);
        (dialogueManager as any).currentFile = simpleFile;
      });

      await controller.startDialogue({
        npcId: 'test',
        npcName: 'Test',
        npcLevel: 0,
      });

      isActiveState = true;

      // Simulate the onClose callback being fired (e.g., scene stops)
      const sceneData = scene.scene.launch.mock.calls[0][1];
      sceneData.onClose();

      expect(endCallback).toHaveBeenCalled();
      expect(controller.isDialogueActive()).toBe(false);
    });
  });

  describe('isDialogueActive', () => {
    it('should return false before starting dialogue', () => {
      const { scene } = createMockScene();
      const controller = new DialogueController(scene, dialogueManager);
      expect(controller.isDialogueActive()).toBe(false);
    });

    it('should return true after starting dialogue', async () => {
      const { scene } = createMockScene();
      const controller = new DialogueController(scene, dialogueManager);

      const testFile = createTestDialogueFile();
      vi.spyOn(dialogueManager, 'loadDialogue').mockImplementation(async () => {
        (dialogueManager as any).dialogueFiles.set('bjorn', testFile);
        (dialogueManager as any).currentFile = testFile;
      });

      await controller.startDialogue({
        npcId: 'bjorn',
        npcName: 'Bjorn',
        npcLevel: 0,
      });

      expect(controller.isDialogueActive()).toBe(true);
    });
  });
});
