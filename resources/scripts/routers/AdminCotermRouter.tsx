import getCoterm from '@/api/admin/coterms/getCoterm'
import { getKey } from '@/api/admin/coterms/useCotermSWR'
import { lazyLoad, query } from '@/routers/helpers'
import { Route } from '@/routers/router'
import { lazy } from 'react'


export const routes: Route[] = [
    {
        path: 'coterms',
        children: [
            {
                index: true,
                element: lazyLoad(
                    lazy(
                        () =>
                            import('@/components/admin/coterms/CotermContainer')
                    )
                ),
            },
            {
                path: ':cotermId',
                loader: async ({ params }) => {
                    try {
                        const id = parseInt(params.cotermId || params.id!)
                        if (isNaN(id)) return null
                        const coterm = await query(getKey(id), () => getCoterm(id))
                        return coterm
                    } catch (error) {
                        return null
                    }
                },
                element: lazyLoad(
                    lazy(
                        () =>
                            import(
                                '@/components/admin/coterms/CotermDetailsContainer'
                            )
                    )
                ),
            },
        ],
    },
]