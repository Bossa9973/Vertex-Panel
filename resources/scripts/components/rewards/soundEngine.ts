import { RewardRarity } from './types'

const MUTE_KEY = 'vertex_rewards_sfx_muted'

export type SfxName =
    | 'charge'
    | 'tick'
    | 'pop'
    | 'chime_hi'
    | 'whoosh'
    | 'impact_low'
    | 'boom_sub'
    | 'riser'
    | 'shimmer'
    | 'pad_swell'
    | 'choir_pad'
    | 'coins_shower'
    | 'coins_cascade'
    | 'land'
    | 'count_tick'
    | 'count_done'
    | 'rip'
    | 'stamp'
    | 'coin'
    | 'error'
    | 'ui_click'

export const DEFAULT_SFX_NAMES: readonly SfxName[] = [
    'charge',
    'tick',
    'pop',
    'chime_hi',
    'whoosh',
    'impact_low',
    'boom_sub',
    'riser',
    'shimmer',
    'pad_swell',
    'choir_pad',
    'coins_shower',
    'coins_cascade',
    'land',
    'count_tick',
    'count_done',
    'rip',
    'stamp',
    'coin',
    'error',
    'ui_click',
] as const

export interface PlaySampleOptions {
    gain?: number
    rate?: number
    pitchVar?: number
    loop?: boolean
    filterFreq?: number
}

interface ActiveLoop {
    source: AudioBufferSourceNode | OscillatorNode
    gain: GainNode
    filter: BiquadFilterNode
    isSample: boolean
}

class RewardSoundEngine {
    private ctx: AudioContext | null = null
    private masterGain: GainNode | null = null
    private compressor: DynamicsCompressorNode | null = null
    private muted: boolean = false

    private buffers = new Map<string, AudioBuffer>()
    private loadingUrls = new Map<string, string>()
    private warnedMissing = new Set<string>()
    private lastRateByCue = new Map<string, number>()
    private preloadedDefault = false
    private lastCountTickMs = 0

    private chargeLoop: ActiveLoop | null = null
    private ripLoop: ActiveLoop | null = null

    constructor() {
        try {
            this.muted = typeof window !== 'undefined' && window.localStorage.getItem(MUTE_KEY) === 'true'
        } catch {
            this.muted = false
        }

        if (typeof window !== 'undefined') {
            this.bindGestureUnlock()
        }
    }

    private bindGestureUnlock(): void {
        const unlock = () => {
            if (!this.muted) {
                this.ensureContext()
                this.ensureDefaultPreload()
            }
            window.removeEventListener('pointerdown', unlock, true)
            window.removeEventListener('keydown', unlock, true)
        }
        window.addEventListener('pointerdown', unlock, { capture: true, passive: true })
        window.addEventListener('keydown', unlock, { capture: true, passive: true })
    }

    public isMuted(): boolean {
        return this.muted
    }

    public setMuted(val: boolean): void {
        this.muted = val
        if (val) {
            this.stopChargeHum()
            this.stopRipLoop()
        }
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(val ? 0 : 0.5, this.ctx.currentTime, 0.015)
        }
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
            this.masterGain = this.ctx.createGain()
            this.masterGain.gain.value = 0.5

            this.compressor = this.ctx.createDynamicsCompressor()
            this.compressor.threshold.value = -14
            this.compressor.knee.value = 20
            this.compressor.ratio.value = 6
            this.compressor.attack.value = 0.004
            this.compressor.release.value = 0.18

            this.masterGain.connect(this.compressor)
            this.compressor.connect(this.ctx.destination)
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {})
        }
        return this.ctx
    }

    private getOutputNode(): AudioNode | null {
        const ctx = this.ensureContext()
        if (!ctx || !this.masterGain) return null
        return this.masterGain
    }

    private pickPreferredExt(): 'ogg' | 'mp3' {
        try {
            const audio = document.createElement('audio')
            if (audio.canPlayType('audio/ogg; codecs="vorbis"')) {
                return 'ogg'
            }
        } catch {}
        return 'mp3'
    }

    /**
     * Preload named SFX URLs into decoded AudioBuffers during browser idle time.
     */
    public preload(map: Record<string, string>): void {
        if (typeof window === 'undefined') return
        const entries = Object.entries(map)
        if (entries.length === 0) return

        const scheduleIdle =
            (window as any).requestIdleCallback ||
            ((cb: () => void) => window.setTimeout(cb, 120))

        scheduleIdle(() => {
            const AC = window.AudioContext || (window as any).webkitAudioContext
            if (!AC) return
            if (!this.ctx) {
                try {
                    this.ctx = new AC()
                    this.masterGain = this.ctx.createGain()
                    this.masterGain.gain.value = this.muted ? 0 : 0.5
                    this.compressor = this.ctx.createDynamicsCompressor()
                    this.compressor.threshold.value = -14
                    this.compressor.knee.value = 20
                    this.compressor.ratio.value = 6
                    this.compressor.attack.value = 0.004
                    this.compressor.release.value = 0.18
                    this.masterGain.connect(this.compressor)
                    this.compressor.connect(this.ctx.destination)
                } catch {
                    return
                }
            }
            const ctx = this.ctx

            entries.forEach(([name, url]) => {
                if (this.buffers.has(name) || this.loadingUrls.has(name)) return
                this.loadingUrls.set(name, url)

                fetch(url)
                    .then(res => {
                        if (!res.ok) throw new Error(`HTTP ${res.status}`)
                        return res.arrayBuffer()
                    })
                    .then(ab => ctx.decodeAudioData(ab.slice(0)))
                    .then(decoded => {
                        this.buffers.set(name, decoded)
                    })
                    .catch(() => {
                        this.warnMissingOnce(name, url)
                    })
                    .finally(() => {
                        this.loadingUrls.delete(name)
                    })
            })
        })
    }

    public ensureDefaultPreload(): void {
        if (this.preloadedDefault || typeof window === 'undefined') return
        this.preloadedDefault = true
        const ext = this.pickPreferredExt()
        const map: Record<string, string> = {}
        for (const name of DEFAULT_SFX_NAMES) {
            map[name] = `/sfx/${name}.${ext}?v=2`
        }
        this.preload(map)
    }

    private warnMissingOnce(name: string, url?: string): void {
        if (this.warnedMissing.has(name)) return
        this.warnedMissing.add(name)
        console.warn(`[soundEngine] SFX sample "${name}" unavailable${url ? ` (${url})` : ''}; falling back to synthesized cue.`)
    }

    /**
     * Computes a varied playback rate (default ±6% -> 5-10% spread),
     * guaranteeing two consecutive hits of the same cue never share an identical pitch.
     */
    private nextVariedRate(cue: string, baseRate = 1, pitchVar = 0.06): number {
        if (pitchVar <= 0) return baseRate
        const prev = this.lastRateByCue.get(cue)
        let chosen = baseRate
        for (let attempt = 0; attempt < 5; attempt++) {
            const delta = (Math.random() * 2 - 1) * pitchVar
            chosen = Math.max(0.4, Math.min(2.4, baseRate * (1 + delta)))
            if (prev === undefined || Math.abs(chosen - prev) >= 0.025) break
        }
        this.lastRateByCue.set(cue, chosen)
        return chosen
    }

    /**
     * Play a preloaded sample buffer through the master gain + DynamicsCompressor.
     * Returns true if the sample played, or false if unavailable (so callers fall back to synth).
     */
    public playSample(name: string, options: PlaySampleOptions = {}): boolean {
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return false

        this.ensureDefaultPreload()
        const buffer = this.buffers.get(name)
        if (!buffer) {
            if (!this.loadingUrls.has(name)) {
                this.warnMissingOnce(name)
            }
            return false
        }

        const { gain = 0.75, rate = 1, pitchVar = 0.06, loop = false, filterFreq } = options
        const src = ctx.createBufferSource()
        src.buffer = buffer
        src.loop = loop
        src.playbackRate.value = this.nextVariedRate(name, rate, pitchVar)

        const gainNode = ctx.createGain()
        gainNode.gain.value = Math.max(0.001, Math.min(1.5, gain))

        if (filterFreq && filterFreq > 0) {
            const filter = ctx.createBiquadFilter()
            filter.type = 'lowpass'
            filter.frequency.value = filterFreq
            src.connect(filter)
            filter.connect(gainNode)
        } else {
            src.connect(gainNode)
        }

        gainNode.connect(out)
        src.start(ctx.currentTime)
        return true
    }

    public vibrate(pattern: number | number[] = 20): void {
        try {
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(pattern)
            }
        } catch {}
    }

    /* ── WHEEL PEG TICKS (volume tied to angular speed) ── */
    public playTick(speedRatio = 0.5): void {
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
        const s = Math.min(1, Math.max(0, speedRatio))
        const vol = 0.16 + s * 0.44
        const rate = 0.88 + s * 0.36

        if (this.playSample('tick', { gain: vol, rate, pitchVar: 0.07 })) {
            return
        }

        // Existing synth fallback (tick-fast / tick-slow) with speed-scaled volume
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()

        const freq = (620 + s * 520) * this.nextVariedRate('synth_tick', 1, 0.06)
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, now)
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.032)

        gain.gain.setValueAtTime(0.035 + s * 0.085, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)

        osc.connect(gain)
        gain.connect(out)
        osc.start(now)
        osc.stop(now + 0.045)
    }

    /* ── SPIN WHOOSH ── */
    public playSpinWhoosh(): void {
        if (this.playSample('whoosh', { gain: 0.55, rate: 1.0, pitchVar: 0.06 })) {
            return
        }
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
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
        gain.gain.linearRampToValueAtTime(0.09, now + 0.14)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68)

        osc.connect(filter)
        filter.connect(gain)
        gain.connect(out)
        osc.start(now)
        osc.stop(now + 0.7)
    }

    /* ── NEAR MISS ── */
    public playNearMiss(): void {
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(310, now)
        osc.frequency.exponentialRampToValueAtTime(195, now + 0.18)

        gain.gain.setValueAtTime(0.08, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)

        osc.connect(gain)
        gain.connect(out)
        osc.start(now)
        osc.stop(now + 0.22)
    }

    /* ── HOLD CHARGE LOOP (LPF 300->5500Hz, rate 0.8->1.6) ── */
    public startChargeHum(): void {
        if (this.chargeLoop) return
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
        this.ensureDefaultPreload()

        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(300, ctx.currentTime)
        filter.Q.value = 1.6

        const gain = ctx.createGain()
        gain.gain.setValueAtTime(0.001, ctx.currentTime)
        gain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.08)

        filter.connect(gain)
        gain.connect(out)

        const buf = this.buffers.get('charge')
        if (buf) {
            const src = ctx.createBufferSource()
            src.buffer = buf
            src.loop = true
            src.playbackRate.setValueAtTime(0.8, ctx.currentTime)
            src.connect(filter)
            src.start(ctx.currentTime)
            this.chargeLoop = { source: src, gain, filter, isSample: true }
        } else {
            const osc = ctx.createOscillator()
            osc.type = 'sawtooth'
            osc.frequency.setValueAtTime(110, ctx.currentTime)
            osc.connect(filter)
            osc.start(ctx.currentTime)
            this.chargeLoop = { source: osc, gain, filter, isSample: false }
        }
    }

    public updateChargeHum(charge: number): void {
        if (!this.chargeLoop || !this.ctx) return
        const p = Math.min(1, Math.max(0, charge))
        const now = this.ctx.currentTime
        const cutoff = 300 + Math.pow(p, 1.35) * (5500 - 300)
        const rate = 0.8 + p * 0.8
        this.chargeLoop.filter.frequency.setTargetAtTime(cutoff, now, 0.025)
        this.chargeLoop.gain.gain.setTargetAtTime(0.18 + p * 0.34, now, 0.025)
        if (this.chargeLoop.isSample) {
            ;(this.chargeLoop.source as AudioBufferSourceNode).playbackRate.setTargetAtTime(rate, now, 0.025)
        } else {
            ;(this.chargeLoop.source as OscillatorNode).frequency.setTargetAtTime(110 * rate, now, 0.025)
        }
    }

    public stopChargeHum(): void {
        if (!this.chargeLoop) return
        const loop = this.chargeLoop
        this.chargeLoop = null
        try {
            if (this.ctx) {
                const now = this.ctx.currentTime
                loop.gain.gain.cancelScheduledValues(now)
                loop.gain.gain.setTargetAtTime(0.0001, now, 0.03)
                window.setTimeout(() => {
                    try {
                        loop.source.stop()
                        loop.source.disconnect()
                        loop.filter.disconnect()
                        loop.gain.disconnect()
                    } catch {}
                }, 120)
            } else {
                loop.source.stop()
            }
        } catch {}
    }

    /* ── CHARGE TICK (every 10% hold + tension calibration) ── */
    public playChargeTick(progress: number): void {
        const p = Math.min(1, Math.max(0, progress))
        if (this.playSample('tick', { gain: 0.22 + p * 0.32, rate: 0.85 + p * 0.65, pitchVar: 0.06 })) {
            return
        }
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        const freq = 220 + p * p * 540
        osc.frequency.setValueAtTime(freq, now)
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.08)

        gain.gain.setValueAtTime(0.025 + p * 0.065, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095)

        osc.connect(gain)
        gain.connect(out)
        osc.start(now)
        osc.stop(now + 0.1)
    }

    /* ── VAULT RATTLE (preserved synth cue) ── */
    public playVaultRattle(progress: number): void {
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'square'
        const baseFreq = 95 + progress * 240
        osc.frequency.setValueAtTime(baseFreq, now)
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.05)

        gain.gain.setValueAtTime(0.03 + progress * 0.05, now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07)

        osc.connect(gain)
        gain.connect(out)
        osc.start(now)
        osc.stop(now + 0.08)
    }

    /* ── MYTHIC RISER (starts ~600ms before mythic burst) ── */
    public playRiser(): void {
        if (this.playSample('riser', { gain: 0.72, rate: 1.0, pitchVar: 0.04 })) {
            return
        }
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(160, now)
        osc.frequency.exponentialRampToValueAtTime(1400, now + 0.62)
        gain.gain.setValueAtTime(0.005, now)
        gain.gain.linearRampToValueAtTime(0.12, now + 0.56)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.64)
        osc.connect(gain)
        gain.connect(out)
        osc.start(now)
        osc.stop(now + 0.66)
    }

    /* ── STAGE 2 RARITY LOCK-IN (crisp stamp + subtle rarity glint, distinct from full pop burst) ── */
    public playRarityLock(rarity: RewardRarity): void {
        const heavy = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic'
        const a = this.playSample('stamp', { gain: heavy ? 0.62 : 0.45, rate: heavy ? 0.94 : 1.06, pitchVar: 0.05 })
        const b = heavy
            ? this.playSample('chime_hi', { gain: rarity === 'mythic' ? 0.42 : 0.3, rate: rarity === 'mythic' ? 1.08 : 0.98, pitchVar: 0.04 })
            : false
        if (a || b) return
        this.playChargeTick(heavy ? 0.9 : 0.65)
    }

    /* ── LAYERED RARITY BURST (micro-staggered so each studio layer breathes cleanly) ── */
    public playVaultBurst(rarity: RewardRarity): void {
        const scheduleLayer = (delayMs: number, name: SfxName, opts: PlaySampleOptions) => {
            if (delayMs <= 0) {
                return this.playSample(name, opts)
            }
            if (!this.buffers.has(name)) return false
            window.setTimeout(() => {
                if (!this.muted) {
                    this.playSample(name, opts)
                }
            }, delayMs)
            return true
        }

        let playedSample = false
        if (rarity === 'common') {
            const a = scheduleLayer(0, 'pop', { gain: 0.72, pitchVar: 0.06 })
            const b = scheduleLayer(55, 'coin', { gain: 0.35, rate: 1.0, pitchVar: 0.05 })
            playedSample = a || b
        } else if (rarity === 'uncommon' || rarity === 'rare') {
            const a = scheduleLayer(0, 'pop', { gain: 0.7, pitchVar: 0.06 })
            const b = scheduleLayer(45, 'chime_hi', { gain: rarity === 'rare' ? 0.68 : 0.52, pitchVar: 0.05 })
            playedSample = a || b
        } else if (rarity === 'epic') {
            const a = scheduleLayer(0, 'impact_low', { gain: 0.8, pitchVar: 0.05 })
            const b = scheduleLayer(25, 'whoosh', { gain: 0.52, pitchVar: 0.06 })
            const c = scheduleLayer(60, 'chime_hi', { gain: 0.66, pitchVar: 0.05 })
            const d = scheduleLayer(90, 'pad_swell', { gain: 0.56, pitchVar: 0.04 })
            playedSample = a || b || c || d
        } else if (rarity === 'legendary') {
            const a = scheduleLayer(0, 'impact_low', { gain: 0.88, pitchVar: 0.05 })
            const b = scheduleLayer(25, 'whoosh', { gain: 0.55, pitchVar: 0.06 })
            const c = scheduleLayer(55, 'shimmer', { gain: 0.72, pitchVar: 0.05 })
            const d = scheduleLayer(95, 'choir_pad', { gain: 0.58, pitchVar: 0.03 })
            const e = scheduleLayer(135, 'coins_shower', { gain: 0.68, pitchVar: 0.05 })
            playedSample = a || b || c || d || e
        } else {
            // mythic: boom_sub + impact_low + shimmer + choir_pad + coins_cascade (riser peaks right before pop)
            const a = scheduleLayer(0, 'boom_sub', { gain: 0.96, pitchVar: 0.04 })
            const b = scheduleLayer(15, 'impact_low', { gain: 0.82, pitchVar: 0.05 })
            const c = scheduleLayer(55, 'shimmer', { gain: 0.8, pitchVar: 0.05 })
            const d = scheduleLayer(90, 'choir_pad', { gain: 0.72, pitchVar: 0.03 })
            const e = scheduleLayer(145, 'coins_cascade', { gain: 0.76, pitchVar: 0.05 })
            playedSample = a || b || c || d || e
        }

        if (playedSample) return

        // Existing synth fallback (vault-burst-common / vault-burst-legendary)
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
        const now = ctx.currentTime
        const heavy = rarity === 'legendary' || rarity === 'mythic' || rarity === 'epic'

        const sub = ctx.createOscillator()
        const subGain = ctx.createGain()
        sub.type = 'sine'
        sub.frequency.setValueAtTime(heavy ? 180 : 140, now)
        sub.frequency.exponentialRampToValueAtTime(38, now + (heavy ? 0.55 : 0.28))

        subGain.gain.setValueAtTime(heavy ? 0.28 : 0.16, now)
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.6 : 0.3))

        sub.connect(subGain)
        subGain.connect(out)
        sub.start(now)
        sub.stop(now + 0.62)

        const shim = ctx.createOscillator()
        const shimGain = ctx.createGain()
        shim.type = 'triangle'
        shim.frequency.setValueAtTime(520, now)
        shim.frequency.exponentialRampToValueAtTime(heavy ? 2100 : 1200, now + 0.35)
        shimGain.gain.setValueAtTime(0.07, now)
        shimGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38)
        shim.connect(shimGain)
        shimGain.connect(out)
        shim.start(now)
        shim.stop(now + 0.4)
    }

    /* ── WIN FANFARE x6 (preserved synth arpeggios routed via master compressor) ── */
    public playWinFanfare(rarity: RewardRarity): void {
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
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
        const hasStudioSamples = this.buffers.has('chime_hi') || this.buffers.has('shimmer')

        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = hasStudioSamples ? 2800 : 6000
        filter.connect(out)

        const peakGain = hasStudioSamples
            ? rarity === 'mythic'
                ? 0.065
                : 0.042
            : rarity === 'mythic'
                ? 0.14
                : 0.1

        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            const t = now + i * step
            osc.type = rarity === 'mythic' || rarity === 'legendary' ? 'triangle' : 'sine'
            osc.frequency.setValueAtTime(freq, t)
            gain.gain.setValueAtTime(0.001, t)
            gain.gain.linearRampToValueAtTime(peakGain, t + 0.025)
            gain.gain.exponentialRampToValueAtTime(0.0001, t + (rarity === 'mythic' ? 0.95 : 0.52))
            osc.connect(gain)
            gain.connect(filter)
            osc.start(t)
            osc.stop(t + 1.0)
        })

        if (rarity === 'mythic') {
            this.vibrate([40, 30, 60, 30, 100])
        } else if (rarity === 'legendary' || rarity === 'epic') {
            this.vibrate([30, 20, 45])
        }
    }

    /* ── COUNT-UP TICKS (throttled to 1 per 45ms, rising pitch) ── */
    public playCountTick(progress: number): void {
        const nowMs = performance.now()
        if (nowMs - this.lastCountTickMs < 45) return
        this.lastCountTickMs = nowMs

        const p = Math.min(1, Math.max(0, progress))
        const rate = 0.88 + p * 0.48
        if (this.playSample('count_tick', { gain: 0.38, rate, pitchVar: 0.05 })) {
            return
        }
        this.playTick(0.4 + p * 0.5)
    }

    public playCountDone(): void {
        if (this.playSample('count_done', { gain: 0.55, rate: 1.0, pitchVar: 0.05 })) {
            return
        }
        this.playChargeTick(0.95)
    }

    /* ── TICKET SETTLE / STAMP / COIN / ERROR / UI CLICK ── */
    public playLand(): void {
        if (this.playSample('land', { gain: 0.62, rate: 1.0, pitchVar: 0.06 })) {
            return
        }
        this.playTick(0.25)
    }

    public playStamp(): void {
        if (this.playSample('stamp', { gain: 0.72, rate: 1.0, pitchVar: 0.06 })) {
            return
        }
        this.playVaultBurst('common')
    }

    public playCoin(): void {
        if (this.playSample('coin', { gain: 0.65, rate: 1.0, pitchVar: 0.07 })) {
            return
        }
        this.playChargeTick(0.88)
    }

    public playError(): void {
        if (this.playSample('error', { gain: 0.58, rate: 1.0, pitchVar: 0.05 })) {
            return
        }
        this.playNearMiss()
    }

    public playUiClick(): void {
        if (this.playSample('ui_click', { gain: 0.42, rate: 1.0, pitchVar: 0.08 })) {
            return
        }
        this.playTick(0.75)
    }

    /* ── TEAR TICKET RIP LOOP (rate tied to drag speed) ── */
    public startRipLoop(): void {
        if (this.ripLoop) return
        const ctx = this.ensureContext()
        const out = this.getOutputNode()
        if (!ctx || !out) return
        this.ensureDefaultPreload()

        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.setValueAtTime(1600, ctx.currentTime)
        filter.Q.value = 0.8

        const gain = ctx.createGain()
        gain.gain.setValueAtTime(0.001, ctx.currentTime)
        gain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.04)

        filter.connect(gain)
        gain.connect(out)

        const buf = this.buffers.get('rip')
        if (buf) {
            const src = ctx.createBufferSource()
            src.buffer = buf
            src.loop = true
            src.playbackRate.setValueAtTime(0.9, ctx.currentTime)
            src.connect(filter)
            src.start(ctx.currentTime)
            this.ripLoop = { source: src, gain, filter, isSample: true }
        } else {
            const osc = ctx.createOscillator()
            osc.type = 'sawtooth'
            osc.frequency.setValueAtTime(180, ctx.currentTime)
            osc.connect(filter)
            osc.start(ctx.currentTime)
            this.ripLoop = { source: osc, gain, filter, isSample: false }
        }
    }

    public updateRipSpeed(speedNorm: number): void {
        if (!this.ripLoop || !this.ctx) return
        const s = Math.min(1, Math.max(0, speedNorm))
        const now = this.ctx.currentTime
        const rate = 0.75 + s * 1.15
        this.ripLoop.gain.gain.setTargetAtTime(0.08 + s * 0.42, now, 0.02)
        if (this.ripLoop.isSample) {
            ;(this.ripLoop.source as AudioBufferSourceNode).playbackRate.setTargetAtTime(rate, now, 0.02)
        } else {
            ;(this.ripLoop.source as OscillatorNode).frequency.setTargetAtTime(140 + s * 220, now, 0.02)
        }
    }

    public stopRipLoop(): void {
        if (!this.ripLoop) return
        const loop = this.ripLoop
        this.ripLoop = null
        try {
            if (this.ctx) {
                const now = this.ctx.currentTime
                loop.gain.gain.cancelScheduledValues(now)
                loop.gain.gain.setTargetAtTime(0.0001, now, 0.025)
                window.setTimeout(() => {
                    try {
                        loop.source.stop()
                        loop.source.disconnect()
                        loop.filter.disconnect()
                        loop.gain.disconnect()
                    } catch {}
                }, 100)
            } else {
                loop.source.stop()
            }
        } catch {}
    }
}

export const soundEngine = new RewardSoundEngine()
