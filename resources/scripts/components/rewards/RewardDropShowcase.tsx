import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import {
    CheckCircleIcon,
    CheckIcon,
    ChevronUpDownIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    FireIcon,
    ServerIcon,
    ShieldCheckIcon,
    SparklesIcon,
    TrophyIcon,
} from '@heroicons/react/24/outline'
import { Zap } from 'lucide-react'
import { SpinPass, type SpinPassField } from '@/components/ui/spin-pass'
import {
    AdmitOneTicket,
    TICKET_GEOMETRY,
    TICKET_LAYOUT,
    TICKET_TEXTURE,
    TICKET_GRADIENT,
    type TicketGradient,
    type TicketLayout,
    type TicketTexture,
} from '@/components/ui/admit-one-ticket'
import { BurnConfirm } from '@/components/ui/burn-confirm'
import { TearableShaderTicket, type TearableShaderTicketTheme } from './TearableShaderTicket'
import { OwnedServer, PrizeDeliveryInfo, RARITY_META, RewardRarity } from './types'
import { soundEngine } from './soundEngine'

export const VERTEX_LOGO_PATH =
    'm9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0'
export const VERTEX_LOGO_VIEWBOX = '0 0 245.25 214.5'

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1]
const EASE_OUT_UI: [number, number, number, number] = [0.23, 1, 0.32, 1]

export function formatRarityHeadline(rarity: RewardRarity): string {
    if (rarity === 'mythic') return 'MYTHIC JACKPOT'
    return `${RARITY_META[rarity].label.toUpperCase()} DROP`
}

export interface RewardDropShowcaseProps {
    rarity: RewardRarity
    prizeLabel: string
    prizeType: string
    finalBolts: number
    baseBolts?: number
    bonusBolts?: number
    multiplierApplied?: number
    sourceTag?: string
    serial?: string
    notice?: string | null
    badgeAwarded?: { badge_key?: string; label: string; rarity: RewardRarity } | null
    delivery?: PrizeDeliveryInfo
    isPreview?: boolean
    servers?: OwnedServer[]
    fromGiftBox?: boolean
    onClose: (didBurnRecharge?: boolean) => void
    onBurnRecharge?: (inventoryId: number | null, isPreview: boolean) => Promise<void> | void
    onActivateFreeVps?: (inventoryId: number | null, isPreview: boolean) => void
    onRedeemVpsDays?: (inventoryId: number | null, serverId: number, isPreview: boolean) => Promise<void> | void
}

const SPIN_PASS_THEMES: Record<
    RewardRarity,
    {
        cardColor: string
        groundColor: string
        inkColor: string
        badgeTextColor: string
        lineColor: string
        colors: string[]
    }
> = {
    common: {
        cardColor: '#f8fafc',
        groundColor: '#cbd5e1',
        inkColor: '#0f172a',
        badgeTextColor: '#ffffff',
        lineColor: '#94a3b8',
        colors: ['#94a3b8', '#cbd5e1', '#e2e8f0', '#93c5fd', '#cbd5e1'],
    },
    uncommon: {
        cardColor: '#ecfdf5',
        groundColor: '#a7f3d0',
        inkColor: '#064e3b',
        badgeTextColor: '#ecfdf5',
        lineColor: '#34d399',
        colors: ['#10b981', '#34d399', '#6ee7b7', '#2dd4bf', '#a7f3d0'],
    },
    rare: {
        cardColor: '#f0f9ff',
        groundColor: '#bae6fd',
        inkColor: '#0c4a6e',
        badgeTextColor: '#ffffff',
        lineColor: '#38bdf8',
        colors: ['#06b6d4', '#38bdf8', '#818cf8', '#67e8f9', '#3b82f6'],
    },
    epic: {
        cardColor: '#faf5ff',
        groundColor: '#ddd6fe',
        inkColor: '#2e1065',
        badgeTextColor: '#ffffff',
        lineColor: '#a855f7',
        colors: ['#a855f7', '#d946ef', '#818cf8', '#f472b6', '#c084fc'],
    },
    legendary: {
        cardColor: '#fffbeb',
        groundColor: '#fde68a',
        inkColor: '#451a03',
        badgeTextColor: '#fffbeb',
        lineColor: '#f59e0b',
        colors: ['#f59e0b', '#fbbf24', '#fef08a', '#fb923c', '#facc15'],
    },
    mythic: {
        cardColor: '#fff7ed',
        groundColor: '#fed7aa',
        inkColor: '#450a19',
        badgeTextColor: '#fffbeb',
        lineColor: '#f43f5e',
        colors: ['#f43f5e', '#fbbf24', '#ec4899', '#fde047', '#fb923c'],
    },
}

const BURN_THEMES: Record<
    RewardRarity,
    {
        border: string
        afterBorder: string
        halo: string
        hairline: string
        afterHairline: string
        iconBg: string
        iconBorder: string
        iconColor: string
        glow: string
        colors: [string, string, string, string]
        afterIconBg: string
        afterIconBorder: string
        afterIconColor: string
        afterCtaBg: string
    }
> = {
    common: {
        border: 'rgba(148, 163, 184, 0.42)',
        afterBorder: 'rgba(148, 163, 184, 0.55)',
        halo: 'radial-gradient(ellipse at 50% 62%, rgba(148,163,184,0.28) 0%, rgba(56,189,248,0.12) 45%, transparent 74%)',
        hairline: 'linear-gradient(90deg, transparent, rgba(226,232,240,0.8), transparent)',
        afterHairline: 'linear-gradient(90deg, transparent, rgba(226,232,240,0.9), transparent)',
        iconBg: 'rgba(148, 163, 184, 0.16)',
        iconBorder: 'rgba(203, 213, 225, 0.4)',
        iconColor: '#E2E8F0',
        glow: '#94a3b8',
        colors: ['#1e293b', '#475569', '#94a3b8', '#f8fafc'],
        afterIconBg: 'rgba(148, 163, 184, 0.2)',
        afterIconBorder: 'rgba(226, 232, 240, 0.48)',
        afterIconColor: '#F1F5F9',
        afterCtaBg: 'linear-gradient(135deg, #FFFFFF, #CBD5E1)',
    },
    uncommon: {
        border: 'rgba(16, 185, 129, 0.44)',
        afterBorder: 'rgba(52, 211, 153, 0.55)',
        halo: 'radial-gradient(ellipse at 50% 62%, rgba(16,185,129,0.3) 0%, rgba(45,212,191,0.14) 45%, transparent 74%)',
        hairline: 'linear-gradient(90deg, transparent, rgba(110,231,183,0.85), transparent)',
        afterHairline: 'linear-gradient(90deg, transparent, rgba(110,231,183,0.92), transparent)',
        iconBg: 'rgba(16, 185, 129, 0.16)',
        iconBorder: 'rgba(52, 211, 153, 0.42)',
        iconColor: '#6EE7B7',
        glow: '#10b981',
        colors: ['#064e3b', '#059669', '#34d399', '#ecfdf5'],
        afterIconBg: 'rgba(16, 185, 129, 0.22)',
        afterIconBorder: 'rgba(52, 211, 153, 0.5)',
        afterIconColor: '#6EE7B7',
        afterCtaBg: 'linear-gradient(135deg, #D1FAE5, #34D399)',
    },
    rare: {
        border: 'rgba(34, 211, 238, 0.45)',
        afterBorder: 'rgba(56, 189, 248, 0.58)',
        halo: 'radial-gradient(ellipse at 50% 62%, rgba(34,211,238,0.32) 0%, rgba(56,189,248,0.15) 45%, transparent 74%)',
        hairline: 'linear-gradient(90deg, transparent, rgba(103,232,249,0.9), rgba(224,242,254,0.75), transparent)',
        afterHairline: 'linear-gradient(90deg, transparent, rgba(103,232,249,0.95), transparent)',
        iconBg: 'rgba(34, 211, 238, 0.16)',
        iconBorder: 'rgba(56, 189, 248, 0.45)',
        iconColor: '#67E8F9',
        glow: '#22d3ee',
        colors: ['#0c4a6e', '#0284c7', '#38bdf8', '#f0f9ff'],
        afterIconBg: 'rgba(34, 211, 238, 0.2)',
        afterIconBorder: 'rgba(103, 232, 249, 0.5)',
        afterIconColor: '#67E8F9',
        afterCtaBg: 'linear-gradient(135deg, #E0F2FE, #22D3EE)',
    },
    epic: {
        border: 'rgba(168, 85, 247, 0.46)',
        afterBorder: 'rgba(192, 132, 252, 0.58)',
        halo: 'radial-gradient(ellipse at 50% 62%, rgba(168,85,247,0.34) 0%, rgba(217,70,239,0.16) 45%, transparent 74%)',
        hairline: 'linear-gradient(90deg, transparent, rgba(216,180,254,0.9), transparent)',
        afterHairline: 'linear-gradient(90deg, transparent, rgba(216,180,254,0.95), transparent)',
        iconBg: 'rgba(168, 85, 247, 0.16)',
        iconBorder: 'rgba(192, 132, 252, 0.45)',
        iconColor: '#D8B4FE',
        glow: '#a855f7',
        colors: ['#3b0764', '#9333ea', '#c084fc', '#faf5ff'],
        afterIconBg: 'rgba(168, 85, 247, 0.22)',
        afterIconBorder: 'rgba(216, 180, 254, 0.52)',
        afterIconColor: '#E9D5FF',
        afterCtaBg: 'linear-gradient(135deg, #F3E8FF, #C084FC)',
    },
    legendary: {
        border: 'rgba(251, 191, 36, 0.48)',
        afterBorder: 'rgba(253, 224, 71, 0.6)',
        halo: 'radial-gradient(ellipse at 50% 62%, rgba(245,158,11,0.36) 0%, rgba(251,191,36,0.16) 45%, transparent 74%)',
        hairline: 'linear-gradient(90deg, transparent, rgba(253,224,71,0.92), transparent)',
        afterHairline: 'linear-gradient(90deg, transparent, rgba(254,240,138,0.95), transparent)',
        iconBg: 'rgba(245, 158, 11, 0.18)',
        iconBorder: 'rgba(251, 191, 36, 0.48)',
        iconColor: '#FDE68A',
        glow: '#f59e0b',
        colors: ['#451a03', '#d97706', '#fbbf24', '#fffbeb'],
        afterIconBg: 'rgba(245, 158, 11, 0.22)',
        afterIconBorder: 'rgba(253, 224, 71, 0.52)',
        afterIconColor: '#FEF08A',
        afterCtaBg: 'linear-gradient(135deg, #FEF9C3, #F59E0B)',
    },
    mythic: {
        border: 'rgba(244, 63, 94, 0.48)',
        afterBorder: 'rgba(251, 191, 36, 0.6)',
        halo: 'radial-gradient(ellipse at 50% 62%, rgba(244,63,94,0.36) 0%, rgba(245,158,11,0.18) 45%, transparent 74%)',
        hairline: 'linear-gradient(90deg, transparent, rgba(251,113,133,0.9), rgba(251,191,36,0.75), transparent)',
        afterHairline: 'linear-gradient(90deg, transparent, rgba(254,240,138,0.92), transparent)',
        iconBg: 'rgba(244, 63, 94, 0.18)',
        iconBorder: 'rgba(251, 113, 133, 0.45)',
        iconColor: '#FDA4AF',
        glow: '#f43f5e',
        colors: ['#4c0519', '#be123c', '#f59e0b', '#fef3c7'],
        afterIconBg: 'rgba(245, 158, 11, 0.22)',
        afterIconBorder: 'rgba(251, 191, 36, 0.52)',
        afterIconColor: '#FEF08A',
        afterCtaBg: 'linear-gradient(135deg, #FEF08A, #F59E0B, #FB7185)',
    },
}

function getVoucherTicketTheme(
    rarity: RewardRarity,
    discountPercent: number
): { texture: TicketTexture; gradient: TicketGradient; layout: TicketLayout } {
    if (rarity === 'mythic' || discountPercent >= 30) {
        return {
            texture: {
                ...TICKET_TEXTURE,
                colorBack: '#e11d48',
                colorFront: '#fffbeb',
                colorHighlight: '#fda4af',
                shape: 'warp',
                type: 'random',
                size: 0.46,
                scale: 1.35,
                speed: 0.42,
            },
            gradient: {
                ...TICKET_GRADIENT,
                midStop: 0.44,
                colorLight: '#ffffff',
                colorMid: '#fecdd3',
                colorDark: '#e11d48',
            },
            layout: {
                ...TICKET_LAYOUT,
                inkColor: '#24030c',
                stubOpacity: 0.94,
                watermarkColor: '#fffbeb',
                watermarkOpacity: 0,
            },
        }
    }

    if (rarity === 'legendary' || discountPercent >= 25) {
        return {
            texture: {
                ...TICKET_TEXTURE,
                colorBack: '#d97706',
                colorFront: '#fffbeb',
                colorHighlight: '#fde68a',
                shape: 'warp',
                type: 'random',
                size: 0.46,
                scale: 1.32,
                speed: 0.38,
            },
            gradient: {
                ...TICKET_GRADIENT,
                midStop: 0.44,
                colorLight: '#ffffff',
                colorMid: '#fef08a',
                colorDark: '#d97706',
            },
            layout: {
                ...TICKET_LAYOUT,
                inkColor: '#260d02',
                stubOpacity: 0.94,
                watermarkColor: '#fffbeb',
                watermarkOpacity: 0,
            },
        }
    }

    if (rarity === 'epic' || discountPercent >= 20) {
        return {
            texture: {
                ...TICKET_TEXTURE,
                colorBack: '#7e22ce',
                colorFront: '#faf5ff',
                colorHighlight: '#e9d5ff',
                shape: 'warp',
                type: 'random',
                size: 0.46,
                scale: 1.38,
                speed: 0.36,
            },
            gradient: {
                ...TICKET_GRADIENT,
                midStop: 0.44,
                colorLight: '#ffffff',
                colorMid: '#f3e8ff',
                colorDark: '#9333ea',
            },
            layout: {
                ...TICKET_LAYOUT,
                inkColor: '#190333',
                stubOpacity: 0.94,
                watermarkColor: '#fdf4ff',
                watermarkOpacity: 0,
            },
        }
    }

    return {
        texture: {
            ...TICKET_TEXTURE,
            colorBack: '#0284c7',
            colorFront: '#f0f9ff',
            colorHighlight: '#bae6fd',
            shape: 'wave',
            type: 'random',
            size: 0.46,
            scale: 1.28,
            speed: 0.34,
        },
        gradient: {
            ...TICKET_GRADIENT,
            midStop: 0.44,
            colorLight: '#ffffff',
            colorMid: '#e0f2fe',
            colorDark: '#0284c7',
        },
        layout: {
            ...TICKET_LAYOUT,
            inkColor: '#031829',
            stubOpacity: 0.94,
            watermarkColor: '#f0f9ff',
            watermarkOpacity: 0,
        },
    }
}

function getTearablePassTheme(kind: 'nano' | 'days', rarity: RewardRarity): TearableShaderTicketTheme {
    if (kind === 'nano' || rarity === 'legendary' || rarity === 'mythic') {
        return {
            colorBack: '#d97706',
            colorFront: '#fef3c7',
            inkColor: '#2a0f02',
            secondaryInkColor: '#5c2608',
            watermarkColor: '#fffbeb',
            fibreColor: '#fef3c7',
            borderColor: 'rgba(253, 230, 138, 0.72)',
            shape: 'warp',
            type: 'random',
            size: 0.6,
            scale: 1.4,
            speed: 0.42,
        }
    }

    if (rarity === 'epic') {
        return {
            colorBack: '#9333ea',
            colorFront: '#f3e8ff',
            inkColor: '#1d0538',
            secondaryInkColor: '#4a1278',
            watermarkColor: '#faf5ff',
            fibreColor: '#f3e8ff',
            borderColor: 'rgba(233, 213, 255, 0.68)',
            shape: 'warp',
            type: 'random',
            size: 0.6,
            scale: 1.45,
            speed: 0.38,
        }
    }

    return {
        colorBack: '#0284c7',
        colorFront: '#e0f2fe',
        inkColor: '#051e30',
        secondaryInkColor: '#0b3e63',
        watermarkColor: '#f0f9ff',
        fibreColor: '#e0f2fe',
        borderColor: 'rgba(186, 230, 253, 0.68)',
        shape: 'wave',
        type: 'random',
        size: 0.58,
        scale: 1.35,
        speed: 0.36,
    }
}

function parseDiscountPercent(prizeLabel: string, delivery?: PrizeDeliveryInfo): number {
    if (delivery?.discount_percent) return delivery.discount_percent
    const match = prizeLabel.match(/(\d+)\s*%/)
    return match ? parseInt(match[1], 10) : 15
}

function parseVpsDays(prizeLabel: string, delivery?: PrizeDeliveryInfo): number {
    if (delivery?.days) return delivery.days
    const match = prizeLabel.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i)
    return match ? parseInt(match[1], 10) : 3
}

function compactSerial(serial: string): string {
    const clean = serial.replace(/[^A-Z0-9#]/gi, '').toUpperCase()
    if (clean.length <= 6) return clean
    return `#${clean.slice(-4)}`
}

function formatShortExpiry(iso: string | null | undefined): string | null {
    if (!iso) return null
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return null
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/* ── One-Shot Diagonal Specular Sweep for Ticket / Artifact Landing ── */
const SpecularArrivalSweep: React.FC<{
    reduced: boolean
    radiusPx: number
    delay?: number
    peakOpacity?: number
}> = ({ reduced, radiusPx, delay = 0.18, peakOpacity = 0.56 }) => {
    if (reduced) return null
    return (
        <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 overflow-hidden z-20'
            style={{ borderRadius: radiusPx }}
        >
            <motion.div
                initial={{ x: '-130%', opacity: 0 }}
                animate={{ x: ['-130%', '195%'], opacity: [0, peakOpacity, 0] }}
                transition={{
                    duration: 0.78,
                    delay,
                    ease: EASE_OUT_EXPO,
                }}
                className='absolute inset-y-[-20%] w-[44%] -skew-x-[22deg]'
                style={{
                    background:
                        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.52) 48%, rgba(255,255,255,0.12) 72%, transparent 100%)',
                }}
            />
        </div>
    )
}

/* ── Custom Obsidian Headless Server Dropdown (Zero OS-Native Blue <select>) ── */
const ObsidianServerDropdown: React.FC<{
    servers: OwnedServer[]
    selectedId: number
    onChange: (id: number) => void
    isPreview: boolean
}> = ({ servers, selectedId, onChange, isPreview }) => {
    const reduced = Boolean(useReducedMotion())
    const [open, setOpen] = useState(false)
    const [focusIdx, setFocusIdx] = useState(0)
    const containerRef = useRef<HTMLDivElement>(null)
    const selected = servers.find((s) => s.id === selectedId) || servers[0]

    useEffect(() => {
        if (!open) return
        const idx = Math.max(
            0,
            servers.findIndex((s) => s.id === selected?.id)
        )
        setFocusIdx(idx)
    }, [open, servers, selected?.id])

    useEffect(() => {
        if (!open) return
        const onDocDown = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false)
                return
            }
            if (servers.length === 0) return
            if (e.key === 'ArrowDown') {
                e.preventDefault()
                setFocusIdx((prev) => (prev + 1) % servers.length)
            } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setFocusIdx((prev) => (prev - 1 + servers.length) % servers.length)
            } else if (e.key === 'Enter') {
                e.preventDefault()
                const target = servers[focusIdx]
                if (target) {
                    onChange(target.id)
                    setOpen(false)
                }
            }
        }
        document.addEventListener('mousedown', onDocDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDocDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [open, servers, focusIdx, onChange])

    if (servers.length === 0) {
        return (
            <div className='inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0c111e]/85 px-4 py-2 text-xs font-semibold text-slate-200'>
                <ServerIcon className='w-3.5 h-3.5 text-cyan-300 shrink-0' />
                <span>{isPreview ? 'Preview Target: vps-demo-01' : 'No active VPS — saved in Loot Bag'}</span>
            </div>
        )
    }

    return (
        <div ref={containerRef} className='relative'>
            <button
                type='button'
                onClick={() => setOpen((o) => !o)}
                aria-haspopup='listbox'
                aria-expanded={open}
                className='inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0c111e]/95 hover:bg-[#131a2d] hover:border-white/25 px-4 py-2.5 text-xs font-bold text-white shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60'
            >
                <span className='w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]' />
                <ServerIcon className='w-3.5 h-3.5 text-cyan-300 shrink-0' />
                <span className='max-w-[180px] truncate'>{selected?.name}</span>
                <ChevronUpDownIcon
                    className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${open ? 'rotate-180 text-white' : ''}`}
                />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        role='listbox'
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
                        transition={{ duration: 0.16, ease: EASE_OUT_UI }}
                        style={{ transformOrigin: 'bottom left' }}
                        className='absolute left-0 bottom-full mb-2 z-50 min-w-[252px] max-h-[224px] overflow-y-auto rounded-2xl border border-white/20 bg-[#0b0f1b] p-1.5 shadow-[0_26px_64px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,255,255,0.1)]'
                    >
                        <div className='px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-200'>
                            Select Target Server
                        </div>
                        {servers.map((srv, idx) => {
                            const active = srv.id === selected?.id
                            const focused = idx === focusIdx
                            const exp = formatShortExpiry(srv.expires_at)
                            return (
                                <button
                                    key={srv.id}
                                    type='button'
                                    role='option'
                                    aria-selected={active}
                                    onMouseEnter={() => setFocusIdx(idx)}
                                    onClick={() => {
                                        onChange(srv.id)
                                        setOpen(false)
                                    }}
                                    className={`w-full border-0 flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors duration-100 cursor-pointer ${
                                        active
                                            ? 'bg-white/14 text-white'
                                            : focused
                                              ? 'bg-white/10 text-white'
                                              : 'bg-transparent text-slate-100 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    <span className='flex items-center gap-2 min-w-0'>
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                active ? 'bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.8)]' : 'bg-slate-400'
                                            }`}
                                        />
                                        <span className='min-w-0'>
                                            <span className='block truncate'>{srv.name}</span>
                                            {exp && (
                                                <span className='block text-[10px] font-normal text-slate-300'>
                                                    Renews {exp}
                                                </span>
                                            )}
                                        </span>
                                    </span>
                                    {active && <CheckIcon className='w-3.5 h-3.5 text-cyan-300 shrink-0' />}
                                </button>
                            )
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

export const RewardDropShowcase: React.FC<RewardDropShowcaseProps> = ({
    rarity,
    prizeLabel,
    prizeType,
    finalBolts,
    bonusBolts = 0,
    multiplierApplied = 1,
    sourceTag = 'VERTEX DROP',
    serial = '#2027',
    notice,
    badgeAwarded,
    delivery,
    isPreview = false,
    servers = [],
    fromGiftBox = false,
    onClose,
    onBurnRecharge,
    onActivateFreeVps,
    onRedeemVpsDays,
}) => {
    const reduced = Boolean(useReducedMotion())
    const meta = RARITY_META[rarity]
    const isHigh = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic'
    const isMythic = rarity === 'mythic'

    const [displayBolts, setDisplayBolts] = useState(0)
    const [copiedCode, setCopiedCode] = useState(false)
    const [burnedDone, setBurnedDone] = useState(false)
    const [burningBusy, setBurningBusy] = useState(false)
    const [nanoTorn, setNanoTorn] = useState(false)
    const [daysRedeemed, setDaysRedeemed] = useState(false)
    const [selectedServerId, setSelectedServerId] = useState<number>(servers[0]?.id ?? 0)
    const stageHostRef = useRef<HTMLDivElement>(null)
    const nanoTimerRef = useRef<number | null>(null)
    const [stageWidth, setStageWidth] = useState(680)

    useEffect(() => {
        if (servers.length > 0 && !selectedServerId) {
            setSelectedServerId(servers[0].id)
        }
    }, [servers, selectedServerId])

    // Sync odometer roll-up at 120ms with crisp 440ms spinTiming so digits visibly roll as Beat 3 lands and lock before 560ms
    useEffect(() => {
        if (reduced) {
            setDisplayBolts(Math.round(finalBolts))
            return
        }
        const t = window.setTimeout(() => setDisplayBolts(Math.round(finalBolts)), 120)
        return () => window.clearTimeout(t)
    }, [finalBolts, reduced])

    useEffect(() => {
        return () => {
            if (nanoTimerRef.current !== null) {
                window.clearTimeout(nanoTimerRef.current)
            }
        }
    }, [])

    useEffect(() => {
        const el = stageHostRef.current
        if (!el) return
        const update = () => {
            setStageWidth(Math.max(310, Math.min(720, el.clientWidth)))
        }
        update()
        const ro = new ResizeObserver(update)
        ro.observe(el)
        return () => ro.disconnect()
    }, [prizeType])

    const spinTheme = SPIN_PASS_THEMES[rarity]
    const burnTheme = BURN_THEMES[rarity] || BURN_THEMES.rare
    const discountPct = parseDiscountPercent(prizeLabel, delivery)
    const vpsDays = parseVpsDays(prizeLabel, delivery)
    const voucherCode = delivery?.voucher_code || 'VTX-LOOTBAG'
    const voucherExpiresDays = delivery?.expires_days || (discountPct >= 25 ? 21 : 14)
    const shortSerial = compactSerial(serial)
    const selectedServerName =
        servers.find((s) => s.id === selectedServerId)?.name || (isPreview ? 'vps-demo-01' : 'your server')

    const voucherTheme = useMemo(() => getVoucherTicketTheme(rarity, discountPct), [rarity, discountPct])
    const nanoTearTheme = useMemo(() => getTearablePassTheme('nano', rarity), [rarity])
    const daysTearTheme = useMemo(() => getTearablePassTheme('days', rarity), [rarity])

    const isBoltsFamily =
        prizeType !== 'vps_voucher' &&
        prizeType !== 'wheel_recharge' &&
        prizeType !== 'vps_nano_pass' &&
        prizeType !== 'vps_days'

    const passFields: SpinPassField[] = useMemo(() => {
        if (prizeType === 'two_x_token') {
            return [
                { label: 'BOOST', value: '2× NEXT SPIN' },
                { label: 'LIMIT', value: 'UP TO 1,000 BOLTs' },
                { label: 'STATUS', value: 'LOOT BAG READY' },
            ]
        }
        if (prizeType === 'site_slot') {
            return [
                { label: 'UPGRADE', value: '+1 SITE SLOT' },
                { label: 'DURATION', value: 'PERMANENT' },
                { label: 'STATUS', value: 'ACTIVE NOW' },
            ]
        }
        const shortSource = sourceTag.replace(/\s*·\s*2027/i, '').trim()
        const shortTier = isMythic ? 'MYTHIC' : meta.label.toUpperCase()
        const isCapProtected = isMythic || Boolean(notice && /cap|limit/i.test(notice))
        return [
            {
                label: 'REWARD',
                value: finalBolts > 0 ? `+${Math.round(finalBolts).toLocaleString()} BOLTs` : prizeLabel.toUpperCase(),
            },
            {
                label: 'TIER',
                value: `${shortTier} · ${shortSource}`,
            },
            {
                label: 'STATUS',
                value: isCapProtected
                    ? 'CAP PROTECTED'
                    : multiplierApplied > 1
                      ? `${multiplierApplied}× BOOSTED`
                      : 'WALLET CREDITED',
            },
        ]
    }, [prizeType, finalBolts, prizeLabel, meta.label, isMythic, sourceTag, multiplierApplied, notice])

    const handleCopyVoucher = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(voucherCode).catch(() => {})
        }
        setCopiedCode(true)
        window.setTimeout(() => setCopiedCode(false), 1800)
    }

    const handleBurnAction = async () => {
        if (burningBusy) return
        setBurningBusy(true)
        try {
            soundEngine.playVaultBurst('epic')
            await onBurnRecharge?.(delivery?.inventory_id ?? null, isPreview)
            setBurnedDone(true)
        } finally {
            setBurningBusy(false)
        }
    }

    const handleTearFreeVps = () => {
        setNanoTorn(true)
        if (nanoTimerRef.current !== null) {
            window.clearTimeout(nanoTimerRef.current)
        }
        nanoTimerRef.current = window.setTimeout(() => {
            onActivateFreeVps?.(delivery?.inventory_id ?? null, isPreview)
        }, 640)
    }

    const handleTearVpsDays = async () => {
        if (!selectedServerId && !isPreview) return
        await onRedeemVpsDays?.(delivery?.inventory_id ?? null, selectedServerId, isPreview)
        setDaysRedeemed(true)
    }

    const ticketRenderWidth = Math.max(310, Math.min(700, stageWidth))
    const tearTicketRenderWidth = Math.max(310, Math.min(670, stageWidth))
    const ticketCornerRadius = Math.round(TICKET_GEOMETRY.cornerRadius * ticketRenderWidth)
    const tearCornerRadius = Math.round(TICKET_GEOMETRY.cornerRadius * tearTicketRenderWidth)

    // Choreographed Beat 3 timing for borderless controls & odometer payout
    const controlsInitial = reduced ? { opacity: 0 } : { opacity: 0, y: 14 }
    const controlsAnimate = { opacity: 1, y: 0 }
    const controlsTransition = {
        duration: reduced ? 0.16 : 0.36,
        delay: reduced ? 0 : 0.24,
        ease: EASE_OUT_UI,
    }

    // Quiet borderless meta strip rendered only when a notice or Day 11 badge exists
    const quietMetaFooter =
        notice || badgeAwarded ? (
            <motion.div
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: reduced ? 0 : 0.34, ease: EASE_OUT_UI }}
                className='mt-3.5 flex flex-col items-center gap-1.5 text-center max-w-md'
            >
                {notice && (
                    <p className='inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-200/90 leading-snug'>
                        <ShieldCheckIcon className='w-3.5 h-3.5 text-cyan-300 shrink-0' />
                        <span>{notice}</span>
                    </p>
                )}
                {badgeAwarded && (
                    <span className='inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200/95'>
                        <TrophyIcon className='w-3.5 h-3.5 text-amber-300 shrink-0' />
                        <span>Commemorative Badge Unlocked · {badgeAwarded.label}</span>
                    </span>
                )}
            </motion.div>
        ) : null

    return (
        <motion.div
            ref={stageHostRef}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EASE_OUT_UI }}
            className='relative w-full max-w-[720px] mx-auto flex flex-col items-center'
        >
            {/* ── BEAT 0: Dramatic Rarity Arrival Light Bloom + Horizon Flare ── */}
            <motion.div
                aria-hidden='true'
                initial={reduced ? { opacity: 0.42 } : { opacity: 0, scale: 0.72 }}
                animate={reduced ? { opacity: 0.42 } : { opacity: [0, isHigh ? 0.85 : 0.65, 0.44], scale: [0.72, 1.12, 1] }}
                transition={{ duration: 0.86, ease: EASE_OUT_EXPO }}
                className='pointer-events-none absolute -inset-16 rounded-full blur-3xl'
                style={{
                    background: `radial-gradient(circle, ${meta.glow} 0%, transparent 66%)`,
                }}
            />
            {!reduced && (
                <motion.div
                    aria-hidden='true'
                    initial={{ opacity: 0, scaleX: 0.2 }}
                    animate={{ opacity: [0, isHigh ? 0.8 : 0.55, 0], scaleX: [0.2, 1, 0.72] }}
                    transition={{ duration: 0.72, ease: EASE_OUT_EXPO }}
                    className='pointer-events-none absolute top-1/2 -translate-y-1/2 inset-x-4 h-[2px] blur-[1px]'
                    style={{
                        background: `linear-gradient(90deg, transparent 0%, ${meta.color} 50%, transparent 100%)`,
                    }}
                />
            )}

            {/* ── BEAT 2 (140ms): Clean Top Rarity Badge Glide-In ── */}
            <motion.div
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.96, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                transition={{
                    duration: reduced ? 0.16 : 0.38,
                    delay: reduced ? 0 : 0.14,
                    ease: EASE_OUT_UI,
                }}
                className='relative z-10 mb-3.5 flex items-center justify-center gap-2.5'
            >
                <span
                    aria-hidden='true'
                    className='hidden sm:block w-8 h-px'
                    style={{
                        background: `linear-gradient(90deg, transparent, ${meta.border})`,
                    }}
                />
                <div
                    className='inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border bg-[#080c16]/90 backdrop-blur-md'
                    style={{
                        color: meta.text,
                        borderColor: meta.border,
                        boxShadow: `0 10px 28px -6px rgba(0,0,0,0.75), 0 0 22px -4px ${meta.glow}`,
                    }}
                >
                    <SparklesIcon className='w-3.5 h-3.5 shrink-0' />
                    <span>{formatRarityHeadline(rarity)}</span>
                    <span className='opacity-35'>·</span>
                    <span className='text-[10px] font-mono tracking-wider text-slate-200'>{sourceTag}</span>
                    {isPreview && (
                        <>
                            <span className='opacity-35'>·</span>
                            <span className='text-[10px] font-bold text-amber-300'>PREVIEW</span>
                        </>
                    )}
                </div>
                <span
                    aria-hidden='true'
                    className='hidden sm:block w-8 h-px'
                    style={{
                        background: `linear-gradient(270deg, transparent, ${meta.border})`,
                    }}
                />
            </motion.div>

            {/* ── BEAT 1 (0ms): CENTER HERO 3D / WEBGL ARTIFACT ── */}
            <div className='relative z-10 w-full flex flex-col items-center'>
                {/* 1. VPS DISCOUNT VOUCHER → Enlarged High-Contrast WebGL2 AdmitOneTicket */}
                {prizeType === 'vps_voucher' && (
                    <div className='w-full flex flex-col items-center'>
                        <div style={{ perspective: '1400px' }} className='w-full flex justify-center'>
                            <motion.div
                                initial={
                                    reduced
                                        ? { opacity: 0 }
                                        : {
                                              opacity: 0,
                                              y: fromGiftBox ? 54 : 24,
                                              scale: 0.93,
                                              rotateX: 16,
                                              rotateZ: -2,
                                          }
                                }
                                animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0, rotateZ: 0 }}
                                transition={{ duration: reduced ? 0.16 : 0.56, ease: EASE_OUT_EXPO }}
                                className='relative drop-shadow-[0_30px_60px_rgba(0,0,0,0.78)]'
                            >
                                <AdmitOneTicket
                                    name={`-${discountPct}% OFF VPS`}
                                    presenter='VERTEX CLOUD PRESENTS'
                                    event='VPS DISCOUNT VOUCHER'
                                    venue={`CODE: ${voucherCode}`}
                                    dates={`VALID ${voucherExpiresDays} DAYS`}
                                    stubText='VOUCHER'
                                    watermark=''
                                    width={ticketRenderWidth}
                                    texture={voucherTheme.texture}
                                    gradient={voucherTheme.gradient}
                                    layout={voucherTheme.layout}
                                    tilt={{ maxTilt: 10, scale: 1.025, glare: 0.18 }}
                                />
                                <SpecularArrivalSweep
                                    reduced={reduced}
                                    radiusPx={ticketCornerRadius}
                                    delay={0.18}
                                    peakOpacity={0.44}
                                />
                            </motion.div>
                        </div>

                        <motion.div
                            initial={controlsInitial}
                            animate={controlsAnimate}
                            transition={controlsTransition}
                            className='mt-5 flex flex-wrap items-center justify-center gap-3'
                        >
                            <button
                                type='button'
                                onClick={handleCopyVoucher}
                                className='inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition-colors duration-150 cursor-pointer active:scale-[0.98]'
                            >
                                {copiedCode ? (
                                    <>
                                        <ClipboardDocumentCheckIcon className='w-4 h-4 text-emerald-300 shrink-0' />
                                        <span>Copied {voucherCode}</span>
                                    </>
                                ) : (
                                    <>
                                        <ClipboardDocumentIcon className='w-4 h-4 text-cyan-300 shrink-0' />
                                        <span>Copy</span>
                                        <span className='font-mono text-cyan-200'>{voucherCode}</span>
                                    </>
                                )}
                            </button>
                            <button
                                type='button'
                                onClick={() => onClose(false)}
                                className='border-0 rounded-full px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_30px_rgba(0,0,0,0.55)] transition-transform duration-150 cursor-pointer hover:brightness-105 active:scale-[0.98]'
                                style={{
                                    background: `linear-gradient(135deg, #FFFFFF, ${meta.color})`,
                                }}
                            >
                                {isPreview ? 'Close Preview' : 'Save & Continue'}
                            </button>
                        </motion.div>

                        {quietMetaFooter}
                    </div>
                )}

                {/* 2. WHEEL RECHARGE → Rarity-Harmonized Obsidian Ignition Frame + BurnConfirm */}
                {prizeType === 'wheel_recharge' && (
                    <div className='w-full max-w-[474px] flex flex-col items-center'>
                        <div style={{ perspective: '1200px' }} className='relative w-full'>
                            {/* Ignition Halo harmonized with drop rarity */}
                            <motion.div
                                aria-hidden='true'
                                initial={reduced ? { opacity: 0.42 } : { opacity: 0, scale: 0.86 }}
                                animate={
                                    reduced
                                        ? { opacity: 0.42 }
                                        : { opacity: [0, 0.85, 0.44], scale: [0.86, 1.05, 1] }
                                }
                                transition={{ duration: 0.78, ease: EASE_OUT_EXPO }}
                                className='pointer-events-none absolute -inset-4 rounded-[36px] blur-2xl'
                                style={{
                                    background: burnTheme.halo,
                                }}
                            />

                            <motion.div
                                initial={
                                    reduced
                                        ? { opacity: 0 }
                                        : {
                                              opacity: 0,
                                              y: fromGiftBox ? 46 : 22,
                                              scale: 0.94,
                                              rotateX: 10,
                                          }
                                }
                                animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
                                transition={{ duration: reduced ? 0.16 : 0.52, ease: EASE_OUT_EXPO }}
                                className='relative w-full rounded-3xl overflow-hidden border bg-[#0a0e1a]'
                                style={{
                                    borderColor: burnedDone ? burnTheme.afterBorder : burnTheme.border,
                                    boxShadow: `0 28px 66px -12px rgba(0,0,0,0.9), 0 0 44px -8px ${meta.glow}`,
                                }}
                            >
                                {/* Top specular hairline harmonized with drop rarity */}
                                <motion.div
                                    aria-hidden='true'
                                    initial={reduced ? { scaleX: 1 } : { scaleX: 0.15, opacity: 0 }}
                                    animate={{ scaleX: 1, opacity: 1 }}
                                    transition={{ duration: 0.54, delay: 0.08, ease: EASE_OUT_EXPO }}
                                    className='pointer-events-none absolute top-0 inset-x-6 h-px z-20'
                                    style={{
                                        background: burnedDone ? burnTheme.afterHairline : burnTheme.hairline,
                                    }}
                                />

                                <BurnConfirm
                                    label='Hold to Burn Cooldown'
                                    holdMs={1200}
                                    burnMs={2050}
                                    background='#0b101d'
                                    afterBackground='#070a13'
                                    glow={burnTheme.glow}
                                    colors={burnTheme.colors}
                                    onConfirm={handleBurnAction}
                                    style={{ width: '100%', minHeight: 320 }}
                                    after={
                                        <div className='flex flex-col items-center justify-center text-center px-7 py-7'>
                                            <div
                                                className='w-12 h-12 rounded-2xl border flex items-center justify-center mb-3'
                                                style={{
                                                    backgroundColor: burnTheme.afterIconBg,
                                                    borderColor: burnTheme.afterIconBorder,
                                                    color: burnTheme.afterIconColor,
                                                    boxShadow: `0 0 24px -4px ${meta.glow}`,
                                                }}
                                            >
                                                <FireIcon className='w-6 h-6' />
                                            </div>
                                            <div className='text-xl font-black text-white tracking-tight'>
                                                Cooldown Incinerated
                                            </div>
                                            <p className='text-xs text-slate-200 mt-1.5 max-w-xs leading-relaxed'>
                                                {isPreview
                                                    ? 'Preview complete — in live mode this immediately wipes your Daily Wheel timer.'
                                                    : 'Your Daily Wheel timer has been wiped clean. Spin again right now.'}
                                            </p>
                                            <button
                                                type='button'
                                                onClick={() => onClose(!isPreview)}
                                                className='border-0 mt-5 rounded-full px-8 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_12px_28px_rgba(0,0,0,0.6)] hover:brightness-105 active:scale-[0.98] transition-transform duration-150 cursor-pointer'
                                                style={{ background: burnTheme.afterCtaBg }}
                                            >
                                                {isPreview ? 'Close Preview' : 'Spin Again Now'}
                                            </button>
                                        </div>
                                    }
                                >
                                    <div className='flex flex-col items-center text-center px-5 pt-2'>
                                        <div
                                            className='w-12 h-12 rounded-2xl border flex items-center justify-center mb-3'
                                            style={{
                                                backgroundColor: burnTheme.iconBg,
                                                borderColor: burnTheme.iconBorder,
                                                color: burnTheme.iconColor,
                                                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.16), 0 0 22px -4px ${meta.glow}`,
                                            }}
                                        >
                                            <FireIcon className='w-6 h-6' />
                                        </div>
                                        <h3 className='text-2xl font-black text-white tracking-tight'>
                                            Wheel Recharge Token
                                        </h3>
                                        <p className='text-xs text-slate-200/90 mt-1.5 max-w-[310px] leading-relaxed'>
                                            Press and hold to burn your wheel cooldown right now, or save it in your
                                            Loot Bag.
                                        </p>
                                    </div>
                                </BurnConfirm>
                            </motion.div>
                        </div>

                        <AnimatePresence>
                            {!burnedDone && (
                                <motion.button
                                    type='button'
                                    initial={controlsInitial}
                                    animate={controlsAnimate}
                                    exit={{ opacity: 0, y: 6 }}
                                    transition={controlsTransition}
                                    onClick={() => onClose(false)}
                                    className='border-0 bg-transparent mt-4 text-xs font-semibold text-slate-300 hover:text-white transition-colors duration-150 cursor-pointer px-4 py-1.5 rounded-full hover:bg-white/[0.07]'
                                >
                                    Save to Loot Bag for later
                                </motion.button>
                            )}
                        </AnimatePresence>

                        {quietMetaFooter}
                    </div>
                )}

                {/* 3. FREE VPS NANO PASS → Full-Size WebGL2 TearableShaderTicket */}
                {prizeType === 'vps_nano_pass' && (
                    <div className='w-full flex flex-col items-center'>
                        <div style={{ perspective: '1400px' }} className='w-full flex justify-center'>
                            <motion.div
                                initial={
                                    reduced
                                        ? { opacity: 0 }
                                        : {
                                              opacity: 0,
                                              y: fromGiftBox ? 54 : 24,
                                              scale: 0.93,
                                              rotateX: 15,
                                              rotateZ: -1.5,
                                          }
                                }
                                animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0, rotateZ: 0 }}
                                transition={{ duration: reduced ? 0.16 : 0.56, ease: EASE_OUT_EXPO }}
                                className='relative w-full flex justify-center'
                            >
                                <div
                                    className='relative mx-auto'
                                    style={{ width: tearTicketRenderWidth, maxWidth: '100%' }}
                                >
                                    <TearableShaderTicket
                                        presenter='VERTEX CLOUD PRESENTS'
                                        event={nanoTorn ? 'DEPLOY PASS VALIDATED' : 'FREE 1-MONTH SERVER PASS'}
                                        title='FREE VPS NANO'
                                        footerLeft='13GB RAM · 3 vCPU · 100GB NVMe'
                                        footerRight={nanoTorn ? 'LAUNCHING' : '0 BOLTs'}
                                        stubLabel='TEAR TO DEPLOY'
                                        stubHint='DRAG STUB'
                                        watermark='NANO'
                                        width={tearTicketRenderWidth}
                                        theme={nanoTearTheme}
                                        torn={nanoTorn}
                                        validatedStamp={
                                            nanoTorn
                                                ? {
                                                      title: 'PASS VALIDATED',
                                                      subtitle: 'DEPLOY READY · 0 BOLTs',
                                                      accentColor: '#b45309',
                                                  }
                                                : null
                                        }
                                        onDetach={() => soundEngine.playVaultBurst('legendary')}
                                        onTear={handleTearFreeVps}
                                        ariaLabel='Tear off the right ticket stub to launch your Free VPS Nano'
                                    />
                                    <SpecularArrivalSweep
                                        reduced={reduced}
                                        radiusPx={tearCornerRadius}
                                        delay={0.2}
                                        peakOpacity={0.48}
                                    />
                                </div>
                            </motion.div>
                        </div>

                        <motion.div
                            initial={controlsInitial}
                            animate={controlsAnimate}
                            transition={controlsTransition}
                            className='mt-5 flex flex-wrap items-center justify-center gap-4'
                        >
                            {nanoTorn ? (
                                <span className='inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/15 px-4 py-2 text-xs font-bold text-amber-100'>
                                    <CheckCircleIcon className='w-4 h-4 text-amber-300 shrink-0' />
                                    <span>Pass validated — opening VPS Nano deployment...</span>
                                </span>
                            ) : (
                                <>
                                    <span className='text-xs font-medium text-amber-100/90'>
                                        Grab &amp; drag the right stub to launch{' '}
                                        <strong className='text-white'>VPS Nano (0 BOLTs)</strong>
                                    </span>
                                    <button
                                        type='button'
                                        onClick={() => onClose(false)}
                                        className='rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2 text-xs font-bold text-white transition-colors duration-150 cursor-pointer active:scale-[0.98]'
                                    >
                                        Keep in Loot Bag
                                    </button>
                                </>
                            )}
                        </motion.div>

                        {quietMetaFooter}
                    </div>
                )}

                {/* 4. +VPS FREE DAYS → Full-Size WebGL2 TearableShaderTicket (Stays Vivid + Embossed Stamp After Tear) */}
                {prizeType === 'vps_days' && (
                    <div className='w-full flex flex-col items-center'>
                        <div style={{ perspective: '1400px' }} className='w-full flex justify-center'>
                            <motion.div
                                initial={
                                    reduced
                                        ? { opacity: 0 }
                                        : {
                                              opacity: 0,
                                              y: fromGiftBox ? 54 : 24,
                                              scale: 0.93,
                                              rotateX: 15,
                                              rotateZ: -1.5,
                                          }
                                }
                                animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0, rotateZ: 0 }}
                                transition={{ duration: reduced ? 0.16 : 0.56, ease: EASE_OUT_EXPO }}
                                className='relative w-full flex justify-center'
                            >
                                <div
                                    className='relative mx-auto'
                                    style={{ width: tearTicketRenderWidth, maxWidth: '100%' }}
                                >
                                    <TearableShaderTicket
                                        presenter='VERTEX CLOUD PRESENTS'
                                        event={daysRedeemed ? 'EXTENSION VALIDATED' : 'SERVER EXPIRY EXTENSION'}
                                        title={`+${vpsDays} VPS DAYS`}
                                        footerLeft={
                                            daysRedeemed
                                                ? `APPLIED TO ${selectedServerName.toUpperCase()}`
                                                : 'EXTENDS EXPIRY & ACTIVITY'
                                        }
                                        footerRight={daysRedeemed ? 'REDEEMED' : shortSerial}
                                        stubLabel={!isPreview && servers.length === 0 ? 'LOOT BAG' : 'TEAR TO APPLY'}
                                        stubHint='DRAG STUB'
                                        watermark={`+${vpsDays} DAYS`}
                                        width={tearTicketRenderWidth}
                                        theme={daysTearTheme}
                                        torn={daysRedeemed}
                                        validatedStamp={
                                            daysRedeemed
                                                ? {
                                                      title: 'VALIDATED',
                                                      subtitle: `+${vpsDays} DAYS APPLIED`,
                                                      accentColor: '#047857',
                                                  }
                                                : null
                                        }
                                        disabled={!isPreview && servers.length === 0}
                                        onDetach={() => soundEngine.playVaultBurst(rarity)}
                                        onTear={handleTearVpsDays}
                                        ariaLabel={`Tear off the right ticket stub to apply +${vpsDays} free VPS days`}
                                    />
                                    <SpecularArrivalSweep
                                        reduced={reduced}
                                        radiusPx={tearCornerRadius}
                                        delay={0.2}
                                        peakOpacity={0.48}
                                    />
                                </div>
                            </motion.div>
                        </div>

                        {!daysRedeemed ? (
                            <motion.div
                                initial={controlsInitial}
                                animate={controlsAnimate}
                                transition={controlsTransition}
                                className='mt-5 flex flex-wrap items-center justify-center gap-3'
                            >
                                <ObsidianServerDropdown
                                    servers={servers}
                                    selectedId={selectedServerId}
                                    onChange={setSelectedServerId}
                                    isPreview={isPreview}
                                />
                                <button
                                    type='button'
                                    onClick={() => onClose(false)}
                                    className='rounded-full border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition-colors duration-150 cursor-pointer active:scale-[0.98]'
                                >
                                    Save to Loot Bag
                                </button>
                            </motion.div>
                        ) : (
                            <motion.div
                                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.28, ease: EASE_OUT_UI }}
                                className='mt-5 flex flex-wrap items-center justify-center gap-3'
                            >
                                <span className='inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200'>
                                    <CheckCircleIcon className='w-4 h-4 text-emerald-300 shrink-0' />
                                    <span>
                                        +{vpsDays} Days Applied to{' '}
                                        <strong className='text-white'>{selectedServerName}</strong>
                                        {isPreview ? ' (Preview)' : ''}
                                    </span>
                                </span>
                                <button
                                    type='button'
                                    onClick={() => onClose(false)}
                                    className='border-0 rounded-full bg-emerald-400 hover:bg-emerald-300 px-7 py-2.5 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition-colors duration-150 cursor-pointer active:scale-[0.98]'
                                >
                                    Done
                                </button>
                            </motion.div>
                        )}

                        {quietMetaFooter}
                    </div>
                )}

                {/* 5. BOLTS / MYTHIC 8,000 / 2× TOKEN / SITE SLOT → Permanent Full-Scale 3D SpinPass */}
                {isBoltsFamily && (
                    <div className='w-full flex flex-col items-center'>
                        <div style={{ perspective: '1400px' }} className='relative w-full flex flex-col items-center'>
                            <motion.div
                                initial={
                                    reduced
                                        ? { opacity: 0 }
                                        : {
                                              opacity: 0,
                                              y: fromGiftBox ? 64 : 28,
                                              scale: fromGiftBox ? 0.9 : 0.94,
                                              rotateX: fromGiftBox ? 16 : 8,
                                              rotateY: isHigh ? -36 : -20,
                                          }
                                }
                                animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0, rotateY: 0 }}
                                transition={
                                    reduced
                                        ? { duration: 0.16 }
                                        : { type: 'spring', stiffness: 195, damping: 22, mass: 0.98 }
                                }
                                className='w-full max-w-[460px] h-[495px] -my-4'
                            >
                                <SpinPass
                                    fields={passFields}
                                    link='https://vertexnodes.top'
                                    badge='VT'
                                    footer='vertexnodes.top'
                                    serial={shortSerial}
                                    markPath={VERTEX_LOGO_PATH}
                                    markViewBox={VERTEX_LOGO_VIEWBOX}
                                    autoSpin={true}
                                    spinSpeed={isMythic ? 30 : 24}
                                    friction={1.15}
                                    sheen={isMythic ? 0.96 : isHigh ? 0.88 : 0.76}
                                    defaultAngle={isHigh ? -24 : -14}
                                    background='transparent'
                                    cardColor={spinTheme.cardColor}
                                    groundColor={spinTheme.groundColor}
                                    inkColor={spinTheme.inkColor}
                                    badgeTextColor={spinTheme.badgeTextColor}
                                    lineColor={spinTheme.lineColor}
                                    colors={spinTheme.colors}
                                    style={{ width: '100%', height: '100%' }}
                                    ariaLabel={`Vertex ${prizeLabel} Pass`}
                                />
                            </motion.div>

                            {/* Grounded pedestal reflection anchoring the floating 3D pass */}
                            <motion.div
                                aria-hidden='true'
                                initial={{ opacity: 0, scaleX: 0.6 }}
                                animate={{ opacity: 0.52, scaleX: 1 }}
                                transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
                                className='pointer-events-none -mt-3 mb-1 h-4 w-52 rounded-full blur-xl'
                                style={{
                                    background: `radial-gradient(ellipse, ${meta.glow} 0%, transparent 72%)`,
                                }}
                            />
                        </div>

                        {/* ── BEAT 3 (240ms): Borderless Odometer Payout + High-Contrast CTA Row ── */}
                        <motion.div
                            initial={controlsInitial}
                            animate={controlsAnimate}
                            transition={controlsTransition}
                            className='mt-2 flex flex-wrap items-center justify-center gap-4'
                        >
                            {finalBolts > 0 ? (
                                <div className='inline-flex items-center gap-2'>
                                    <Zap
                                        className='w-6 h-6 shrink-0'
                                        fill='currentColor'
                                        style={{ color: isMythic ? '#FDE047' : meta.color }}
                                    />
                                    <span
                                        className='text-3xl font-black tabular-nums tracking-tight'
                                        style={{ color: isMythic ? '#FEF08A' : meta.text }}
                                    >
                                        +
                                        <NumberFlow
                                            value={displayBolts}
                                            transformTiming={{ duration: 340, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
                                            spinTiming={{ duration: 440, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
                                            opacityTiming={{ duration: 160, easing: 'ease-out' }}
                                        />
                                    </span>
                                    <span
                                        className='text-xs font-extrabold uppercase tracking-wider'
                                        style={{ color: isMythic ? '#FDE68A' : meta.text }}
                                    >
                                        BOLTs
                                    </span>
                                </div>
                            ) : (
                                <span className='text-lg font-black text-white'>{prizeLabel}</span>
                            )}

                            <button
                                type='button'
                                onClick={() => onClose(false)}
                                className='border-0 rounded-full px-8 py-3 text-xs font-black uppercase tracking-wider text-[#080c16] shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:brightness-105 active:scale-[0.98] transition-transform duration-150 cursor-pointer'
                                style={{
                                    background: isMythic
                                        ? 'linear-gradient(135deg, #FEF08A, #F59E0B, #FB7185)'
                                        : `linear-gradient(135deg, #FFFFFF, ${meta.color})`,
                                }}
                            >
                                {isPreview ? 'Close Preview' : 'Collect & Continue'}
                            </button>
                        </motion.div>

                        {bonusBolts > 0 && (
                            <motion.p
                                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.28, delay: reduced ? 0 : 0.3, ease: EASE_OUT_UI }}
                                className='mt-1.5 text-[11px] font-semibold text-cyan-200'
                            >
                                Includes +{Math.round(bonusBolts).toLocaleString()} Booster Bonus ({multiplierApplied}×)
                            </motion.p>
                        )}

                        {quietMetaFooter}
                    </div>
                )}
            </div>
        </motion.div>
    )
}
