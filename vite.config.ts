import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  // Compile-time constants: __DEV__ is replaced with true/false at build time.
  // In production builds, `if (__DEV__)` blocks are dead-code-eliminated entirely.
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
  },

  // Test configuration
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: [],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
  // Base path: '/' for custom domain, '/repo-name/' for github pages
  // Set VITE_BASE_PATH env var in CI if needed
  base: process.env.VITE_BASE_PATH || './',

  // Path resolution for imports
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@scenes': path.resolve(__dirname, './src/scenes'),
      '@systems': path.resolve(__dirname, './src/systems'),
      '@managers': path.resolve(__dirname, './src/managers'),
      '@types': path.resolve(__dirname, './src/types'),
      '@utils': path.resolve(__dirname, './src/utils'),
    },
  },

  // Development server configuration
  server: {
    port: 3000,
    open: true,
    host: true, // Allow access from network (useful for mobile testing)
  },

  // Build configuration
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    // Optimize chunk splitting for Phaser and lazy-loaded scenes
    rollupOptions: {
      output: {
        manualChunks: {
          // Phaser engine in its own chunk (largest dependency)
          phaser: ['phaser'],
          // Core scenes loaded immediately (critical path)
          'scenes-core': [
            './src/scenes/BootScene.ts',
            './src/scenes/MainMenuScene.ts',
            './src/scenes/TownHubScene.ts',
            './src/scenes/CharacterSetupScene.ts',
          ],
          // Mini-game scenes (loaded on-demand when player navigates)
          'scenes-minigames': [
            './src/scenes/MineScene.ts',
            './src/scenes/GardenScene.ts',
            './src/scenes/LibraryScene.ts',
            './src/scenes/FishingDockScene.ts',
            './src/scenes/ForestScene.ts',
            './src/scenes/StudioScene.ts',
          ],
          // Dig site scenes (loaded on-demand)
          'scenes-digsites': [
            './src/scenes/DigSiteScene.ts',
            './src/scenes/TownRuinsScene.ts',
            './src/scenes/OldLibraryBasementScene.ts',
            './src/scenes/ForestShrineScene.ts',
            './src/scenes/MineDepthsScene.ts',
            './src/scenes/UnderwaterTempleScene.ts',
            './src/scenes/SacredGroveScene.ts',
          ],
          // UI overlay scenes
          'scenes-ui': [
            './src/scenes/DialogueScene.ts',
            './src/scenes/CraftingScene.ts',
            './src/scenes/GiftingScene.ts',
            './src/scenes/InventoryScene.ts',
            './src/scenes/StatsScene.ts',
            './src/scenes/PauseScene.ts',
          ],
          // Game systems (shared logic)
          'systems': [
            './src/systems/SaveSystem.ts',
            './src/systems/StatSystem.ts',
            './src/systems/RelationshipSystem.ts',
            './src/systems/QuestSystem.ts',
            './src/systems/CraftingSystem.ts',
            './src/systems/DialogueManager.ts',
          ],
        },
      },
    },
    // Increase chunk size warning limit for Phaser
    chunkSizeWarningLimit: 1024,
  },

  // Asset handling for Phaser
  assetsInclude: ['**/*.png', '**/*.jpg', '**/*.jpeg', '**/*.gif', '**/*.svg', '**/*.mp3', '**/*.wav', '**/*.ogg', '**/*.json'],

  // Optimize dependencies
  optimizeDeps: {
    include: ['phaser'],
    esbuildOptions: {
      target: 'es2020',
    },
  },

  // Enable HMR for hot reload during development
  plugins: [],
});
