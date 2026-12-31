# Last Lantern

*A turn-based roguelike of borrowed light.*

You are a lantern-bearer descending six depths of a mine. **Your lantern's fuel is your health, the size of your circle of light, and your best weapon.** Every step, every wait, every hit, every thrown flame brings the darkness a little closer. Reach the stairs on depth 6 to climb out into the dawn.

A complete browser vertical slice: vanilla HTML/CSS/JS, no installs, no build step, no network requests.

## Play

Open `index.html` in any modern browser (double-click it — it works straight from `file://`).

- Pick **Begin descent** (or press `Enter`).
- Walk with `WASD` / arrow keys, or the on-screen pad / action buttons on touch screens.
- Read the **Chronicle** under the board for what just happened, and the left panel for your lantern, depth and boons.
- The right panel is a **Field Guide** to the creatures; **How to play** has the full rules.

Add `?seed=123` to the URL to replay a specific mine layout.

## How to play

Everything you do costs fuel, and at **0 fuel the lantern goes out**.

| Action | Cost | Notes |
| --- | --- | --- |
| Move one tile | 1 fuel | Walls block you and cost nothing. |
| Wait a turn | 1 fuel | `Space` |
| Bump a creature | 1 fuel | Deals 1 damage. Rats (1 HP) die without ever hitting back. |
| Take a hit | 1–2 fuel | Moths and rats hit for 2, slimes for 1. |
| Step into fire | +2 fuel | On top of the step. Fire hurts you too. |
| Throw fire | 3 fuel | 2 with Lean Flame. You must keep at least 1 fuel. |

**Refuelling.** Defeated creatures spill oil on their tile. Step onto it to refill, up to your maximum fuel. Oil that lands on a burning tile — or that is sitting on a tile when it catches fire — is drunk by the flames and lost. Creatures killed by fire leave no oil at all.

**Light.** Your circle of light has radius `1.6 + fuel / 5.5` tiles (plus Keen Sight). As fuel drains, your sight shrinks. Walls and corners block line of sight, so a low lantern sees very little. Oil glints faintly even in darkness, and fires carve their own pockets of light out of the dark.

**Descending.** Find the stairs on each depth. You still take your enemy phase and fire tick on the turn you enter the stairs, then you descend. Clearing depths 1–5 lets you pick one of three **boons**; the stairs on depth 6 win the run.

### The creatures

Enemies only act after you do.

| Creature | HP | Hit | Oil | Behaviour |
| --- | --- | --- | --- | --- |
| **Moth** | 2 | 2 | 6 | Chases your light while it stands inside it; drifts aimlessly in darkness. |
| **Rat** | 1 | 2 | 4 | Moves **2 tiles per turn in darkness**, only 1 inside your light. |
| **Slime** | 2 | 1 | 6 | Smothers fires it can reach (including by stepping onto them), is unharmed by fire, and fizzles any fire thrown at it. |

Rosters by depth: 1 `moth, moth` · 2 `moth, moth, rat` · 3 `moth, rat, slime` · 4 `moth, moth, rat, slime` · 5 `moth, moth, rat, rat, slime` · 6 `moth, moth, rat, rat, slime, slime`.

### Throwing fire

Press `Q` (or `F`), or use the **Throw fire** button, to aim.

- You can target a floor tile that is **inside your light**, **in line of sight**, within **4 tiles** (6 with Far Throw), and not a wall, stairs, yourself, or already burning.
- Aiming starts on the nearest enemy in reach; move the reticle with the movement keys, click / tap a highlighted tile to throw there, and confirm with `Enter` or `Space`. `Esc` (or clicking yourself) cancels.
- A fire burns for **3 turns** (5 with Long Burn). On each enemy phase it deals 2 damage to anything standing on it before creatures act — enough to kill any moth or rat before it can move. A slime on the tile simply puts it out.
- Fire blocks the pathing of moths and rats — they will not step into flames. Slimes are the exception: they walk into fire to smother it.
- **You can walk through fire** if you must — it costs 2 extra fuel, and the fire keeps burning.
- Slimes targeted by a throw smother the flame harmlessly; the fuel is still spent.

Fire is not a free kill: it costs 3 fuel, and anything it kills leaves no oil. It is a way to remove a threat *before* it can bite, to hold a corridor, and to light a target you cannot reach safely.

### Boons

After each of depths 1–5 you choose one of three offered boons (keys `1` `2` `3` or click).

| Boon | Max | Effect |
| --- | --- | --- |
| **Wildfire** | 1 | When one of your fires burns out, it leaps once to an adjacent tile, preferring a creature. Never onto you, stairs, walls, slimes, or existing fire. |
| **Night Eyes** | 1 | You can see the eyes of every creature that has line of sight to you, even in darkness. |
| **Lean Flame** | 1 | Throwing fire costs 2 fuel instead of 3. |
| **Long Burn** | 1 | Fires burn 2 turns longer. |
| **Keen Sight** | 2 | Your circle of light reaches 1 tile further per level. |
| **Far Throw** | 1 | You can throw fire 2 tiles further. |
| **Oil Thirst** | 2 | Every oil pickup restores 2 extra fuel per level. |
| **Cinder Fist** | 1 | Bump attacks deal 1 extra damage (moths and slimes die in one bump). |
| **Ember Skin** | 1 | Enemy hits drain 1 less fuel (minimum 1). |
| **Deep Well** | 3 | Max fuel +6 and restore 6 fuel immediately. |

### Controls

| Input | Action |
| --- | --- |
| `WASD` / arrows, or the pad | Move · bump to attack · move the fire reticle while aiming |
| `Q` or `F` | Open aim · cancel aim while aiming |
| `Enter` / `Space` while aiming | Confirm the throw |
| `Space` (not aiming) | Wait one turn (1 fuel) |
| `Esc` | Cancel aim · close dialogs |
| `1` `2` `3` | Pick a boon on the upgrade screen |
| `Enter` | Primary action in dialogs (begin, restart, close help) |
| `M` | Sound on / off (remembered between visits) |
| `H` or `?` | Open How to play |
| Click / tap a highlighted tile while aiming | Throw there |
| Right-click while aiming | Cancel |

Your deepest depth is remembered locally between visits.

## Tips

- **Rats are fuel.** One bump kills a rat for 1 fuel, and its 4 oil is a net gain. Let a rat come to you, or chase it down while it is slow inside your light.
- **Slimes pay for themselves** if you kill them at full health: two bumps and one 1-fuel hit for 6 oil, and they stop smothering your fires.
- **Moths are the tax.** A full-health moth costs about as much as its oil pays back if you fight it head-on, and much more if two catch you together. Kill it with a throw before it closes, one-shot it with Cinder Fist, or simply keep walking and let it trail behind you.
- Don't hoard fuel: a Deep Well taken early compounds, and Oil Thirst turns every rat into a refill.
- Oil sitting on a tile you are about to set on fire is fuel you are choosing to burn. Clear the slick first if you can.
- You can wait, but it burns fuel and gives every creature a free turn. Only wait when positioning matters.

## Tests

The rules engine is pure logic and runs under Node with no dependencies:

```
node tests/engine.test.js
```

It covers seeded generation across hundreds of runs, movement, walls, oil, fire lifetime and blocking, slime smothering, moth and rat AI, throw targeting rules, every boon, descending, victory, and line-of-sight / light-radius helpers.

## Project layout

```
index.html          page shell, HUD, field guide, overlays
css/style.css       dark brass-and-amber theme, responsive layout, animations
js/engine.js        pure rules engine (window.LLEngine / module.exports)
js/render.js        canvas renderer: board, sprites, fire, darkness, particles (LLRenderer)
js/audio.js         synthesized WebAudio sound effects (LLAudio)
js/main.js          input, overlays, HUD sync, game loop
tests/engine.test.js  Node test suite for the engine
```

No images, fonts or scripts are loaded from the network; every icon is an inline SVG sprite and every sound is synthesized at runtime.
