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
        const AC = window.AudioContext || (window as any).webkitAudioContext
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

    public playChargeTick(progress: number): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime
        const p = Math.min(1, Math.max(0, progress))
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        // Smooth rising harmonic hum (sine + gentle pitch climb) for tactile pressure buildup
        osc.type = 'sine'
        const freq = 220 + p * p * 540
        osc.frequency.setValueAtTime(freq, now)
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.08)

        gain.gain.setValueAtTime(0.015 + p * 0.045, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095)

        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.1)
    }

    public playVaultRattle(progress: number): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'square'
        const baseFreq = 95 + progress * 240
        osc.frequency.setValueAtTime(baseFreq, now)
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.05)

        gain.gain.setValueAtTime(0.02 + progress * 0.035, now)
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
        const heavy = rarity === 'legendary' || rarity === 'mythic' || rarity === 'epic'

        // Sub-bass impact drop
        const sub = ctx.createOscillator()
        const subGain = ctx.createGain()
        sub.type = 'sine'
        sub.frequency.setValueAtTime(heavy ? 180 : 140, now)
        sub.frequency.exponentialRampToValueAtTime(38, now + (heavy ? 0.55 : 0.28))

        subGain.gain.setValueAtTime(heavy ? 0.22 : 0.12, now)
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.6 : 0.3))

        sub.connect(subGain)
        subGain.connect(ctx.destination)
        sub.start(now)
        sub.stop(now + 0.62)

        // Shimmer sweep
        const shim = ctx.createOscillator()
        const shimGain = ctx.createGain()
        shim.type = 'triangle'
        shim.frequency.setValueAtTime(520, now)
        shim.frequency.exponentialRampToValueAtTime(heavy ? 2100 : 1200, now + 0.35)
        shimGain.gain.setValueAtTime(0.05, now)
        shimGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38)
        shim.connect(shimGain)
        shimGain.connect(ctx.destination)
        shim.start(now)
        shim.stop(now + 0.4)
    }

    public playWinFanfare(rarity: RewardRarity): void {
        const ctx = this.ensureContext()
        if (!ctx) return
        const now = ctx.currentTime

        const chords: Record<RewardRarity, number[]> = {
            common: [440, 554.37],
            uncommon: [440, 554.37, 659.25],
            rare: [523.25, 659.25, 783.99, 1046.5],
            epic: [440, 554.37, 659.25, 880, 1108.73],
            legendary: [392, 493.88, 587.33, 783.99, 987.77, 1174.66],
            mythic: [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.51],
        }

        const notes = chords[rarity] || chords.common
        const step = rarity === 'mythic' ? 0.065 : rarity === 'legendary' ? 0.075 : 0.06

        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            const t = now + i * step
            osc.type = rarity === 'mythic' || rarity === 'legendary' ? 'triangle' : 'sine'
            osc.frequency.setValueAtTime(freq, t)
            gain.gain.setValueAtTime(0.001, t)
            gain.gain.linearRampToValueAtTime(rarity === 'mythic' ? 0.11 : 0.08, t + 0.025)
            gain.gain.exponentialRampToValueAtTime(0.0001, t + (rarity === 'mythic' ? 0.95 : 0.52))
            osc.connect(gain)
            gain.connect(ctx.destination)
            osc.start(t)
            osc.stop(t + 1.0)
        })

        if (rarity === 'mythic') {
            this.vibrate([40, 30, 60, 30, 100])
        } else if (rarity === 'legendary' || rarity === 'epic') {
            this.vibrate([30, 20, 45])
        }
    }
}

export const soundEngine = new RewardSoundEngine()
