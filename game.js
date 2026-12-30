/**
 * PIPS & MULT — Main game controller, scoring cascade, shop, codex, and sandbox.
 */

(function () {
    "use strict";

    const {
        fmt,
        fmtMult,
        DICE_TYPES,
        DICE_LIST,
        CHARMS,
        CHARM_LIST,
        getRoundTarget,
        calculateHandScore,
        PIP_MAP,
    } = window.PIPS_DATA;

    const SOUND = window.PIPS_SOUND;
    const MAX_TRAY_SLOTS = 8;
    const STORAGE_KEY = "pips_and_mult_best_v1";

    let uidCounter = 1;
    function makeDie(typeId, bonusMult = 0, bonusPips = 0) {
        const def = DICE_TYPES[typeId];
        return {
            uid: uidCounter++,
            typeId,
            value: def.faces[Math.floor(Math.random() * def.faces.length)],
            locked: false,
            tilt: Math.round((Math.random() * 10 - 5) * 10) / 10,
            bonusMult,
            bonusPips,
        };
    }

    function rollSingleDie(die) {
        const def = DICE_TYPES[die.typeId];
        die.value = def.faces[Math.floor(Math.random() * def.faces.length)];
        die.tilt = Math.round((Math.random() * 10 - 5) * 10) / 10;
    }

    // ==================== STATE ====================
    const state = {
        mode: "campaign", // 'campaign' | 'sandbox'
        busy: false,
        hasRolled: false,
        round: 1,
        roundScore: 0,
        roundTarget: getRoundTarget(1),
        totalRunScore: 0,
        bestHandRun: 0,
        handsLeft: 3,
        maxHands: 3,
        rerollsLeft: 2,
        maxRerolls: 2,
        coins: 4,
        maxSlots: 5,
        endlessUnlocked: false,
        inEndless: false,
        dice: [],
        charms: [],
        shopDice: [],
        shopItems: [],
        pendingAction: null, // { type: 'swap_die'|'polish'|'weight', item, index }
        sandboxBest: 0,
        sandboxLast: 0,
        sandboxDraft: [],
        bestCampaignScore: loadBestScore(),
        activeCodexTab: "dice",
        lastBreakdown: null,
    };

    function loadBestScore() {
        try {
            return parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10) || 0;
        } catch {
            return 0;
        }
    }

    function saveBestScore(val) {
        if (val > state.bestCampaignScore) {
            state.bestCampaignScore = val;
            try {
                localStorage.setItem(STORAGE_KEY, String(val));
            } catch {
                // Ignore storage errors
            }
        }
    }

    // ==================== DOM REFS ====================
    const el = {
        modeBadge: document.getElementById("mode-badge"),
        campaignHud: document.getElementById("campaign-hud"),
        sandboxHud: document.getElementById("sandbox-hud"),
        hudRound: document.getElementById("hud-round"),
        hudScore: document.getElementById("hud-score"),
        hudTarget: document.getElementById("hud-target"),
        targetProgress: document.getElementById("target-progress"),
        hudHands: document.getElementById("hud-hands"),
        hudRerolls: document.getElementById("hud-rerolls"),
        hudCoins: document.getElementById("hud-coins"),
        sandboxBest: document.getElementById("sandbox-best"),
        sandboxLast: document.getElementById("sandbox-last"),
        charmsStrip: document.getElementById("charms-strip"),
        comboName: document.getElementById("combo-name"),
        comboTags: document.getElementById("combo-tags"),
        eqBaseChip: document.getElementById("eq-base-chip"),
        eqBase: document.getElementById("eq-base"),
        eqBonusSub: document.getElementById("eq-bonus-sub"),
        eqMultChip: document.getElementById("eq-mult-chip"),
        eqMult: document.getElementById("eq-mult"),
        eqMultSub: document.getElementById("eq-mult-sub"),
        eqTotalChip: document.getElementById("eq-total-chip"),
        eqTotal: document.getElementById("eq-total"),
        eqTotalSub: document.getElementById("eq-total-sub"),
        diceTray: document.getElementById("dice-tray"),
        floatingLayer: document.getElementById("floating-layer"),
        trayHint: document.getElementById("tray-hint"),
        trayCount: document.getElementById("tray-count"),
        trayMax: document.getElementById("tray-max"),
        btnReroll: document.getElementById("btn-reroll"),
        rerollCountPill: document.getElementById("reroll-count-pill"),
        btnScore: document.getElementById("btn-score"),
        scorePreviewPill: document.getElementById("score-preview-pill"),
        btnUnlockAll: document.getElementById("btn-unlock-all"),
        btnLockMatches: document.getElementById("btn-lock-matches"),
        btnSound: document.getElementById("btn-sound"),
        tooltip: document.getElementById("die-tooltip"),
        // Overlays
        overlayStart: document.getElementById("overlay-start"),
        startShowcase: document.getElementById("start-showcase"),
        bestScoreLabel: document.getElementById("best-score-label"),
        overlayShop: document.getElementById("overlay-shop"),
        shopEyebrow: document.getElementById("shop-eyebrow"),
        shopCoins: document.getElementById("shop-coins"),
        shopRewardBar: document.getElementById("shop-reward-bar"),
        shopDiceGrid: document.getElementById("shop-dice-grid"),
        shopItemsGrid: document.getElementById("shop-items-grid"),
        shopTrayPicker: document.getElementById("shop-tray-picker"),
        pickerPrompt: document.getElementById("picker-prompt"),
        pickerDiceRow: document.getElementById("picker-dice-row"),
        btnShopReroll: document.getElementById("btn-shop-reroll"),
        overlayCodex: document.getElementById("overlay-codex"),
        codexBody: document.getElementById("codex-body"),
        overlaySandbox: document.getElementById("overlay-sandbox"),
        sbCount: document.getElementById("sb-count"),
        sbTrayList: document.getElementById("sb-tray-list"),
        sbPaletteGrid: document.getElementById("sb-palette-grid"),
        overlayEnd: document.getElementById("overlay-end"),
        endEyebrow: document.getElementById("end-eyebrow"),
        endTitle: document.getElementById("end-title"),
        endSubtitle: document.getElementById("end-subtitle"),
        endStats: document.getElementById("end-stats"),
        btnEndEndless: document.getElementById("btn-end-endless"),
    };

    // ==================== INIT ====================
    function init() {
        renderStartShowcase();
        el.bestScoreLabel.textContent = `Best Campaign Score: ${fmt(state.bestCampaignScore, 0)}`;
        bindEvents();
        // Show ambient dice on the felt behind the start overlay
        state.dice = [
            makeDie("ivory"),
            makeDie("crimson"),
            makeDie("brass"),
            makeDie("amethyst_d4"),
            makeDie("solar_d20"),
        ];
        state.hasRolled = true;
        renderAll();
    }

    function renderStartShowcase() {
        const showcase = [
            { id: "ivory", val: "5", badge: "×1" },
            { id: "crimson", val: "4", badge: "×1.5" },
            { id: "brass", val: "4", badge: "×2.5" },
            { id: "amethyst_d4", val: "4", badge: "×3" },
            { id: "obsidian", val: "6", badge: "×3.5" },
            { id: "opal_wild", val: "★", badge: "WILD" },
            { id: "solar_d20", val: "20", badge: "×4" },
        ];
        el.startShowcase.innerHTML = showcase
            .map(
                (s) => `
      <div class="mini-die die-${s.id}">
        <span>${s.val}</span>
        <span class="mini-badge">${s.badge}</span>
      </div>
    `,
            )
            .join("");
    }

    // ==================== MODE START ====================
    function startCampaign() {
        hideAllOverlays();
        state.mode = "campaign";
        state.busy = false;
        state.round = 1;
        state.roundScore = 0;
        state.roundTarget = getRoundTarget(1);
        state.totalRunScore = 0;
        state.bestHandRun = 0;
        state.maxHands = 3;
        state.maxRerolls = 2;
        state.handsLeft = state.maxHands;
        state.rerollsLeft = state.maxRerolls;
        state.coins = 4;
        state.maxSlots = 5;
        state.inEndless = false;
        state.endlessUnlocked = false;
        state.charms = [];
        // Curated starter tray showcasing multiple dice & multipliers immediately!
        state.dice = [
            makeDie("ivory"),
            makeDie("ivory"),
            makeDie("crimson"),
            makeDie("amethyst_d4"),
            makeDie("brass"),
        ];
        state.hasRolled = true;
        renderAll();
        triggerRollAnimation(state.dice.map((d) => d.uid));
    }

    function startSandbox() {
        hideAllOverlays();
        state.mode = "sandbox";
        state.busy = false;
        state.charms = [];
        state.maxSlots = MAX_TRAY_SLOTS;
        state.sandboxBest = 0;
        state.sandboxLast = 0;
        state.dice = [
            makeDie("crimson"),
            makeDie("brass"),
            makeDie("amethyst_d4"),
            makeDie("obsidian"),
            makeDie("gold_crown"),
            makeDie("opal_wild"),
            makeDie("solar_d20"),
        ];
        state.hasRolled = true;
        renderAll();
        triggerRollAnimation(state.dice.map((d) => d.uid));
    }

    function recomputePassives() {
        let extraHands = 0;
        let extraRerolls = 0;
        for (const cid of state.charms) {
            const p = CHARMS[cid]?.passive;
            if (p?.hands) extraHands += p.hands;
            if (p?.rerolls) extraRerolls += p.rerolls;
        }
        state.maxHands = 3 + (state.round >= 4 ? 1 : 0) + extraHands;
        state.maxRerolls = 2 + extraRerolls;
    }

    // ==================== RENDERING ====================
    function renderAll() {
        const isSandbox = state.mode === "sandbox";
        el.modeBadge.textContent = isSandbox
            ? "Sandbox"
            : state.inEndless
              ? "Endless"
              : "Campaign";
        el.campaignHud.classList.toggle("hidden", isSandbox);
        el.sandboxHud.classList.toggle("hidden", !isSandbox);

        if (isSandbox) {
            el.sandboxBest.textContent = fmt(state.sandboxBest, 0);
            el.sandboxLast.textContent = fmt(state.sandboxLast, 0);
            el.trayMax.textContent = String(MAX_TRAY_SLOTS);
        } else {
            el.hudRound.textContent = String(state.round);
            el.hudScore.textContent = fmt(state.roundScore, 0);
            el.hudTarget.textContent = fmt(state.roundTarget, 0);
            el.hudHands.textContent = String(state.handsLeft);
            el.hudRerolls.textContent = String(state.rerollsLeft);
            el.hudCoins.textContent = String(state.coins);
            const pct = Math.min(
                100,
                (state.roundScore / Math.max(1, state.roundTarget)) * 100,
            );
            el.targetProgress.style.width = `${pct}%`;
            el.trayMax.textContent = String(state.maxSlots);
        }

        el.trayCount.textContent = String(state.dice.length);

        const breakdown = calculateHandScore(state.dice, state.charms);
        state.lastBreakdown = breakdown;

        renderCharms(breakdown);
        renderFormula(breakdown);
        renderTray(breakdown);
        updateButtons(breakdown);
    }

    function renderCharms(breakdown) {
        if (state.charms.length === 0) {
            el.charmsStrip.innerHTML = "";
            return;
        }
        const activeSet = new Set(breakdown.triggeredCharms || []);
        el.charmsStrip.innerHTML = state.charms
            .map((cid) => {
                const ch = CHARMS[cid];
                const hit = activeSet.has(cid);
                return `
        <div class="charm-badge ${hit ? "triggered" : ""}" data-charm="${cid}">
          <span>${ch.icon}</span>
          <span>${ch.name}</span>
        </div>
      `;
            })
            .join("");
    }

    function renderFormula(b) {
        el.comboName.textContent = b.combo.name;
        el.comboTags.innerHTML = b.combo.tags
            .map((t) => `<span class="combo-tag">${t.label}</span>`)
            .join("");

        el.eqBase.textContent = fmt(b.baseWithBonus, 1);
        const parts = [`dice ${fmt(b.diceBaseSum, 1)}`];
        if (b.comboBonus > 0) parts.push(`combo +${b.comboBonus}`);
        if (b.charmBonus > 0) parts.push(`charms +${b.charmBonus}`);
        el.eqBonusSub.textContent = parts.join(" · ");

        el.eqMult.textContent = fmtMult(b.totalMult);
        el.eqMultSub.textContent =
            b.multSources.length > 1
                ? `${b.multSources.length} sources stacked`
                : b.combo.name;

        el.eqTotal.textContent = fmt(b.totalScore, 0);
        el.eqTotalSub.textContent =
            b.totalCoinBonus > 0
                ? `includes +${b.totalCoinBonus} 🪙!`
                : "live preview";
    }

    function renderDieFaceHTML(die, def) {
        const label = def.faceLabels?.[die.value];
        const isLightPip = [
            "crimson",
            "cobalt",
            "obsidian",
            "copper_chain",
        ].includes(die.typeId);

        if (def.shape === "d6" && !label && die.value >= 1 && die.value <= 6) {
            const spots = PIP_MAP[die.value] || [];
            const pipClass =
                die.typeId === "obsidian"
                    ? "pip gold"
                    : isLightPip
                      ? "pip light"
                      : "pip";
            let cells = "";
            for (let i = 0; i < 9; i++) {
                cells += spots.includes(i)
                    ? `<span class="${pipClass}"></span>`
                    : "<span></span>";
            }
            return `<div class="pip-grid">${cells}</div>`;
        }

        const displayText = label || String(die.value);
        const shapeLabel =
            def.shape !== "d6"
                ? def.shape
                : die.typeId === "opal_wild"
                  ? "WILD"
                  : "CROWN";
        return `
      <span class="die-numeral">${displayText}</span>
      <span class="die-shape-label">${shapeLabel}</span>
    `;
    }

    function renderTray(breakdown) {
        const bdMap = new Map(breakdown.dieBreakdowns.map((x) => [x.uid, x]));

        el.diceTray.innerHTML = state.dice
            .map((die, idx) => {
                const def = DICE_TYPES[die.typeId];
                const bd = bdMap.get(die.uid);
                const badgeCls = bd.crit
                    ? "crit"
                    : bd.penalty
                      ? "penalty"
                      : bd.active
                        ? "active"
                        : "";

                const upgradeBits = [];
                if (die.bonusMult > 0)
                    upgradeBits.push(`+${fmt(die.bonusMult, 1)}×`);
                if (die.bonusPips > 0) upgradeBits.push(`+${die.bonusPips}`);
                const upgradeHtml = upgradeBits.length
                    ? `<span class="die-upgrade-dot">${upgradeBits.join(" ")}</span>`
                    : "";

                return `
        <div class="die-slot ${die.locked ? "locked" : ""}" data-uid="${die.uid}">
          <button
            class="die-btn"
            style="--rest-tilt: ${die.tilt}deg"
            data-uid="${die.uid}"
            aria-label="${def.name}, rolled ${die.value}, multiplier ${bd.badge}${die.locked ? ", locked" : ""}"
          >
            ${die.locked ? '<span class="lock-tag">HELD</span>' : ""}
            <span class="mult-badge ${badgeCls}">${bd.badge}</span>
            <div class="die-body shape-${def.shape} die-${die.typeId}">
              ${renderDieFaceHTML(die, def)}
            </div>
            <span class="hotkey-tag">${idx + 1}</span>
            ${upgradeHtml}
          </button>
          <div class="die-meta">
            <span class="die-name-mini">${def.shortName}</span>
            <span class="die-contrib-mini">${fmt(bd.rawValue, 0)} × ${fmt(bd.dieMult, 2)} = ${fmt(bd.contrib, 1)}</span>
          </div>
        </div>
      `;
            })
            .join("");
    }

    function updateButtons(breakdown) {
        const isSandbox = state.mode === "sandbox";
        const allLocked =
            state.dice.length > 0 && state.dice.every((d) => d.locked);

        if (isSandbox) {
            el.btnReroll.disabled = state.busy || allLocked;
            el.rerollCountPill.textContent = "∞";
            el.btnScore.disabled = state.busy || state.dice.length === 0;
            el.scorePreviewPill.textContent = fmt(breakdown.totalScore, 0);
            el.trayHint.textContent =
                "Sandbox Mode: unlimited rerolls · Click dice to hold · Customize Tray to try all 13 dice";
        } else {
            el.btnReroll.disabled =
                state.busy || state.rerollsLeft <= 0 || allLocked;
            el.rerollCountPill.textContent = String(state.rerollsLeft);
            el.btnScore.disabled = state.busy || state.handsLeft <= 0;
            el.scorePreviewPill.textContent = fmt(breakdown.totalScore, 0);
            el.trayHint.textContent =
                state.rerollsLeft > 0
                    ? "Click any die to lock (HELD) before rerolling · Space to reroll · Enter to score · 1–8 to lock"
                    : "No rerolls left — click Score Hand to cash in this roll!";
        }

        el.btnUnlockAll.disabled =
            state.busy || !state.dice.some((d) => d.locked);
        el.btnLockMatches.disabled = state.busy || state.dice.length === 0;
    }

    // ==================== ACTIONS ====================
    function toggleLock(uid) {
        if (state.busy) return;
        const die = state.dice.find((d) => d.uid === uid);
        if (!die) return;
        die.locked = !die.locked;
        SOUND.playLock(die.locked);
        renderAll();
    }

    function unlockAll() {
        if (state.busy) return;
        state.dice.forEach((d) => {
            d.locked = false;
        });
        SOUND.playLock(false);
        renderAll();
    }

    function holdBest() {
        if (state.busy || state.dice.length === 0) return;
        // Lock any matching values (pairs/sets), Opal Wild, and high-mult crits
        const counts = new Map();
        for (const d of state.dice) {
            if (d.typeId === "opal_wild") continue;
            counts.set(d.value, (counts.get(d.value) || 0) + 1);
        }
        const bdMap = new Map(
            (state.lastBreakdown?.dieBreakdowns || []).map((x) => [x.uid, x]),
        );
        let any = false;
        state.dice.forEach((d) => {
            const bd = bdMap.get(d.uid);
            const isPair = (counts.get(d.value) || 0) >= 2;
            const shouldHold =
                isPair ||
                d.typeId === "opal_wild" ||
                (bd && bd.dieMult >= 2.25 && d.value >= 4) ||
                (bd && bd.isMaxFace);
            d.locked = shouldHold;
            if (shouldHold) any = true;
        });
        if (!any) {
            // Fallback: hold highest rolled die
            const maxDie = [...state.dice].sort((a, b) => b.value - a.value)[0];
            if (maxDie) maxDie.locked = true;
        }
        SOUND.playLock(true);
        renderAll();
    }

    function rerollUnlocked() {
        if (state.busy) return;
        const unlocked = state.dice.filter((d) => !d.locked);
        if (unlocked.length === 0) return;
        if (state.mode === "campaign" && state.rerollsLeft <= 0) return;

        if (state.mode === "campaign") state.rerollsLeft--;
        unlocked.forEach(rollSingleDie);
        state.hasRolled = true;
        renderAll();
        triggerRollAnimation(unlocked.map((d) => d.uid));
    }

    function triggerRollAnimation(uids) {
        SOUND.playRoll(uids.length);
        const uidSet = new Set(uids);
        const slots = el.diceTray.querySelectorAll(".die-slot");
        slots.forEach((slot, i) => {
            const uid = Number(slot.dataset.uid);
            if (uidSet.has(uid)) {
                slot.classList.remove("rolling");
                // Force reflow
                void slot.offsetWidth;
                const btn = slot.querySelector(".die-btn");
                if (btn) btn.style.animationDelay = `${i * 28}ms`;
                slot.classList.add("rolling");
            }
        });
    }

    function spawnFloat(targetEl, text, extraClass = "") {
        if (!targetEl) return;
        const rect = targetEl.getBoundingClientRect();
        const node = document.createElement("div");
        node.className = `float-pop ${extraClass}`;
        node.textContent = text;
        node.style.left = `${rect.left + rect.width / 2}px`;
        node.style.top = `${rect.top + rect.height * 0.25}px`;
        el.floatingLayer.appendChild(node);
        setTimeout(() => node.remove(), 860);
    }

    function bumpChip(chip) {
        chip.classList.remove("bump");
        void chip.offsetWidth;
        chip.classList.add("bump");
        setTimeout(() => chip.classList.remove("bump"), 210);
    }

    function sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    async function scoreCurrentHand() {
        if (state.busy || state.dice.length === 0) return;
        if (state.mode === "campaign" && state.handsLeft <= 0) return;

        state.busy = true;
        updateButtons(state.lastBreakdown);

        const breakdown = calculateHandScore(state.dice, state.charms);
        let runningBase = 0;

        // 1. Cascade through each die in tray
        for (let i = 0; i < state.dice.length; i++) {
            const die = state.dice[i];
            const bd = breakdown.dieBreakdowns[i];
            const slot = el.diceTray.querySelector(
                `.die-slot[data-uid="${die.uid}"]`,
            );
            if (slot) {
                slot.classList.remove("scoring-pop");
                void slot.offsetWidth;
                slot.classList.add("scoring-pop");
            }
            SOUND.playScoreTick(i, bd.crit);
            runningBase = Math.round((runningBase + bd.contrib) * 10) / 10;
            el.eqBase.textContent = fmt(runningBase, 1);
            bumpChip(el.eqBaseChip);

            const label =
                bd.dieMult !== 1
                    ? `+${fmt(bd.contrib, 1)} (${fmtMult(bd.dieMult)})`
                    : `+${fmt(bd.contrib, 1)}`;
            spawnFloat(slot, label, bd.crit ? "crit" : "");

            if (bd.coinBonus > 0) {
                SOUND.playCoin();
                if (state.mode === "campaign") state.coins += bd.coinBonus;
                spawnFloat(slot, `+${bd.coinBonus} 🪙`, "coin");
            }
            await sleep(170);
        }

        // 2. Apply combo & charm bonus pips
        if (breakdown.comboBonus + breakdown.charmBonus > 0) {
            el.eqBase.textContent = fmt(breakdown.baseWithBonus, 1);
            bumpChip(el.eqBaseChip);
            spawnFloat(
                el.eqBaseChip,
                `+${breakdown.comboBonus + breakdown.charmBonus} bonus`,
            );
            await sleep(220);
        }

        // 3. Slam global multiplier & final total
        el.eqMult.textContent = fmtMult(breakdown.totalMult);
        bumpChip(el.eqMultChip);
        await sleep(190);

        el.eqTotal.textContent = fmt(breakdown.totalScore, 0);
        bumpChip(el.eqTotalChip);
        spawnFloat(
            el.eqTotalChip,
            `+${fmt(breakdown.totalScore, 0)}!`,
            breakdown.totalScore >= 200 ? "crit" : "",
        );
        SOUND.playScoreSlam(
            breakdown.totalScore >= state.roundTarget * 0.6 ||
                breakdown.totalScore >= 200,
        );
        await sleep(480);

        // 4. Commit score
        if (state.mode === "sandbox") {
            state.sandboxLast = breakdown.totalScore;
            if (breakdown.totalScore > state.sandboxBest)
                state.sandboxBest = breakdown.totalScore;
            state.dice.forEach((d) => {
                if (!d.locked) rollSingleDie(d);
            });
            state.busy = false;
            renderAll();
            triggerRollAnimation(
                state.dice.filter((d) => !d.locked).map((d) => d.uid),
            );
            return;
        }

        state.roundScore += breakdown.totalScore;
        state.totalRunScore += breakdown.totalScore;
        if (breakdown.totalScore > state.bestHandRun)
            state.bestHandRun = breakdown.totalScore;
        state.handsLeft--;
        saveBestScore(state.totalRunScore);
        renderAll();

        // Check round clear
        if (state.roundScore >= state.roundTarget) {
            await sleep(260);
            if (state.round === 6 && !state.inEndless) {
                state.busy = false;
                showVictoryModal();
            } else {
                state.busy = false;
                openShop();
            }
            return;
        }

        // Check out of hands
        if (state.handsLeft <= 0) {
            await sleep(260);
            SOUND.playFail();
            state.busy = false;
            showGameOverModal();
            return;
        }

        // Next hand roll
        state.rerollsLeft = state.maxRerolls;
        state.dice.forEach((d) => {
            d.locked = false;
            rollSingleDie(d);
        });
        state.busy = false;
        renderAll();
        triggerRollAnimation(state.dice.map((d) => d.uid));
    }

    // ==================== SHOP ====================
    function openShop() {
        SOUND.playCoin();
        const baseReward = 5 + state.round;
        const unusedHandBonus = state.handsLeft * 2;
        const mintBonus = state.charms.includes("mint_press") ? 3 : 0;
        const totalEarned = baseReward + unusedHandBonus + mintBonus;
        state.coins += totalEarned;

        el.shopEyebrow.textContent = `ROUND ${state.round} CLEARED!`;
        el.shopRewardBar.innerHTML = [
            `<span>Round Clear: <strong>+${baseReward} 🪙</strong></span>`,
            unusedHandBonus
                ? `<span>· Unused Hands: <strong>+${unusedHandBonus} 🪙</strong></span>`
                : "",
            mintBonus
                ? `<span>· Mint Press: <strong>+${mintBonus} 🪙</strong></span>`
                : "",
            `<span>· Total Earned: <strong>+${totalEarned} 🪙</strong></span>`,
        ]
            .filter(Boolean)
            .join(" ");

        rollShopStock();
        state.pendingAction = null;
        el.shopTrayPicker.classList.add("hidden");
        el.overlayShop.classList.remove("hidden");
        renderShop();
    }

    function rollShopStock() {
        // 4 distinct dice weighted slightly by round progress
        const maxTier = state.round >= 3 ? 3 : 2;
        const pool = DICE_LIST.filter(
            (d) => d.id !== "ivory" && d.tier <= maxTier,
        );
        const shuffled = [...pool].sort(() => Math.random() - 0.5);
        state.shopDice = shuffled.slice(0, 4).map((def) => ({
            def,
            sold: false,
            cost: def.cost,
        }));

        // Upgrades + Charms (3 items)
        const items = [];
        if (state.maxSlots < MAX_TRAY_SLOTS) {
            items.push({
                id: "extra_slot",
                kind: "slot",
                icon: "➕",
                name: "Extra Die Slot",
                cost: 7 + (state.maxSlots - 5) * 3,
                desc: `Expand your tray from ${state.maxSlots} to ${state.maxSlots + 1} dice!`,
                sold: false,
            });
        }
        items.push({
            id: "polish_kit",
            kind: "polish",
            icon: "✨",
            name: "Polish Kit",
            cost: 5,
            desc: "Permanently add +0.5× multiplier to any die in your tray.",
            sold: false,
        });
        items.push({
            id: "weighted_pips",
            kind: "weight",
            icon: "⚖️",
            name: "Weighted Pips",
            cost: 5,
            desc: "Permanently add +2 flat value to every roll of a chosen die.",
            sold: false,
        });

        const unownedCharms = CHARM_LIST.filter(
            (c) => !state.charms.includes(c.id),
        ).sort(() => Math.random() - 0.5);
        if (unownedCharms[0]) {
            const c = unownedCharms[0];
            items.push({
                id: c.id,
                kind: "charm",
                charm: c,
                icon: c.icon,
                name: c.name,
                cost: c.cost,
                desc: c.desc,
                sold: false,
            });
        }
        if (unownedCharms[1]) {
            const c = unownedCharms[1];
            items.push({
                id: c.id,
                kind: "charm",
                charm: c,
                icon: c.icon,
                name: c.name,
                cost: c.cost,
                desc: c.desc,
                sold: false,
            });
        }

        state.shopItems = items;
    }

    function renderShop() {
        el.shopCoins.textContent = String(state.coins);
        el.btnShopReroll.disabled = state.coins < 2;

        el.shopDiceGrid.innerHTML = state.shopDice
            .map((entry, idx) => {
                const d = entry.def;
                const disabled = entry.sold || state.coins < entry.cost;
                return `
        <button class="shop-item ${entry.sold ? "sold" : ""}" data-shop-die="${idx}" ${disabled ? "disabled" : ""}>
          <div class="shop-item-top">
            <div class="shop-swatch die-${d.id}">${d.shape.toUpperCase()}</div>
            <span class="shop-price">${entry.sold ? "SOLD" : `${entry.cost} 🪙`}</span>
          </div>
          <div class="shop-item-name">${d.name}</div>
          <div class="shop-item-tag">${d.multLabel}</div>
          <div class="shop-item-desc">${d.summary}</div>
        </button>
      `;
            })
            .join("");

        el.shopItemsGrid.innerHTML = state.shopItems
            .map((it, idx) => {
                const disabled = it.sold || state.coins < it.cost;
                return `
        <button class="shop-item ${it.sold ? "sold" : ""}" data-shop-item="${idx}" ${disabled ? "disabled" : ""}>
          <div class="shop-item-top">
            <div class="shop-swatch" style="background: rgba(240,194,89,0.16); border:1px solid rgba(240,194,89,0.4); font-size:1.2rem;">${it.icon}</div>
            <span class="shop-price">${it.sold ? "BOUGHT" : `${it.cost} 🪙`}</span>
          </div>
          <div class="shop-item-name">${it.name}</div>
          <div class="shop-item-desc">${it.desc}</div>
        </button>
      `;
            })
            .join("");
    }

    function openShopPicker(promptText, action) {
        state.pendingAction = action;
        el.pickerPrompt.textContent = promptText;
        el.pickerDiceRow.innerHTML = state.dice
            .map((d) => {
                const def = DICE_TYPES[d.typeId];
                const extras = [];
                if (d.bonusMult > 0) extras.push(`+${fmt(d.bonusMult, 1)}×`);
                if (d.bonusPips > 0) extras.push(`+${d.bonusPips}`);
                return `
        <button class="picker-die-btn" data-pick-uid="${d.uid}">
          <span class="shop-swatch die-${def.id}" style="width:26px;height:26px;font-size:0.65rem;">${def.shape}</span>
          <span>${def.shortName}${extras.length ? ` (${extras.join(" ")})` : ""}</span>
        </button>
      `;
            })
            .join("");
        el.shopTrayPicker.classList.remove("hidden");
    }

    function handleBuyDie(idx) {
        const entry = state.shopDice[idx];
        if (!entry || entry.sold || state.coins < entry.cost) return;

        if (state.dice.length < state.maxSlots) {
            state.coins -= entry.cost;
            entry.sold = true;
            state.dice.push(makeDie(entry.def.id));
            SOUND.playCoin();
            renderShop();
            renderAll();
        } else {
            openShopPicker(
                `Tray full (${state.dice.length}/${state.maxSlots}). Choose a die to replace with ${entry.def.name}:`,
                { type: "swap_die", idx },
            );
        }
    }

    function handleBuyItem(idx) {
        const it = state.shopItems[idx];
        if (!it || it.sold || state.coins < it.cost) return;

        if (it.kind === "slot") {
            state.coins -= it.cost;
            it.sold = true;
            state.maxSlots = Math.min(MAX_TRAY_SLOTS, state.maxSlots + 1);
            // Give a bonus Ivory die to fill the new slot immediately
            state.dice.push(makeDie("ivory"));
            SOUND.playCoin();
            renderShop();
            renderAll();
        } else if (it.kind === "charm") {
            state.coins -= it.cost;
            it.sold = true;
            state.charms.push(it.id);
            recomputePassives();
            SOUND.playCoin();
            renderShop();
            renderAll();
        } else if (it.kind === "polish") {
            openShopPicker(
                "Choose a die to permanently boost by +0.5× multiplier:",
                { type: "polish", idx },
            );
        } else if (it.kind === "weight") {
            openShopPicker(
                "Choose a die to permanently boost by +2 rolled pips:",
                { type: "weight", idx },
            );
        }
    }

    function applyPendingShopPick(targetUid) {
        const act = state.pendingAction;
        if (!act) return;
        const die = state.dice.find((d) => d.uid === targetUid);
        if (!die) return;

        if (act.type === "swap_die") {
            const entry = state.shopDice[act.idx];
            state.coins -= entry.cost;
            entry.sold = true;
            const i = state.dice.findIndex((d) => d.uid === targetUid);
            state.dice[i] = makeDie(entry.def.id);
        } else if (act.type === "polish") {
            const it = state.shopItems[act.idx];
            state.coins -= it.cost;
            it.sold = true;
            die.bonusMult =
                Math.round(((die.bonusMult || 0) + 0.5) * 100) / 100;
        } else if (act.type === "weight") {
            const it = state.shopItems[act.idx];
            state.coins -= it.cost;
            it.sold = true;
            die.bonusPips = (die.bonusPips || 0) + 2;
        }

        SOUND.playScoreSlam(false);
        state.pendingAction = null;
        el.shopTrayPicker.classList.add("hidden");
        renderShop();
        renderAll();
    }

    function startNextRound() {
        el.overlayShop.classList.add("hidden");
        state.round++;
        state.roundScore = 0;
        state.roundTarget = getRoundTarget(state.round);
        recomputePassives();
        state.handsLeft = state.maxHands;
        state.rerollsLeft = state.maxRerolls;
        state.dice.forEach((d) => {
            d.locked = false;
            rollSingleDie(d);
        });
        renderAll();
        triggerRollAnimation(state.dice.map((d) => d.uid));
    }

    // ==================== END MODALS ====================
    function showVictoryModal() {
        el.endEyebrow.textContent = "CHAMPION · ALL 6 ROUNDS CLEARED";
        el.endTitle.textContent = "Table Master!";
        el.endSubtitle.textContent =
            "You conquered the campaign! Keep climbing in Endless Mode or start a fresh run.";
        el.btnEndEndless.classList.remove("hidden");
        renderEndStats();
        el.overlayEnd.classList.remove("hidden");
    }

    function showGameOverModal() {
        el.endEyebrow.textContent = `STOPPED AT ROUND ${state.round}`;
        el.endTitle.textContent = "Out of Hands";
        el.endSubtitle.textContent = `Scored ${fmt(state.roundScore, 0)} / ${fmt(state.roundTarget, 0)} on Round ${state.round}.`;
        el.btnEndEndless.classList.add("hidden");
        renderEndStats();
        el.overlayEnd.classList.remove("hidden");
    }

    function renderEndStats() {
        el.endStats.innerHTML = `
      <div class="end-stat">
        <div class="end-stat-label">RUN SCORE</div>
        <div class="end-stat-val">${fmt(state.totalRunScore, 0)}</div>
      </div>
      <div class="end-stat">
        <div class="end-stat-label">BEST HAND</div>
        <div class="end-stat-val">${fmt(state.bestHandRun, 0)}</div>
      </div>
      <div class="end-stat">
        <div class="end-stat-label">HIGH SCORE</div>
        <div class="end-stat-val">${fmt(state.bestCampaignScore, 0)}</div>
      </div>
    `;
    }

    // ==================== CODEX ====================
    function openCodex(tab = "dice") {
        state.activeCodexTab = tab;
        document.querySelectorAll(".codex-tabs .tab-btn").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.tab === tab);
        });
        renderCodexContent(tab);
        el.overlayCodex.classList.remove("hidden");
    }

    function renderCodexContent(tab) {
        if (tab === "dice") {
            el.codexBody.innerHTML = DICE_LIST.map(
                (d) => `
        <div class="codex-card-item">
          <div class="shop-swatch die-${d.id}" style="width:42px;height:42px;">${d.shape.toUpperCase()}</div>
          <div>
            <div class="shop-item-name">${d.name}</div>
            <div class="shop-item-tag">${d.triggerText}</div>
            <div class="shop-item-desc">${d.summary}</div>
          </div>
        </div>
      `,
            ).join("");
        } else if (tab === "combos") {
            const rows = [
                ["High Roll", "Default hand", "+0", "×1.0"],
                ["Pair", "2 matching dice", "+10", "×1.25"],
                ["Two Pair", "Two distinct pairs", "+20", "×1.5"],
                ["Three of a Kind", "3 matching dice", "+30", "×2.0"],
                ["Small Straight", "4 consecutive numbers", "+35", "×2.25"],
                ["Full House", "3 matching + 2 matching", "+45", "×2.75"],
                ["Four of a Kind", "4 matching dice", "+60", "×3.25"],
                ["Large Straight", "5 consecutive numbers", "+75", "×3.75"],
                ["Mega Straight", "6+ consecutive numbers", "+110", "×4.5"],
                ["Five+ of a Kind", "5+ matching dice", "+120", "×5.0"],
                [
                    "All Odd / All Even",
                    "Stacks on 4+ non-wild dice",
                    "+0",
                    "+0.5×",
                ],
            ];
            el.codexBody.innerHTML = `
        <table class="codex-row-table">
          <thead><tr><th>Combo</th><th>Requirement</th><th>Base Bonus</th><th>Mult</th></tr></thead>
          <tbody>
            ${rows
                .map(
                    (r) => `
              <tr>
                <td><strong>${r[0]}</strong></td>
                <td style="color:var(--muted)">${r[1]}</td>
                <td class="mono" style="color:#86efac">${r[2]}</td>
                <td class="mono" style="color:#ffa08e">${r[3]}</td>
              </tr>
            `,
                )
                .join("")}
          </tbody>
        </table>
      `;
        } else {
            el.codexBody.innerHTML = CHARM_LIST.map(
                (c) => `
        <div class="codex-card-item">
          <div style="font-size:1.5rem;width:36px;text-align:center;">${c.icon}</div>
          <div>
            <div class="shop-item-name">${c.name} <span class="mono" style="color:var(--gold-bright);font-size:0.75rem;">${c.cost}🪙</span></div>
            <div class="shop-item-desc">${c.desc}</div>
          </div>
        </div>
      `,
            ).join("");
        }
    }

    // ==================== SANDBOX CUSTOMIZER ====================
    function openSandboxCustomizer() {
        state.sandboxDraft = state.dice.map((d) => d.typeId);
        renderSandboxCustomizer();
        el.overlaySandbox.classList.remove("hidden");
    }

    function renderSandboxCustomizer() {
        el.sbCount.textContent = String(state.sandboxDraft.length);
        el.sbTrayList.innerHTML =
            state.sandboxDraft
                .map((tid, idx) => {
                    const def = DICE_TYPES[tid];
                    return `<button class="sb-die-chip" data-sb-rm="${idx}" title="Click to remove">${def.shortName} (${def.shape}) ✕</button>`;
                })
                .join("") ||
            '<span style="color:var(--muted);font-size:0.8rem;">Add dice from the palette below</span>';

        el.sbPaletteGrid.innerHTML = DICE_LIST.map(
            (d) => `
      <button class="shop-item" data-sb-add="${d.id}" ${state.sandboxDraft.length >= MAX_TRAY_SLOTS ? "disabled" : ""}>
        <div class="shop-item-top">
          <div class="shop-swatch die-${d.id}">${d.shape.toUpperCase()}</div>
          <span class="shop-item-tag">${d.multLabel}</span>
        </div>
        <div class="shop-item-name">${d.name}</div>
        <div class="shop-item-desc">${d.triggerText}</div>
      </button>
    `,
        ).join("");
    }

    // ==================== TOOLTIPS ====================
    function showDieTooltip(die, targetEl) {
        const def = DICE_TYPES[die.typeId];
        const bd = state.lastBreakdown?.dieBreakdowns.find(
            (b) => b.uid === die.uid,
        );
        el.tooltip.innerHTML = `
      <div class="tt-title"><span>${def.name}</span><span>${def.shape.toUpperCase()}</span></div>
      <div class="tt-trigger">${def.triggerText}</div>
      <div class="tt-desc">${def.summary}</div>
      ${bd ? `<div class="tt-calc">Rolled ${die.value}${die.bonusPips ? ` (+${die.bonusPips})` : ""} × ${fmt(bd.dieMult, 2)} = <strong>${fmt(bd.contrib, 1)}</strong> · ${bd.note}</div>` : ""}
    `;
        positionTooltip(targetEl);
    }

    function showCharmTooltip(cid, targetEl) {
        const ch = CHARMS[cid];
        if (!ch) return;
        el.tooltip.innerHTML = `
      <div class="tt-title"><span>${ch.icon} ${ch.name}</span></div>
      <div class="tt-desc">${ch.desc}</div>
    `;
        positionTooltip(targetEl);
    }

    function positionTooltip(targetEl) {
        el.tooltip.classList.remove("hidden");
        const r = targetEl.getBoundingClientRect();
        const tw = el.tooltip.offsetWidth || 220;
        const th = el.tooltip.offsetHeight || 90;
        let left = r.left + r.width / 2 - tw / 2;
        let top = r.top - th - 10;
        left = Math.max(10, Math.min(window.innerWidth - tw - 10, left));
        if (top < 10) top = r.bottom + 10;
        el.tooltip.style.left = `${left}px`;
        el.tooltip.style.top = `${top}px`;
    }

    function hideTooltip() {
        el.tooltip.classList.add("hidden");
    }

    function hideAllOverlays() {
        el.overlayStart.classList.add("hidden");
        el.overlayShop.classList.add("hidden");
        el.overlayCodex.classList.add("hidden");
        el.overlaySandbox.classList.add("hidden");
        el.overlayEnd.classList.add("hidden");
    }

    // ==================== EVENTS ====================
    function bindEvents() {
        document
            .getElementById("btn-start-campaign")
            .addEventListener("click", startCampaign);
        document
            .getElementById("btn-start-sandbox")
            .addEventListener("click", startSandbox);
        document
            .getElementById("btn-start-codex")
            .addEventListener("click", () => openCodex("dice"));

        document
            .getElementById("btn-codex")
            .addEventListener("click", () => openCodex("dice"));
        document
            .getElementById("btn-close-codex")
            .addEventListener("click", () =>
                el.overlayCodex.classList.add("hidden"),
            );
        document.getElementById("btn-menu").addEventListener("click", () => {
            el.bestScoreLabel.textContent = `Best Campaign Score: ${fmt(state.bestCampaignScore, 0)}`;
            el.overlayStart.classList.remove("hidden");
        });

        el.btnSound.addEventListener("click", () => {
            const on = SOUND.toggle();
            el.btnSound.textContent = on ? "🔊" : "🔇";
        });

        el.btnReroll.addEventListener("click", rerollUnlocked);
        el.btnScore.addEventListener("click", scoreCurrentHand);
        el.btnUnlockAll.addEventListener("click", unlockAll);
        el.btnLockMatches.addEventListener("click", holdBest);

        el.diceTray.addEventListener("click", (e) => {
            const btn = e.target.closest(".die-btn");
            if (!btn) return;
            toggleLock(Number(btn.dataset.uid));
        });

        el.diceTray.addEventListener("mouseover", (e) => {
            const btn = e.target.closest(".die-btn");
            if (!btn) return;
            const die = state.dice.find(
                (d) => d.uid === Number(btn.dataset.uid),
            );
            if (die) showDieTooltip(die, btn);
        });
        el.diceTray.addEventListener("mouseout", (e) => {
            if (e.target.closest(".die-btn")) hideTooltip();
        });

        el.charmsStrip.addEventListener("mouseover", (e) => {
            const badge = e.target.closest(".charm-badge");
            if (!badge) return;
            showCharmTooltip(badge.dataset.charm, badge);
        });
        el.charmsStrip.addEventListener("mouseout", (e) => {
            if (e.target.closest(".charm-badge")) hideTooltip();
        });

        // Shop
        el.shopDiceGrid.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-shop-die]");
            if (btn) handleBuyDie(Number(btn.dataset.shopDie));
        });
        el.shopItemsGrid.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-shop-item]");
            if (btn) handleBuyItem(Number(btn.dataset.shopItem));
        });
        el.pickerDiceRow.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-pick-uid]");
            if (btn) applyPendingShopPick(Number(btn.dataset.pickUid));
        });
        document
            .getElementById("picker-cancel")
            .addEventListener("click", () => {
                state.pendingAction = null;
                el.shopTrayPicker.classList.add("hidden");
            });
        el.btnShopReroll.addEventListener("click", () => {
            if (state.coins < 2) return;
            state.coins -= 2;
            SOUND.playRoll(3);
            rollShopStock();
            state.pendingAction = null;
            el.shopTrayPicker.classList.add("hidden");
            renderShop();
            renderAll();
        });
        document
            .getElementById("btn-next-round")
            .addEventListener("click", startNextRound);

        // Codex tabs
        document.querySelectorAll(".codex-tabs .tab-btn").forEach((btn) => {
            btn.addEventListener("click", () => openCodex(btn.dataset.tab));
        });

        // Sandbox
        document
            .getElementById("btn-edit-tray")
            .addEventListener("click", openSandboxCustomizer);
        document
            .getElementById("btn-close-sandbox")
            .addEventListener("click", () =>
                el.overlaySandbox.classList.add("hidden"),
            );
        document.getElementById("sb-clear").addEventListener("click", () => {
            state.sandboxDraft = [
                "crimson",
                "brass",
                "amethyst_d4",
                "obsidian",
                "opal_wild",
                "solar_d20",
            ];
            renderSandboxCustomizer();
        });
        el.sbTrayList.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-sb-rm]");
            if (!btn) return;
            state.sandboxDraft.splice(Number(btn.dataset.sbRm), 1);
            renderSandboxCustomizer();
        });
        el.sbPaletteGrid.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-sb-add]");
            if (!btn || state.sandboxDraft.length >= MAX_TRAY_SLOTS) return;
            state.sandboxDraft.push(btn.dataset.sbAdd);
            renderSandboxCustomizer();
        });
        document
            .getElementById("btn-apply-sandbox")
            .addEventListener("click", () => {
                if (state.sandboxDraft.length === 0) return;
                state.dice = state.sandboxDraft.map((tid) => makeDie(tid));
                el.overlaySandbox.classList.add("hidden");
                renderAll();
                triggerRollAnimation(state.dice.map((d) => d.uid));
            });

        // End overlay
        document
            .getElementById("btn-end-restart")
            .addEventListener("click", startCampaign);
        el.btnEndEndless.addEventListener("click", () => {
            state.inEndless = true;
            el.overlayEnd.classList.add("hidden");
            openShop();
        });

        // Keyboard shortcuts
        window.addEventListener("keydown", (e) => {
            const modalOpen =
                !el.overlayStart.classList.contains("hidden") ||
                !el.overlayShop.classList.contains("hidden") ||
                !el.overlaySandbox.classList.contains("hidden") ||
                !el.overlayEnd.classList.contains("hidden");

            if (e.key === "Escape") {
                el.overlayCodex.classList.add("hidden");
                el.overlaySandbox.classList.add("hidden");
                return;
            }
            if (e.key.toLowerCase() === "c" && !modalOpen) {
                if (el.overlayCodex.classList.contains("hidden"))
                    openCodex("dice");
                else el.overlayCodex.classList.add("hidden");
                return;
            }
            if (modalOpen || !el.overlayCodex.classList.contains("hidden"))
                return;

            if (e.code === "Space") {
                e.preventDefault();
                rerollUnlocked();
            } else if (e.key === "Enter") {
                e.preventDefault();
                scoreCurrentHand();
            } else if (e.key >= "1" && e.key <= "8") {
                const idx = Number(e.key) - 1;
                if (state.dice[idx]) toggleLock(state.dice[idx].uid);
            }
        });
    }

    init();
})();
