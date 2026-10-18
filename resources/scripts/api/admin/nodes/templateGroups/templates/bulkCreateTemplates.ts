import http from '@/api/http'
import {
    Template,
    rawDataToTemplate,
} from '@/api/admin/nodes/templateGroups/getTemplateGroups'

export interface BulkTemplateItem {
    name: string
    vmid: number
    hidden?: boolean
}

const bulkCreateTemplates = async (
    nodeId: number,
    groupUuid: string,
    templates: BulkTemplateItem[]
): Promise<Template[]> => {
    const {
        data: { data },
    } = await http.post(
        `/api/admin/nodes/${nodeId}/template-groups/${groupUuid}/templates/bulk`,
        { templates }
    )

    return (data || []).map(rawDataToTemplate)
}

export default bulkCreateTemplates
