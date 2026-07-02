/**
 * Dev Mode Configuration
 * 
 * In local development: DEV_MODE = true (cheats enabled)
 * In production builds: DEV_MODE = false (cheats stripped)
 * 
 * This is controlled by the VITE_DEV_MODE env variable.
 * GitHub Actions sets VITE_DEV_MODE=false during deploy.
 * Local dev server defaults to true.
 * 
 * Search for "DEV_MODE" across the codebase to find all cheat usages.
 * 
 * CHEAT REGISTRY:
 * ─────────────────────────────────────────────────────────────────
 * File                        | Cheat Description
 * ─────────────────────────────────────────────────────────────────
 * src/scenes/LibraryScene.ts  | Number keys 1-9/0 set intelligence
 * src/scenes/LibraryScene.ts  | DEV stats display (INT/LCK values)
 * ─────────────────────────────────────────────────────────────────
 */

export const DEV_MODE = import.meta.env.VITE_DEV_MODE !== 'false';
