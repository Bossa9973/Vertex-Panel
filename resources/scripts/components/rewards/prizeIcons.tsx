import React from 'react'
import {
    Award,
    CalendarDays,
    Copy,
    Gift,
    LayoutGrid,
    RefreshCw,
    Server,
    Star,
    Ticket,
    Zap,
} from 'lucide-react'

export type PrizeIconKind =
    | 'bolts'
    | 'vps_days'
    | 'vps_voucher'
    | 'lucky_crate'
    | 'two_x_token'
    | 'wheel_recharge'
    | 'site_slot'
    | 'vps_nano_pass'
    | 'jackpot'
    | 'badge'

export function resolvePrizeIconKind(prizeType: string, isJackpot = false): PrizeIconKind {
    if (isJackpot || prizeType === 'jackpot' || prizeType === 'bolts_8000') {
        return 'jackpot'
    }
    switch (prizeType) {
        case 'bolts':
            return 'bolts'
        case 'vps_days':
            return 'vps_days'
        case 'vps_voucher':
            return 'vps_voucher'
        case 'lucky_crate':
            return 'lucky_crate'
        case 'two_x_token':
            return 'two_x_token'
        case 'wheel_recharge':
            return 'wheel_recharge'
        case 'site_slot':
            return 'site_slot'
        case 'vps_nano_pass':
            return 'vps_nano_pass'
        case 'badge':
        case 'badge_2027':
            return 'badge'
        default:
            return 'lucky_crate'
    }
}

export const PRIZE_ICON_COMPONENTS: Record<PrizeIconKind, React.ComponentType<any>> = {
    bolts: Zap,
    vps_days: CalendarDays,
    vps_voucher: Ticket,
    lucky_crate: Gift,
    two_x_token: Copy,
    wheel_recharge: RefreshCw,
    site_slot: LayoutGrid,
    vps_nano_pass: Server,
    jackpot: Star,
    badge: Award,
}

/**
 * Single canonical prize icon renderer for all Rewards & Events UI surfaces
 * (lucide-react only). BOLTs render as Zap inside a coin circle.
 */
export function getPrizeIcon(
    prizeType: string,
    className = 'w-5 h-5',
    options?: { isJackpot?: boolean }
): React.ReactElement {
    const kind = resolvePrizeIconKind(prizeType, Boolean(options?.isJackpot))

    if (kind === 'bolts') {
        return (
            <span
                className={`inline-flex items-center justify-center rounded-full border border-current shrink-0 ${className}`}
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
                aria-hidden='true'
            >
                <Zap className='w-[62%] h-[62%] fill-current' strokeWidth={2.2} />
            </span>
        )
    }

    const Icon = PRIZE_ICON_COMPONENTS[kind]
    if (kind === 'jackpot') {
        return <Icon className={className} fill='currentColor' aria-hidden='true' />
    }
    return <Icon className={className} aria-hidden='true' />
}

export interface PrizeIconProps {
    prizeType: string
    className?: string
    isJackpot?: boolean
}

export const PrizeIcon: React.FC<PrizeIconProps> = ({ prizeType, className = 'w-5 h-5', isJackpot = false }) =>
    getPrizeIcon(prizeType, className, { isJackpot })

export interface PrizeSvgIconProps {
    prizeType: string
    isJackpot?: boolean
    x: number
    y: number
    rotateDeg: number
    size?: number
    color?: string
    strokeWidth?: number
    plain?: boolean
    boltCircleBg?: string
    boltIconColor?: string
}

/**
 * SVG-native prize glyph using the same lucide-react icon map,
 * designed for crisp placement on the WheelCanvas3D wedges.
 */
export const PrizeSvgIcon: React.FC<PrizeSvgIconProps> = ({
    prizeType,
    isJackpot = false,
    x,
    y,
    rotateDeg,
    size,
    color = '#FFFFFF',
    strokeWidth,
    plain = false,
    boltCircleBg = '#FFFFFF',
    boltIconColor = '#0A1A3F',
}) => {
    const kind = resolvePrizeIconKind(prizeType, isJackpot)
    const isBolt = kind === 'bolts'
    const iconSize = size ?? (plain ? 20 : kind === 'jackpot' ? 24 : isBolt ? 16 : 20)
    const offset = -iconSize / 2
    const Icon = PRIZE_ICON_COMPONENTS[kind]

    if (plain) {
        return (
            <g transform={`translate(${x}, ${y}) rotate(${rotateDeg})`}>
                <Icon
                    width={iconSize}
                    height={iconSize}
                    x={offset}
                    y={offset}
                    stroke={color}
                    fill='none'
                    strokeWidth={strokeWidth ?? 1.5}
                />
            </g>
        )
    }

    return (
        <g transform={`translate(${x}, ${y}) rotate(${rotateDeg})`}>
            {isBolt && <circle cx='0' cy='0' r={Math.round(iconSize * 0.85)} fill={boltCircleBg} />}
            <Icon
                width={iconSize}
                height={iconSize}
                x={offset}
                y={offset}
                stroke={isBolt ? boltIconColor : color}
                fill={kind === 'jackpot' ? color : isBolt ? boltIconColor : 'none'}
                strokeWidth={strokeWidth ?? (kind === 'jackpot' ? 1.6 : 2.2)}
            />
        </g>
    )
}

export default PrizeIcon
