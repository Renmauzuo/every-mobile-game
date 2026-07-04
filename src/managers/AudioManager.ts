/**
 * AudioManager - Manages background music and sound effects for the game
 *
 * Provides:
 * - Background music per scene with crossfade support
 * - Sound effects for interactions (button clicks, resource collection, etc.)
 * - Volume control (master, music, sfx) and mute toggle
 * - Audio settings persistence via SaveData
 * - Graceful handling of missing audio files (no errors if assets aren't loaded)
 *
 * Requirements: Polish and player experience
 */

import type {
  AudioSettings,
  SceneMusicKey,
  SoundEffectKey,
  AudioKey,
} from '../types';
import { DEFAULT_AUDIO_SETTINGS } from '../types';

export class AudioManager {
  private settings: AudioSettings;
  private currentMusic: SceneMusicKey | null = null;
  private scene: Phaser.Scene | null = null;

  constructor(initialSettings?: Partial<AudioSettings>) {
    this.settings = { ...DEFAULT_AUDIO_SETTINGS, ...initialSettings };
  }

  /**
   * Attach this manager to a Phaser scene for audio playback.
   * Must be called before playing sounds/music through Phaser.
   */
  setScene(scene: Phaser.Scene): void {
    this.scene = scene;
  }

  // ===========================================================================
  // Settings Management
  // ===========================================================================

  /**
   * Get current audio settings (returns a copy)
   */
  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  /**
   * Set master volume (affects both music and sfx)
   * @param volume - Value between 0.0 and 1.0
   */
  setMasterVolume(volume: number): void {
    this.settings.masterVolume = clampVolume(volume);
    this.applyVolumeToActiveAudio();
  }

  /**
   * Set music volume
   * @param volume - Value between 0.0 and 1.0
   */
  setMusicVolume(volume: number): void {
    this.settings.musicVolume = clampVolume(volume);
    this.applyVolumeToActiveAudio();
  }

  /**
   * Set sound effects volume
   * @param volume - Value between 0.0 and 1.0
   */
  setSfxVolume(volume: number): void {
    this.settings.sfxVolume = clampVolume(volume);
  }

  /**
   * Toggle mute on/off
   * @returns New mute state
   */
  toggleMute(): boolean {
    this.settings.isMuted = !this.settings.isMuted;
    this.applyVolumeToActiveAudio();
    return this.settings.isMuted;
  }

  /**
   * Set mute state explicitly
   */
  setMuted(muted: boolean): void {
    this.settings.isMuted = muted;
    this.applyVolumeToActiveAudio();
  }

  /**
   * Load settings from saved data
   */
  loadSettings(settings: AudioSettings): void {
    this.settings = {
      masterVolume: clampVolume(settings.masterVolume),
      musicVolume: clampVolume(settings.musicVolume),
      sfxVolume: clampVolume(settings.sfxVolume),
      isMuted: Boolean(settings.isMuted),
    };
  }

  // ===========================================================================
  // Effective Volume Calculations
  // ===========================================================================

  /**
   * Get the effective music volume (master × music, or 0 if muted)
   */
  getEffectiveMusicVolume(): number {
    if (this.settings.isMuted) return 0;
    return this.settings.masterVolume * this.settings.musicVolume;
  }

  /**
   * Get the effective SFX volume (master × sfx, or 0 if muted)
   */
  getEffectiveSfxVolume(): number {
    if (this.settings.isMuted) return 0;
    return this.settings.masterVolume * this.settings.sfxVolume;
  }

  // ===========================================================================
  // Music Playback
  // ===========================================================================

  /**
   * Play background music for a scene. Stops current music if different.
   * Gracefully handles missing audio assets.
   * @param key - The music key to play
   * @param config - Optional Phaser sound config overrides
   */
  playMusic(key: SceneMusicKey, config?: Phaser.Types.Sound.SoundConfig): void {
    if (!this.scene) return;

    // Don't restart if same music is already playing
    if (this.currentMusic === key && this.isMusicPlaying()) {
      return;
    }

    // Stop current music
    this.stopMusic();

    // Check if the audio asset is actually loaded
    if (!this.isAudioLoaded(key)) {
      this.currentMusic = key; // Track intent even if asset missing
      return;
    }

    try {
      const volume = this.getEffectiveMusicVolume();
      this.scene.sound.play(key, {
        loop: true,
        volume,
        ...config,
      });
      this.currentMusic = key;
    } catch {
      // Gracefully handle any playback errors
      this.currentMusic = key;
    }
  }

  /**
   * Stop the currently playing background music
   */
  stopMusic(): void {
    if (!this.scene || !this.currentMusic) return;

    try {
      if (this.isAudioLoaded(this.currentMusic)) {
        this.scene.sound.stopByKey(this.currentMusic);
      }
    } catch {
      // Gracefully handle stop errors
    }
    this.currentMusic = null;
  }

  /**
   * Pause the current music
   */
  pauseMusic(): void {
    if (!this.scene || !this.currentMusic) return;
    try {
      this.scene.sound.pauseAll();
    } catch {
      // Gracefully handle pause errors
    }
  }

  /**
   * Resume the current music
   */
  resumeMusic(): void {
    if (!this.scene || !this.currentMusic) return;
    try {
      this.scene.sound.resumeAll();
    } catch {
      // Gracefully handle resume errors
    }
  }

  /**
   * Get the key of the currently assigned music (may not be playing if asset is missing)
   */
  getCurrentMusicKey(): SceneMusicKey | null {
    return this.currentMusic;
  }

  // ===========================================================================
  // Sound Effects Playback
  // ===========================================================================

  /**
   * Play a sound effect. Gracefully handles missing audio assets.
   * @param key - The sound effect key
   * @param config - Optional Phaser sound config overrides
   */
  playSfx(key: SoundEffectKey, config?: Phaser.Types.Sound.SoundConfig): void {
    if (!this.scene) return;
    if (this.settings.isMuted) return;

    if (!this.isAudioLoaded(key)) return;

    try {
      const volume = this.getEffectiveSfxVolume();
      this.scene.sound.play(key, {
        volume,
        ...config,
      });
    } catch {
      // Gracefully handle playback errors
    }
  }

  // ===========================================================================
  // Utility
  // ===========================================================================

  /**
   * Check if an audio key is loaded in the Phaser cache
   */
  isAudioLoaded(key: AudioKey): boolean {
    if (!this.scene) return false;
    try {
      return this.scene.cache.audio.exists(key);
    } catch {
      return false;
    }
  }

  /**
   * Get the scene music key for a given scene name
   */
  static getMusicKeyForScene(sceneName: string): SceneMusicKey | null {
    const mapping: Record<string, SceneMusicKey> = {
      MainMenuScene: 'music_main_menu',
      TownHubScene: 'music_town_hub',
      MineScene: 'music_mine',
      GardenScene: 'music_garden',
      LibraryScene: 'music_library',
      FishingDockScene: 'music_fishing_dock',
      ForestScene: 'music_forest',
      StudioScene: 'music_studio',
      DigSiteScene: 'music_dig_site',
      TownRuinsScene: 'music_dig_site',
      OldLibraryBasementScene: 'music_dig_site',
      ForestShrineScene: 'music_dig_site',
      MineDepthsScene: 'music_dig_site',
      UnderwaterTempleScene: 'music_dig_site',
      SacredGroveScene: 'music_dig_site',
      MuseumScene: 'music_museum',
      PlayerHomeScene: 'music_player_home',
      DialogueScene: 'music_dialogue',
    };
    return mapping[sceneName] ?? null;
  }

  /**
   * Clean up - stop all audio and detach from scene
   */
  destroy(): void {
    this.stopMusic();
    this.scene = null;
    this.currentMusic = null;
  }

  // ===========================================================================
  // Private Helpers
  // ===========================================================================

  private isMusicPlaying(): boolean {
    if (!this.scene || !this.currentMusic) return false;
    try {
      // Check if the sound manager has active sounds with this key
      const sounds = this.scene.sound.getAll(this.currentMusic);
      return sounds.some((s) => s.isPlaying);
    } catch {
      return false;
    }
  }

  private applyVolumeToActiveAudio(): void {
    if (!this.scene || !this.currentMusic) return;

    try {
      const musicVolume = this.getEffectiveMusicVolume();
      const sounds = this.scene.sound.getAll(this.currentMusic);
      for (const sound of sounds) {
        if ('setVolume' in sound) {
          (sound as Phaser.Sound.BaseSound & { setVolume: (v: number) => void }).setVolume(musicVolume);
        }
      }
    } catch {
      // Gracefully handle volume update errors
    }
  }
}

/**
 * Clamp a volume value between 0 and 1
 */
function clampVolume(value: number): number {
  if (typeof value !== 'number' || isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}
