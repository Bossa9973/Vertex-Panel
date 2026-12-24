import React from 'react'

interface PineGarlandProps {
    side?: 'left' | 'right'
    className?: string
}

/**
 * Corner pine garland SVG (~260x90) at 60% opacity.
 * Dark green boughs with tiny gold ornaments and red berries.
 * Mirrored horizontally for the right corner.
 */
export const PineGarland: React.FC<PineGarlandProps> = ({ side = 'left', className = '' }) => {
    const isRight = side === 'right'
    return (
        <svg
            width='260'
            height='90'
            viewBox='0 0 260 90'
            fill='none'
            aria-hidden='true'
            className={`pointer-events-none select-none ${className}`}
            style={{
                opacity: 0.6,
                transform: isRight ? 'scaleX(-1)' : undefined,
            }}
        >
            {/* Main curved pine branch spine */}
            <path
                d='M -8 6 C 48 16, 128 24, 248 12'
                stroke='#0B3B2A'
                strokeWidth='5'
                strokeLinecap='round'
            />

            {/* Layered pine needle boughs (dark evergreen -> glowing pine) */}
            <path
                d='M 0 10 C 18 28, 36 48, 52 70 C 30 56, 12 38, -2 24 Z'
                fill='#0F4D38'
            />
            <path
                d='M 20 8 C 44 26, 62 46, 86 64 C 60 50, 38 32, 16 18 Z'
                fill='#145D44'
            />
            <path
                d='M 44 10 C 70 24, 96 42, 124 54 C 94 44, 68 30, 42 18 Z'
                fill='#0F4D38'
            />
            <path
                d='M 76 12 C 102 22, 130 34, 162 42 C 128 36, 98 28, 72 20 Z'
                fill='#145D44'
            />
            <path
                d='M 114 14 C 142 20, 172 28, 204 30 C 170 28, 140 24, 110 20 Z'
                fill='#0F4D38'
            />
            <path
                d='M 156 14 C 184 18, 214 20, 246 18 C 214 22, 184 22, 152 18 Z'
                fill='#1F8A63'
                opacity='0.7'
            />

            {/* Upper secondary fronds for fuller corner cluster */}
            <path
                d='M 6 6 C 24 18, 36 30, 44 48 C 26 36, 14 22, 0 12 Z'
                fill='#1F8A63'
                opacity='0.65'
            />
            <path
                d='M 58 10 C 76 20, 92 32, 106 44 C 84 36, 68 24, 54 14 Z'
                fill='#1F8A63'
                opacity='0.55'
            />
            <path
                d='M 122 12 C 144 16, 164 20, 182 26 C 160 24, 140 20, 118 16 Z'
                fill='#1F8A63'
                opacity='0.5'
            />

            {/* Tiny gold ornaments */}
            <g>
                <circle cx='34' cy='38' r='5' fill='#C9A24A' />
                <circle cx='34' cy='38' r='4.2' fill='#EBCB6F' />
                <circle cx='32.5' cy='36.4' r='1.2' fill='#FFF8DC' opacity='0.8' />

                <circle cx='96' cy='34' r='4.2' fill='#C9A24A' />
                <circle cx='96' cy='34' r='3.5' fill='#EBCB6F' />
                <circle cx='94.8' cy='32.8' r='1' fill='#FFF8DC' opacity='0.8' />

                <circle cx='168' cy='25' r='3.4' fill='#EBCB6F' />
                <circle cx='167' cy='24' r='0.9' fill='#FFF8DC' opacity='0.8' />
            </g>

            {/* Small red berry clusters */}
            <g fill='#B3263E'>
                <circle cx='16' cy='26' r='2.6' />
                <circle cx='21' cy='29' r='2.2' />
                <circle cx='17' cy='32' r='2.1' />

                <circle cx='66' cy='24' r='2.4' />
                <circle cx='71' cy='27' r='2' />

                <circle cx='134' cy='24' r='2.2' />
                <circle cx='138.5' cy='22' r='1.9' />

                <circle cx='206' cy='18' r='2' />
            </g>
        </svg>
    )
}

export default PineGarland
