import Phaser from 'phaser';
import { SCENE_KEYS } from '../utils/constants';

/**
 * BottomNavBar - Shared persistent navigation bar for hub scenes
 * 
 * Renders a 60px-tall bar at the bottom of the screen with 3 tabs:
 * - 🌲 Outskirts (OutskirtsScene / TownHubScene)
 * - 🏘️ Town (TownProperScene)
 * - 🏠 Home (PlayerHomeScene)
 * 
 * The active tab is highlighted with a brighter background and underline.
 * Tapping the already-active tab does nothing.
 */

export type NavTab = 'outskirts' | 'town' | 'home';

interface NavTabConfig {
  id: NavTab;
  icon: string;
  label: string;
  sceneKey: string;
}

const NAV_TABS: NavTabConfig[] = [
  { id: 'outskirts', icon: '🌲', label: 'Outskirts', sceneKey: SCENE_KEYS.TOWN_HUB },
  { id: 'town', icon: '🏘️', label: 'Town', sceneKey: SCENE_KEYS.TOWN_PROPER },
  { id: 'home', icon: '🏠', label: 'Home', sceneKey: SCENE_KEYS.PLAYER_HOME },
];

const BAR_HEIGHT = 60;
const BAR_BG_COLOR = 0x1a1a1a;
const ACTIVE_BG_COLOR = 0x2a2a2a;
const ACTIVE_UNDERLINE_COLOR = 0xffd700;

export function createBottomNavBar(
  scene: Phaser.Scene,
  activeTab: NavTab,
  saveData?: unknown,
): void {
  const width = scene.cameras.main.width;
  const height = scene.cameras.main.height;
  const barY = height - BAR_HEIGHT;

  // Bar background
  const barBg = scene.add.graphics();
  barBg.fillStyle(BAR_BG_COLOR, 0.95);
  barBg.fillRect(0, barY, width, BAR_HEIGHT);
  // Top border line
  barBg.lineStyle(1, 0x444444, 0.8);
  barBg.lineBetween(0, barY, width, barY);

  const tabWidth = width / NAV_TABS.length;

  NAV_TABS.forEach((tab, index) => {
    const tabX = index * tabWidth;
    const tabCenterX = tabX + tabWidth / 2;
    const tabCenterY = barY + BAR_HEIGHT / 2;
    const isActive = tab.id === activeTab;

    // Active tab highlight background
    if (isActive) {
      const activeBg = scene.add.graphics();
      activeBg.fillStyle(ACTIVE_BG_COLOR, 1);
      activeBg.fillRect(tabX, barY, tabWidth, BAR_HEIGHT);

      // Active underline
      const underline = scene.add.graphics();
      underline.fillStyle(ACTIVE_UNDERLINE_COLOR, 1);
      underline.fillRect(tabX + 10, barY + 2, tabWidth - 20, 3);
    }

    // Icon
    scene.add.text(tabCenterX, tabCenterY - 8, tab.icon, {
      fontSize: '20px',
      padding: { top: 2, bottom: 2 },
    }).setOrigin(0.5);

    // Label
    scene.add.text(tabCenterX, tabCenterY + 16, tab.label, {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: isActive ? '#ffd700' : '#888888',
      fontStyle: isActive ? 'bold' : 'normal',
    }).setOrigin(0.5);

    // Hit zone (only interactive if not the active tab)
    if (!isActive) {
      const hitZone = scene.add.rectangle(tabCenterX, tabCenterY, tabWidth, BAR_HEIGHT)
        .setInteractive({ useHandCursor: true })
        .setAlpha(0.001);

      hitZone.on('pointerup', () => {
        scene.cameras.main.fadeOut(300, 0, 0, 0);
        scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
          scene.scene.start(tab.sceneKey, { saveData });
        });
      });
    }
  });
}

export { BAR_HEIGHT as BOTTOM_NAV_HEIGHT };
