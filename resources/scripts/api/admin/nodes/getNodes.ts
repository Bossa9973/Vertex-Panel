import http, { PaginatedResult, getPaginationSet } from '@/api/http'
import { Node, rawDataToNode } from '@/api/admin/nodes/nodeTransformers'

export type { Node }
export { rawDataToNode }

export type NodeResponse = PaginatedResult<Node>

export interface QueryParams {
    query?: string | null
    cotermId?: number | null
    id?: number | number[] | string | string[]
    page?: number
    perPage?: number
}

const getNodes = async ({
    query,
    cotermId,
    id,
    perPage = 50,
    ...params
}: QueryParams): Promise<NodeResponse> => {
    const { data } = await http.get('/api/admin/nodes', {
        params: {
            'filter[*]': query,
            'filter[coterm_id]': cotermId === null ? '' : cotermId,
            'filter[id]': id
                ? Array.isArray(id)
                    ? id.join(',')
                    : id
                : undefined,
            ...params,
        },
    })

    return {
        items: (data.data || []).map((datum: any) => rawDataToNode(datum)),
        pagination: getPaginationSet(data.meta.pagination),
    }
}

export default getNodes

