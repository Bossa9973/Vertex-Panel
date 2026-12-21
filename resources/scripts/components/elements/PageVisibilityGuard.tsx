import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EyeOff } from 'lucide-react'
import { NotFound } from '@/components/elements/ScreenBlock'
import ContentContainer from '@/components/elements/ContentContainer'
import { PageVisibilityKey, usePageVisibility } from '@/util/usePageVisibility'

interface Props {
    pageKey: PageVisibilityKey
    children: React.ReactNode
}

export const PageVisibilityGuard: React.FC<Props> = ({ pageKey, children }) => {
    const navigate = useNavigate()
    const { isAdmin, isHiddenFromCurrentUser, isHiddenFromNormalUsers } = usePageVisibility()

    if (isHiddenFromCurrentUser(pageKey)) {
        return <NotFound full onBack={() => navigate('/')} />
    }

    if (isAdmin && isHiddenFromNormalUsers(pageKey)) {
        return (
            <>
                <ContentContainer className='pt-4 -mb-2'>
                    <div
                        role='status'
                        className='inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-900/80 border border-white/10 text-xs text-accent-600 font-sans'
                    >
                        <EyeOff className='w-3.5 h-3.5 text-amber-400 shrink-0' aria-hidden='true' />
                        <span>Hidden from normal users (404)</span>
                        <span className='text-white/20' aria-hidden='true'>·</span>
                        <Link
                            to='/admin/maintenance'
                            className='text-accent-700 hover:text-foreground underline underline-offset-2 transition-colors'
                        >
                            Manage
                        </Link>
                    </div>
                </ContentContainer>
                {children}
            </>
        )
    }

    return <>{children}</>
}

export default PageVisibilityGuard
