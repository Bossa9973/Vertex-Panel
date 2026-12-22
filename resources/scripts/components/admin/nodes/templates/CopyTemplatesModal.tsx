import useFlash from '@/util/useFlash'
import useNotify from '@/util/useNotify'
import {
    CheckIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    DocumentDuplicateIcon,
} from '@heroicons/react/20/solid'
import { useEffect, useMemo, useState } from 'react'

import { Node } from '@/api/admin/nodes/getNodes'
import copyTemplates from '@/api/admin/nodes/templateGroups/copyTemplates'
import createTemplateGroup from '@/api/admin/nodes/templateGroups/createTemplateGroup'
import getTemplateGroups, {
    TemplateGroup,
} from '@/api/admin/nodes/templateGroups/getTemplateGroups'
import bulkCreateTemplates, {
    BulkTemplateItem,
} from '@/api/admin/nodes/templateGroups/templates/bulkCreateTemplates'
import useTemplateGroupsSWR from '@/api/admin/nodes/templateGroups/useTemplateGroupsSWR'
import useNodesSWR from '@/api/admin/nodes/useNodesSWR'
import { httpErrorToHuman } from '@/api/http'

import FlashMessageRender from '@/components/elements/FlashMessageRenderer'
import Modal from '@/components/elements/Modal'
import Spinner from '@/components/elements/Spinner'

interface Props {
    open: boolean
    onClose: () => void
    targetNode?: Node | null
    currentNodeId?: number
    onSuccess?: (groups: TemplateGroup[]) => void
}

type TabType = 'clone' | 'export' | 'import'

const CopyTemplatesModal = ({
    open,
    onClose,
    targetNode,
    currentNodeId,
    onSuccess,
}: Props) => {
    const notify = useNotify()
    const { clearFlashes, clearAndAddHttpError } = useFlash()

    // Determine actual target node ID
    const effectiveTargetNodeId = targetNode?.id ?? currentNodeId ?? 0

    // SWR mutator for target node templates
    const { mutate: mutateTargetTemplates, data: targetNodeGroups } =
        useTemplateGroupsSWR(effectiveTargetNodeId)

    // Load available nodes to choose from
    const { data: nodesData } = useNodesSWR({ perPage: 100 })
    const allNodes: Node[] = nodesData?.items ?? []
    const eligibleSourceNodes = allNodes.filter(
        n => n.id !== effectiveTargetNodeId
    )

    const [activeTab, setActiveTab] = useState<TabType>('clone')
    const [selectedSourceNodeId, setSelectedSourceNodeId] = useState<number | null>(
        null
    )
    const [sourceGroups, setSourceGroups] = useState<TemplateGroup[]>([])
    const [loadingSourceGroups, setLoadingSourceGroups] = useState(false)
    const [selectedGroupIds, setSelectedGroupIds] = useState<number[]>([])
    const [copyMode, setCopyMode] = useState<'merge' | 'replace'>('merge')
    const [submitting, setSubmitting] = useState(false)

    // Export tab states
    const [exportFormat, setExportFormat] = useState<'plain' | 'colon' | 'json'>(
        'plain'
    )
    const [copiedText, setCopiedText] = useState(false)

    // Import tab states
    const [importRawText, setImportRawText] = useState('')
    const [targetGroupId, setTargetGroupId] = useState<number | 'new'>('new')
    const [newGroupName, setNewGroupName] = useState('Linux')
    const [importing, setImporting] = useState(false)

    // Pre-select first eligible source node on open
    useEffect(() => {
        if (open && eligibleSourceNodes.length > 0 && selectedSourceNodeId === null) {
            setSelectedSourceNodeId(eligibleSourceNodes[0].id)
        }
    }, [open, eligibleSourceNodes.length])

    // Load source node templates whenever selectedSourceNodeId changes
    useEffect(() => {
        if (!selectedSourceNodeId) {
            setSourceGroups([])
            return
        }

        setLoadingSourceGroups(true)
        getTemplateGroups(selectedSourceNodeId)
            .then(groups => {
                setSourceGroups(groups)
                setSelectedGroupIds(groups.map(g => g.id))
            })
            .catch(err => {
                console.error('Failed to load source node templates:', err)
                setSourceGroups([])
            })
            .finally(() => setLoadingSourceGroups(false))
    }, [selectedSourceNodeId])

    // Calculate total templates in source groups
    const totalSourceTemplatesCount = useMemo(() => {
        return sourceGroups.reduce(
            (acc, g) => acc + (g.templates?.length || 0),
            0
        )
    }, [sourceGroups])

    // Selected templates count
    const selectedTemplatesCount = useMemo(() => {
        return sourceGroups
            .filter(g => selectedGroupIds.includes(g.id))
            .reduce((acc, g) => acc + (g.templates?.length || 0), 0)
    }, [sourceGroups, selectedGroupIds])

    // Generate formatted export text from current or source node
    const exportPreviewText = useMemo(() => {
        const groupsToExport =
            targetNodeGroups && targetNodeGroups.length > 0
                ? targetNodeGroups
                : sourceGroups

        if (!groupsToExport || groupsToExport.length === 0) {
            return 'No templates found on this node.'
        }

        if (exportFormat === 'json') {
            const data = groupsToExport.map(g => ({
                group: g.name,
                templates: (g.templates || []).map(t => ({
                    id: t.id,
                    vmid: t.vmid,
                    name: t.name,
                    hidden: t.hidden,
                })),
            }))
            return JSON.stringify(data, null, 2)
        }

        return groupsToExport
            .map(g => {
                const header = `[${g.name}]`
                const items = (g.templates || []).map(t =>
                    exportFormat === 'colon'
                        ? `${t.vmid}: ${t.name}`
                        : `${t.vmid} - ${t.name}`
                )
                return [header, ...items].join('\n')
            })
            .join('\n\n')
    }, [targetNodeGroups, sourceGroups, exportFormat])

    // Parse pasted lines for manual import
    const parsedImportItems = useMemo<BulkTemplateItem[]>(() => {
        if (!importRawText.trim()) return []
        const lines = importRawText.split('\n')
        const items: BulkTemplateItem[] = []

        for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed || trimmed.startsWith('[') || trimmed.startsWith('#')) {
                continue
            }

            // Patterns supported:
            // 1. "100 - Ubuntu 22.04 LTS" or "100: Ubuntu 22.04 LTS" or "100 Ubuntu 22.04 LTS"
            const matchVmidFirst = trimmed.match(/^(\d{3,9})\s*[-:,\s]\s*(.+)$/)
            if (matchVmidFirst) {
                items.push({
                    vmid: parseInt(matchVmidFirst[1], 10),
                    name: matchVmidFirst[2].trim(),
                })
                continue
            }

            // 2. "Ubuntu 22.04 LTS - 100" or "Ubuntu 22.04 LTS (100)"
            const matchNameFirst = trimmed.match(
                /^(.+?)\s*[-:,(\[]\s*(\d{3,9})\s*[)\]]?$/
            )
            if (matchNameFirst) {
                items.push({
                    vmid: parseInt(matchNameFirst[2], 10),
                    name: matchNameFirst[1].trim(),
                })
                continue
            }
        }

        return items
    }, [importRawText])

    // Copy to clipboard handler
    const handleCopyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text)
        setCopiedText(true)
        notify({
            id: 'copy-templates-clipboard',
            message: 'Template IDs and names copied to clipboard!',
            autoClose: 2000,
        })
        setTimeout(() => setCopiedText(false), 2000)
    }

    // Handle Direct Node-to-Node Copy Submit
    const handleExecuteCopy = async () => {
        if (!selectedSourceNodeId || !effectiveTargetNodeId) return

        clearFlashes('admin:node:copy-templates')
        setSubmitting(true)

        try {
            const updatedGroups = await copyTemplates(effectiveTargetNodeId, {
                sourceNodeId: selectedSourceNodeId,
                mode: copyMode,
                groupIds:
                    selectedGroupIds.length === sourceGroups.length
                        ? undefined
                        : selectedGroupIds,
            })

            mutateTargetTemplates(updatedGroups, false)
            if (onSuccess) onSuccess(updatedGroups)

            notify({
                id: 'copy-templates-success',
                message: `Successfully copied ${selectedTemplatesCount} template(s) to this node!`,
                autoClose: 3000,
            })

            onClose()
        } catch (error) {
            clearAndAddHttpError({
                key: 'admin:node:copy-templates',
                error,
            })
            notify({
                id: 'copy-templates-error',
                color: 'red',
                message: httpErrorToHuman(error),
                autoClose: 5000,
            })
        } finally {
            setSubmitting(false)
        }
    }

    // Handle Manual Bulk Text Import Submit
    const handleExecuteImport = async () => {
        if (parsedImportItems.length === 0 || !effectiveTargetNodeId) return

        clearFlashes('admin:node:copy-templates')
        setImporting(true)

        try {
            let activeGroup: TemplateGroup | undefined

            if (targetGroupId === 'new') {
                const groupName = newGroupName.trim() || 'Linux'
                activeGroup = await createTemplateGroup(effectiveTargetNodeId, {
                    name: groupName,
                    hidden: false,
                })
            } else {
                activeGroup = (targetNodeGroups || []).find(
                    g => g.id === targetGroupId
                )
            }

            if (!activeGroup) {
                throw new Error('Please select or create a template group.')
            }

            const createdTemplates = await bulkCreateTemplates(
                effectiveTargetNodeId,
                activeGroup.uuid,
                parsedImportItems
            )

            // Refresh target node groups
            const refreshed = await getTemplateGroups(effectiveTargetNodeId)
            mutateTargetTemplates(refreshed, false)
            if (onSuccess) onSuccess(refreshed)

            notify({
                id: 'import-templates-success',
                message: `Imported ${createdTemplates.length} template(s) successfully!`,
                autoClose: 3000,
            })

            onClose()
        } catch (error) {
            clearAndAddHttpError({
                key: 'admin:node:copy-templates',
                error,
            })
            notify({
                id: 'import-templates-error',
                color: 'red',
                message: httpErrorToHuman(error),
                autoClose: 5000,
            })
        } finally {
            setImporting(false)
        }
    }

    return (
        <Modal open={open} onClose={onClose}>
            <Modal.Header>
                <div className='flex items-center justify-center gap-2'>
                    <DocumentDuplicateIcon className='w-6 h-6 text-blue-400' />
                    <Modal.Title>Copy Node Templates</Modal.Title>
                </div>
                <p className='text-xs text-gray-400 text-center mt-1'>
                    Duplicate template names, VMIDs, and categories between Proxmox nodes
                </p>

                {/* Tab switcher */}
                <div className='flex items-center justify-center gap-1.5 mt-4 bg-accent-200 p-1 rounded-xl border border-white/5'>
                    <button
                        type='button'
                        onClick={() => setActiveTab('clone')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                            activeTab === 'clone'
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        From Another Node
                    </button>
                    <button
                        type='button'
                        onClick={() => setActiveTab('export')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                            activeTab === 'export'
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        Copy IDs & Names
                    </button>
                    <button
                        type='button'
                        onClick={() => setActiveTab('import')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                            activeTab === 'import'
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        Import from Text
                    </button>
                </div>
            </Modal.Header>

            <Modal.Body>
                <FlashMessageRender
                    className='mb-4'
                    byKey='admin:node:copy-templates'
                />

                {/* TAB 1: CLONE / COPY FROM ANOTHER NODE */}
                {activeTab === 'clone' && (
                    <div className='space-y-4 text-sm'>
                        <div>
                            <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5'>
                                Source Node (Copy Templates From)
                            </label>
                            {eligibleSourceNodes.length === 0 ? (
                                <p className='text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl'>
                                    No other nodes available to copy templates from.
                                </p>
                            ) : (
                                <select
                                    value={selectedSourceNodeId ?? ''}
                                    onChange={e =>
                                        setSelectedSourceNodeId(
                                            parseInt(e.target.value, 10)
                                        )
                                    }
                                    className='w-full px-3 py-2.5 rounded-xl border border-neutral-700 bg-neutral-900 text-white text-xs font-medium focus:outline-none focus:border-blue-500'
                                >
                                    {eligibleSourceNodes.map(node => (
                                        <option key={node.id} value={node.id}>
                                            {node.name} (ID: {node.id}
                                            {node.locationCode ? ` • ${node.locationCode}` : ''}
                                            {node.locationName ? ` • ${node.locationName}` : ''})
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>

                        {/* Source Node Template Preview */}
                        <div>
                            <div className='flex items-center justify-between mb-1.5'>
                                <label className='text-xs font-bold uppercase tracking-wider text-gray-400'>
                                    Templates on Source Node ({selectedTemplatesCount} selected)
                                </label>
                                {sourceGroups.length > 0 && (
                                    <button
                                        type='button'
                                        onClick={() => {
                                            if (
                                                selectedGroupIds.length ===
                                                sourceGroups.length
                                            ) {
                                                setSelectedGroupIds([])
                                            } else {
                                                setSelectedGroupIds(
                                                    sourceGroups.map(g => g.id)
                                                )
                                            }
                                        }}
                                        className='text-[11px] text-blue-400 hover:text-blue-300 font-semibold'
                                    >
                                        {selectedGroupIds.length ===
                                        sourceGroups.length
                                            ? 'Deselect All'
                                            : 'Select All'}
                                    </button>
                                )}
                            </div>

                            {loadingSourceGroups ? (
                                <div className='py-8 text-center bg-neutral-900/40 rounded-xl border border-neutral-800'>
                                    <Spinner />
                                    <p className='text-xs text-gray-400 mt-2'>
                                        Loading templates from node...
                                    </p>
                                </div>
                            ) : sourceGroups.length === 0 ? (
                                <div className='p-4 text-center bg-neutral-900/40 rounded-xl border border-neutral-800 text-xs text-gray-400'>
                                    This source node does not have any template groups configured yet.
                                </div>
                            ) : (
                                <div className='space-y-2 max-h-56 overflow-y-auto pr-1'>
                                    {sourceGroups.map(group => {
                                        const isSelected = selectedGroupIds.includes(
                                            group.id
                                        )
                                        return (
                                            <div
                                                key={group.id}
                                                onClick={() => {
                                                    if (isSelected) {
                                                        setSelectedGroupIds(
                                                            selectedGroupIds.filter(
                                                                id => id !== group.id
                                                            )
                                                        )} else {
                                                        setSelectedGroupIds([
                                                            ...selectedGroupIds,
                                                            group.id,
                                                        ])
                                                    }
                                                }}
                                                className={`p-3 rounded-xl border transition-all cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-blue-950/20 border-blue-500/40 text-white'
                                                        : 'bg-neutral-900/40 border-neutral-800 text-gray-400 hover:border-neutral-700'
                                                }`}
                                            >
                                                <div className='flex items-center justify-between'>
                                                    <div className='flex items-center gap-2'>
                                                        <input
                                                            type='checkbox'
                                                            checked={isSelected}
                                                            onChange={() => {}}
                                                            className='rounded text-blue-600 focus:ring-0 cursor-pointer'
                                                        />
                                                        <span className='font-semibold text-xs text-white'>
                                                            {group.name}
                                                        </span>
                                                    </div>
                                                    <span className='text-[10px] text-gray-400 font-mono'>
                                                        {group.templates?.length || 0} template(s)
                                                    </span>
                                                </div>

                                                {/* Mini pills of templates inside group */}
                                                {group.templates &&
                                                    group.templates.length > 0 && (
                                                        <div className='flex flex-wrap gap-1.5 mt-2'>
                                                            {group.templates.map(
                                                                tpl => (
                                                                    <span
                                                                        key={tpl.uuid}
                                                                        className='inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-800 text-[10px] text-gray-300 font-mono border border-neutral-700/60'
                                                                    >
                                                                        <strong className='text-amber-400 font-bold'>
                                                                            #{tpl.vmid}
                                                                        </strong>
                                                                        <span>{tpl.name}</span>
                                                                    </span>
                                                                )
                                                            )}
                                                        </div>
                                                    )}
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Copy Mode Selection */}
                        <div className='pt-2 border-t border-neutral-800'>
                            <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2'>
                                Copy Strategy
                            </label>
                            <div className='grid grid-cols-2 gap-2'>
                                <button
                                    type='button'
                                    onClick={() => setCopyMode('merge')}
                                    className={`p-3 rounded-xl border text-left transition-all ${
                                        copyMode === 'merge'
                                            ? 'bg-blue-600/[0.15] border-blue-500 text-white'
                                            : 'bg-neutral-900/60 border-neutral-800 text-gray-400 hover:text-white'
                                    }`}
                                >
                                    <div className='font-bold text-xs text-blue-400 flex items-center gap-1.5'>
                                        <span>Merge (Recommended)</span>
                                    </div>
                                    <p className='text-[10px] text-gray-400 mt-1 leading-tight'>
                                        Preserves current templates. Adds missing templates and updates matching VMIDs.
                                    </p>
                                </button>

                                <button
                                    type='button'
                                    onClick={() => setCopyMode('replace')}
                                    className={`p-3 rounded-xl border text-left transition-all ${
                                        copyMode === 'replace'
                                            ? 'bg-rose-600/[0.15] border-rose-500 text-white'
                                            : 'bg-neutral-900/60 border-neutral-800 text-gray-400 hover:text-white'
                                    }`}
                                >
                                    <div className='font-bold text-xs text-rose-400 flex items-center gap-1.5'>
                                        <span>Replace / Overwrite</span>
                                    </div>
                                    <p className='text-[10px] text-gray-400 mt-1 leading-tight'>
                                        Clears all existing templates on this node and duplicates the selected source templates.
                                    </p>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: EXPORT / CLIPBOARD */}
                {activeTab === 'export' && (
                    <div className='space-y-4 text-sm'>
                        <div className='flex items-center justify-between'>
                            <label className='text-xs font-bold uppercase tracking-wider text-gray-400'>
                                Template IDs & Names Format
                            </label>
                            <div className='flex items-center gap-1 bg-neutral-900 p-0.5 rounded-lg border border-neutral-800'>
                                <button
                                    type='button'
                                    onClick={() => setExportFormat('plain')}
                                    className={`px-2 py-1 text-[11px] rounded font-semibold ${
                                        exportFormat === 'plain'
                                            ? 'bg-blue-600 text-white'
                                            : 'text-gray-400 hover:text-white'
                                    }`}
                                >
                                    ID - Name
                                </button>
                                <button
                                    type='button'
                                    onClick={() => setExportFormat('colon')}
                                    className={`px-2 py-1 text-[11px] rounded font-semibold ${
                                        exportFormat === 'colon'
                                            ? 'bg-blue-600 text-white'
                                            : 'text-gray-400 hover:text-white'
                                    }`}
                                >
                                    ID: Name
                                </button>
                                <button
                                    type='button'
                                    onClick={() => setExportFormat('json')}
                                    className={`px-2 py-1 text-[11px] rounded font-semibold ${
                                        exportFormat === 'json'
                                            ? 'bg-blue-600 text-white'
                                            : 'text-gray-400 hover:text-white'
                                    }`}
                                >
                                    JSON
                                </button>
                            </div>
                        </div>

                        <div className='relative'>
                            <pre className='p-3.5 rounded-xl bg-neutral-950 border border-neutral-800 text-gray-200 text-xs font-mono max-h-60 overflow-y-auto whitespace-pre-wrap leading-relaxed'>
                                {exportPreviewText}
                            </pre>
                            <button
                                type='button'
                                onClick={() =>
                                    handleCopyToClipboard(exportPreviewText)
                                }
                                className='absolute top-2 right-2 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-medium flex items-center gap-1.5 shadow-md transition'
                            >
                                {copiedText ? (
                                    <>
                                        <CheckIcon className='w-4 h-4 text-emerald-400' />
                                        <span>Copied!</span>
                                    </>
                                ) : (
                                    <>
                                        <ClipboardDocumentIcon className='w-4 h-4 text-gray-300' />
                                        <span>Copy Text</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <p className='text-xs text-gray-400 leading-relaxed'>
                            Use this formatted text to quickly copy template IDs (VMIDs) and names for Proxmox cluster configurations or documentation.
                        </p>
                    </div>
                )}

                {/* TAB 3: IMPORT FROM TEXT */}
                {activeTab === 'import' && (
                    <div className='space-y-4 text-sm'>
                        <div>
                            <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5'>
                                Target Template Group
                            </label>
                            <div className='grid grid-cols-2 gap-2'>
                                <select
                                    value={targetGroupId}
                                    onChange={e => {
                                        const val = e.target.value
                                        setTargetGroupId(
                                            val === 'new' ? 'new' : parseInt(val, 10)
                                        )
                                    }}
                                    className='w-full px-3 py-2 rounded-xl border border-neutral-700 bg-neutral-900 text-white text-xs font-medium focus:outline-none focus:border-blue-500'
                                >
                                    <option value='new'>+ Create New Group...</option>
                                    {(targetNodeGroups || []).map(group => (
                                        <option key={group.id} value={group.id}>
                                            {group.name} ({group.templates?.length || 0} templates)
                                        </option>
                                    ))}
                                </select>

                                {targetGroupId === 'new' && (
                                    <input
                                        type='text'
                                        value={newGroupName}
                                        onChange={e => setNewGroupName(e.target.value)}
                                        placeholder='New group name (e.g. Linux)'
                                        className='w-full px-3 py-2 rounded-xl border border-neutral-700 bg-neutral-900 text-white text-xs font-medium focus:outline-none focus:border-blue-500'
                                    />
                                )}
                            </div>
                        </div>

                        <div>
                            <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5'>
                                Paste Template IDs and Names
                            </label>
                            <textarea
                                rows={6}
                                value={importRawText}
                                onChange={e => setImportRawText(e.target.value)}
                                placeholder={'100 - Ubuntu 22.04 LTS\n101: Debian 12 (Bookworm)\n102 - AlmaLinux 9\n200 - Windows Server 2022'}
                                className='w-full px-3 py-2.5 rounded-xl border border-neutral-700 bg-neutral-950 text-white font-mono text-xs focus:outline-none focus:border-blue-500'
                            />
                        </div>

                        {/* Live Parser Preview */}
                        <div>
                            <div className='flex items-center justify-between mb-1'>
                                <span className='text-xs font-bold uppercase tracking-wider text-gray-400'>
                                    Detected Templates ({parsedImportItems.length})
                                </span>
                            </div>
                            {parsedImportItems.length === 0 ? (
                                <p className='text-xs text-gray-500 italic'>
                                    Paste lines above (e.g. `100 - Ubuntu 22.04 LTS`) to detect VMID and template name.
                                </p>
                            ) : (
                                <div className='flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 rounded-xl bg-neutral-900/60 border border-neutral-800'>
                                    {parsedImportItems.map((item, idx) => (
                                        <span
                                            key={idx}
                                            className='inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-neutral-800 text-xs font-mono text-gray-200 border border-neutral-700'
                                        >
                                            <span className='font-bold text-amber-400'>
                                                #{item.vmid}
                                            </span>
                                            <span>{item.name}</span>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </Modal.Body>

            <Modal.Actions>
                <Modal.Action type='button' onClick={onClose}>
                    Close
                </Modal.Action>

                {activeTab === 'clone' && (
                    <Modal.Action
                        type='button'
                        loading={submitting}
                        disabled={
                            submitting ||
                            selectedGroupIds.length === 0 ||
                            !selectedSourceNodeId
                        }
                        onClick={handleExecuteCopy}
                        className='bg-blue-600 hover:bg-blue-500 text-white font-bold'
                    >
                        Copy {selectedTemplatesCount} Template(s) to Node
                    </Modal.Action>
                )}

                {activeTab === 'export' && (
                    <Modal.Action
                        type='button'
                        onClick={() => handleCopyToClipboard(exportPreviewText)}
                        className='bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5'
                    >
                        <ClipboardDocumentCheckIcon className='w-4 h-4' />
                        Copy IDs & Names to Clipboard
                    </Modal.Action>
                )}

                {activeTab === 'import' && (
                    <Modal.Action
                        type='button'
                        loading={importing}
                        disabled={importing || parsedImportItems.length === 0}
                        onClick={handleExecuteImport}
                        className='bg-blue-600 hover:bg-blue-500 text-white font-bold'
                    >
                        Import {parsedImportItems.length} Template(s)
                    </Modal.Action>
                )}
            </Modal.Actions>
        </Modal>
    )
}

export default CopyTemplatesModal
