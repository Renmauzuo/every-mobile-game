/**
 * Tests for PerformanceMonitor utility
 * Task 28.1: Optimize asset loading and performance
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { PerformanceMonitor } from './PerformanceMonitor';

describe('PerformanceMonitor', () => {
  let monitor: PerformanceMonitor;

  beforeEach(() => {
    monitor = new PerformanceMonitor({ targetFPS: 60, sampleSize: 10 });
  });

  describe('FPS Tracking', () => {
    it('calculates correct FPS from steady frame times', () => {
      // 16.67ms per frame = 60fps
      for (let i = 0; i < 10; i++) {
        monitor.recordFrame(16.67);
      }
      const fps = monitor.getFPS();
      expect(fps).toBeCloseTo(60, 0);
    });

    it('calculates lower FPS from slower frames', () => {
      // 33.33ms per frame = 30fps
      for (let i = 0; i < 10; i++) {
        monitor.recordFrame(33.33);
      }
      const fps = monitor.getFPS();
      expect(fps).toBeCloseTo(30, 0);
    });

    it('returns 0 FPS when no frames recorded', () => {
      expect(monitor.getFPS()).toBe(0);
    });

    it('uses rolling average (old frames drop off)', () => {
      // Fill with slow frames
      for (let i = 0; i < 10; i++) {
        monitor.recordFrame(33.33);
      }
      expect(monitor.getFPS()).toBeCloseTo(30, 0);

      // Now replace with fast frames
      for (let i = 0; i < 10; i++) {
        monitor.recordFrame(16.67);
      }
      expect(monitor.getFPS()).toBeCloseTo(60, 0);
    });
  });

  describe('getSnapshot', () => {
    it('returns complete snapshot with correct values', () => {
      for (let i = 0; i < 10; i++) {
        monitor.recordFrame(16.67);
      }

      const snapshot = monitor.getSnapshot();
      expect(snapshot.fps).toBeCloseTo(60, 0);
      expect(snapshot.avgFrameTimeMs).toBeCloseTo(16.67, 0);
      expect(snapshot.worstFrameTimeMs).toBeCloseTo(16.67, 0);
      expect(snapshot.spikeCount).toBe(0);
      expect(snapshot.isAcceptable).toBe(true);
      expect(snapshot.totalFrames).toBe(10);
      expect(snapshot.uptimeSeconds).toBeGreaterThanOrEqual(0);
    });

    it('detects spikes in frame time', () => {
      // 9 normal frames + 1 spike
      for (let i = 0; i < 9; i++) {
        monitor.recordFrame(16.67);
      }
      monitor.recordFrame(50); // spike

      const snapshot = monitor.getSnapshot();
      expect(snapshot.spikeCount).toBe(1);
      expect(snapshot.worstFrameTimeMs).toBe(50);
    });

    it('marks performance as unacceptable when below target', () => {
      for (let i = 0; i < 10; i++) {
        monitor.recordFrame(33.33); // 30fps
      }

      const snapshot = monitor.getSnapshot();
      expect(snapshot.isAcceptable).toBe(false);
    });
  });

  describe('isMeetingTarget', () => {
    it('returns true when FPS at target', () => {
      for (let i = 0; i < 10; i++) {
        monitor.recordFrame(16.67);
      }
      expect(monitor.isMeetingTarget()).toBe(true);
    });

    it('returns true before enough samples collected', () => {
      monitor.recordFrame(33.33);
      // Buffer not filled yet
      expect(monitor.isMeetingTarget()).toBe(true);
    });

    it('returns false when FPS well below target', () => {
      for (let i = 0; i < 10; i++) {
        monitor.recordFrame(33.33);
      }
      expect(monitor.isMeetingTarget()).toBe(false);
    });

    it('allows 10% tolerance (55fps is acceptable for 60fps target)', () => {
      // 18.18ms = ~55fps, which is within 10% of 60 (threshold is 54fps)
      for (let i = 0; i < 10; i++) {
        monitor.recordFrame(18.18);
      }
      expect(monitor.isMeetingTarget()).toBe(true);
    });
  });

  describe('Performance Warnings', () => {
    it('records frame spike warnings', () => {
      monitor.recordFrame(50); // > 33.33ms threshold
      const warnings = monitor.getWarnings();
      expect(warnings.length).toBe(1);
      expect(warnings[0].type).toBe('frame_spike');
    });

    it('does not warn for normal frame times', () => {
      monitor.recordFrame(16.67);
      expect(monitor.getWarnings().length).toBe(0);
    });

    it('clearWarnings removes all warnings', () => {
      monitor.recordFrame(50);
      expect(monitor.getWarnings().length).toBe(1);
      monitor.clearWarnings();
      expect(monitor.getWarnings().length).toBe(0);
    });

    it('respects maxWarnings limit', () => {
      const smallMonitor = new PerformanceMonitor({ maxWarnings: 3, sampleSize: 10 });
      for (let i = 0; i < 5; i++) {
        smallMonitor.recordFrame(50);
      }
      expect(smallMonitor.getWarnings().length).toBe(3);
    });
  });

  describe('Scene Transition Timing', () => {
    it('tracks scene transition duration', () => {
      monitor.startSceneTransition('TownHubScene', 'MineScene');
      // Simulate some processing time
      const timing = monitor.endSceneTransition();

      expect(timing).not.toBeNull();
      expect(timing!.fromScene).toBe('TownHubScene');
      expect(timing!.toScene).toBe('MineScene');
      expect(timing!.durationMs).toBeGreaterThanOrEqual(0);
    });

    it('returns null if endSceneTransition called without start', () => {
      const timing = monitor.endSceneTransition();
      expect(timing).toBeNull();
    });

    it('records transition history', () => {
      monitor.startSceneTransition('A', 'B');
      monitor.endSceneTransition();
      monitor.startSceneTransition('B', 'C');
      monitor.endSceneTransition();

      const history = monitor.getTransitionHistory();
      expect(history.length).toBe(2);
      expect(history[0].fromScene).toBe('A');
      expect(history[1].fromScene).toBe('B');
    });

    it('calculates average transition time', () => {
      // Without transitions, average should be 0
      expect(monitor.getAverageTransitionTime()).toBe(0);

      monitor.startSceneTransition('A', 'B');
      monitor.endSceneTransition();

      expect(monitor.getAverageTransitionTime()).toBeGreaterThanOrEqual(0);
    });
  });

  describe('reset', () => {
    it('clears all state', () => {
      monitor.recordFrame(50);
      monitor.startSceneTransition('A', 'B');
      monitor.endSceneTransition();

      monitor.reset();

      expect(monitor.getFPS()).toBe(0);
      expect(monitor.getWarnings().length).toBe(0);
      expect(monitor.getTransitionHistory().length).toBe(0);
      const snapshot = monitor.getSnapshot();
      expect(snapshot.totalFrames).toBe(0);
    });
  });
});
