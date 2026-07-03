/**
 * Dev Mode Configuration
 * 
 * TWO APPROACHES AVAILABLE:
 * 
 * 1. __DEV__ (compile-time constant, PREFERRED for debug logs)
 *    - Replaced by Vite's `define` at build time: true in dev, false in prod
 *    - `if (__DEV__) { ... }` blocks are COMPLETELY REMOVED from dist builds
 *    - Zero runtime cost, zero bundle size impact in production
 *    - Use for: console.log, debug displays, verbose logging
 * 
 * 2. DEV_MODE (runtime constant, for cheat/feature toggles)
 *    - Evaluated at runtime from VITE_DEV_MODE env var
 *    - Still useful for cheats that might be conditionally enabled
 *    - Use for: dev-only UI, cheat codes, testing shortcuts
 * 
 * USAGE:
 *   if (__DEV__) {
 *     console.log('This line will not exist in production bundles');
 *   }
 * 
 * HOW IT WORKS:
 *   Vite replaces `__DEV__` with literal `false` during production build.
 *   Rollup/esbuild sees `if (false) { ... }` and removes the entire block
 *   as dead code during minification. The code never ships to users.
 * 
 * CHEAT REGISTRY:
 * ─────────────────────────────────────────────────────────────────
 * File                        | Cheat Description
 * ─────────────────────────────────────────────────────────────────
 * src/scenes/LibraryScene.ts  | Number keys 1-9/0 set intelligence
 * src/scenes/LibraryScene.ts  | DEV stats display (INT/LCK values)
 * ─────────────────────────────────────────────────────────────────
 */

// Runtime dev mode flag (kept for backward compatibility with cheat codes)
export const DEV_MODE = import.meta.env.VITE_DEV_MODE !== 'false';
