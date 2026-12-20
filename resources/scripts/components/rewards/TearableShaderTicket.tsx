import React, { useCallback, useMemo, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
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

export interface TearableTicketValidatedStamp {
    title: string
    subtitle?: string
    badge?: string
    accentColor?: string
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
    validatedStamp?: TearableTicketValidatedStamp | null
    onDetach?: () => void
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
    validatedStamp = null,
    onDetach,
    onTear,
    ariaLabel = 'Tear off the right ticket stub to activate reward',
}) => {
    const reduced = Boolean(useReducedMotion())
    const lastSnapAudioRef = useRef(0)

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

    const handleBridgeSnap = useCallback((snapped: number, total: number) => {
        const now = performance.now()
        // Throttle micro-perforation ticks so rapid rips sound like crisp paper teeth, never buzzing
        if (now - lastSnapAudioRef.current < 26) return
        lastSnapAudioRef.current = now
        const ratio = total > 0 ? snapped / total : 0.5
        soundEngine.playTick(0.32 + ratio * 0.68)
        soundEngine.vibrate(5)
    }, [])

    const shaderStyle: React.CSSProperties = {
        position: 'absolute',
        inset: 0,
        width,
        height,
    }

    const renderShaderLayer = (isStub: boolean) => (
        <>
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
            {/* Soft full-surface luminous reading glaze + top/bottom readability scrims over grainy shader */}
            <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-0'
                style={{
                    background: isStub
                        ? `linear-gradient(155deg, ${theme.colorFront}a8 0%, ${theme.colorFront}55 50%, ${theme.colorFront}96 100%)`
                        : `linear-gradient(122deg, ${theme.colorFront}9e 0%, ${theme.colorFront}48 54%, ${theme.colorFront}66 100%)`,
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.62), inset 0 -1px 0 rgba(0,0,0,0.16)',
                }}
            />
            {!isStub && (
                <>
                    <div
                        aria-hidden='true'
                        className='pointer-events-none absolute inset-x-0 top-0 h-[30%]'
                        style={{
                            background: `linear-gradient(to bottom, ${theme.colorFront}e6 0%, ${theme.colorFront}8c 58%, transparent 100%)`,
                        }}
                    />
                    <div
                        aria-hidden='true'
                        className='pointer-events-none absolute inset-x-0 bottom-0 h-[27%]'
                        style={{
                            background: `linear-gradient(to top, ${theme.colorFront}eb 0%, ${theme.colorFront}99 58%, transparent 100%)`,
                        }}
                    />
                </>
            )}
        </>
    )

    const stampAccent = validatedStamp?.accentColor || '#047857'
    const compactStamp = width < 440

    return (
        <div className='w-full flex justify-center drop-shadow-[0_30px_60px_rgba(0,0,0,0.72)]'>
            <TearTicket
                orientation='horizontal'
                width={width}
                height={height}
                stubSize={stubSize}
                radius={cornerRadius}
                notch={notchRadius}
                holes={14}
                holeSize={Math.max(5, Math.round(width * 0.0095))}
                roughness={0.85}
                tearAngle={24}
                stretch={25}
                resistance={0.36}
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
                borderWidth={1.35}
                recenter={true}
                keepBodyVivid={true}
                disabled={disabled}
                torn={torn}
                onBridgeSnap={handleBridgeSnap}
                onDetach={onDetach}
                onTear={onTear}
                ariaLabel={ariaLabel}
                bodyBackgroundLayer={renderShaderLayer(false)}
                stubBackgroundLayer={renderShaderLayer(true)}
                stub={
                    <div
                        className='relative w-full h-full flex items-center justify-center select-none overflow-hidden'
                        style={{ color: theme.inkColor }}
                    >
                        {/* Crisp recessed perforation groove + luminous edge highlight + dashed tear seam */}
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute left-0 top-0 bottom-0 w-4'
                            style={{
                                background:
                                    'linear-gradient(to right, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.34) 28%, transparent 100%)',
                            }}
                        />
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute left-[3px] top-4 bottom-4 w-px'
                            style={{
                                background:
                                    'linear-gradient(to bottom, transparent, rgba(255,255,255,0.78) 15%, rgba(255,255,255,0.78) 85%, transparent)',
                            }}
                        />
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute left-[1px] top-5 bottom-5 w-[2px]'
                            style={{
                                backgroundImage: `repeating-linear-gradient(to bottom, ${theme.inkColor}72 0 7px, transparent 7px 14px)`,
                            }}
                        />

                        {/* Animated diagonal sheen affordance inviting the user to grab & tear */}
                        {!disabled && !torn && (
                            <div
                                aria-hidden='true'
                                className='tt-stub-shimmer-band pointer-events-none absolute -inset-x-8 top-0 h-[44%]'
                                style={{
                                    background:
                                        'linear-gradient(to bottom, transparent 0%, rgba(255,255,255,0.58) 50%, transparent 100%)',
                                }}
                            />
                        )}

                        {/* Clean, collision-free vertical stub action label + tactile outward pull chevrons */}
                        <div className='relative z-10 flex items-center gap-2 pl-1.5'>
                            <span
                                className='font-black uppercase whitespace-nowrap'
                                style={{
                                    writingMode: 'vertical-rl',
                                    fontSize: Math.max(16, Math.round(TICKET_LAYOUT.stubSize * width * 0.46)),
                                    letterSpacing: '0.06em',
                                    textShadow: '0 1px 0 rgba(255,255,255,0.55)',
                                }}
                            >
                                {stubLabel}
                            </span>
                            {!disabled && (
                                <div className='flex flex-col items-center gap-1.5'>
                                    <span
                                        className='font-mono font-extrabold uppercase whitespace-nowrap'
                                        style={{
                                            writingMode: 'vertical-rl',
                                            fontSize: Math.max(9, Math.round(width * 0.015)),
                                            letterSpacing: '0.16em',
                                            color: theme.secondaryInkColor,
                                        }}
                                    >
                                        {stubHint}
                                    </span>
                                    {/* Crisp double chevron pull cue */}
                                    <svg
                                        aria-hidden='true'
                                        width={Math.max(12, Math.round(width * 0.022))}
                                        height={Math.max(12, Math.round(width * 0.022))}
                                        viewBox='0 0 16 16'
                                        fill='none'
                                        className='block tt-stub-nudge shrink-0'
                                        style={{ color: theme.inkColor }}
                                    >
                                        <path
                                            d='M3.5 3.5L8 8L3.5 12.5M8.5 3.5L13 8L8.5 12.5'
                                            stroke='currentColor'
                                            strokeWidth='2'
                                            strokeLinecap='round'
                                            strokeLinejoin='round'
                                        />
                                    </svg>
                                </div>
                            )}
                        </div>
                    </div>
                }
            >
                <div className='relative w-full h-full select-none' style={{ color: theme.inkColor }}>
                    {/* Subtle perforation shadow on right edge of body */}
                    <div
                        aria-hidden='true'
                        className='pointer-events-none absolute right-0 top-0 bottom-0 w-3'
                        style={{
                            background: 'linear-gradient(to left, rgba(0,0,0,0.10), transparent)',
                        }}
                    />

                    {/* Subtle non-colliding corner watermark tag tucked in top-right of spacious body */}
                    {watermark && (
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute font-mono font-black uppercase tracking-[0.14em] tabular-nums'
                            style={{
                                right: Math.max(14, Math.round(pad * 0.85)),
                                top: labelTop,
                                fontSize: Math.max(10, Math.round(width * 0.016)),
                                color: theme.secondaryInkColor,
                                opacity: 0.72,
                            }}
                        >
                            {watermark}
                        </div>
                    )}

                    {/* Top Presenter + Event */}
                    <div
                        className='absolute uppercase font-extrabold tracking-[0.05em]'
                        style={{
                            left: pad,
                            top: labelTop,
                            fontSize: labelSize,
                            lineHeight: `${labelLead}px`,
                        }}
                    >
                        <div style={{ color: theme.secondaryInkColor }}>{presenter}</div>
                        <div style={{ textShadow: '0 1px 0 rgba(255,255,255,0.45)' }}>{event}</div>
                    </div>

                    {/* Hero Display Title */}
                    <div
                        className='absolute font-black uppercase'
                        style={{
                            left: pad,
                            top: nameTop,
                            fontSize: baseNameSize * titleScale,
                            lineHeight: `${baseNameLead * titleScale}px`,
                            letterSpacing: '-0.028em',
                            textShadow: '0 1px 0 rgba(255,255,255,0.48)',
                        }}
                    >
                        {lines.map((line, idx) => (
                            <div key={idx}>{line}</div>
                        ))}
                    </div>

                    {/* Bottom Specs / Metadata Row */}
                    <div
                        className='absolute uppercase font-extrabold whitespace-nowrap flex items-center gap-2'
                        style={{
                            left: pad,
                            top: footerTop,
                            fontSize: Math.max(10.5, TICKET_LAYOUT.footerSize * width * 0.92),
                            letterSpacing: '0.035em',
                            color: theme.inkColor,
                        }}
                    >
                        <span>{footerLeft}</span>
                        <span aria-hidden='true' style={{ opacity: 0.55 }}>
                            ·
                        </span>
                        <span className='font-mono'>{footerRight}</span>
                    </div>

                    {/* Razor-Sharp Post-Tear Embossed Validated Stamp Overlay */}
                    <AnimatePresence>
                        {torn && validatedStamp && (
                            <motion.div
                                initial={
                                    reduced
                                        ? { opacity: 0 }
                                        : { opacity: 0, scale: 1.38, rotate: -13 }
                                }
                                animate={{ opacity: 1, scale: 1, rotate: -7 }}
                                exit={{ opacity: 0, scale: 0.96 }}
                                transition={
                                    reduced
                                        ? { duration: 0.16 }
                                        : { type: 'spring', stiffness: 420, damping: 24, mass: 0.72 }
                                }
                                style={{
                                    right: Math.max(18, Math.round(pad * 0.9)),
                                    top: Math.round(height * 0.37),
                                }}
                                className='pointer-events-none absolute z-20'
                            >
                                <div
                                    className='rounded-xl border-2 px-3.5 py-2 backdrop-blur-md whitespace-nowrap'
                                    style={{
                                        borderColor: stampAccent,
                                        backgroundColor: 'rgba(255, 255, 255, 0.96)',
                                        boxShadow: `0 12px 28px -6px rgba(0,0,0,0.36), inset 0 0 0 2px rgba(255,255,255,0.95), inset 0 0 0 3px ${stampAccent}55`,
                                    }}
                                >
                                    <div className='flex items-center gap-1.5'>
                                        <svg
                                            aria-hidden='true'
                                            width={compactStamp ? 13 : 15}
                                            height={compactStamp ? 13 : 15}
                                            viewBox='0 0 16 16'
                                            fill='none'
                                            style={{ color: stampAccent }}
                                            className='block shrink-0'
                                        >
                                            <circle cx='8' cy='8' r='6.5' stroke='currentColor' strokeWidth='1.75' />
                                            <path
                                                d='M5.1 8.15L7.1 10.15L11.1 5.95'
                                                stroke='currentColor'
                                                strokeWidth='1.85'
                                                strokeLinecap='round'
                                                strokeLinejoin='round'
                                            />
                                        </svg>
                                        <span
                                            className='font-black uppercase tracking-[0.15em]'
                                            style={{
                                                color: stampAccent,
                                                fontSize: compactStamp ? 10 : 12,
                                                lineHeight: 1.1,
                                            }}
                                        >
                                            {validatedStamp.title}
                                        </span>
                                    </div>
                                    {(validatedStamp.subtitle || validatedStamp.badge) && (
                                        <div
                                            className='mt-0.5 font-mono font-bold uppercase tracking-[0.09em]'
                                            style={{
                                                color: '#0f172a',
                                                fontSize: compactStamp ? 8.5 : 9.5,
                                                lineHeight: 1.25,
                                            }}
                                        >
                                            {validatedStamp.subtitle}
                                            {validatedStamp.subtitle && validatedStamp.badge ? ' · ' : ''}
                                            {validatedStamp.badge}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </TearTicket>
        </div>
    )
}

export default TearableShaderTicket
