# App Resources

This directory contains source assets for generating platform-specific app icons and splash screens.

## Icon Requirements

- **Source**: `icon.svg` (or `icon.png` at 1024×1024px)
- iOS requires multiple sizes from 20×20 to 1024×1024
- Android requires adaptive icons with foreground/background layers

## Splash Screen Requirements

- **Source**: `splash.svg` (or `splash.png` at 2732×2732px)
- Used for the launch screen shown while the app loads
- Should have the main content centered in the safe zone (center 1200×1200)

## Generating Platform Assets

Once platform SDKs are installed and platforms are added, use:

```bash
# Add platforms (requires Xcode for iOS, Android Studio for Android)
npx cap add ios
npx cap add android

# Generate icon and splash assets (requires @capacitor/assets)
npx @capacitor/assets generate --iconBackgroundColor '#1a1a2e' --splashBackgroundColor '#1a1a2e'
```

## Color Palette

- Background: `#1a1a2e` (deep navy)
- Primary: `#e94560` (coral red)
- Secondary: `#16213e` (dark blue)
- Accent: `#533483` (purple)
- Text: `#ffffff` (white)
