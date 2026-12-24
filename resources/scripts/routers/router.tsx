import { routes as adminRoutes } from '@/routers/AdminDashboardRouter'
import { routes as clientRoutes } from '@/routers/DashboardRouter'
import { lazyLoad } from '@/routers/helpers'
import AuthenticatedRoutes from '@/routers/middleware/AuthenticatedRoutes'
import GuestRoutes from '@/routers/middleware/GuestRoutes'
import { ReactNode, lazy, useEffect } from 'react'
import { Outlet, RouteObject, createBrowserRouter, useLocation } from 'react-router-dom'

import { NotFound } from '@/components/elements/ScreenBlock'
import NavigationBar from '@/components/elements/navigation/NavigationBar'
import GlobalSnowfall from '@/components/elements/GlobalSnowfall'

import NavigationBarProvider from '@/components/NavigationBarProvider'


import GlobalBackground from '@/components/ui/GlobalBackground'
import { useSeasonalTheme } from '@/components/rewards/useSeasonalTheme'

const SNOWFALL_ROUTE_PATTERNS = [/^\/$/, /^\/dashboard\/?$/, /^\/rewards(?:\/|$)/, /^\/events(?:\/|$)/]
const REWARDS_SEASON_PATTERNS = [/^\/rewards(?:\/|$)/, /^\/events(?:\/|$)/]

const RouteGlobalBackground = () => {
    const { pathname } = useLocation()
    const isChristmas = useSeasonalTheme()
    const festive = isChristmas && REWARDS_SEASON_PATTERNS.some(re => re.test(pathname))
    return <GlobalBackground festive={festive} />
}

const RouteSnowfall = () => {
    const { pathname } = useLocation()
    const isChristmas = useSeasonalTheme()
    const shouldMount = SNOWFALL_ROUTE_PATTERNS.some(re => re.test(pathname))
    if (!shouldMount) return null
    const isRewardsRoute = REWARDS_SEASON_PATTERNS.some(re => re.test(pathname))
    return <GlobalSnowfall maxFlakes={isChristmas && isRewardsRoute ? 40 : 60} />
}

export type Route = {
    handle?: Handle
    children?: Route[]
} & Omit<RouteObject, 'handle' | 'children'>

export interface Handle {
    crumb: (data: any) => {
        to: string
        element: ReactNode
    }
}

const DeviceRedirect = () => {
    useEffect(() => {
        window.location.href = window.location.pathname + window.location.search
    }, [])
    return null
}

const router = createBrowserRouter([
    {
        path: '/auth',
        element: (
            <GuestRoutes>
                <GlobalBackground />
                <div className='relative z-10 min-h-screen'>
                    <Outlet />
                </div>
            </GuestRoutes>
        ),
        children: [
            {
                path: 'login',
                element: lazyLoad(
                    lazy(() => import('@/components/auth/LoginContainer'))
                ),
            },
            {
                path: 'register',
                element: lazyLoad(
                    lazy(() => import('@/components/auth/RegisterContainer'))
                ),
            },
        ],
    },
    {
        path: '/login',
        element: (
            <GuestRoutes>
                <GlobalBackground />
                <div className='relative z-10 min-h-screen'>
                    {lazyLoad(lazy(() => import('@/components/auth/LoginContainer')))}
                </div>
            </GuestRoutes>
        ),
    },
    {
        path: '/register',
        element: (
            <GuestRoutes>
                <GlobalBackground />
                <div className='relative z-10 min-h-screen'>
                    {lazyLoad(lazy(() => import('@/components/auth/RegisterContainer')))}
                </div>
            </GuestRoutes>
        ),
    },
    {
        path: '/',
        element: (
            <AuthenticatedRoutes>
                <NavigationBarProvider>
                    <div className='bg-black relative min-h-screen text-slate-900 dark:text-stone-100 selection:bg-blue-500/30'>
                        <RouteGlobalBackground />
                        <RouteSnowfall />
                        <div className='relative z-50'>
                            <NavigationBar />
                        </div>
                        <main className='relative z-10'>
                            <Outlet />
                        </main>
                    </div>
                </NavigationBarProvider>
            </AuthenticatedRoutes>
        ),
        children: [...clientRoutes, ...adminRoutes] as RouteObject[],
    },
    {
        path: '/guides/pterodactyl',
        element: (
            <div className='bg-black relative min-h-screen w-full overflow-x-clip text-stone-100 selection:bg-blue-500/30'>
                <GlobalBackground />
                <div className='relative z-10 w-full min-w-0'>
                    {lazyLoad(lazy(() => import('@/pages/guides/PterodactylGuidePage')))}
                </div>
            </div>
        ),
    },
    {
        path: '/templates',
        element: (
            <div className='bg-black relative min-h-screen w-full overflow-x-clip text-stone-100 selection:bg-blue-500/30'>
                <GlobalBackground />
                <div className='relative z-10 w-full min-w-0'>
                    {lazyLoad(lazy(() => import('@/components/sites/PublicTemplateGalleryPage')))}
                </div>
            </div>
        ),
    },
    {
        path: '/device',
        element: <DeviceRedirect />,
    },
    {
        path: '*',
        element: <NotFound full />,
    },
])

export default router