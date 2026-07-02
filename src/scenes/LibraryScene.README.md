# LibraryScene - Decipher the Scrolls

## Overview

A Hangman/Wheel of Fortune style mini-game themed as deciphering ancient scrolls in the library. Players guess letters to reveal hidden words, using category clues and deduction to minimize wrong guesses.

## Core Mechanic

1. A word is shown as blanks: `_ _ _ _ _ _ _`
2. Category clue is shown: "Ancient Lore"
3. Player clicks letters on an A-Z keyboard
4. **Correct**: All matching positions revealed (like Wheel of Fortune)
5. **Wrong**: Lose 1 ink (life)
6. Complete the word → score points, get new word
7. Game ends when time runs out

## Why This Design Works

- **Skill-based**: Deduction and vocabulary knowledge matter
- **Strategic**: Start with common letters (E, T, A), use category to narrow down
- **No randomness frustration**: You can always reason about what letters to try
- **Clear feedback**: Green = correct, red = wrong, instant visual response
- **Thematic**: Deciphering ancient texts in a library
- **Mobile-friendly**: Just tap letters on a keyboard

## Word Categories & Rewards

| Category | Example Words | Bonus | Reward Type |
|----------|--------------|-------|-------------|
| Ancient Lore | ANCIENT, RUNE, CRYSTAL | +75 | Lore books, story fragments |
| Creature | DRAGON, PHOENIX, GRIFFIN | +60 | Bestiary entries |
| Recipe | BREAD, POTION, ELIXIR | +50 | Crafting recipes |
| Townsfolk | BJORN, MARINA, CELESTE | +40 | Relationship points |
| Nature | CARROT, HARVEST, MEADOW | +30 | Seeds, farming tips |
| Resource | HERB, IRON, PEARL | +25 | Resource identification |

## Scoring

```
Points = (word_length × 10) + category_bonus + (remaining_ink × 5)
```

- Longer words = more points
- Lore/Creature categories = highest bonuses
- Fewer wrong guesses = ink bonus reward
- Completing a word restores 1 ink

## Stats Integration

| Stat | Effect |
|------|--------|
| **Stamina** | More time: 120s × (1.0 + stamina/200) |
| **Perception** | More ink (lives): 5 + perception/20 |
| **Luck** | Chance to auto-reveal one letter on each new word |

## Game Flow

1. Word pool generated (40+ words shuffled)
2. First word shown with category
3. Player guesses letters using keyboard (click or type)
4. Correct → letters revealed, check for completion
5. Wrong → lose ink, shake animation
6. Word complete → score, restore 1 ink, 800ms pause, next word
7. Out of ink → reveal word, penalty (reduced ink for next word)
8. Timer expires → game over, show results

## Ink (Lives) System

- Base: 5 ink
- Max: 5 + (perception / 20) → up to 10 at 100 perception
- Lose 1 ink per wrong guess
- Gain 1 ink when completing a word (capped at max)
- Running out of ink reveals the word and moves on with reduced ink

## UI Layout

```
[Title: "Library - Decipher the Scrolls"]
[Time: 132s]  [Words: 3]            [Ink: ●●●●○]
         [Category: Ancient Lore]
         [_ N C _ _ _ _]           ← Word blanks
         [Correct!]                 ← Feedback

[Q][W][E][R][T][Y][U][I][O][P]    ← Keyboard
  [A][S][D][F][G][H][J][K][L]
    [Z][X][C][V][B][N][M]

                              [✕ Quit]
```

## Keyboard States

- **Default** (brown): Available to guess
- **Green**: Correct guess (in the word)
- **Red**: Wrong guess (not in the word)
- **Disabled**: Already used

## Files

- `LibraryScene.ts` - Main scene implementation
- `LibraryScene.test.ts` - Unit tests
- `LibraryScene.README.md` - This documentation

## Future Enhancements

- **Difficulty scaling**: Longer words later in session
- **Streak bonus**: Extra points for consecutive words without wrong guesses
- **Hint system**: Spend a resource to reveal a letter
- **PerformanceCalculator integration**: Map score to reward tiers
- **DiminishingReturnsTracker**: Track daily plays
- **Reward generation**: Give actual books/recipes/lore items
