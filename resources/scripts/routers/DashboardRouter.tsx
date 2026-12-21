import { routes as serverRoutes } from '@/routers/ServerRouter'
import TransitionRouter from '@/routers/TransitionRouter'
import { lazyLoad } from '@/routers/helpers'
import { Route } from '@/routers/router'
import { lazy, useContext, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { NavigationBarContext } from '@/components/elements/navigation/NavigationBar'
import DashboardContainer from '@/components/dashboard/DashboardContainer'
import PageVisibilityGuard from '@/components/elements/PageVisibilityGuard'
import { useStoreState } from '@/state'
import { PageVisibilityKey, usePageVisibility } from '@/util/usePageVisibility'

export const routes: Route[] = [
    {
        index: true,
        element: lazyLoad(lazy(() => import('@/routers/DashboardRouter'))),
    },
    {
        path: 'dashboard',
        element: lazyLoad(lazy(() => import('@/routers/DashboardRouter'))),
    },
    {
        path: 'credits',
        element: (
            <PageVisibilityGuard pageKey='billing'>
                {lazyLoad(lazy(() => import('@/components/dashboard/CreditsContainer')))}
            </PageVisibilityGuard>
        ),
    },
    {
        path: 'earn',
        element: (
            <PageVisibilityGuard pageKey='earn'>
                {lazyLoad(lazy(() => import('@/components/dashboard/EarnBoltsContainer')))}
            </PageVisibilityGuard>
        ),
    },
    {
        path: 'rewards',
        element: (
            <PageVisibilityGuard pageKey='rewards'>
                {lazyLoad(lazy(() => import('@/components/rewards/RewardsContainer')))}
            </PageVisibilityGuard>
        ),
    },
    {
        path: 'events/2027',
        element: (
            <PageVisibilityGuard pageKey='event_2027'>
                {lazyLoad(lazy(() => import('@/components/rewards/Advent2027Container')))}
            </PageVisibilityGuard>
        ),
    },
    {
        path: 'account',
        element: lazyLoad(lazy(() => import('@/components/dashboard/AccountContainer'))),
    },
    {
        path: 'reseller',
        element: (
            <PageVisibilityGuard pageKey='reseller'>
                {lazyLoad(lazy(() => import('@/components/reseller/ResellerHubContainer')))}
            </PageVisibilityGuard>
        ),
    },
    {
        path: 'sites',
        element: (
            <PageVisibilityGuard pageKey='sites'>
                {lazyLoad(lazy(() => import('@/components/sites/SitesHubContainer')))}
            </PageVisibilityGuard>
        ),
    },
    {
        path: 'pay/:uuid',
        element: lazyLoad(lazy(() => import('@/components/reseller/PublicPaymentCheckoutContainer'))),
    },
    // Pterodactyl one-click deploy page
    {
        path: 'deploy/pterodactyl',
        element: lazyLoad(lazy(() => import('@/pages/deploy/PterodactylDeployPage'))),
    },
    // Pterodactyl deploy status tracker (redirected here after order is placed)
    {
        path: 'deploy/pterodactyl/:deployId',
        element: lazyLoad(lazy(() => import('@/pages/deploy/PterodactylStatusPage'))),
    },
    // Free VPS activity check claim landing route
    {
        path: 'activity/claim',
        element: lazyLoad(lazy(() => import('@/pages/activity/ActivityClaimPage'))),
    },
    ...serverRoutes,
]


const DashboardRouter = () => {
    const { setRoutes } = useContext(NavigationBarContext)
    const { t: tStrings } = useTranslation('strings')
    const user = useStoreState(s => s.user.data)
    const isReseller = Boolean(user?.is_reseller || user?.rootAdmin || user?.root_admin)
    const { visibility, isAdmin } = usePageVisibility()

    useEffect(() => {
        const allNavItems: Array<{ name: string; path: string; end?: boolean; visibilityKey?: PageVisibilityKey }> = [
            {
                name: 'Dashboard',
                path: '/',
                end: true,
            },
            {
                name: 'Billing & BOLTs',
                path: '/credits',
                visibilityKey: 'billing',
            },
            {
                name: 'Earn BOLTs',
                path: '/earn',
                visibilityKey: 'earn',
            },
            {
                name: 'Rewards',
                path: '/rewards',
                visibilityKey: 'rewards',
            },
            {
                name: '2027 Event',
                path: '/events/2027',
                visibilityKey: 'event_2027',
            },
            {
                name: 'Websites',
                path: '/sites',
                visibilityKey: 'sites',
            },
            ...(isReseller ? [
                {
                    name: 'Reseller Hub',
                    path: '/reseller',
                    visibilityKey: 'reseller' as PageVisibilityKey,
                },
            ] : []),
        ]

        const navRoutes = allNavItems
            .filter(item => !item.visibilityKey || isAdmin || !visibility[item.visibilityKey])
            .map(({ name, path, end }) => ({ name, path, end }))

        setRoutes(navRoutes)
    }, [isReseller, isAdmin, visibility, setRoutes])

    return (
        <>
            <TransitionRouter>
                <DashboardContainer />
            </TransitionRouter>
        </>
    )
}

export default DashboardRouter