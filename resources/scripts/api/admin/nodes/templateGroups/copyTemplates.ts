import http from '@/api/http'
import {
    TemplateGroup,
    rawDataToTemplateGroup,
} from '@/api/admin/nodes/templateGroups/getTemplateGroups'

export interface CopyTemplatesParameters {
    sourceNodeId: number
    mode?: 'merge' | 'replace'
    groupIds?: number[]
}

const copyTemplates = async (
    targetNodeId: number,
    parameters: CopyTemplatesParameters
): Promise<TemplateGroup[]> => {
    const {
        data: { data },
    } = await http.post(`/api/admin/nodes/${targetNodeId}/copy-templates`, {
        source_node_id: parameters.sourceNodeId,
        mode: parameters.mode ?? 'merge',
        group_ids: parameters.groupIds,
    })

    return data.map(rawDataToTemplateGroup)
}

export default copyTemplates
