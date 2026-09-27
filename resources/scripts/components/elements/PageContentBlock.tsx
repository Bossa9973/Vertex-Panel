import { ReactNode, useEffect, useRef } from 'react'
import { CSSTransition } from 'react-transition-group'

import ContentContainer from '@/components/elements/ContentContainer'
import FlashMessageRender from '@/components/elements/FlashMessageRenderer'

export interface PageContentBlockProps {
    title?: string
    className?: string
    showFlashKey?: string
    children?: ReactNode
}

const PageContentBlock = ({
    title,
    showFlashKey,
    className,
    children,
}: PageContentBlockProps) => {
    const ref = useRef(null)

    useEffect(() => {
        if (title) {
            document.title = title
        }
    }, [title])

    return (
        <CSSTransition nodeRef={ref} timeout={150} classNames='fade' appear in>
            <div ref={ref}>
                <ContentContainer
                    className={`${className} min-h-[75vh]`}
                    padding
                >
                    {showFlashKey && (
                        <FlashMessageRender
                            byKey={showFlashKey}
                            className='mb-4'
                        />
                    )}
                    {children}
                </ContentContainer>
                <ContentContainer>
                    <div className='flex justify-between items-center pb-8'>
                        <p className='text-xs text-stone-500'>
                            &copy; 2020 - {new Date().getFullYear()}{' '}
                            <a
                                className='hover:text-stone-400 transition-colors'
                                href='https://vertexnodes.net'
                                target='_blank'
                                rel='noreferrer'
                            >
                                Vertex Cloud
                            </a>
                        </p>
                    </div>
                </ContentContainer>
            </div>
        </CSSTransition>
    )
}

export default PageContentBlock
