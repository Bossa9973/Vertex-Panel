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
    width = 660,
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
    const labelSize = Math.max(11, TICKET_LAYOUT.labelSize * width)
    const labelLead = Math.max(15, TICKET_LAYOUT.labelLead * width)
    const nameTop = TICKET_LAYOUT.nameTop * width * 0.94
    const baseNameSize = TICKET_LAYOUT.nameSize * width * 0.95
    const baseNameLead = TICKET_LAYOUT.nameLead * width * 0.95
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
        <div className='w-full flex justify-center drop-shadow-[0_26px_54px_rgba(0,0,0,0.68)]'>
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
                color={theme.inkColor}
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
                        style={{ color: theme.inkColor }}
                    >
                        {/* Perforation dashed accent line along left edge of stub */}
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute left-0 top-5 bottom-5 w-[2px]'
                            style={{
                                backgroundImage: `repeating-linear-gradient(to bottom, ${theme.inkColor}45 0 8px, transparent 8px 16px)`,
                            }}
                        />

                        {/* Large vertical watermark */}
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute inset-0 grid place-items-center font-black tabular-nums'
                            style={{
                                color: theme.watermarkColor,
                                opacity: 0.45,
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

                        {/* Foreground vertical stub action label */}
                        <div className='relative z-10 flex items-center gap-2'>
                            <span
                                className='font-black uppercase whitespace-nowrap'
                                style={{
                                    writingMode: 'vertical-rl',
                                    fontSize: Math.max(18, Math.round(TICKET_LAYOUT.stubSize * width * 0.52)),
                                    letterSpacing: '0.04em',
                                }}
                            >
                                {stubLabel}
                            </span>
                            {!disabled && (
                                <span
                                    className='font-mono font-bold uppercase whitespace-nowrap opacity-80'
                                    style={{
                                        writingMode: 'vertical-rl',
                                        fontSize: Math.max(9, Math.round(width * 0.016)),
                                        letterSpacing: '0.16em',
                                        color: theme.secondaryInkColor,
                                    }}
                                >
                                    {stubHint}
                                </span>
                            )}
                        </div>
                    </div>
                }
            >
                <div className='relative w-full h-full select-none' style={{ color: theme.inkColor }}>
                    {/* Top Presenter + Event */}
                    <div
                        className='absolute uppercase font-bold tracking-[0.04em]'
                        style={{
                            left: pad,
                            top: labelTop,
                            fontSize: labelSize,
                            lineHeight: `${labelLead}px`,
                        }}
                    >
                        <div style={{ color: theme.secondaryInkColor }}>{presenter}</div>
                        <div>{event}</div>
                    </div>

                    {/* Hero Display Title */}
                    <div
                        className='absolute font-black uppercase'
                        style={{
                            left: pad,
                            top: nameTop,
                            fontSize: baseNameSize * titleScale,
                            lineHeight: `${baseNameLead * titleScale}px`,
                            letterSpacing: '-0.025em',
                        }}
                    >
                        {lines.map((line, idx) => (
                            <div key={idx}>{line}</div>
                        ))}
                    </div>

                    {/* Bottom Specs / Metadata Row */}
                    <div
                        className='absolute uppercase font-bold whitespace-nowrap flex items-center gap-2'
                        style={{
                            left: pad,
                            top: footerTop,
                            fontSize: Math.max(10.5, TICKET_LAYOUT.footerSize * width * 0.92),
                            letterSpacing: '0.03em',
                            color: theme.secondaryInkColor,
                        }}
                    >
                        <span>{footerLeft}</span>
                        <span aria-hidden='true'>·</span>
                        <span className='font-mono'>{footerRight}</span>
                    </div>
                </div>
            </TearTicket>
        </div>
    )
}

export default TearableShaderTicket
