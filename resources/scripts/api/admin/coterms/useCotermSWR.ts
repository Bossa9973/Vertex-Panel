import { Optimistic } from '@/lib/swr'
import { useParams } from 'react-router-dom'
import useSWR, { Key, SWRResponse } from 'swr'

import getCoterm from '@/api/admin/coterms/getCoterm'
import { Coterm } from '@/api/admin/coterms/getCoterms'


export const getKey = (id: number): Key => ['admin.coterms', id]

const useCotermSWR = () => {
    const { cotermId, id: paramId } = useParams()
    const rawId = cotermId || paramId
    const id = rawId ? parseInt(rawId) : NaN

    return useSWR<Coterm>(!isNaN(id) && id > 0 ? getKey(id) : null, () => getCoterm(id)) as Optimistic<SWRResponse<Coterm, any>>
}

export default useCotermSWR