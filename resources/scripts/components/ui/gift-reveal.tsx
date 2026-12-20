'use client';

import React, { useCallback, useState } from 'react';
import './gift-reveal.css';

export type GiftRevealTrigger = 'click' | 'manual';

export interface GiftRevealProps {
    /** Whether the box is open (controlled when provided). */
    open?: boolean;
    /** Default open state when uncontrolled. */
    defaultOpen?: boolean;
    /** Called when open state toggles (useful for controlled usage). */
    onOpenChange?: (open: boolean) => void;
    /** What opens the box: click (interactive button) or manual (driven only by `open` prop). */
    trigger?: GiftRevealTrigger;
    /** Once opened, clicking the box cannot close it again (controlled `open` prop still can). */
    once?: boolean;
    /** Wrapping paper colour (#rgb or #rrggbb). */
    color?: string;
    /** Ribbon and bow colour (#rgb or #rrggbb). */
    ribbonColor?: string;
    /** Colour of the light rising out of the box (#rgb or #rrggbb). */
    glowColor?: string;
    /** Box width in pixels. Outer footprint is 1.8x wide and 2.1x tall. */
    size?: number;
    /** Playback speed multiplier (2 plays twice as fast). */
    speed?: number;
    /** Accessible name of the box button. */
    label?: string;
    /** Optional tremble animation before opening (for Stage 1 tension buildup). */
    shaking?: boolean;
    /** Called when the box starts to open. */
    onOpen?: () => void;
    /** Called when the box starts to close. */
    onClose?: () => void;
    /** Optional className for outer wrapper. */
    className?: string;
    /** The revealed content rising out of the gift box. */
    children?: React.ReactNode;
}

const SPARKS = [
    { left: '22%', delay: '0s', size: 4 },
    { left: '36%', delay: '0.45s', size: 6 },
    { left: '50%', delay: '0.18s', size: 5 },
    { left: '64%', delay: '0.72s', size: 4 },
    { left: '78%', delay: '0.32s', size: 5 },
    { left: '44%', delay: '1.05s', size: 3.5 },
    { left: '58%', delay: '1.35s', size: 4.5 },
];

export function GiftReveal({
    open,
    defaultOpen = false,
    onOpenChange,
    trigger = 'click',
    once = false,
    color = '#26324d',
    ribbonColor = '#e9d6ad',
    glowColor = '#ffd28a',
    size = 160,
    speed = 1,
    label = 'Open',
    shaking = false,
    onOpen,
    onClose,
    className = '',
    children,
}: GiftRevealProps) {
    const isControlled = open !== undefined;
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const isOpen = isControlled ? Boolean(open) : uncontrolledOpen;
    const isLocked = once && isOpen;

    const handleActivate = useCallback(() => {
        if (trigger === 'manual' || isLocked) return;
        const next = !isOpen;
        if (!isControlled) setUncontrolledOpen(next);
        onOpenChange?.(next);
        if (next) onOpen?.();
        else onClose?.();
    }, [trigger, isLocked, isOpen, isControlled, onOpenChange, onOpen, onClose]);

    const cssVars = {
        '--gr-size': `${size}px`,
        '--gr-color': color,
        '--gr-ribbon': ribbonColor,
        '--gr-glow': glowColor,
        '--gr-speed': Math.max(0.2, speed),
    } as React.CSSProperties;

    const innerVisual = (
        <>
            <div className='gr-aura' aria-hidden='true' />
            <div className='gr-shadow' aria-hidden='true' />
            <div className='gr-beam' aria-hidden='true' />
            <div className='gr-sparks' aria-hidden='true'>
                {SPARKS.map((sp, i) => (
                    <span
                        key={i}
                        className='gr-spark'
                        style={{
                            left: sp.left,
                            width: sp.size,
                            height: sp.size,
                            animationDelay: sp.delay,
                        }}
                    />
                ))}
            </div>

            <div className='gr-stage' aria-hidden='true'>
                {/* Box Body */}
                <div className='gr-body'>
                    <div className='gr-interior' />
                    <div className='gr-face gr-face--front'>
                        <div className='gr-ribbon-v' />
                        <div className='gr-ribbon-h' />
                    </div>
                    <div className='gr-face gr-face--back'>
                        <div className='gr-ribbon-v' />
                    </div>
                    <div className='gr-face gr-face--right'>
                        <div className='gr-ribbon-v' />
                        <div className='gr-ribbon-h' />
                    </div>
                    <div className='gr-face gr-face--left'>
                        <div className='gr-ribbon-v' />
                    </div>
                    <div className='gr-face gr-face--bottom' />
                </div>

                {/* 3D Hinged Lid + Untying Bow */}
                <div className='gr-lid-pivot'>
                    <div className='gr-lid-face gr-lid-face--front'>
                        <div className='gr-ribbon-v' />
                    </div>
                    <div className='gr-lid-face gr-lid-face--back'>
                        <div className='gr-ribbon-v' />
                    </div>
                    <div className='gr-lid-face gr-lid-face--right'>
                        <div className='gr-ribbon-v' />
                    </div>
                    <div className='gr-lid-face gr-lid-face--left'>
                        <div className='gr-ribbon-v' />
                    </div>
                    <div className='gr-lid-face gr-lid-face--top'>
                        <div className='gr-lid-cross-x' />
                        <div className='gr-lid-cross-y' />
                    </div>
                    <div className='gr-bow'>
                        <div className='gr-bow-loop gr-bow-loop--left' />
                        <div className='gr-bow-loop gr-bow-loop--right' />
                        <div className='gr-bow-knot' />
                    </div>
                </div>
            </div>
        </>
    );

    return (
        <div
            className={`gr-root${className ? ` ${className}` : ''}`}
            data-open={isOpen ? 'true' : 'false'}
            data-manual={trigger === 'manual' ? 'true' : 'false'}
            data-locked={isLocked ? 'true' : 'false'}
            data-shaking={shaking ? 'true' : 'false'}
            style={cssVars}
        >
            {trigger === 'click' ? (
                <button
                    type='button'
                    className='gr-trigger'
                    aria-label={label}
                    aria-expanded={isOpen}
                    onClick={handleActivate}
                >
                    {innerVisual}
                </button>
            ) : (
                <div className='gr-trigger' aria-hidden='true'>
                    {innerVisual}
                </div>
            )}

            {children && <div className='gr-content'>{children}</div>}
        </div>
    );
}

export default GiftReveal;
