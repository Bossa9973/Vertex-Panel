import React from 'react'
import { Sparkles as SparklesComp } from '@/components/ui/sparkles'

export interface GlobalBackgroundProps {
    festive?: boolean
}

export const GlobalBackground: React.FC<GlobalBackgroundProps> = ({ festive = false }) => {
    // Festive ellipse border: #1F8A63 mixed 22% over #3131f5 => #2d45d5
    const ellipseBorderColor = festive ? '#2d45d5' : '#3131f5'
    const sparkleColors = festive
        ? ['#F5F8FF', '#EBCB6F', '#4ade80', '#1F8A63']
        : ['#22c55e', '#10b981', '#4ade80', '#86efac']
    const sparkleShadow = festive
        ? '[filter:drop-shadow(0_0_5px_rgba(235,203,111,0.55))]'
        : '[filter:drop-shadow(0_0_5px_rgba(34,197,94,0.8))]'

    return (
        <div className='fixed inset-0 pointer-events-none z-0 overflow-hidden select-none bg-black'>
            {/* 1. Sparkles / Snowflakes Top Layer */}
            <div className={`absolute top-0 left-0 right-0 h-[600px] w-full overflow-hidden [mask-image:radial-gradient(50%_50%,white,transparent)] pointer-events-none z-0 ${sparkleShadow}`}>
                <SparklesComp
                    id={festive ? 'global-space-sparkles-festive' : 'global-space-sparkles'}
                    density={1800}
                    direction='bottom'
                    speed={1}
                    color={sparkleColors}
                    className='absolute inset-x-0 bottom-0 h-full w-full [mask-image:radial-gradient(50%_50%,white,transparent_85%)]'
                />
            </div>

            {/* 2. Dual Ellipses Background Glow Layer */}
            <div className='absolute left-0 top-[-114px] w-full h-full flex flex-col items-start justify-start overflow-hidden p-0 z-0 pointer-events-none'>
                <div className='w-full'>
                    <div
                        className='absolute left-[-568px] right-[-568px] top-0 h-[2053px] flex-none rounded-full'
                        style={{
                            border: `200px solid ${ellipseBorderColor}`,
                            filter: 'blur(92px)',
                            WebkitFilter: 'blur(92px)',
                            opacity: 0.25,
                        }}
                    />
                </div>
            </div>

            {/* 3. Radial Gradient Background Layer */}
            {festive ? (
                <div
                    className='absolute inset-0 w-full h-full z-0 pointer-events-none'
                    style={{
                        backgroundImage:
                            'radial-gradient(circle at 82% 42%, rgba(179, 38, 62, 0.28) 0%, transparent 56%), radial-gradient(circle at 18% 48%, rgba(31, 138, 99, 0.28) 0%, transparent 56%), radial-gradient(circle at center, #206ce8 0%, transparent 70%)',
                        opacity: 0.5,
                    }}
                />
            ) : (
                <div
                    className='absolute top-0 left-[10%] right-[10%] w-[80%] h-full z-0 pointer-events-none'
                    style={{
                        backgroundImage: `radial-gradient(circle at center, #206ce8 0%, transparent 70%)`,
                        opacity: 0.5,
                        mixBlendMode: 'multiply',
                    }}
                />
            )}
        </div>
    )
}

export default GlobalBackground
