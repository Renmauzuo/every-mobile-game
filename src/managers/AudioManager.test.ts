import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AudioManager } from './AudioManager';
import { DEFAULT_AUDIO_SETTINGS } from '../types';
import type { AudioSettings } from '../types';

/**
 * Tests for AudioManager
 *
 * Tests the core logic: settings management, volume calculations,
 * scene-to-music mapping, mute toggle, and graceful handling of missing assets.
 */

describe('AudioManager', () => {
  let manager: AudioManager;

  beforeEach(() => {
    manager = new AudioManager();
  });

  describe('initialization', () => {
    it('should initialize with default audio settings', () => {
      const settings = manager.getSettings();
      expect(settings).toEqual(DEFAULT_AUDIO_SETTINGS);
    });

    it('should accept partial initial settings', () => {
      const custom = new AudioManager({ masterVolume: 0.5, isMuted: true });
      const settings = custom.getSettings();
      expect(settings.masterVolume).toBe(0.5);
      expect(settings.isMuted).toBe(true);
      expect(settings.musicVolume).toBe(DEFAULT_AUDIO_SETTINGS.musicVolume);
      expect(settings.sfxVolume).toBe(DEFAULT_AUDIO_SETTINGS.sfxVolume);
    });

    it('should return a copy of settings (not a reference)', () => {
      const settings = manager.getSettings();
      settings.masterVolume = 0;
      expect(manager.getSettings().masterVolume).toBe(1.0);
    });
  });

  describe('volume control', () => {
    it('should set master volume', () => {
      manager.setMasterVolume(0.5);
      expect(manager.getSettings().masterVolume).toBe(0.5);
    });

    it('should set music volume', () => {
      manager.setMusicVolume(0.3);
      expect(manager.getSettings().musicVolume).toBe(0.3);
    });

    it('should set sfx volume', () => {
      manager.setSfxVolume(0.8);
      expect(manager.getSettings().sfxVolume).toBe(0.8);
    });

    it('should clamp volume to [0, 1] range', () => {
      manager.setMasterVolume(-0.5);
      expect(manager.getSettings().masterVolume).toBe(0);

      manager.setMasterVolume(1.5);
      expect(manager.getSettings().masterVolume).toBe(1);

      manager.setMusicVolume(2.0);
      expect(manager.getSettings().musicVolume).toBe(1);

      manager.setSfxVolume(-1);
      expect(manager.getSettings().sfxVolume).toBe(0);
    });

    it('should handle NaN volume by setting to 0', () => {
      manager.setMasterVolume(NaN);
      expect(manager.getSettings().masterVolume).toBe(0);
    });
  });

  describe('mute toggle', () => {
    it('should toggle mute on', () => {
      const result = manager.toggleMute();
      expect(result).toBe(true);
      expect(manager.getSettings().isMuted).toBe(true);
    });

    it('should toggle mute off', () => {
      manager.toggleMute(); // on
      const result = manager.toggleMute(); // off
      expect(result).toBe(false);
      expect(manager.getSettings().isMuted).toBe(false);
    });

    it('should set muted explicitly', () => {
      manager.setMuted(true);
      expect(manager.getSettings().isMuted).toBe(true);
      manager.setMuted(false);
      expect(manager.getSettings().isMuted).toBe(false);
    });
  });

  describe('effective volume calculations', () => {
    it('should calculate effective music volume as master × music', () => {
      manager.setMasterVolume(0.8);
      manager.setMusicVolume(0.5);
      expect(manager.getEffectiveMusicVolume()).toBeCloseTo(0.4);
    });

    it('should calculate effective sfx volume as master × sfx', () => {
      manager.setMasterVolume(0.6);
      manager.setSfxVolume(0.5);
      expect(manager.getEffectiveSfxVolume()).toBeCloseTo(0.3);
    });

    it('should return 0 for music volume when muted', () => {
      manager.setMasterVolume(1.0);
      manager.setMusicVolume(1.0);
      manager.setMuted(true);
      expect(manager.getEffectiveMusicVolume()).toBe(0);
    });

    it('should return 0 for sfx volume when muted', () => {
      manager.setMasterVolume(1.0);
      manager.setSfxVolume(1.0);
      manager.setMuted(true);
      expect(manager.getEffectiveSfxVolume()).toBe(0);
    });

    it('should return full volume with defaults (not muted)', () => {
      // defaults: master=1.0, music=0.7, sfx=1.0
      expect(manager.getEffectiveMusicVolume()).toBeCloseTo(0.7);
      expect(manager.getEffectiveSfxVolume()).toBeCloseTo(1.0);
    });
  });

  describe('loadSettings', () => {
    it('should load complete settings', () => {
      const saved: AudioSettings = {
        masterVolume: 0.6,
        musicVolume: 0.4,
        sfxVolume: 0.9,
        isMuted: true,
      };
      manager.loadSettings(saved);
      expect(manager.getSettings()).toEqual(saved);
    });

    it('should clamp out-of-range values when loading', () => {
      const invalid: AudioSettings = {
        masterVolume: 5.0,
        musicVolume: -2.0,
        sfxVolume: 1.5,
        isMuted: false,
      };
      manager.loadSettings(invalid);
      const settings = manager.getSettings();
      expect(settings.masterVolume).toBe(1.0);
      expect(settings.musicVolume).toBe(0);
      expect(settings.sfxVolume).toBe(1.0);
    });
  });

  describe('scene-to-music mapping', () => {
    it('should return correct music key for main menu', () => {
      expect(AudioManager.getMusicKeyForScene('MainMenuScene')).toBe('music_main_menu');
    });

    it('should return correct music key for town hub', () => {
      expect(AudioManager.getMusicKeyForScene('TownHubScene')).toBe('music_town_hub');
    });

    it('should return correct music key for mine', () => {
      expect(AudioManager.getMusicKeyForScene('MineScene')).toBe('music_mine');
    });

    it('should return correct music key for garden', () => {
      expect(AudioManager.getMusicKeyForScene('GardenScene')).toBe('music_garden');
    });

    it('should return correct music key for library', () => {
      expect(AudioManager.getMusicKeyForScene('LibraryScene')).toBe('music_library');
    });

    it('should return correct music key for fishing dock', () => {
      expect(AudioManager.getMusicKeyForScene('FishingDockScene')).toBe('music_fishing_dock');
    });

    it('should return correct music key for forest', () => {
      expect(AudioManager.getMusicKeyForScene('ForestScene')).toBe('music_forest');
    });

    it('should return correct music key for studio', () => {
      expect(AudioManager.getMusicKeyForScene('StudioScene')).toBe('music_studio');
    });

    it('should return dig site music for all dig site scenes', () => {
      const digScenes = [
        'DigSiteScene',
        'TownRuinsScene',
        'OldLibraryBasementScene',
        'ForestShrineScene',
        'MineDepthsScene',
        'UnderwaterTempleScene',
        'SacredGroveScene',
      ];
      for (const scene of digScenes) {
        expect(AudioManager.getMusicKeyForScene(scene)).toBe('music_dig_site');
      }
    });

    it('should return null for unknown scenes', () => {
      expect(AudioManager.getMusicKeyForScene('NonExistentScene')).toBeNull();
    });
  });

  describe('music playback without scene (graceful degradation)', () => {
    it('should not throw when playing music without a scene', () => {
      expect(() => manager.playMusic('music_town_hub')).not.toThrow();
    });

    it('should not throw when stopping music without a scene', () => {
      expect(() => manager.stopMusic()).not.toThrow();
    });

    it('should not throw when pausing music without a scene', () => {
      expect(() => manager.pauseMusic()).not.toThrow();
    });

    it('should not throw when resuming music without a scene', () => {
      expect(() => manager.resumeMusic()).not.toThrow();
    });

    it('should report no audio loaded without a scene', () => {
      expect(manager.isAudioLoaded('music_town_hub')).toBe(false);
    });
  });

  describe('sfx playback without scene (graceful degradation)', () => {
    it('should not throw when playing sfx without a scene', () => {
      expect(() => manager.playSfx('sfx_button_click')).not.toThrow();
    });

    it('should not play sfx when muted even with a mock scene', () => {
      const mockScene = createMockScene(true);
      manager.setScene(mockScene as unknown as Phaser.Scene);
      manager.setMuted(true);
      manager.playSfx('sfx_button_click');
      // sound.play should not have been called
      expect(mockScene.sound.play).not.toHaveBeenCalled();
    });
  });

  describe('music playback with mock scene', () => {
    it('should play music if audio is loaded', () => {
      const mockScene = createMockScene(true);
      manager.setScene(mockScene as unknown as Phaser.Scene);
      manager.playMusic('music_town_hub');
      expect(mockScene.sound.play).toHaveBeenCalledWith('music_town_hub', expect.objectContaining({
        loop: true,
        volume: manager.getEffectiveMusicVolume(),
      }));
      expect(manager.getCurrentMusicKey()).toBe('music_town_hub');
    });

    it('should not call play if audio is not loaded', () => {
      const mockScene = createMockScene(false);
      manager.setScene(mockScene as unknown as Phaser.Scene);
      manager.playMusic('music_mine');
      expect(mockScene.sound.play).not.toHaveBeenCalled();
      // But should still track the intent
      expect(manager.getCurrentMusicKey()).toBe('music_mine');
    });

    it('should stop previous music before playing new music', () => {
      const mockScene = createMockScene(true);
      manager.setScene(mockScene as unknown as Phaser.Scene);
      manager.playMusic('music_town_hub');
      manager.playMusic('music_mine');
      expect(mockScene.sound.stopByKey).toHaveBeenCalledWith('music_town_hub');
      expect(manager.getCurrentMusicKey()).toBe('music_mine');
    });

    it('should not restart same music if already playing', () => {
      const mockScene = createMockScene(true, true); // loaded=true, isPlaying=true
      manager.setScene(mockScene as unknown as Phaser.Scene);
      manager.playMusic('music_town_hub');
      mockScene.sound.play.mockClear();
      // Play same music again
      manager.playMusic('music_town_hub');
      expect(mockScene.sound.play).not.toHaveBeenCalled();
    });

    it('should stop music and clear current key', () => {
      const mockScene = createMockScene(true);
      manager.setScene(mockScene as unknown as Phaser.Scene);
      manager.playMusic('music_town_hub');
      manager.stopMusic();
      expect(mockScene.sound.stopByKey).toHaveBeenCalledWith('music_town_hub');
      expect(manager.getCurrentMusicKey()).toBeNull();
    });
  });

  describe('destroy', () => {
    it('should clean up when destroyed', () => {
      const mockScene = createMockScene(true);
      manager.setScene(mockScene as unknown as Phaser.Scene);
      manager.playMusic('music_town_hub');
      manager.destroy();
      expect(manager.getCurrentMusicKey()).toBeNull();
    });
  });
});

// ===========================================================================
// Test Helpers
// ===========================================================================

function createMockScene(audioLoaded: boolean, isPlaying: boolean = false) {
  return {
    sound: {
      play: vi.fn(),
      stopByKey: vi.fn(),
      pauseAll: vi.fn(),
      resumeAll: vi.fn(),
      getAll: vi.fn().mockReturnValue(
        isPlaying ? [{ isPlaying: true, setVolume: vi.fn() }] : []
      ),
    },
    cache: {
      audio: {
        exists: vi.fn().mockReturnValue(audioLoaded),
      },
    },
  };
}
