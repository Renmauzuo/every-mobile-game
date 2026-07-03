# Cozy Town Life Sim

**[Play the latest build](https://renmauzuo.github.io/every-mobile-game/)**

A cozy mobile life simulation game built with Phaser 3 and TypeScript. Inherit a family home in a cozy town, gather resources through diverse mini-games, build relationships with NPCs, complete quests, craft items, and uncover the town's history through archaeology.

## Technology Stack

- **Game Engine**: Phaser 3 (v3.80+)
- **Language**: TypeScript (v5.0+)
- **Build Tool**: Vite
- **Target Platforms**: Mobile (iOS/Android), Web, Desktop

## Features

- 🎮 Six unique mini-game mechanics for resource gathering
- 💝 Deep relationship system with Mentor and Romance NPCs
- 🎯 Quest system with meaningful rewards
- 🛠️ Crafting system with NPC specialists
- 🏺 Archaeology and collection mechanics
- 🌱 Garden breeding system with trait inheritance
- 📊 Five-stat player progression system
- 💾 Auto-save system with LocalStorage persistence

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm

### Installation

```bash
# Install dependencies
npm install
```

### Development

```bash
# Start development server with hot reload
npm run dev
```

The game will be available at `http://localhost:3000`

### Building for Production

```bash
# Type check
npm run type-check

# Build production bundle
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── scenes/          # Phaser game scenes (locations, mini-games, UI)
├── systems/         # Core game systems (NPCs, quests, inventory, stats)
├── managers/        # Utility managers (assets, audio, input, UI)
├── types/           # TypeScript type definitions
├── utils/           # Utility functions and constants
└── main.ts          # Game entry point
```

## Development Guidelines

### Code Style

- Use TypeScript strict mode
- Follow ESLint and Prettier configurations (when added)
- Use path aliases (`@/`, `@scenes/`, `@systems/`, etc.)
- Document public APIs with JSDoc comments

### Architecture Patterns

- **Scenes**: Use Phaser scene lifecycle (init, preload, create, update)
- **Systems**: Singleton pattern for game-wide systems
- **Managers**: Coordinate between systems and scenes
- **Types**: Centralized type definitions in `src/types/`

### Performance Targets

- 60fps on mid-range devices (2-year-old flagships)
- < 200MB memory usage on mobile
- < 2 seconds save time

## Game Design

### Core Pillars

1. **Cozy, Pressure-Free Experience**: No time gates, no FOMO mechanics
2. **Meaningful Relationships**: Two-tier NPC system with depth
3. **Diverse Gameplay**: Six unique mini-game mechanics
4. **Optional Depth**: Breeding, archaeology, romance provide depth without gating
5. **Mobile-First**: Touch controls, appropriate pacing, auto-save

### Target Experience

- 15-20 hours for core completion
- Continued casual play support
- Respectful of player time
- Warm, inviting atmosphere

## License

MIT License - See LICENSE file for details

## Contributing

This is a personal project, but feedback and suggestions are welcome!
