# PIPS & MULT

A zero-dependency tabletop multiplier dice game built with vanilla HTML, CSS,
JavaScript, and the Web Audio API. Roll up to **8 dice** across **13 distinct
dice types** (`d4`–`d20`), lock your favorites between rerolls, and stack
per-die multipliers with hand combos and passive charms.

## Quick Start

No build step or package manager required.

**Option 1 — Open directly** Open `index.html` in any modern browser.

**Option 2 — Serve locally**
```bash
python3 -m http.server 8765
```
Then visit `http://localhost:8765`.

## Game Modes

- **Campaign (6 Rounds + Endless):** Start with 5 mixed dice
  (`2× Ivory Standard`, `1× Ruby Boost`, `1× Amethyst D4`, `1× Brass Twin`), 3
  hands per round, 2 rerolls per hand, and 4 Coins. Beat each round's target to
  visit the shop, buy new dice, expand your tray up to 8 slots, and collect
  charms. Clearing Round 6 unlocks **Endless Mode**.
- **Sandbox Tray:** Experiment freely with unlimited rerolls and a custom tray
  builder to mix up to 8 of any of the 13 dice types while tracking your best
  hand score.

## Controls

| Action | Mouse / UI | Keyboard |
| --- | --- | --- |
| Lock / Unlock a die | Click any die | `1`–`8` |
| Reroll unlocked dice | **Reroll** button | `Space` |
| Score current hand | **Score Hand** button | `Enter` |
| Open / close Dice Codex | **Codex** button | `C` |
| Close open modal | `✕` button | `Escape` |
| Quick helpers | **Unlock All** / **Hold Best** | — |

Hover any die on the tray (or any active charm badge) to inspect its exact rules
and live contribution.

## Scoring Formula

Every hand evaluates all dice in your tray using a live two-layer formula:

```text
BASE PIPS = sum( (rolledValue + bonusPips) × dieMult ) + comboBonus + charmBonus
MULT      = comboMult + parityBonus + charmMults
SCORE     = round( BASE PIPS × MULT )
```

### Example Hand
Suppose your tray contains:
- Ivory `4` (`×1.0` = `4`)
- Brass Twin `4` (`×2.5`, paired! = `10`)
- Ruby `5` (`×1.5` = `7.5`)
- Amethyst D4 `4` (`×3.0`, max face! = `12`)
- Obsidian `6` (`×3.5`, jackpot! = `21`)

1. **Dice Base Sum:** `4 + 10 + 7.5 + 12 + 21 = 54.5`
2. **Combo:** Three of a Kind (`4`s) → `+30` base bonus, `×2.0` mult
3. **Final Score:** `(54.5 + 30) × 2.0 = 169`

## Dice Catalog (13 Types)

| Die | Shape | Faces | Tier | Cost | Multiplier Rule |
| --- | --- | --- | :---: | :---: | --- |
| **Ivory Standard** | d6 | 1–6 | 1 | 3 | Always `×1.0` |
| **Ruby Boost** | d6 | 1–6 | 1 | 5 | Always `×1.5` |
| **Cobalt Even** | d6 | 1–6 | 1 | 5 | Even (`2, 4, 6`): `×2.0` · Odd: `×1.0` |
| **Brass Twin** | d6 | 1–6 | 1 | 6 | Paired (or with Opal Wild): `×2.5` · Solo: `×1.5` |
| **Amethyst D4** | d4 | 1–4 | 1 | 5 | Roll `4`: `×3.0` · Else: `×2.0` |
| **Emerald D8** | d8 | 1–8 | 2 | 7 | Always `×1.25` |
| **Obsidian Risk** | d6 | 1–6 | 2 | 7 | `5–6`: `×3.5` · `3–4`: `×1.0` · `1–2`: `×0.5` |
| **Gold Crown** | d6 | 2–6, ★(8) | 2 | 8 | Always `×2.0` · Crown (`8`): `+2 Coins` |
| **Glacier D10** | d10 | 1–10 | 2 | 8 | `7–10`: `×2.25` · `1–6`: `×1.0` |
| **Copper Chain** | d6 | 1–6 | 2 | 7 | Base `×1.5`, `+0.75×` per distinct straight neighbor (`±1`) |
| **Opal Wild** | d6 | 1–6 | 3 | 9 | Always `×1.5` · Wild for sets & straights |
| **Starlight D12** | d12 | 1–12 | 3 | 10 | Always `×1.75` |
| **Solar D20** | d20 | 1–20 | 3 | 12 | `20`: `×4.0` CRIT · `15–19`: `×2.0` · Else: `×1.0` |

## Hand Combos

| Combo | Requirement | Base Bonus | Mult |
| --- | --- | :---: | :---: |
| High Roll | Default hand | `+0` | `×1.0` |
| Pair | 2 matching dice | `+10` | `×1.25` |
| Two Pair | Two distinct pairs | `+20` | `×1.5` |
| Three of a Kind | 3 matching dice | `+30` | `×2.0` |
| Small Straight | 4 consecutive numbers | `+35` | `×2.25` |
| Full House | 3 matching + 2 matching | `+45` | `×2.75` |
| Four of a Kind | 4 matching dice | `+60` | `×3.25` |
| Large Straight | 5 consecutive numbers | `+75` | `×3.75` |
| Mega Straight | 6+ consecutive numbers | `+110` | `×4.5` |
| Five+ of a Kind | 5+ matching dice | `+120` | `×5.0` |
| **All Odd / All Even** | Stacks when 4+ non-wild dice share parity | `+0` | `+0.5×` |

> **Opal Wild** dice count as any number to complete sets, Full Houses, and
> straights.

## Table Charms & Shop Upgrades

Between rounds you earn `5 + round` base Coins, `+2` per unused hand, plus any
bonus from **Mint Press** or **Gold Crown** rolls.

### Shop Upgrades
- **Extra Die Slot** (`7` / `10` / `13` Coins): Expands your tray from 5 up to 8
  dice (includes a bonus Ivory die).
- **Polish Kit** (`5` Coins): Permanently adds `+0.5×` multiplier to a chosen
  die.
- **Weighted Pips** (`5` Coins): Permanently adds `+2` flat value to every roll
  of a chosen die.
- **Restock Shop** (`2` Coins): Refreshes dice and charm offerings.

### Passive Charms (10)
| Charm | Cost | Effect |
| --- | :---: | --- |
| Lucky Felt | 6 | `+0.35×` global multiplier on every hand |
| Oddity Lens | 7 | `+0.75×` multiplier when 3+ dice roll odd numbers |
| High Roller | 7 | `+0.5×` multiplier whenever any die rolls `6+` |
| Pair Magnet | 8 | `+0.6×` multiplier on Pairs, Two Pair, & Full House |
| Chain Link | 8 | `+1.0×` multiplier on any Straight |
| Crit Crown | 9 | `+0.5×` multiplier for each die landing on its highest face |
| Loaded Bag | 7 | `+4` bonus base pips per die in your tray |
| Second Wind | 8 | `+1` extra Reroll every hand |
| Spare Hand | 10 | `+1` extra Hand every round |
| Mint Press | 6 | `+3` bonus Coins every round cleared |

## Round Targets

| Round | Target | Hands (base) |
| :---: | :---: | :---: |
| 1 | `150` | 3 |
| 2 | `320` | 3 |
| 3 | `620` | 3 |
| 4 | `1,100` | 4 |
| 5 | `1,850` | 4 |
| 6 | `3,000` | 4 |
| 7+ (Endless) | Previous × `1.55` (rounded to nearest `50`) | 4 |

## Project Structure

```text
pips-and-mult/
├── index.html      # Layout, HUD, live formula stage, and modals
├── styles.css      # Tabletop styling, polyhedral dice shapes, and animations
├── dice-data.js    # 13 dice types, 10 charms, combo evaluator, and scoring math
├── audio.js        # Procedural Web Audio API sound synthesizer
├── game.js         # Game loop, scoring cascade, shop, codex, and sandbox mode
└── README.md
```
