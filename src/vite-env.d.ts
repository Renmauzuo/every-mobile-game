/// <reference types="vite/client" />

/**
 * Compile-time constant injected by Vite's `define` config.
 * In development: true. In production builds: false.
 * 
 * Usage: `if (__DEV__) { console.log(...) }`
 * 
 * These blocks are completely removed from production bundles
 * via dead-code elimination (the code won't exist in dist at all).
 */
declare const __DEV__: boolean;

interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string;
  readonly DEV: boolean;
  readonly PROD: boolean;
  readonly MODE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
