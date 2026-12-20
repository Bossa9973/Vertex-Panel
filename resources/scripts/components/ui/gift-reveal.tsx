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
    size?: number;
    speed?: number;
    label?: string;
    shaking?: boolean;
    /** 0..1 pressure charge level driving squash compression and lid seam light leak. */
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

const AMBIENT_MOTES = [
    { left: '16%', bottom: '22%', delay: '0s', duration: '3.6s', size: 3 },
    { left: '28%', bottom: '32%', delay: '1.1s', duration: '4.1s', size: 2.5 },
    { left: '72%', bottom: '26%', delay: '0.6s', duration: '3.8s', size: 3 },
    { left: '84%', bottom: '34%', delay: '1.8s', duration: '4.4s', size: 2.5 },
    { left: '42%', bottom: '18%', delay: '2.2s', duration: '3.9s', size: 2 },
    { left: '61%', bottom: '20%', delay: '0.9s', duration: '4.2s', size: 2.5 },
];

const BEAM_SPARKS = [
    { left: '20%', delay: '0s', size: 3.5, duration: '1.65s' },
    { left: '31%', delay: '0.28s', size: 5, duration: '1.85s' },
    { left: '40%', delay: '0.1s', size: 4, duration: '1.55s' },
    { left: '49%', delay: '0.45s', size: 5.5, duration: '1.75s' },
    { left: '58%', delay: '0.18s', size: 4, duration: '1.6s' },
    { left: '68%', delay: '0.56s', size: 4.5, duration: '1.9s' },
    { left: '78%', delay: '0.32s', size: 3.5, duration: '1.7s' },
    { left: '36%', delay: '0.78s', size: 3, duration: '1.8s' },
    { left: '63%', delay: '0.94s', size: 3.5, duration: '1.65s' },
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
    size = 172,
    speed = 1,
    label = 'Open',
    shaking = false,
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

    const cssVars = {
        '--gr-size': `${size}px`,
        '--gr-color': color,
        '--gr-ribbon': ribbonColor,
        '--gr-glow': glowColor,
        '--gr-speed': Math.max(0.2, speed),
        '--gr-charge': clampedCharge.toFixed(3),
    } as React.CSSProperties;

    const innerVisual = (
        <>
            {/* Soft Studio Halo & Plinth Floor Reflection */}
            <div className='gr-aura' aria-hidden='true' />
            <div className='gr-plinth-ring' aria-hidden='true' />
            <div className='gr-reflection' aria-hidden='true' />
            <div className='gr-shadow' aria-hidden='true' />

            {/* Subtle Ambient Floating Dust / Ember Motes */}
            <div className='gr-ambient-motes' aria-hidden='true'>
                {AMBIENT_MOTES.map((m, i) => (
                    <span
                        key={i}
                        className='gr-mote'
                        style={{
                            left: m.left,
                            bottom: m.bottom,
                            width: m.size,
                            height: m.size,
                            animationDelay: m.delay,
                            animationDuration: m.duration,
                        }}
                    />
                ))}
            </div>

            {/* 3-Layer Volumetric God-Ray Light Column */}
            <div className='gr-beam-fan' aria-hidden='true' />
            <div className='gr-beam-core' aria-hidden='true' />
            <div className='gr-beam-rim' aria-hidden='true' />

            {/* Rising Luminous Beam Embers */}
            <div className='gr-sparks' aria-hidden='true'>
                {BEAM_SPARKS.map((sp, i) => (
                    <span
                        key={i}
                        className='gr-spark'
                        style={{
                            left: sp.left,
                            width: sp.size,
                            height: sp.size,
                            animationDelay: sp.delay,
                            animationDuration: sp.duration,
                        }}
                    />
                ))}
            </div>

            <div className='gr-stage-wrap' aria-hidden='true'>
                <div className='gr-stage'>
                    {/* Watertight 3D Obsidian & Metallic Vault Body */}
                    <div className='gr-body'>
                        <div className='gr-interior' />

                        <div className='gr-face gr-face--front'>
                            <div className='gr-face-frame' />
                            <div className='gr-face-sheen' />
                            <div className='gr-seam-glow' />
                            <div className='gr-seam-core' />
                            <div className='gr-ribbon-v' />
                            <div className='gr-clasp'>
                                <span className='gr-clasp-core' />
                            </div>
                        </div>

                        <div className='gr-face gr-face--back'>
                            <div className='gr-ribbon-v' />
                        </div>

                        <div className='gr-face gr-face--right'>
                            <div className='gr-face-frame' />
                            <div className='gr-face-sheen gr-face-sheen--delayed' />
                            <div className='gr-seam-glow' />
                            <div className='gr-seam-core' />
                            <div className='gr-ribbon-v' />
                        </div>

                        <div className='gr-face gr-face--left'>
                            <div className='gr-ribbon-v' />
                        </div>

                        <div className='gr-face gr-face--bottom' />
                    </div>

                    {/* Watertight 3D Beveled Hinged Lid + Sculpted 4-Loop Silk Bow */}
                    <div className='gr-lid-pivot'>
                        <div className='gr-lid-underlight' />

                        <div className='gr-lid-face gr-lid-face--front'>
                            <div className='gr-lid-bevel' />
                            <div className='gr-ribbon-v' />
                        </div>
                        <div className='gr-lid-face gr-lid-face--back'>
                            <div className='gr-ribbon-v' />
                        </div>
                        <div className='gr-lid-face gr-lid-face--right'>
                            <div className='gr-lid-bevel' />
                            <div className='gr-ribbon-v' />
                        </div>
                        <div className='gr-lid-face gr-lid-face--left'>
                            <div className='gr-ribbon-v' />
                        </div>

                        <div className='gr-lid-face gr-lid-face--top'>
                            <div className='gr-lid-top-frame' />
                            <div className='gr-lid-cross-x' />
                            <div className='gr-lid-cross-y' />
                        </div>

                        <div className='gr-bow'>
                            <div className='gr-bow-back gr-bow-back--left' />
                            <div className='gr-bow-back gr-bow-back--right' />
                            <div className='gr-bow-tail gr-bow-tail--left' />
                            <div className='gr-bow-tail gr-bow-tail--right' />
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
            data-peak={clampedCharge > 0.65 && !isOpen ? 'true' : 'false'}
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
