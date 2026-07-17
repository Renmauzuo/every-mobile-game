# Build Verification

## Rule: Always run `npx vite build` after making changes

After completing a set of code changes, run a Vite build to catch errors that TypeScript diagnostics might miss (like esbuild parse errors, duplicate braces, import resolution issues):

```bash
npx vite build
```

This catches:
- Syntax errors that esbuild flags but tsc doesn't (stray braces, malformed expressions)
- Import resolution failures
- Asset resolution issues

The TypeScript language server (`getDiagnostics`) catches type errors but does NOT catch all parse errors that esbuild will hit at bundle time. Always verify with a real build before declaring changes complete.

## Quick check alternative

If a full build takes too long during iterative work, at minimum run:

```bash
npx tsc --noEmit
```

But prefer `npx vite build` as the final verification since it's what the player will actually hit.
