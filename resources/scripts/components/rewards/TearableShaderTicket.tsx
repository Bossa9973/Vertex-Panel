import React, { useCallback, useEffect, useMemo } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Dithering, TICKET_GEOMETRY, TICKET_LAYOUT, type TicketTexture } from '@/components/ui/admit-one-ticket'
import { TearTicket } from '@/components/ui/tear-ticket'
import { soundEngine } from './soundEngine'

export interface TearableShaderTicketTheme {
    colorBack: string
    colorFront: string
    inkColor: string
    secondaryInkColor: string
    watermarkColor: string
    fibreColor: string
    borderColor: string
    shape: TicketTexture['shape']
    type: TicketTexture['type']
    size: number
    scale: number
    speed: number
}

export interface TearableShaderTicketProps {
    presenter: string
    event: string
    title: string
    footerLeft: string
    footerRight: string
    stubLabel: string
    stubHint?: string
    watermark: string
    width?: number
    theme: TearableShaderTicketTheme
    disabled?: boolean
    torn?: boolean
    onTear: () => void
    ariaLabel?: string
}

function splitLines(text: string, max = 2): string[] {
    const clean = text.trim().replace(/\s+/g, ' ').toUpperCase()
    if (!clean) return []
    const words = clean.split(' ')
    if (words.length <= max) return words
    const lines: string[] = []
    const perLine = Math.ceil(words.length / max)
    for (let i = 0; i < words.length; i += perLine) {
        lines.push(words.slice(i, i + perLine).join(' '))
    }
    return lines
}

function computeTitleScale(
    lines: string[],
    availableWidth: number,
    availableHeight: number,
    fontSize: number,
    lineHeight: number
): number {
    if (!lines.length || fontSize <= 0 || availableWidth <= 0) return 1
    const longest = Math.max(...lines.map((l) => l.length))
    const estCharWidth = 0.61 * fontSize
    const blockHeight = lines.length * lineHeight
    return Math.max(
        0.35,
        Math.min(
            1,
            estCharWidth > 0 ? availableWidth / (longest * estCharWidth) : 1,
            blockHeight > 0 && availableHeight > 0 ? availableHeight / blockHeight : 1
        )
    )
}

export const TearableShaderTicket: React.FC<TearableShaderTicketProps> = ({
    presenter,
    event,
    title,
    footerLeft,
    footerRight,
    stubLabel,
    stubHint = 'DRAG STUB',
    watermark,
    width = 640,
    theme,
    disabled = false,
    torn,
    onTear,
    ariaLabel = 'Tear off the right ticket stub to activate reward',
}) => {
    const reduced = Boolean(useReducedMotion())
    const aspect = TICKET_GEOMETRY.aspect // 741 / 425
    const height = Math.round(width / aspect)
    const stubSize = Math.round((1 - TICKET_GEOMETRY.perforation) * width)
    const bodyWidth = width - stubSize
    const cornerRadius = Math.round(TICKET_GEOMETRY.cornerRadius * width)
    const notchRadius = Math.max(10, Math.round(TICKET_GEOMETRY.notchRadius * width * 0.88))

    const pad = TICKET_LAYOUT.padding * width
    const labelTop = TICKET_LAYOUT.labelTop * width
    const nameTop = TICKET_LAYOUT.nameTop * width * 0.94
    const baseNameSize = TICKET_LAYOUT.nameSize * width * 0.85
    const baseNameLead = TICKET_LAYOUT.nameLead * width * 0.85
    const footerTop = TICKET_LAYOUT.footerTop * width

    const lines = useMemo(() => splitLines(title, 2), [title])
    const titleScale = useMemo(
        () =>
            computeTitleScale(
                lines,
                bodyWidth - pad * 1.45,
                footerTop - nameTop - width * 0.025,
                baseNameSize,
                baseNameLead
            ),
        [lines, bodyWidth, pad, footerTop, nameTop, width, baseNameSize, baseNameLead]
    )

    const scaledTitlePx = baseNameSize * titleScale

    const shaderStyle: React.CSSProperties = {
        position: 'absolute',
        inset: 0,
        width,
        height,
    }

    const renderShaderLayer = () => (
        <Dithering
            colorBack={theme.colorBack}
            colorFront={theme.colorFront}
            shape={theme.shape}
            type={theme.type}
            size={theme.size}
            scale={theme.scale}
            rotation={14}
            speed={reduced ? 0 : theme.speed}
            style={shaderStyle}
        />
    )

    const handleDragState = useCallback((dragging: boolean, speedNorm: number) => {
        if (dragging) {
            soundEngine.startRipLoop()
            soundEngine.updateRipSpeed(speedNorm)
        } else {
            soundEngine.stopRipLoop()
        }
    }, [])

    useEffect(() => {
        return () => soundEngine.stopRipLoop()
    }, [])

    return (
        <div className='w-full flex justify-center drop-shadow-[0_24px_48px_rgba(0,0,0,0.65)]'>
            <TearTicket
                orientation='horizontal'
                width={width}
                height={height}
                stubSize={stubSize}
                radius={cornerRadius}
                notch={notchRadius}
                holes={13}
                holeSize={Math.max(5, Math.round(width * 0.0095))}
                roughness={0.8}
                tearAngle={28}
                stretch={28}
                resistance={0.42}
                rotate={0}
                tilt={true}
                tiltMax={8}
                parallax={5}
                background={theme.colorBack}
                stubBackground={theme.colorBack}
                fibreColor={theme.fibreColor}
                color='rgba(255, 255, 255, 0.95)'
                border={true}
                borderColor={theme.borderColor}
                borderWidth={1.25}
                recenter={true}
                disabled={disabled}
                torn={torn}
                onTear={() => {
                    soundEngine.stopRipLoop()
                    soundEngine.playStamp()
                    onTear()
                }}
                onDragStateChange={handleDragState}
                ariaLabel={ariaLabel}
                bodyBackgroundLayer={renderShaderLayer()}
                stubBackgroundLayer={renderShaderLayer()}
                stub={
                    <div
                        className='relative w-full h-full flex items-center justify-center select-none overflow-hidden'
                        style={{ color: 'rgba(255, 255, 255, 0.95)' }}
                    >
                        {/* Dark scrim behind stub text so white labels maintain >= 4.5:1 contrast over bright dither */}
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute inset-0 z-0'
                            style={{
                                background:
                                    'linear-gradient(270deg, rgba(14,8,32,0.72) 0%, rgba(14,8,32,0.58) 65%, rgba(14,8,32,0.44) 100%)',
                            }}
                        />

                        {/* Perforation dashed accent line along left edge of stub */}
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute left-0 top-5 bottom-5 w-[2px] z-[1]'
                            style={{
                                backgroundImage:
                                    'repeating-linear-gradient(to bottom, rgba(255,255,255,0.34) 0 8px, transparent 8px 16px)',
                            }}
                        />

                        {/* Large vertical watermark at 6% opacity behind the text */}
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute inset-0 z-[1] grid place-items-center font-bold tabular-nums'
                            style={{
                                color: '#FFFFFF',
                                opacity: 0.06,
                            }}
                        >
                            <span
                                style={{
                                    writingMode: 'vertical-rl',
                                    fontSize: Math.round(TICKET_LAYOUT.watermarkSize * width * 0.88),
                                    lineHeight: 1,
                                    letterSpacing: '-0.04em',
                                }}
                            >
                                {watermark}
                            </span>
                        </div>

                        {/* Stacked vertical stub column: DRAG STUB above TEAR TO APPLY with 2cqw gap, zero collision */}
                        <div
                            className='relative z-10 flex flex-col items-center justify-center text-center'
                            style={{
                                gap: '2cqw',
                                transform: 'rotate(90deg)',
                                textShadow: '0 1px 3px rgba(14, 8, 32, 0.55)',
                            }}
                        >
                            {!disabled && (
                                <span
                                    className='font-mono font-semibold uppercase whitespace-nowrap leading-none'
                                    style={{
                                        fontSize: '2cqw',
                                        letterSpacing: '0.14em',
                                        color: 'rgba(255, 255, 255, 0.60)',
                                    }}
                                >
                                    {stubHint}
                                </span>
                            )}
                            <span
                                className='font-bold uppercase whitespace-nowrap leading-none'
                                style={{
                                    fontSize: '3.4cqw',
                                    letterSpacing: '0.06em',
                                    color: 'rgba(255, 255, 255, 0.95)',
                                }}
                            >
                                {stubLabel}
                            </span>
                        </div>
                    </div>
                }
            >
                <div
                    className='relative w-full h-full select-none overflow-hidden'
                    style={{ color: 'rgba(255, 255, 255, 0.95)' }}
                >
                    {/* Left text-column scrim behind eyebrow & title only */}
                    <div
                        aria-hidden='true'
                        className='pointer-events-none absolute inset-0 z-0'
                        style={{
                            background:
                                'linear-gradient(90deg, rgba(14,8,32,0.72) 0%, rgba(14,8,32,0.5) 55%, rgba(14,8,32,0) 85%)',
                        }}
                    />

                    {/* Bottom strip scrim (height 22%) behind the footer line */}
                    <div
                        aria-hidden='true'
                        className='pointer-events-none absolute inset-x-0 bottom-0 z-0'
                        style={{
                            height: '22%',
                            background:
                                'linear-gradient(0deg, rgba(14,8,32,0.72) 0%, rgba(14,8,32,0.5) 60%, rgba(14,8,32,0) 100%)',
                        }}
                    />

                    {/* Top Presenter + Event eyebrow lines */}
                    <div
                        className='absolute z-10 uppercase font-semibold'
                        style={{
                            left: pad,
                            right: pad * 0.5,
                            top: labelTop,
                            fontSize: '2.6cqw',
                            lineHeight: 1.38,
                            letterSpacing: '0.12em',
                            color: 'rgba(255, 255, 255, 0.85)',
                            textShadow: '0 1px 3px rgba(14, 8, 32, 0.5)',
                        }}
                    >
                        <div className='truncate'>{presenter}</div>
                        <div className='truncate'>{event}</div>
                    </div>

                    {/* Hero Display Title: 5.4cqw min, weight 700, white 95% */}
                    <div
                        className='absolute z-10 uppercase'
                        style={{
                            left: pad,
                            right: pad * 0.5,
                            top: nameTop,
                            fontSize: `max(5.4cqw, ${scaledTitlePx.toFixed(1)}px)`,
                            lineHeight: 1.06,
                            fontWeight: 700,
                            letterSpacing: '-0.02em',
                            color: 'rgba(255, 255, 255, 0.95)',
                            textShadow: '0 1px 4px rgba(14, 8, 32, 0.55)',
                        }}
                    >
                        {lines.map((line, idx) => (
                            <div key={idx}>{line}</div>
                        ))}
                    </div>

                    {/* Bottom Specs / Metadata Row inside bottom 22% strip */}
                    <div
                        className='absolute z-10 uppercase font-semibold whitespace-nowrap flex items-center gap-2'
                        style={{
                            left: pad,
                            right: pad * 0.5,
                            bottom: '6.5%',
                            fontSize: '2.4cqw',
                            lineHeight: 1.2,
                            letterSpacing: '0.04em',
                            color: 'rgba(255, 255, 255, 0.80)',
                            textShadow: '0 1px 3px rgba(14, 8, 32, 0.5)',
                        }}
                    >
                        <span className='truncate'>{footerLeft}</span>
                        <span aria-hidden='true'>·</span>
                        <span className='font-mono shrink-0'>{footerRight}</span>
                    </div>
                </div>
            </TearTicket>
        </div>
    )
}

export default TearableShaderTicket
