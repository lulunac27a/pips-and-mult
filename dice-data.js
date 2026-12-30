/**
 * PIPS & MULT — Dice catalog, hand evaluator, charms, and round targets.
 */

(function (global) {
    "use strict";

    function fmt(num, maxDecimals = 2) {
        if (!Number.isFinite(num)) return "0";
        const rounded =
            Math.round(num * Math.pow(10, maxDecimals)) /
            Math.pow(10, maxDecimals);
        return Number.isInteger(rounded)
            ? rounded.toLocaleString("en-US")
            : rounded.toLocaleString("en-US", {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: maxDecimals,
              });
    }

    function fmtMult(num) {
        const r = Math.round(num * 100) / 100;
        if (Number.isInteger(r)) return `×${r}`;
        return `×${r.toFixed((r * 10) % 1 === 0 ? 1 : 2)}`;
    }

    /**
     * 13 distinct dice types with distinct shapes, materials, and multiplier mechanics.
     */
    const DICE_TYPES = {
        ivory: {
            id: "ivory",
            name: "Ivory Standard",
            shortName: "Ivory",
            sides: 6,
            shape: "d6",
            faces: [1, 2, 3, 4, 5, 6],
            tier: 1,
            cost: 3,
            multLabel: "×1",
            accent: "#d6ccb4",
            summary: "Classic balanced die with a steady ×1 multiplier.",
            triggerText: "Always ×1.0",
            evalMult(die, _ctx) {
                return {
                    mult: 1.0,
                    active: false,
                    badge: "×1",
                    note: "Standard",
                };
            },
        },
        crimson: {
            id: "crimson",
            name: "Ruby Boost",
            shortName: "Ruby",
            sides: 6,
            shape: "d6",
            faces: [1, 2, 3, 4, 5, 6],
            tier: 1,
            cost: 5,
            multLabel: "×1.5",
            accent: "#e04f5f",
            summary: "Reliable ruby die. Every roll scores at ×1.5 multiplier.",
            triggerText: "Always ×1.5",
            evalMult() {
                return {
                    mult: 1.5,
                    active: true,
                    badge: "×1.5",
                    note: "Flat Boost",
                };
            },
        },
        cobalt: {
            id: "cobalt",
            name: "Cobalt Even",
            shortName: "Cobalt",
            sides: 6,
            shape: "d6",
            faces: [1, 2, 3, 4, 5, 6],
            tier: 1,
            cost: 5,
            multLabel: "×2 Even",
            accent: "#3b82f6",
            summary:
                "Doubles score on even rolls (2, 4, 6). Standard ×1 on odds.",
            triggerText: "Even: ×2.0 · Odd: ×1.0",
            evalMult(die) {
                const isEven = die.value % 2 === 0;
                return isEven
                    ? {
                          mult: 2.0,
                          active: true,
                          badge: "×2",
                          note: "Even Bonus!",
                      }
                    : { mult: 1.0, active: false, badge: "×1", note: "Odd" };
            },
        },
        brass: {
            id: "brass",
            name: "Brass Twin",
            shortName: "Brass",
            sides: 6,
            shape: "d6",
            faces: [1, 2, 3, 4, 5, 6],
            tier: 1,
            cost: 6,
            multLabel: "×1.5 / ×2.5",
            accent: "#d4a146",
            summary:
                "Base ×1.5 multiplier. Spikes to ×2.5 whenever paired with a matching value!",
            triggerText: "Paired: ×2.5 · Solo: ×1.5",
            evalMult(die, ctx) {
                const hasMatch = ctx.dice.some(
                    (other) =>
                        other.uid !== die.uid &&
                        (other.value === die.value ||
                            other.typeId === "opal_wild"),
                );
                return hasMatch
                    ? {
                          mult: 2.5,
                          active: true,
                          badge: "×2.5",
                          note: "Twin Match!",
                      }
                    : { mult: 1.5, active: false, badge: "×1.5", note: "Solo" };
            },
        },
        emerald_d8: {
            id: "emerald_d8",
            name: "Emerald D8",
            shortName: "Emerald",
            sides: 8,
            shape: "d8",
            faces: [1, 2, 3, 4, 5, 6, 7, 8],
            tier: 2,
            cost: 7,
            multLabel: "×1.25",
            accent: "#10b981",
            summary:
                "Eight-sided diamond die reaching up to 8 pips at a steady ×1.25.",
            triggerText: "1–8 · Always ×1.25",
            evalMult() {
                return {
                    mult: 1.25,
                    active: true,
                    badge: "×1.25",
                    note: "D8 Reach",
                };
            },
        },
        amethyst_d4: {
            id: "amethyst_d4",
            name: "Amethyst D4",
            shortName: "Amethyst",
            sides: 4,
            shape: "d4",
            faces: [1, 2, 3, 4],
            tier: 1,
            cost: 5,
            multLabel: "×2 / ×3",
            accent: "#a855f7",
            summary:
                "Compact four-sided gem. Base ×2.0, surges to ×3.0 when rolling a 4!",
            triggerText: "Roll 4: ×3.0 · Else: ×2.0",
            evalMult(die) {
                const crit = die.value === 4;
                return crit
                    ? { mult: 3.0, active: true, badge: "×3", note: "Max 4!" }
                    : {
                          mult: 2.0,
                          active: true,
                          badge: "×2",
                          note: "Gem Mult",
                      };
            },
        },
        obsidian: {
            id: "obsidian",
            name: "Obsidian Risk",
            shortName: "Obsidian",
            sides: 6,
            shape: "d6",
            faces: [1, 2, 3, 4, 5, 6],
            tier: 2,
            cost: 7,
            multLabel: "×0.5–×3.5",
            accent: "#f97316",
            summary:
                "High-stakes die: ×3.5 on 5 or 6, ×1.0 on 3–4, but ×0.5 on 1–2.",
            triggerText: "5–6: ×3.5 · 3–4: ×1 · 1–2: ×0.5",
            evalMult(die) {
                if (die.value >= 5)
                    return {
                        mult: 3.5,
                        active: true,
                        badge: "×3.5",
                        note: "Jackpot!",
                    };
                if (die.value <= 2)
                    return {
                        mult: 0.5,
                        active: false,
                        penalty: true,
                        badge: "×0.5",
                        note: "Low Cut",
                    };
                return {
                    mult: 1.0,
                    active: false,
                    badge: "×1",
                    note: "Neutral",
                };
            },
        },
        gold_crown: {
            id: "gold_crown",
            name: "Gold Crown",
            shortName: "Crown",
            sides: 6,
            shape: "d6",
            faces: [2, 3, 4, 5, 6, 8],
            faceLabels: { 8: "★" },
            tier: 2,
            cost: 8,
            multLabel: "×2 + 🪙",
            accent: "#facc15",
            summary:
                "No 1s! Faces 2–6 and Crown (8). Always ×2.0, and awards +2 Coins on Crown!",
            triggerText: "Crown (8): +2 Coins · ×2.0",
            evalMult(die) {
                const isCrown = die.value === 8;
                return {
                    mult: 2.0,
                    active: true,
                    badge: isCrown ? "×2 ★" : "×2",
                    note: isCrown ? "+2 Coins!" : "Gilded",
                    coinBonus: isCrown ? 2 : 0,
                };
            },
        },
        glacier_d10: {
            id: "glacier_d10",
            name: "Glacier D10",
            shortName: "Glacier",
            sides: 10,
            shape: "d10",
            faces: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
            tier: 2,
            cost: 8,
            multLabel: "×1 / ×2.25",
            accent: "#38bdf8",
            summary:
                "Ten-sided frost die. Jumps to ×2.25 whenever it rolls 7 or higher.",
            triggerText: "7–10: ×2.25 · 1–6: ×1.0",
            evalMult(die) {
                const high = die.value >= 7;
                return high
                    ? {
                          mult: 2.25,
                          active: true,
                          badge: "×2.25",
                          note: "Deep Freeze!",
                      }
                    : { mult: 1.0, active: false, badge: "×1", note: "Chill" };
            },
        },
        copper_chain: {
            id: "copper_chain",
            name: "Copper Chain",
            shortName: "Copper",
            sides: 6,
            shape: "d6",
            faces: [1, 2, 3, 4, 5, 6],
            tier: 2,
            cost: 7,
            multLabel: "×1.5+Chain",
            accent: "#e08a58",
            summary:
                "Base ×1.5. Gains +0.75× for each straight neighbor (±1) among other dice!",
            triggerText: "+0.75× per ±1 neighbor",
            evalMult(die, ctx) {
                const otherVals = new Set(
                    ctx.dice
                        .filter(
                            (d) =>
                                d.uid !== die.uid && d.typeId !== "opal_wild",
                        )
                        .map((d) => d.value),
                );
                let links = 0;
                if (otherVals.has(die.value - 1)) links++;
                if (otherVals.has(die.value + 1)) links++;
                const mult = 1.5 + links * 0.75;
                return {
                    mult,
                    active: links > 0,
                    badge: fmtMult(mult),
                    note:
                        links === 2
                            ? "Double Link!"
                            : links === 1
                              ? "Linked!"
                              : "Unlinked",
                };
            },
        },
        opal_wild: {
            id: "opal_wild",
            name: "Opal Wild",
            shortName: "Opal",
            sides: 6,
            shape: "d6",
            faces: [1, 2, 3, 4, 5, 6],
            tier: 3,
            cost: 9,
            multLabel: "×1.5 Wild",
            accent: "#5eead4",
            summary:
                "Iridescent wild die. Always ×1.5 and counts as any number to complete combos!",
            triggerText: "Wild for sets & straights",
            evalMult() {
                return {
                    mult: 1.5,
                    active: true,
                    badge: "WILD",
                    note: "Wild Card",
                };
            },
        },
        starlight_d12: {
            id: "starlight_d12",
            name: "Starlight D12",
            shortName: "Starlight",
            sides: 12,
            shape: "d12",
            faces: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
            tier: 3,
            cost: 10,
            multLabel: "×1.75",
            accent: "#818cf8",
            summary:
                "Cosmic twelve-sided powerhouse with high pips and flat ×1.75 multiplier.",
            triggerText: "1–12 · Always ×1.75",
            evalMult() {
                return {
                    mult: 1.75,
                    active: true,
                    badge: "×1.75",
                    note: "Star Power",
                };
            },
        },
        solar_d20: {
            id: "solar_d20",
            name: "Solar D20",
            shortName: "Solar D20",
            sides: 20,
            shape: "d20",
            faces: [
                1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18,
                19, 20,
            ],
            tier: 3,
            cost: 12,
            multLabel: "×1–×4 CRIT",
            accent: "#fb7185",
            summary:
                "Legendary twenty-sided die. ×2.0 on 15–19, massive ×4.0 CRIT on Natural 20!",
            triggerText: "20: ×4.0 · 15–19: ×2.0",
            evalMult(die) {
                if (die.value === 20)
                    return {
                        mult: 4.0,
                        active: true,
                        crit: true,
                        badge: "×4 CRIT",
                        note: "NATURAL 20!",
                    };
                if (die.value >= 15)
                    return {
                        mult: 2.0,
                        active: true,
                        badge: "×2",
                        note: "High Roll!",
                    };
                return {
                    mult: 1.0,
                    active: false,
                    badge: "×1",
                    note: "Standard",
                };
            },
        },
    };

    const DICE_LIST = Object.values(DICE_TYPES);

    /**
     * Passive Charms (global multipliers & perks).
     */
    const CHARMS = {
        lucky_felt: {
            id: "lucky_felt",
            name: "Lucky Felt",
            icon: "🍀",
            cost: 6,
            desc: "+0.35× global multiplier on every hand.",
            apply(ctx) {
                return { addMult: 0.35, label: "Lucky Felt +0.35×" };
            },
        },
        oddity_lens: {
            id: "oddity_lens",
            name: "Oddity Lens",
            icon: "🔮",
            cost: 7,
            desc: "+0.75× multiplier when 3+ dice roll odd numbers.",
            apply(ctx) {
                const odds = ctx.dice.filter((d) => d.value % 2 === 1).length;
                return odds >= 3
                    ? { addMult: 0.75, label: "Oddity Lens +0.75×" }
                    : null;
            },
        },
        high_roller: {
            id: "high_roller",
            name: "High Roller",
            icon: "👑",
            cost: 7,
            desc: "+0.5× multiplier whenever any die rolls 6 or higher.",
            apply(ctx) {
                return ctx.dice.some((d) => d.value >= 6)
                    ? { addMult: 0.5, label: "High Roller +0.5×" }
                    : null;
            },
        },
        pair_magnet: {
            id: "pair_magnet",
            name: "Pair Magnet",
            icon: "🧲",
            cost: 8,
            desc: "+0.6× multiplier on Pairs, Two Pair & Full House.",
            apply(ctx) {
                const ids = ["pair", "two_pair", "full_house"];
                return ids.includes(ctx.combo.id)
                    ? { addMult: 0.6, label: "Pair Magnet +0.6×" }
                    : null;
            },
        },
        chain_link: {
            id: "chain_link",
            name: "Chain Link",
            icon: "⛓️",
            cost: 8,
            desc: "+1.0× multiplier on any Straight.",
            apply(ctx) {
                return ctx.combo.id.includes("straight")
                    ? { addMult: 1.0, label: "Chain Link +1×" }
                    : null;
            },
        },
        crit_crown: {
            id: "crit_crown",
            name: "Crit Crown",
            icon: "💥",
            cost: 9,
            desc: "+0.5× multiplier for each die landing on its highest face.",
            apply(ctx) {
                const crits = ctx.dice.filter((d) => {
                    const def = DICE_TYPES[d.typeId];
                    return d.value === Math.max(...def.faces);
                }).length;
                return crits > 0
                    ? {
                          addMult: crits * 0.5,
                          label: `Crit Crown +${fmt(crits * 0.5)}×`,
                      }
                    : null;
            },
        },
        loaded_bag: {
            id: "loaded_bag",
            name: "Loaded Bag",
            icon: "🎒",
            cost: 7,
            desc: "+4 bonus base pips per die in your tray.",
            apply(ctx) {
                const b = ctx.dice.length * 4;
                return { addBonus: b, label: `Loaded Bag +${b}` };
            },
        },
        second_wind: {
            id: "second_wind",
            name: "Second Wind",
            icon: "🌀",
            cost: 8,
            desc: "+1 extra Reroll every hand.",
            passive: { rerolls: 1 },
            apply() {
                return null;
            },
        },
        spare_hand: {
            id: "spare_hand",
            name: "Spare Hand",
            icon: "✋",
            cost: 10,
            desc: "+1 extra Hand every round.",
            passive: { hands: 1 },
            apply() {
                return null;
            },
        },
        mint_press: {
            id: "mint_press",
            name: "Mint Press",
            icon: "🪙",
            cost: 6,
            desc: "+3 bonus Coins every time you clear a round.",
            passive: { roundCoins: 3 },
            apply() {
                return null;
            },
        },
    };

    const CHARM_LIST = Object.values(CHARMS);

    const ROUND_TARGETS = [150, 320, 620, 1100, 1850, 3000];

    function getRoundTarget(round) {
        if (round <= ROUND_TARGETS.length) return ROUND_TARGETS[round - 1];
        let t = ROUND_TARGETS[ROUND_TARGETS.length - 1];
        for (let i = ROUND_TARGETS.length; i < round; i++) {
            t = Math.round((t * 1.55) / 50) * 50;
        }
        return t;
    }

    /**
     * Evaluate the strongest hand combo from an array of rolled dice (supports Opal Wild).
     */
    function evaluateCombo(dice) {
        if (!dice || dice.length === 0) {
            return {
                id: "none",
                name: "Empty Tray",
                bonus: 0,
                mult: 1.0,
                tags: [],
            };
        }

        const wildCount = dice.filter((d) => d.typeId === "opal_wild").length;
        const regulars = dice.filter((d) => d.typeId !== "opal_wild");

        const counts = new Map();
        for (const d of regulars) {
            counts.set(d.value, (counts.get(d.value) || 0) + 1);
        }

        const freqDesc = [...counts.entries()]
            .sort((a, b) => b[1] - a[1] || b[0] - a[0])
            .map((e) => e[1]);

        const candidates = [
            { id: "high_roll", name: "High Roll", bonus: 0, mult: 1.0 },
        ];

        // Set combinations (greedy optimal wild assignment)
        const c0 = (freqDesc[0] || 0) + wildCount;
        const c1 = freqDesc[1] || 0;

        if (c0 >= 5) {
            candidates.push({
                id: "five_kind",
                name: "Five of a Kind",
                bonus: 120,
                mult: 5.0,
            });
        } else if (c0 === 4) {
            candidates.push({
                id: "four_kind",
                name: "Four of a Kind",
                bonus: 60,
                mult: 3.25,
            });
        } else if (c0 === 3 && c1 >= 2) {
            candidates.push({
                id: "full_house",
                name: "Full House",
                bonus: 45,
                mult: 2.75,
            });
        } else if (c0 === 3) {
            candidates.push({
                id: "three_kind",
                name: "Three of a Kind",
                bonus: 30,
                mult: 2.0,
            });
        } else if (c0 === 2 && c1 >= 2) {
            candidates.push({
                id: "two_pair",
                name: "Two Pair",
                bonus: 20,
                mult: 1.5,
            });
        } else if (c0 === 2) {
            candidates.push({
                id: "pair",
                name: "Pair",
                bonus: 10,
                mult: 1.25,
            });
        }

        // Check Full House via splitting wilds between two pairs (e.g., 2,2 + 1 wild)
        if (
            wildCount >= 1 &&
            freqDesc.length >= 2 &&
            freqDesc[0] === 2 &&
            freqDesc[1] === 2
        ) {
            candidates.push({
                id: "full_house",
                name: "Full House",
                bonus: 45,
                mult: 2.75,
            });
        }

        // Straight combinations using distinct regular values + wild gap fillers
        const uniqueVals = [...new Set(regulars.map((d) => d.value))].sort(
            (a, b) => a - b,
        );
        const maxRun = findLongestStraightWithWilds(uniqueVals, wildCount);
        if (maxRun >= 6) {
            candidates.push({
                id: "mega_straight",
                name: "Mega Straight",
                bonus: 110,
                mult: 4.5,
            });
        } else if (maxRun === 5) {
            candidates.push({
                id: "large_straight",
                name: "Large Straight",
                bonus: 75,
                mult: 3.75,
            });
        } else if (maxRun === 4) {
            candidates.push({
                id: "small_straight",
                name: "Small Straight",
                bonus: 35,
                mult: 2.25,
            });
        }

        candidates.sort((a, b) => b.mult - a.mult || b.bonus - a.bonus);
        const best = { ...candidates[0], tags: [] };

        // Secondary stacking parity tags (4+ regular dice)
        if (regulars.length >= 4) {
            if (regulars.every((d) => d.value % 2 === 1)) {
                best.tags.push({ label: "All Odd +0.5×", addMult: 0.5 });
            } else if (regulars.every((d) => d.value % 2 === 0)) {
                best.tags.push({ label: "All Even +0.5×", addMult: 0.5 });
            }
        }

        return best;
    }

    function findLongestStraightWithWilds(sortedUnique, wilds) {
        if (sortedUnique.length === 0) return wilds;
        const minVal = sortedUnique[0];
        const maxVal = sortedUnique[sortedUnique.length - 1];
        const valSet = new Set(sortedUnique);
        let best = wilds;

        const searchStart = Math.max(1, minVal - wilds);
        const searchEnd = maxVal + wilds;
        for (let start = searchStart; start <= searchEnd; start++) {
            let misses = 0;
            let len = 0;
            for (let v = start; v <= searchEnd + 1; v++) {
                if (valSet.has(v)) {
                    len++;
                } else if (misses < wilds) {
                    misses++;
                    len++;
                } else {
                    break;
                }
            }
            if (len > best) best = len;
        }
        return best;
    }

    /**
     * Full scoring breakdown for a rolled hand.
     */
    function calculateHandScore(dice, ownedCharmIds = []) {
        const combo = evaluateCombo(dice);
        const ctx = { dice, combo };

        const dieBreakdowns = dice.map((die) => {
            const def = DICE_TYPES[die.typeId];
            const res = def.evalMult(die, ctx);
            const rawValue = die.value + (die.bonusPips || 0);
            const totalDieMult = res.mult + (die.bonusMult || 0);
            const contrib = Math.round(rawValue * totalDieMult * 10) / 10;
            const isMaxFace = die.value === Math.max(...def.faces);
            return {
                uid: die.uid,
                rawValue,
                baseValue: die.value,
                bonusPips: die.bonusPips || 0,
                dieMult: totalDieMult,
                badge:
                    (die.bonusMult || 0) > 0
                        ? fmtMult(totalDieMult)
                        : res.badge,
                active: res.active || (die.bonusMult || 0) > 0,
                penalty: !!res.penalty,
                crit:
                    !!res.crit ||
                    (isMaxFace && die.typeId === "amethyst_d4") ||
                    (isMaxFace && die.typeId === "gold_crown"),
                isMaxFace,
                note: res.note,
                contrib,
                coinBonus: res.coinBonus || 0,
            };
        });

        const diceBaseSum =
            Math.round(
                dieBreakdowns.reduce((acc, b) => acc + b.contrib, 0) * 10,
            ) / 10;
        let totalBonus = combo.bonus;
        let totalMult = combo.mult;
        const multSources = [
            {
                label: `${combo.name} ${fmtMult(combo.mult)}`,
                value: combo.mult,
            },
        ];

        for (const tag of combo.tags) {
            totalMult += tag.addMult;
            multSources.push({ label: tag.label, value: tag.addMult });
        }

        const triggeredCharms = [];
        for (const cid of ownedCharmIds) {
            const ch = CHARMS[cid];
            if (!ch) continue;
            const effect = ch.apply(ctx);
            if (!effect) continue;
            triggeredCharms.push(cid);
            if (effect.addBonus) {
                totalBonus += effect.addBonus;
            }
            if (effect.addMult) {
                totalMult += effect.addMult;
                multSources.push({
                    label: effect.label,
                    value: effect.addMult,
                });
            }
        }

        totalMult = Math.round(totalMult * 100) / 100;
        const baseWithBonus = Math.round((diceBaseSum + totalBonus) * 10) / 10;
        const totalScore = Math.round(baseWithBonus * totalMult);
        const totalCoinBonus = dieBreakdowns.reduce(
            (acc, b) => acc + b.coinBonus,
            0,
        );

        return {
            combo,
            dieBreakdowns,
            diceBaseSum,
            comboBonus: combo.bonus,
            charmBonus: totalBonus - combo.bonus,
            baseWithBonus,
            totalMult,
            multSources,
            triggeredCharms,
            totalScore,
            totalCoinBonus,
        };
    }

    /**
     * Standard pip grid coordinates (3×3 slots 0..8) for d6 values 1..6.
     */
    const PIP_MAP = {
        1: [4],
        2: [0, 8],
        3: [0, 4, 8],
        4: [0, 2, 6, 8],
        5: [0, 2, 4, 6, 8],
        6: [0, 2, 3, 5, 6, 8],
    };

    global.PIPS_DATA = {
        fmt,
        fmtMult,
        DICE_TYPES,
        DICE_LIST,
        CHARMS,
        CHARM_LIST,
        ROUND_TARGETS,
        getRoundTarget,
        evaluateCombo,
        calculateHandScore,
        PIP_MAP,
    };
})(window);
