# Debugging Guidelines

## Core Principle: Assume Nothing Works

**CRITICAL RULE: When debugging, make NO assumptions about what code works correctly. A bug can be ANYWHERE in the codebase.**

## The Problem With Assumptions

When we assume certain parts of the code work correctly, we:
- Waste time investigating the wrong areas
- Miss obvious bugs by not checking "working" code
- Go in circles trying complex fixes for simple problems
- Fill up context with failed attempts based on wrong assumptions

## Debugging Strategy

### 1. Start With Minimal Tests

When facing a bug, create the SIMPLEST possible test that isolates the problem:

- Strip away ALL complexity (animations, UI updates, visual effects)
- Test ONLY the core data logic
- Log the actual data state, not what you think it should be
- Compare what the data says vs. what you see visually

**Example:**
```typescript
// Instead of debugging the full swap with animations and visuals...
private testSwap(tile1: Tile, tile2: Tile): void {
    // Just swap the data
    const temp = tile1.typeIndex;
    tile1.typeIndex = tile2.typeIndex;
    tile2.typeIndex = temp;
    
    // Log the actual grid state
    console.log('Grid after swap:', this.grid.map(row => 
        row.map(tile => tile.typeIndex)
    ));
    
    // Test the logic
    const matches = this.findMatches(tile1.row, tile1.col);
    console.log('Matches found:', matches.length);
}
```

### 2. Trust The Data, Not The Visuals

If something looks wrong on screen:
1. Log the actual data state
2. Compare data vs. visuals
3. The discrepancy tells you where the bug is

### 3. Question Everything

When debugging, systematically verify:
- ✓ Is the data being updated correctly?
- ✓ Is the logic checking the right values?
- ✓ Are the visuals syncing with the data?
- ✓ Are timing/async issues causing order problems?
- ✓ Is there hidden state that's interfering?

### 4. Simplify, Don't Complicate

If a fix doesn't work after 2-3 attempts:
- **STOP** adding more complexity
- **STEP BACK** and question your assumptions
- **SIMPLIFY** - remove code instead of adding it
- **TEST** the simplest possible version

### 5. Red Flags

Watch for these signs you're on the wrong track:
- Making the same type of fix multiple times
- Adding more complexity to "fix" previous fixes  
- Going in circles without narrowing down the issue
- Spending multiple sessions on the same bug
- Context filling up with failed attempts

**When you see these signs: STOP, simplify, and question all assumptions.**

## Real Example From This Project

**Bug:** Match-3 tile swapping wasn't detecting matches

**Wrong Approach (3 sessions):**
- Assumed swap logic was correct, focused on visual rendering
- Tried `setDirty()`, `setSize()`, recreating sprites
- Swapped grid positions, row/col properties, added animations
- Each fix made it more complex and didn't solve the root issue

**Right Approach:**
- Created minimal test that ONLY swapped typeIndex values
- Logged actual grid state after swap
- Discovered: data swap worked perfectly, logic was correct
- Realized: all the complexity (grid swapping, animations, visual updates) was the bug itself

**Solution:**
- Removed all the complexity
- Just swap typeIndex values
- Update visuals once if match found
- Simple, clean, works

## Key Takeaway

**The bug is usually in the code you assume is working.**

When debugging:
1. Assume ALL code could be wrong
2. Test the simplest possible version
3. Let the data tell you where the bug is
4. Simplify, don't complicate
