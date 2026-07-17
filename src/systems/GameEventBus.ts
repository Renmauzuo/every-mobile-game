/**
 * GameEventBus - Central typed event emitter for decoupled game systems
 *
 * Used for quest tracking, achievements, and other systems that need
 * to react to gameplay events without tight coupling.
 *
 * Common events:
 * - item.acquired: Player gains an item (mining, harvesting, rewards)
 * - item.removed: Player loses an item (crafting, quest turn-in)
 * - location.visited: Player enters a scene/location
 * - npc.talked: Player initiates dialogue with an NPC
 * - craft.completed: Player finishes a crafting recipe
 * - quest.started: A quest becomes active
 * - quest.completed: A quest is finished
 */

// ============================================================================
// Event Type Definitions
// ============================================================================

export interface GameEvents {
  'item.acquired': { itemId: string; quantity: number; source?: string };
  'item.removed': { itemId: string; quantity: number; reason?: string };
  'location.visited': { locationId: string; sceneKey: string };
  'npc.talked': { npcId: string };
  'craft.completed': { recipeId: string; outputItemId: string; quantity: number };
  'quest.started': { questId: string };
  'quest.completed': { questId: string };
  'action.performed': { actionId: string; data?: Record<string, any> };
}

export type GameEventName = keyof GameEvents;

type EventListener<T> = (payload: T) => void;

// ============================================================================
// GameEventBus Class
// ============================================================================

/**
 * Singleton event bus for game-wide events.
 *
 * Usage:
 *   GameEventBus.emit('item.acquired', { itemId: 'copper_ore', quantity: 2 });
 *   const unsub = GameEventBus.on('item.acquired', (payload) => { ... });
 *   unsub(); // unsubscribe
 */
export class GameEventBus {
  private static listeners: Map<string, Set<EventListener<any>>> = new Map();

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   */
  static on<K extends GameEventName>(
    event: K,
    listener: EventListener<GameEvents[K]>
  ): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);

    return () => {
      this.listeners.get(event)?.delete(listener);
    };
  }

  /**
   * Subscribe to an event, auto-unsubscribing after the first call.
   */
  static once<K extends GameEventName>(
    event: K,
    listener: EventListener<GameEvents[K]>
  ): () => void {
    const wrapper: EventListener<GameEvents[K]> = (payload) => {
      unsub();
      listener(payload);
    };
    const unsub = this.on(event, wrapper);
    return unsub;
  }

  /**
   * Emit an event, notifying all listeners.
   */
  static emit<K extends GameEventName>(
    event: K,
    payload: GameEvents[K]
  ): void {
    const eventListeners = this.listeners.get(event);
    if (!eventListeners) return;

    for (const listener of eventListeners) {
      try {
        listener(payload);
      } catch (err) {
        console.error(`[GameEventBus] Error in listener for "${event}":`, err);
      }
    }
  }

  /**
   * Remove all listeners for a specific event (or all events if no arg).
   */
  static clear(event?: GameEventName): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  /**
   * Get the count of listeners for an event (useful for debugging).
   */
  static listenerCount(event: GameEventName): number {
    return this.listeners.get(event)?.size ?? 0;
  }
}
