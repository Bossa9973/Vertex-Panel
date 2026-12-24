import React from 'react'

interface GoldBowProps {
    size?: number
    className?: string
    style?: React.CSSProperties
}

/**
 * Crisp metallic gold ribbon bow SVG (used at 28px on reveal notes box and 36px on Day 5 card).
 */
export const GoldBow: React.FC<GoldBowProps> = ({ size = 28, className = '', style }) => (
    <svg
        width={size}
        height={size}
        viewBox='0 0 36 36'
        fill='none'
        aria-hidden='true'
        className={`pointer-events-none select-none ${className}`}
        style={style}
    >
        {/* Tails */}
        <path d='M16 19 L10 31 L14.5 29 L17.5 20.5 Z' fill='#C9A24A' />
        <path d='M20 19 L26 31 L21.5 29 L18.5 20.5 Z' fill='#B88E34' />
        {/* Left loop */}
        <path
            d='M17.5 17 C13 9, 4 9.5, 5 16.5 C5.8 21.5, 13 21, 17.5 17.5 Z'
            fill='#EBCB6F'
            stroke='#9E7822'
            strokeWidth='1'
        />
        <path d='M15 16.5 C12.5 13, 8.5 13, 8.8 16.2 C9 18.2, 12.2 18.2, 15 17 Z' fill='#C9A24A' />
        {/* Right loop */}
        <path
            d='M18.5 17 C23 9, 32 9.5, 31 16.5 C30.2 21.5, 23 21, 18.5 17.5 Z'
            fill='#EBCB6F'
            stroke='#9E7822'
            strokeWidth='1'
        />
        <path d='M21 16.5 C23.5 13, 27.5 13, 27.2 16.2 C27 18.2, 23.8 18.2, 21 17 Z' fill='#C9A24A' />
        {/* Center knot */}
        <rect x='14.5' y='13.5' width='7' height='7' rx='2.2' fill='#F5DC8E' stroke='#9E7822' strokeWidth='1' />
    </svg>
)

export default GoldBow
