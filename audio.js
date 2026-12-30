/**
 * Lightweight Web Audio synthesizer for tactile tabletop dice sounds.
 */

(function (global) {
    "use strict";

    class SoundEngine {
        constructor() {
            this.ctx = null;
            this.enabled = true;
        }

        ensure() {
            if (!this.enabled) return null;
            if (!this.ctx) {
                const AudioCtx =
                    window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                this.ctx = new AudioCtx();
            }
            if (this.ctx.state === "suspended") {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        }

        toggle() {
            this.enabled = !this.enabled;
            return this.enabled;
        }

        playRoll(count = 5) {
            const ctx = this.ensure();
            if (!ctx) return;
            const now = ctx.currentTime;
            const clacks = Math.min(12, 4 + count);
            for (let i = 0; i < clacks; i++) {
                const t = now + i * 0.048 + Math.random() * 0.025;
                this._clack(
                    ctx,
                    t,
                    280 + Math.random() * 340,
                    0.08 * (1 - i / (clacks + 4)),
                );
            }
        }

        _clack(ctx, time, freq, vol) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, time);
            osc.frequency.exponentialRampToValueAtTime(
                freq * 0.42,
                time + 0.045,
            );

            gain.gain.setValueAtTime(0.0001, time);
            gain.gain.linearRampToValueAtTime(vol, time + 0.004);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(time);
            osc.stop(time + 0.06);
        }

        playLock(locked) {
            const ctx = this.ensure();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(locked ? 620 : 390, now);
            osc.frequency.exponentialRampToValueAtTime(
                locked ? 860 : 280,
                now + 0.065,
            );

            gain.gain.setValueAtTime(0.07, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.08);
        }

        playScoreTick(stepIndex = 0, isCrit = false) {
            const ctx = this.ensure();
            if (!ctx) return;
            const now = ctx.currentTime;
            const pentatonic = [
                261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0,
            ];
            const baseFreq =
                pentatonic[stepIndex % pentatonic.length] * (isCrit ? 1.5 : 1);

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = isCrit ? "triangle" : "sine";
            osc.frequency.setValueAtTime(baseFreq, now);
            osc.frequency.exponentialRampToValueAtTime(
                baseFreq * (isCrit ? 1.04 : 1.0),
                now + 0.14,
            );

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(isCrit ? 0.15 : 0.1, now + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.19);
        }

        playScoreSlam(big = false) {
            const ctx = this.ensure();
            if (!ctx) return;
            const now = ctx.currentTime;
            const freqs = big ? [392, 523.3, 659.3, 784] : [329.6, 440, 523.3];
            freqs.forEach((f, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = idx === freqs.length - 1 ? "triangle" : "sine";
                const t = now + idx * 0.045;
                osc.frequency.setValueAtTime(f, t);
                gain.gain.setValueAtTime(0.001, t);
                gain.gain.linearRampToValueAtTime(big ? 0.12 : 0.09, t + 0.012);
                gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + 0.36);
            });
        }

        playCoin() {
            const ctx = this.ensure();
            if (!ctx) return;
            const now = ctx.currentTime;
            [987.77, 1318.51].forEach((f, i) => {
                const t = now + i * 0.055;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(f, t);
                gain.gain.setValueAtTime(0.08, t);
                gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + 0.23);
            });
        }

        playFail() {
            const ctx = this.ensure();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(190, now);
            osc.frequency.exponentialRampToValueAtTime(95, now + 0.35);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.4);
        }
    }

    global.PIPS_SOUND = new SoundEngine();
})(window);
