'use client';

import React, { useCallback, useState } from 'react';
import './gift-reveal.css';

export type GiftRevealTrigger = 'click' | 'manual';

export interface GiftRevealProps {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: GiftRevealTrigger;
    once?: boolean;
    color?: string;
    ribbonColor?: string;
    glowColor?: string;
    size?: number | string;
    speed?: number;
    label?: string;
    shaking?: boolean;
    /** Show radial SVG charge progress ring around the box when charging. */
    showChargeRing?: boolean;
    /** 0..1 pressure charge level driving --charge, squash compression, jitter, and lid seam light leak. */
    charge?: number;
    onOpen?: () => void;
    onClose?: () => void;
    onPointerDown?: (e: React.PointerEvent<HTMLButtonElement>) => void;
    onPointerUp?: (e: React.PointerEvent<HTMLButtonElement>) => void;
    onPointerLeave?: (e: React.PointerEvent<HTMLButtonElement>) => void;
    onPointerCancel?: (e: React.PointerEvent<HTMLButtonElement>) => void;
    className?: string;
    children?: React.ReactNode;
}

const SPARKS = [
    { left: '18%', delay: '0s', size: 4 },
    { left: '31%', delay: '0.35s', size: 6 },
    { left: '44%', delay: '0.12s', size: 5 },
    { left: '54%', delay: '0.58s', size: 6.5 },
    { left: '66%', delay: '0.24s', size: 4.5 },
    { left: '79%', delay: '0.72s', size: 5 },
    { left: '39%', delay: '0.92s', size: 3.5 },
    { left: '60%', delay: '1.15s', size: 4.5 },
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
    size = 168,
    speed = 1,
    label = 'Open',
    shaking = false,
    showChargeRing = false,
    charge = 0,
    onOpen,
    onClose,
    onPointerDown,
    onPointerUp,
    onPointerLeave,
    onPointerCancel,
    className = '',
    children,
}: GiftRevealProps) {
    const isControlled = open !== undefined;
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const isOpen = isControlled ? Boolean(open) : uncontrolledOpen;
    const isLocked = once && isOpen;
    const clampedCharge = Math.min(1, Math.max(0, charge));

    const handleActivate = useCallback(() => {
        if (trigger === 'manual' || isLocked) return;
        const next = !isOpen;
        if (!isControlled) setUncontrolledOpen(next);
        onOpenChange?.(next);
        if (next) onOpen?.();
        else onClose?.();
    }, [trigger, isLocked, isOpen, isControlled, onOpenChange, onOpen, onClose]);

    const resolvedSize = typeof size === 'number' ? `${size}px` : size;
    const ringRadius = 112;
    const ringCirc = 2 * Math.PI * ringRadius;
    const cssVars = {
        '--gr-size': resolvedSize,
        '--gr-color': color,
        '--gr-ribbon': ribbonColor,
        '--gr-glow': glowColor,
        '--gr-speed': Math.max(0.2, speed),
        '--gr-charge': clampedCharge.toFixed(3),
        '--charge': clampedCharge.toFixed(3),
    } as React.CSSProperties;

    const innerVisual = (
        <>
            <div className='gr-aura' aria-hidden='true' />
            {showChargeRing && !isOpen && (
                <svg
                    className='gr-charge-ring'
                    viewBox='0 0 248 248'
                    aria-hidden='true'
                >
                    <circle
                        cx='124'
                        cy='124'
                        r={ringRadius}
                        fill='none'
                        stroke='rgba(255,255,255,0.10)'
                        strokeWidth='4'
                    />
                    <circle
                        cx='124'
                        cy='124'
                        r={ringRadius}
                        fill='none'
                        stroke={glowColor}
                        strokeWidth='5'
                        strokeLinecap='round'
                        strokeDasharray={ringCirc}
                        strokeDashoffset={ringCirc * (1 - clampedCharge)}
                        transform='rotate(-90 124 124)'
                    />
                </svg>
            )}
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

            <div className='gr-stage-wrap' aria-hidden='true'>
                <div className='gr-stage'>
                    {/* Watertight 3D Box Body */}
                    <div className='gr-body'>
                        <div className='gr-interior' />
                        <div className='gr-face gr-face--front'>
                            <div className='gr-seam-glow' />
                            <div className='gr-ribbon-v' />
                        </div>
                        <div className='gr-face gr-face--back'>
                            <div className='gr-ribbon-v' />
                        </div>
                        <div className='gr-face gr-face--right'>
                            <div className='gr-seam-glow' />
                            <div className='gr-ribbon-v' />
                        </div>
                        <div className='gr-face gr-face--left'>
                            <div className='gr-ribbon-v' />
                        </div>
                        <div className='gr-face gr-face--bottom' />
                    </div>

                    {/* Watertight 3D Hinged Lid + Untying Satin Bow */}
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
            </div>
        </>
    );

    const interactiveButton = trigger === 'click' || Boolean(onPointerDown);

    return (
        <div
            className={`gr-root${className ? ` ${className}` : ''}`}
            data-open={isOpen ? 'true' : 'false'}
            data-manual={trigger === 'manual' && !onPointerDown ? 'true' : 'false'}
            data-locked={isLocked ? 'true' : 'false'}
            data-shaking={shaking ? 'true' : 'false'}
            data-charging={clampedCharge > 0.01 && !isOpen ? 'true' : 'false'}
            style={cssVars}
        >
            {interactiveButton ? (
                <button
                    type='button'
                    className='gr-trigger'
                    aria-label={label}
                    aria-expanded={isOpen}
                    onClick={trigger === 'click' ? handleActivate : undefined}
                    onPointerDown={onPointerDown}
                    onPointerUp={onPointerUp}
                    onPointerLeave={onPointerLeave}
                    onPointerCancel={onPointerCancel}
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
