import { RewardRarity } from './types'

const MUTE_KEY = 'vertex_rewards_sfx_muted'

class RewardSoundEngine {
    private ctx: AudioContext | null = null
    private muted: boolean = false

    constructor() {
        try {
            this.muted = typeof window !== 'undefined' && window.localStorage.getItem(MUTE_KEY) === 'true'
        } catch {
            this.muted = false
        }
    }

    public isMuted(): boolean {
        return this.muted
    }

    public setMuted(val: boolean): void {
        this.muted = val
        try {
            if (typeof window !== 'undefined') {
                window.localStorage.setItem(MUTE_KEY, String(val))
            }
        } catch {}
    }

    public toggleMute(): boolean {
        const next = !this.muted
        this.setMuted(next)
        return next
    }

    private ensureContext(): AudioContext | null {
        if (this.muted || typeof window === 'undefined') return null
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AC) return null
        if (!this.ctx) {
            this.ctx = new AC()
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {})
        }
        return this.ctx
    }

    public vibrate(pattern: number | number[] = 20): void {
        try {
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(pattern)
            }
        } catch {}
    }

    public playTick(speedRatio = 0.5): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()

        // Crisp wooden/metallic casino peg click
        const freq = 620 + Math.min(1, Math.max(0, speedRatio)) * 520
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, now)
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.032)

        gain.gain.setValueAtTime(0.08, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)

        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.045)
    }

    public playSpinWhoosh(): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const filter = ctx.createBiquadFilter()

        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(140, now)
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.32)
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.65)

        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(300, now)
        filter.frequency.exponentialRampToValueAtTime(1800, now + 0.3)
        filter.frequency.exponentialRampToValueAtTime(400, now + 0.65)

        gain.gain.setValueAtTime(0.001, now)
        gain.gain.linearRampToValueAtTime(0.06, now + 0.14)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68)

        osc.connect(filter)
        filter.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.7)
    }

    public playNearMiss(): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(310, now)
        osc.frequency.exponentialRampToValueAtTime(195, now + 0.18)

        gain.gain.setValueAtTime(0.06, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)

        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.22)
    }

    /**
     * Warm dual-oscillator rising harmonic chord for tactile vault pressure buildup.
     * Smoothly scales fundamental + harmonic fifth & filter brilliance across progress 0..1.
     */
    public playChargeTick(progress: number): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime
        const p = Math.min(1, Math.max(0, progress))

        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(520 + p * 2200, now)
        filter.Q.setValueAtTime(1.4, now)

        const master = ctx.createGain()
        const peakGain = 0.02 + p * 0.05
        master.gain.setValueAtTime(0.0008, now)
        master.gain.linearRampToValueAtTime(peakGain, now + 0.018)
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.14)

        filter.connect(master)
        master.connect(ctx.destination)

        const baseFreq = 196 * Math.pow(2, p * 1.18)
        const ratios = p > 0.55 ? [1, 1.498, 2.0] : [1, 1.498]
        ratios.forEach((ratio, idx) => {
            const osc = ctx.createOscillator()
            const oscGain = ctx.createGain()
            osc.type = idx === 0 ? 'sine' : 'triangle'
            osc.frequency.setValueAtTime(baseFreq * ratio, now)
            osc.frequency.exponentialRampToValueAtTime(baseFreq * ratio * 1.07, now + 0.12)
            oscGain.gain.setValueAtTime(idx === 0 ? 0.72 : idx === 1 ? 0.34 : 0.18, now)
            osc.connect(oscGain)
            oscGain.connect(filter)
            osc.start(now)
            osc.stop(now + 0.15)
        })
    }

    /** Crisp crystalline lock-in chime + velvet sub-thump when rarity signature engages */
    public playLockIn(rarity: RewardRarity): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime
        const high = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic'

        // Velvet low thump
        const sub = ctx.createOscillator()
        const subGain = ctx.createGain()
        sub.type = 'sine'
        sub.frequency.setValueAtTime(high ? 132 : 112, now)
        sub.frequency.exponentialRampToValueAtTime(46, now + 0.24)
        subGain.gain.setValueAtTime(high ? 0.14 : 0.085, now)
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
        sub.connect(subGain)
        subGain.connect(ctx.destination)
        sub.start(now)
        sub.stop(now + 0.3)

        // Crystalline metallic lock interval
        const lockFreqs: Record<RewardRarity, [number, number]> = {
            common: [440, 659.25],
            uncommon: [493.88, 739.99],
            rare: [523.25, 783.99],
            epic: [587.33, 880],
            legendary: [659.25, 987.77],
            mythic: [783.99, 1174.66],
        }
        const [f1, f2] = lockFreqs[rarity] || lockFreqs.common
        ;[f1, f2].forEach((freq, idx) => {
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            const startAt = now + idx * 0.032
            osc.type = 'sine'
            osc.frequency.setValueAtTime(freq, startAt)
            gain.gain.setValueAtTime(0.001, startAt)
            gain.gain.linearRampToValueAtTime(high ? 0.065 : 0.045, startAt + 0.014)
            gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.36)
            osc.connect(gain)
            gain.connect(ctx.destination)
            osc.start(startAt)
            osc.stop(startAt + 0.38)
        })
    }

    /** Silky clasp-release click + satin ribbon unfurl breath right as the vault opens */
    public playRibbonUntie(): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime

        // Crisp metallic latch release
        const latch = ctx.createOscillator()
        const latchGain = ctx.createGain()
        latch.type = 'triangle'
        latch.frequency.setValueAtTime(1480, now)
        latch.frequency.exponentialRampToValueAtTime(640, now + 0.055)
        latchGain.gain.setValueAtTime(0.055, now)
        latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065)
        latch.connect(latchGain)
        latchGain.connect(ctx.destination)
        latch.start(now)
        latch.stop(now + 0.07)

        // Filtered silky air sweep (bandpass noise burst)
        const duration = 0.28
        const sampleCount = Math.floor(ctx.sampleRate * duration)
        const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < sampleCount; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.sin((i / sampleCount) * Math.PI)
        }
        const noise = ctx.createBufferSource()
        noise.buffer = buffer

        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.setValueAtTime(900, now)
        filter.frequency.exponentialRampToValueAtTime(3200, now + duration)
        filter.Q.setValueAtTime(2.2, now)

        const noiseGain = ctx.createGain()
        noiseGain.gain.setValueAtTime(0.001, now)
        noiseGain.gain.linearRampToValueAtTime(0.05, now + 0.06)
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

        noise.connect(filter)
        filter.connect(noiseGain)
        noiseGain.connect(ctx.destination)
        noise.start(now)
        noise.stop(now + duration + 0.02)
    }

    public playVaultRattle(progress: number): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime
        const p = Math.min(1, Math.max(0, progress))
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        const baseFreq = 110 + p * 220
        osc.frequency.setValueAtTime(baseFreq, now)
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.05)

        gain.gain.setValueAtTime(0.02 + p * 0.035, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07)

        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.08)
    }

    public playVaultBurst(rarity: RewardRarity): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime
        const isEpicPlus = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic'
        const isMythic = rarity === 'mythic'

        // Layered sub-bass cinematic impact drop
        const sub = ctx.createOscillator()
        const subGain = ctx.createGain()
        sub.type = 'sine'
        sub.frequency.setValueAtTime(isMythic ? 195 : isEpicPlus ? 168 : 132, now)
        sub.frequency.exponentialRampToValueAtTime(isEpicPlus ? 36 : 48, now + (isEpicPlus ? 0.58 : 0.28))

        subGain.gain.setValueAtTime(isMythic ? 0.22 : isEpicPlus ? 0.17 : 0.1, now)
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + (isEpicPlus ? 0.64 : 0.32))

        sub.connect(subGain)
        subGain.connect(ctx.destination)
        sub.start(now)
        sub.stop(now + 0.66)

        // Luminous harmonic rise shimmer
        const shimmerFilter = ctx.createBiquadFilter()
        shimmerFilter.type = 'bandpass'
        shimmerFilter.frequency.setValueAtTime(700, now)
        shimmerFilter.frequency.exponentialRampToValueAtTime(isEpicPlus ? 3400 : 1900, now + 0.42)
        shimmerFilter.Q.setValueAtTime(1.6, now)

        const shimGain = ctx.createGain()
        shimGain.gain.setValueAtTime(0.001, now)
        shimGain.gain.linearRampToValueAtTime(isEpicPlus ? 0.065 : 0.038, now + 0.04)
        shimGain.gain.exponentialRampToValueAtTime(0.0001, now + (isEpicPlus ? 0.56 : 0.34))

        shimmerFilter.connect(shimGain)
        shimGain.connect(ctx.destination)

        ;[523.25, 783.99].forEach((startFreq, idx) => {
            const osc = ctx.createOscillator()
            osc.type = idx === 0 ? 'triangle' : 'sine'
            osc.frequency.setValueAtTime(startFreq, now)
            osc.frequency.exponentialRampToValueAtTime(
                startFreq * (isEpicPlus ? 3.2 : 2.1),
                now + (isEpicPlus ? 0.46 : 0.3)
            )
            osc.connect(shimmerFilter)
            osc.start(now)
            osc.stop(now + 0.58)
        })
    }

    public playWinFanfare(rarity: RewardRarity): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime

        const chords: Record<RewardRarity, number[]> = {
            common: [440, 554.37, 659.25],
            uncommon: [440, 554.37, 659.25, 880],
            rare: [523.25, 659.25, 783.99, 1046.5],
            epic: [440, 554.37, 659.25, 880, 1108.73, 1318.51],
            legendary: [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98],
            mythic: [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98],
        }

        const notes = chords[rarity] || chords.common
        const isHigh = rarity === 'mythic' || rarity === 'legendary'
        const step = rarity === 'mythic' ? 0.058 : rarity === 'legendary' ? 0.068 : 0.058

        notes.forEach((freq, i) => {
            const t = now + i * step
            const tail = isHigh ? 1.05 : rarity === 'epic' ? 0.72 : 0.48
            const peak = rarity === 'mythic' ? 0.085 : rarity === 'legendary' ? 0.075 : 0.058

            // Primary crystal tone
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            osc.type = isHigh ? 'triangle' : 'sine'
            osc.frequency.setValueAtTime(freq, t)
            gain.gain.setValueAtTime(0.0008, t)
            gain.gain.linearRampToValueAtTime(peak, t + 0.022)
            gain.gain.exponentialRampToValueAtTime(0.0001, t + tail)
            osc.connect(gain)
            gain.connect(ctx.destination)
            osc.start(t)
            osc.stop(t + tail + 0.04)

            // Soft shimmering octave overtone for Epic+
            if (isHigh || rarity === 'epic') {
                const over = ctx.createOscillator()
                const overGain = ctx.createGain()
                over.type = 'sine'
                over.frequency.setValueAtTime(freq * 2, t)
                overGain.gain.setValueAtTime(0.0006, t)
                overGain.gain.linearRampToValueAtTime(peak * 0.26, t + 0.018)
                overGain.gain.exponentialRampToValueAtTime(0.0001, t + tail * 0.72)
                over.connect(overGain)
                overGain.connect(ctx.destination)
                over.start(t)
                over.stop(t + tail * 0.76)
            }
        })

        if (rarity === 'mythic') {
            this.vibrate([35, 25, 55, 25, 85])
        } else if (rarity === 'legendary' || rarity === 'epic') {
            this.vibrate([25, 20, 40])
        }
    }
}

export const soundEngine = new RewardSoundEngine()
