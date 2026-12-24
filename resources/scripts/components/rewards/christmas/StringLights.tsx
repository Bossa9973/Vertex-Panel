import React, { useId } from 'react'

const BULB_COUNT = 24
const BULB_COLORS = ['#FFD98A', '#B3263E', '#1F8A63', '#F5F8FF'] as const

interface StringLightsProps {
    className?: string
}

/**
 * Full-width decorative string lights SVG (36px tall).
 * 24 bulbs r=4 with 8px soft radial glow, 2 alternating twinkle phases via CSS.
 * Respects prefers-reduced-motion automatically via christmas.css.
 */
export const StringLights: React.FC<StringLightsProps> = ({ className = '' }) => {
    const uid = useId().replace(/:/g, '')
    const width = 1200
    const height = 36

    // Gentle catenary droop across the full container width
    const wireY = (x: number) => {
        const t = x / width
        const droop = Math.sin(t * Math.PI) * 14
        return 4 + droop
    }

    const bulbs = Array.from({ length: BULB_COUNT }, (_, idx) => {
        const x = ((idx + 0.5) / BULB_COUNT) * width
        const y = wireY(x)
        const colorIndex = idx % BULB_COLORS.length
        return {
            idx,
            x,
            y,
            color: BULB_COLORS[colorIndex],
            gradId: `${uid}-glow-${colorIndex}`,
            phaseClass: idx % 2 === 0 ? 'xmas-bulb-a' : 'xmas-bulb-b',
        }
    })

    return (
        <div
            aria-hidden='true'
            className={`pointer-events-none select-none w-full h-[36px] overflow-visible ${className}`}
        >
            <svg
                viewBox={`0 0 ${width} ${height}`}
                preserveAspectRatio='none'
                width='100%'
                height='36'
                className='block w-full h-[36px] overflow-visible'
            >
                <defs>
                    {BULB_COLORS.map((hex, i) => (
                        <radialGradient key={hex} id={`${uid}-glow-${i}`} cx='50%' cy='50%' r='50%'>
                            <stop offset='0%' stopColor={hex} stopOpacity='0.78' />
                            <stop offset='55%' stopColor={hex} stopOpacity='0.28' />
                            <stop offset='100%' stopColor={hex} stopOpacity='0' />
                        </radialGradient>
                    ))}
                </defs>

                {/* 1px dark wire in gentle droop */}
                <path
                    d={`M 0 4 Q ${width / 2} 32 ${width} 4`}
                    fill='none'
                    stroke='rgba(18, 22, 34, 0.92)'
                    strokeWidth='1'
                    vectorEffect='non-scaling-stroke'
                />

                {bulbs.map(b => (
                    <g key={b.idx} className={b.phaseClass}>
                        {/* 8px soft radial glow */}
                        <circle cx={b.x} cy={b.y + 8} r='8' fill={`url(#${b.gradId})`} />
                        {/* Small socket */}
                        <rect
                            x={b.x - 1.5}
                            y={b.y + 0.5}
                            width='3'
                            height='3.5'
                            rx='0.5'
                            fill='#1a2030'
                        />
                        {/* Bulb r=4 */}
                        <circle cx={b.x} cy={b.y + 8} r='4' fill={b.color} />
                        {/* Specular highlight */}
                        <circle cx={b.x - 1.2} cy={b.y + 6.7} r='1.1' fill='#FFFFFF' opacity='0.55' />
                    </g>
                ))}
            </svg>
        </div>
    )
}

export default StringLights
