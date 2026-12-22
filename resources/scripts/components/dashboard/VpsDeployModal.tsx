import { useStoreActions, useStoreState } from '@/state'
import { Modal, LoadingOverlay } from '@mantine/core'
import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import http from '@/api/http'
import NumberFlow from '@number-flow/react'
import {
    CpuChipIcon,
    CircleStackIcon,
    ServerIcon,
    CheckCircleIcon,
    SparklesIcon,
    KeyIcon,
    EyeIcon,
    EyeSlashIcon,
    ArrowPathIcon,
    ArrowRightIcon,
    ArrowLeftIcon,
    ComputerDesktopIcon,
    ShieldCheckIcon,
    ServerStackIcon,
    RocketLaunchIcon,
    XMarkIcon,
    ExclamationTriangleIcon,
    CubeTransparentIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    CommandLineIcon,
    LockClosedIcon,
} from '@heroicons/react/24/outline'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'
import { checkPterodactylSubdomain, type SubdomainAvailability } from '@/api/pterodactylDeploy'
import {
    getPreDeployIncusBotUnlock,
    startPreDeployIncusBotUnlock,
    type AppAdUnlockStatus,
} from '@/api/server/apps'
import { getBrowserTimezone } from '@/lib/timezone'
import { Sparkles as SparklesComp } from '@/components/ui/sparkles'
import { VerticalCutReveal } from '@/components/ui/vertical-cut-reveal'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import OnboardCard from '@/components/ui/onboard-card'
import { cn } from '@/lib/utils'

const PasswordIcon = ({ className = 'w-4 h-4 text-amber-400' }: { className?: string }) => (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor' className={className}>
        <path fillRule='evenodd' d='M12 3.75a6.715 6.715 0 0 0-3.722 1.118.75.75 0 1 1-.828-1.25 8.25 8.25 0 0 1 12.8 6.883c0 3.014-.574 5.897-1.62 8.543a.75.75 0 0 1-1.395-.551A21.69 21.69 0 0 0 18.75 10.5 6.75 6.75 0 0 0 12 3.75ZM6.157 5.739a.75.75 0 0 1 .21 1.04A6.715 6.715 0 0 0 5.25 10.5c0 1.613-.463 3.12-1.265 4.393a.75.75 0 0 1-1.27-.8A6.715 6.715 0 0 0 3.75 10.5c0-1.68.503-3.246 1.367-4.55a.75.75 0 0 1 1.04-.211ZM12 7.5a3 3 0 0 0-3 3c0 3.1-1.176 5.927-3.105 8.056a.75.75 0 1 1-1.112-1.008A10.459 10.459 0 0 0 7.5 10.5a4.5 4.5 0 1 1 9 0c0 .547-.022 1.09-.067 1.626a.75.75 0 0 1-1.495-.123c.041-.495.062-.996.062-1.503a3 3 0 0 0-3-3Zm0 2.25a.75.75 0 0 1 .75.75c0 3.908-1.424 7.485-3.781 10.238a.75.75 0 0 1-1.14-.975A14.19 14.19 0 0 0 11.25 10.5a.75.75 0 0 1 .75-.75Zm3.239 5.183a.75.75 0 0 1 .515.927 19.417 19.417 0 0 1-2.585 5.544.75.75 0 0 1-1.243-.84 17.915 17.915 0 0 0 2.386-5.116.75.75 0 0 1 .927-.515Z' clipRule='evenodd' />
    </svg>
)

interface VpsPlan {
    id: number
    name: string
    ram: number
    cpu: number
    disk: number
    price: number
    description: string
}

interface NodeOption {
    id: number
    name: string
    fqdn: string
    cluster: string
    location_id: number
    location_code: string
    location_name: string
    flag: string
}

interface TemplateOption {
    id: number
    uuid: string
    name: string
    node_id: number | null
    category: string
    icon_svg: string
    description?: string
}

export interface FreeVpsPassConfig {
    inventoryId: number | null
    isPreview?: boolean
}

interface Props {
    opened: boolean
    onClose: () => void
    onSuccess: () => void
    freePass?: FreeVpsPassConfig | null
}

const generateSecurePassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
    let pwd = ''
    for (let i = 0; i < 14; i++) {
        pwd += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return pwd
}

const generateRandomVpsName = () => {
    const chars = '0123456789abcdef'
    let suffix = ''
    for (let i = 0; i < 4; i++) {
        suffix += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return `vps-${suffix}`
}

interface OsFamilyGroup {
    id: string
    name: string
    icon_svg: string
    templates: {
        template: TemplateOption
        versionLabel: string
        badge?: string
    }[]
}

const detectOsFamily = (name: string, category?: string): { familyName: string; familyId: string; versionLabel: string; badge?: string } => {
    const raw = (name || '').trim()
    const lower = raw.toLowerCase()

    if (/ubuntu/i.test(lower)) {
        const vMatch = raw.match(/ubuntu\s*(.+)/i)
        const versionLabel = vMatch ? vMatch[1].trim() : raw
        const badge = /lts/i.test(versionLabel) ? 'LTS' : (versionLabel.includes('24') || versionLabel.includes('22') || versionLabel.includes('20') ? 'LTS' : undefined)
        return { familyName: 'Ubuntu', familyId: 'ubuntu', versionLabel, badge }
    }

    if (/debian/i.test(lower)) {
        const vMatch = raw.match(/debian\s*(.+)/i)
        const versionLabel = vMatch ? vMatch[1].trim() : raw
        let badge: string | undefined = undefined
        if (/13/i.test(versionLabel)) badge = 'Trixie'
        else if (/12/i.test(versionLabel)) badge = 'Bookworm'
        else if (/11/i.test(versionLabel)) badge = 'Bullseye'
        return { familyName: 'Debian', familyId: 'debian', versionLabel, badge }
    }

    if (/alma/i.test(lower)) {
        const vMatch = raw.match(/alma(?:linux)?\s*(.+)/i)
        const versionLabel = vMatch ? vMatch[1].trim() : raw
        return { familyName: 'AlmaLinux', familyId: 'almalinux', versionLabel, badge: 'Enterprise' }
    }

    if (/rocky/i.test(lower)) {
        const vMatch = raw.match(/rocky(?:\s*linux)?\s*(.+)/i)
        const versionLabel = vMatch ? vMatch[1].trim() : raw
        return { familyName: 'Rocky Linux', familyId: 'rocky', versionLabel, badge: 'Enterprise' }
    }

    if (/centos/i.test(lower)) {
        const vMatch = raw.match(/centos(?:\s*stream)?\s*(.+)/i)
        const versionLabel = vMatch ? vMatch[1].trim() : raw
        return { familyName: 'CentOS', familyId: 'centos', versionLabel, badge: 'RHEL' }
    }

    if (/alpine/i.test(lower)) {
        const vMatch = raw.match(/alpine(?:\s*linux)?\s*(.+)/i)
        const versionLabel = vMatch ? vMatch[1].trim() : raw
        return { familyName: 'Alpine', familyId: 'alpine', versionLabel, badge: 'Minimal' }
    }

    if (/windows|win\s*server/i.test(lower)) {
        const vMatch = raw.match(/(?:windows(?:\s*server)?|win)\s*(.+)/i)
        const versionLabel = vMatch ? vMatch[1].trim() : raw
        return { familyName: 'Windows', familyId: 'windows', versionLabel, badge: 'Windows' }
    }

    if (/fedora/i.test(lower)) {
        const vMatch = raw.match(/fedora\s*(.+)/i)
        const versionLabel = vMatch ? vMatch[1].trim() : raw
        return { familyName: 'Fedora', familyId: 'fedora', versionLabel, badge: 'Standard' }
    }

    if (/arch/i.test(lower)) {
        return { familyName: 'Arch Linux', familyId: 'arch', versionLabel: raw.replace(/arch(?:\s*linux)?/i, '').trim() || 'Rolling', badge: 'Rolling' }
    }

    const parts = raw.split(/\s+/)
    const familyName = parts[0] || category || 'Other'
    const versionLabel = parts.slice(1).join(' ').trim() || raw
    return { familyName, familyId: familyName.toLowerCase().replace(/[^a-z0-9]/g, '-'), versionLabel }
}

const stepTitles = [
    { num: 1, label: '1. Plan & Billing' },
    { num: 2, label: '2. OS & Node' },
    { num: 3, label: '3. Apps' },
    { num: 4, label: '4. Credentials' },
    { num: 5, label: '5. Review & Launch' },
]

const stepVariants = {
    enter: (dir: number) => ({
        x: dir > 0 ? 35 : -35,
        opacity: 0,
        scale: 0.98,
    }),
    center: {
        x: 0,
        opacity: 1,
        scale: 1,
        transition: {
            duration: 0.38,
            ease: [0.16, 1, 0.3, 1],
        },
    },
    exit: (dir: number) => ({
        x: dir > 0 ? -35 : 35,
        opacity: 0,
        scale: 0.98,
        transition: {
            duration: 0.22,
            ease: [0.7, 0, 0.84, 0],
        },
    }),
}

const planVariants = {
    enter: (dir: number) => ({
        x: dir > 0 ? 35 : -35,
        opacity: 0,
        scale: 0.98,
    }),
    center: {
        x: 0,
        opacity: 1,
        scale: 1,
        transition: {
            duration: 0.32,
            ease: [0.16, 1, 0.3, 1],
        },
    },
    exit: (dir: number) => ({
        x: dir > 0 ? -35 : 35,
        opacity: 0,
        scale: 0.98,
        transition: {
            duration: 0.2,
            ease: [0.7, 0, 0.84, 0],
        },
    }),
}

const PLANS_PER_PAGE = 3

const StepPillSwitch = ({
    currentStep,
    onSelectStep,
    appInstallEnabled = true,
    planLocked = false,
}: {
    currentStep: number
    onSelectStep: (step: number) => void
    appInstallEnabled?: boolean
    planLocked?: boolean
}) => {
    const titles = appInstallEnabled
        ? [
            { num: 1, label: planLocked ? 'VPS Nano · FREE' : '1. Plan & Billing' },
            { num: 2, label: '2. OS & Node' },
            { num: 3, label: '3. Apps' },
            { num: 4, label: '4. Credentials' },
            { num: 5, label: '5. Review & Launch' },
        ]
        : [
            { num: 1, label: planLocked ? 'VPS Nano · FREE' : '1. Plan & Billing' },
            { num: 2, label: '2. OS & Node' },
            { num: 4, label: '3. Credentials' },
            { num: 5, label: '4. Review & Launch' },
        ]

    return (
        <div className='flex justify-center my-3'>
            <div className='relative z-10 mx-auto flex w-fit rounded-full bg-neutral-900/90 border border-gray-700/80 p-1 backdrop-blur-md'>
                {titles.map(s => {
                    const isActive = currentStep === s.num
                    const isLockedStep = planLocked && s.num === 1
                    return (
                        <button
                            key={s.num}
                            type='button'
                            disabled={isLockedStep}
                            onClick={() => {
                                if (!isLockedStep) onSelectStep(s.num)
                            }}
                            className={cn(
                                'relative z-10 w-fit h-9 rounded-full sm:px-5 px-3 py-1 text-xs font-medium transition-all duration-200 flex items-center gap-1.5',
                                isLockedStep
                                    ? 'text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/30 cursor-not-allowed'
                                    : isActive
                                        ? 'text-white font-bold cursor-pointer'
                                        : 'text-gray-400 hover:text-gray-200 cursor-pointer'
                            )}
                        >
                            {isActive && !isLockedStep && (
                                <motion.span
                                    layoutId='stepSwitch'
                                    className='absolute top-0 left-0 h-9 w-full rounded-full border-2 shadow-sm shadow-blue-600 border-blue-500 bg-gradient-to-t from-blue-600 to-blue-500'
                                    transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
                                />
                            )}
                            <span className='relative flex items-center gap-1.5'>
                                {isLockedStep && <LockClosedIcon className='w-3.5 h-3.5 text-emerald-400' />}
                                {s.label}
                            </span>
                        </button>
                    )
                })}
            </div>
        </div>
    )
}

const PricingSwitch = ({ isYearly, onToggle }: { isYearly: boolean; onToggle: (yearly: boolean) => void }) => {
    const selected = isYearly ? '1' : '0'
    return (
        <div className='flex justify-center my-2'>
            <div className='relative z-10 mx-auto flex w-fit rounded-full bg-neutral-900 border border-gray-700 p-1'>
                <button
                    type='button'
                    onClick={() => onToggle(false)}
                    className={cn(
                        'relative z-10 w-fit h-8 rounded-full sm:px-5 px-3 text-xs font-medium transition-all duration-200 cursor-pointer',
                        selected === '0' ? 'text-white font-bold' : 'text-gray-400'
                    )}
                >
                    {selected === '0' && (
                        <motion.span
                            layoutId='pricingPeriodSwitch'
                            className='absolute top-0 left-0 h-8 w-full rounded-full border-2 shadow-sm shadow-blue-600 border-blue-600 bg-gradient-to-t from-blue-500 to-blue-600'
                            transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
                        />
                    )}
                    <span className='relative'>Monthly</span>
                </button>

                <button
                    type='button'
                    onClick={() => onToggle(true)}
                    className={cn(
                        'relative z-10 w-fit h-8 flex-shrink-0 rounded-full sm:px-5 px-3 text-xs font-medium transition-all duration-200 cursor-pointer',
                        selected === '1' ? 'text-white font-bold' : 'text-gray-400'
                    )}
                >
                    {selected === '1' && (
                        <motion.span
                            layoutId='pricingPeriodSwitch'
                            className='absolute top-0 left-0 h-8 w-full rounded-full border-2 shadow-sm shadow-blue-600 border-blue-600 bg-gradient-to-t from-blue-500 to-blue-600'
                            transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
                        />
                    )}
                    <span className='relative flex items-center gap-1.5'>
                        Yearly <span className='text-[9px] bg-emerald-400/20 text-emerald-300 px-1.5 py-0.5 rounded-full border border-emerald-400/30'>-15%</span>
                    </span>
                </button>
            </div>
        </div>
    )
}

const VpsDeployModal = ({ opened, onClose, onSuccess, freePass = null }: Props) => {
    const isFreePass = Boolean(freePass)
    const isFreePassPreview = Boolean(freePass?.isPreview)
    const user = useStoreState(state => state.user.data)
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)

    const [step, setStep] = useState<number>(1)
    const [dir, setDir] = useState<number>(1)

    const [plans, setPlans] = useState<VpsPlan[]>([])
    const [planPage, setPlanPage] = useState<number>(1)
    const [planPageDir, setPlanPageDir] = useState<number>(1)
    const [nodes, setNodes] = useState<NodeOption[]>([])
    const [templates, setTemplates] = useState<TemplateOption[]>([])

    const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null)
    const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null)
    const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null)
    const [isYearly, setIsYearly] = useState(false)

    const [serverName, setServerName] = useState('')
    const [hostnamePrefix, setHostnamePrefix] = useState('')
    const [randomVpsName, setRandomVpsName] = useState(generateRandomVpsName)
    const [rootPassword, setRootPassword] = useState(generateSecurePassword)
    const [showPassword, setShowPassword] = useState(false)
    const [startOnCompletion, setStartOnCompletion] = useState(true)

    const [loading, setLoading] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const [createdServer, setCreatedServer] = useState<{ id: string; name: string } | null>(null)
    const [provisionStep, setProvisionStep] = useState<number>(0)
    const [isProvisioned, setIsProvisioned] = useState<boolean>(false)

    // ── Pterodactyl app installer state ──────────────────────────────────────
    const [appInstallEnabled, setAppInstallEnabled] = useState<boolean>(true)
    const [pteroManagedDomain, setPteroManagedDomain] = useState<string | null>(null)
    const [pteroDomainMode, setPteroDomainMode] = useState<'managed' | 'custom'>('custom')
    const [pteroSubdomain, setPteroSubdomain] = useState('')
    const [pteroSubdomainCheck, setPteroSubdomainCheck] = useState<{
        checking: boolean
        result: SubdomainAvailability | null
    }>({ checking: false, result: null })
    const [pteroShowAdminFields, setPteroShowAdminFields] = useState(false)
    const [installPterodactyl, setInstallPterodactyl] = useState(false)
    const [pteroOsWarningAccepted, setPteroOsWarningAccepted] = useState(false)
    const [pteroCfToken, setPteroCfToken] = useState('')
    const [pteroPanelFqdn, setPteroPanelFqdn] = useState('')
    const [pteroWingsFqdn, setPteroWingsFqdn] = useState('')
    const [pteroAdminEmail, setPteroAdminEmail] = useState('')
    const [pteroAdminUsername, setPteroAdminUsername] = useState('')
    const [pteroAdminFirstname, setPteroAdminFirstname] = useState('')
    const [pteroAdminLastname, setPteroAdminLastname] = useState('')
    const [pteroShowToken, setPteroShowToken] = useState(false)

    // ── Incus Discord VPS Bot + VMGuard installer state ──────────────────────
    const [installIncusBot, setInstallIncusBot] = useState(false)
    const [incusOsWarningAccepted, setIncusOsWarningAccepted] = useState(false)
    const [incusDiscordToken, setIncusDiscordToken] = useState('')
    const [incusShowToken, setIncusShowToken] = useState(false)
    const [incusGuildId, setIncusGuildId] = useState('')
    const [incusMainAdminId, setIncusMainAdminId] = useState('')
    const [incusAdminRoleId, setIncusAdminRoleId] = useState('')
    const [incusInstallVmguard, setIncusInstallVmguard] = useState(true)
    const [incusVmguardMode, setIncusVmguardMode] = useState<'ALERT_ONLY' | 'TERMINATE_CONFIRMED'>('ALERT_ONLY')
    const [incusVmguardWebhookUrl, setIncusVmguardWebhookUrl] = useState('')
    const [incusShowAdvanced, setIncusShowAdvanced] = useState(false)
    const [incusLogChannelId, setIncusLogChannelId] = useState('')
    const [incusFreeUptimeSeconds, setIncusFreeUptimeSeconds] = useState('3600')
    const [incusPrefixEnabled, setIncusPrefixEnabled] = useState(true)
    const [incusCommandPrefix, setIncusCommandPrefix] = useState('!')
    const [incusAdUnlock, setIncusAdUnlock] = useState<AppAdUnlockStatus | null>(null)
    const [incusUnlockLoading, setIncusUnlockLoading] = useState(false)
    const [incusUnlockError, setIncusUnlockError] = useState<string | null>(null)
    const [incusWaitingForLink, setIncusWaitingForLink] = useState(false)
    const incusNonceRef = useRef<string | null>(null)
    const incusActiveTokenRef = useRef<string | null>(null)

    // Node-filtered templates & Ubuntu 22.04 template detection for selected node
    const effectiveNodeId = selectedNodeId ?? (nodes[0]?.id ?? null)
    const nodeTemplates = templates.filter(t => t.node_id === null || t.node_id === effectiveNodeId)
    const availableTemplates = nodeTemplates.length > 0 ? nodeTemplates : templates.filter(t => t.node_id === null)
    const selectedTemplate = availableTemplates.find(t => t.id === selectedTemplateId) || availableTemplates[0] || null

    // Group templates into OS distribution families
    const osFamilies: OsFamilyGroup[] = []
    availableTemplates.forEach(tpl => {
        const info = detectOsFamily(tpl.name, tpl.category)
        let group = osFamilies.find(g => g.id === info.familyId)
        if (!group) {
            group = {
                id: info.familyId,
                name: info.familyName,
                icon_svg: tpl.icon_svg,
                templates: [],
            }
            osFamilies.push(group)
        }
        group.templates.push({
            template: tpl,
            versionLabel: info.versionLabel,
            badge: info.badge,
        })
    })

    const activeFamily = osFamilies.find(f => f.templates.some(t => t.template.id === selectedTemplate?.id)) || osFamilies[0] || null

    const isPteroSupportedOs = (name: string) => {
        const n = name || ''
        if (!/ubuntu|debian/i.test(n)) return false
        // Reject EOL distros that lack PHP 8.3 (Ubuntu <= 20.04, Debian <= 10)
        if (/ubuntu[\s._-]*(14|16|18|20)\b|\b(16|18|20)[\s._-]*04\b/i.test(n)) return false
        if (/debian[\s._-]*(8|9|10)\b/i.test(n)) return false
        return true
    }
    const pteroFallbackTemplate =
        nodeTemplates.find(t => /(ubuntu|ubutnu)[\s._-]*22[\s._-]*04|22\.04|ubuntu-22/i.test(t.name || '')) ||
        nodeTemplates.find(t => /(ubuntu|ubutnu)[\s._-]*24[\s._-]*04|24\.04|ubuntu-24/i.test(t.name || '')) ||
        nodeTemplates.find(t => /debian[\s._-]*(12|13|11)/i.test(t.name || '')) ||
        nodeTemplates.find(t => isPteroSupportedOs(t.name || '')) ||
        null
    const selectedTemplateIsPteroSupported = selectedTemplate ? isPteroSupportedOs(selectedTemplate.name) : false
    const pteroNoCompatibleTemplate = installPterodactyl && !pteroFallbackTemplate
    const pteroNeedsOsSwitch = installPterodactyl && !pteroNoCompatibleTemplate && !selectedTemplateIsPteroSupported
    const effectivePteroTemplate = installPterodactyl
        ? (selectedTemplateIsPteroSupported ? selectedTemplate : pteroFallbackTemplate)
        : selectedTemplate

    const isIncusSupportedOs = (name: string) => {
        const n = name || ''
        if (!/ubuntu|debian/i.test(n)) return false
        if (/ubuntu[\s._-]*(14|16|18|20)\b|\b(16|18|20)[\s._-]*04\b/i.test(n)) return false
        if (/debian[\s._-]*(8|9|10|11)\b/i.test(n)) return false
        return true
    }
    const incusFallbackTemplate =
        nodeTemplates.find(t => /(ubuntu|ubutnu)[\s._-]*24[\s._-]*04|24\.04|ubuntu-24/i.test(t.name || '')) ||
        nodeTemplates.find(t => /(ubuntu|ubutnu)[\s._-]*22[\s._-]*04|22\.04|ubuntu-22/i.test(t.name || '')) ||
        nodeTemplates.find(t => /debian[\s._-]*(12|13)/i.test(t.name || '')) ||
        nodeTemplates.find(t => isIncusSupportedOs(t.name || '')) ||
        null
    const selectedTemplateIsIncusSupported = selectedTemplate ? isIncusSupportedOs(selectedTemplate.name) : false
    const incusNoCompatibleTemplate = installIncusBot && !incusFallbackTemplate
    const incusNeedsOsSwitch = installIncusBot && !incusNoCompatibleTemplate && !selectedTemplateIsIncusSupported
    const effectiveSelectedTemplate = installPterodactyl
        ? effectivePteroTemplate
        : installIncusBot
        ? (selectedTemplateIsIncusSupported ? selectedTemplate : incusFallbackTemplate)
        : selectedTemplate

    const snowflakeRe = /^\d{15,21}$/
    const incusUnlocked = Boolean(incusAdUnlock?.unlocked)
    const incusWebhookValid = !incusVmguardWebhookUrl.trim() || /^https?:\/\/.+/i.test(incusVmguardWebhookUrl.trim())
    const incusLogChannelValid = !incusLogChannelId.trim() || snowflakeRe.test(incusLogChannelId.trim())
    const incusBotFormComplete = !installIncusBot || (
        !incusNoCompatibleTemplate &&
        (!incusNeedsOsSwitch || incusOsWarningAccepted) &&
        incusUnlocked &&
        incusDiscordToken.trim().length >= 40 &&
        snowflakeRe.test(incusGuildId.trim()) &&
        snowflakeRe.test(incusMainAdminId.trim()) &&
        snowflakeRe.test(incusAdminRoleId.trim()) &&
        incusWebhookValid &&
        incusLogChannelValid
    )

    const refreshIncusUnlockStatus = async () => {
        try {
            const res = await getPreDeployIncusBotUnlock()
            setIncusAdUnlock(res.ad_unlock)
            if (res.ad_unlock.unlocked) {
                setIncusWaitingForLink(false)
            }
        } catch {
            // Non-blocking; user can retry
        }
    }

    const handleStartIncusUnlock = async () => {
        setIncusUnlockLoading(true)
        setIncusUnlockError(null)
        try {
            const nonceBytes = new Uint8Array(16)
            crypto.getRandomValues(nonceBytes)
            const nonce = Array.from(nonceBytes, b => b.toString(16).padStart(2, '0')).join('')
            incusNonceRef.current = nonce

            const session = await startPreDeployIncusBotUnlock(nonce)
            incusActiveTokenRef.current = session.token
            try {
                localStorage.setItem(`vertex_activity_client_nonce_${session.token}`, nonce)
                localStorage.setItem('vertex_activity_client_nonce', nonce)
            } catch {}

            setIncusWaitingForLink(true)
            window.open(session.shrinkme_url, '_blank', 'noopener')
        } catch (e: any) {
            setIncusUnlockError(e?.response?.data?.message || 'Unable to generate sponsored unlock link.')
        } finally {
            setIncusUnlockLoading(false)
        }
    }

    useEffect(() => {
        if (!opened || !installIncusBot) return
        refreshIncusUnlockStatus()
    }, [opened, installIncusBot])

    useEffect(() => {
        if (!opened || !installIncusBot || typeof BroadcastChannel === 'undefined') return
        const channel = new BroadcastChannel('vertex_activity_handshake')
        channel.onmessage = evt => {
            if (
                evt.data?.type === 'CHALLENGE_REQUEST' &&
                incusNonceRef.current &&
                (!incusActiveTokenRef.current || evt.data?.session === incusActiveTokenRef.current)
            ) {
                channel.postMessage({
                    type: 'CHALLENGE_RESPONSE',
                    clientNonce: incusNonceRef.current,
                    session: evt.data?.session,
                })
            } else if (evt.data?.type === 'GRANT_COMPLETE' && evt.data?.session_type === 'app_unlock') {
                refreshIncusUnlockStatus()
            }
        }
        return () => channel.close()
    }, [opened, installIncusBot])

    useEffect(() => {
        if (!opened || !installIncusBot || !incusWaitingForLink || incusUnlocked) return
        const timer = setInterval(() => {
            refreshIncusUnlockStatus()
        }, 3000)
        return () => clearInterval(timer)
    }, [opened, installIncusBot, incusWaitingForLink, incusUnlocked])
    const cleanPteroToken = (() => {
        const trimmed = pteroCfToken.trim()
        if (!trimmed) return ''

        const cmdMatch = trimmed.match(
            /(?:cloudflared(?:\.exe)?\s+service\s+install\s+|--token(?:=|\s+))["']?([A-Za-z0-9+/_=-]{20,})["']?/i
        )
        if (cmdMatch?.[1]) return cmdMatch[1].trim()

        const tokenMatch = trimmed.match(/(?:^|[\s"'=:])(eyJ[A-Za-z0-9+/_=-]{40,})/)
        if (tokenMatch?.[1]) return tokenMatch[1].trim()

        return trimmed.replace(/^["'\s]+|["'\s]+$/g, '')
    })()

    const pteroDomainReady = pteroDomainMode === 'managed'
        ? (
            Boolean(pteroManagedDomain) &&
            pteroSubdomain.trim().length >= 3 &&
            !pteroSubdomainCheck.checking &&
            Boolean(pteroSubdomainCheck.result?.available)
        )
        : (
            cleanPteroToken.length >= 20 &&
            pteroPanelFqdn.trim().length > 0 &&
            pteroWingsFqdn.trim().length > 0
        )

    const pterodactylFormComplete = !installPterodactyl || (
        !pteroNoCompatibleTemplate &&
        pteroDomainReady &&
        pteroAdminEmail.trim().length > 0 &&
        pteroAdminUsername.trim().length > 0 &&
        pteroAdminFirstname.trim().length > 0 &&
        pteroAdminLastname.trim().length > 0 &&
        (!pteroNeedsOsSwitch || pteroOsWarningAccepted)
    )

    const navigate = useNavigate()
    const modalRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (opened) {
            setStep(isFreePass ? 2 : 1)
            setDir(1)
            setPlanPage(1)
            setPlanPageDir(1)
            setIsYearly(false)
            setError(null)
            setServerName('')
            setHostnamePrefix('')
            setRandomVpsName(generateRandomVpsName())
            setRootPassword(generateSecurePassword())
            if (!pteroSubdomain) {
                setPteroSubdomain(`srv-${Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 5)}`)
            }
            if (!pteroAdminEmail && user?.email) setPteroAdminEmail(user.email)
            if (!pteroAdminUsername) {
                const base = (user?.name || 'admin').replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'admin'
                setPteroAdminUsername(base)
            }
            if (!pteroAdminFirstname) {
                const first = (user?.name || 'Admin').trim().split(/\s+/)[0] || 'Admin'
                setPteroAdminFirstname(first.slice(0, 32))
            }
            if (!pteroAdminLastname) {
                const parts = (user?.name || '').trim().split(/\s+/)
                setPteroAdminLastname((parts.length > 1 ? parts[parts.length - 1] : 'User').slice(0, 32))
            }
            setLoading(true)
            http.get('/api/client/plans')
                .then(res => {
                    const data = res.data?.data || res.data || {}
                    const fetchedPlans: VpsPlan[] = Array.isArray(data.plans) ? data.plans : []
                    const fetchedNodes: NodeOption[] = Array.isArray(data.nodes) ? data.nodes : []
                    const fetchedTemplates: TemplateOption[] = Array.isArray(data.templates) ? data.templates : []

                    setPlans(fetchedPlans)
                    if (fetchedPlans.length > 0) {
                        if (isFreePass) {
                            const nanoPlan =
                                fetchedPlans.find(p => p.name.toLowerCase().includes('nano')) ||
                                fetchedPlans.find(p => Number(p.price) <= 1000) ||
                                fetchedPlans[0]
                            setSelectedPlanId(nanoPlan.id)
                        } else {
                            setSelectedPlanId(fetchedPlans[0].id)
                        }
                    }

                    setNodes(fetchedNodes)
                    if (fetchedNodes.length > 0) setSelectedNodeId(fetchedNodes[0].id)

                    setTemplates(fetchedTemplates)
                    if (fetchedTemplates.length > 0) setSelectedTemplateId(fetchedTemplates[0].id)

                    if (data.app_installation_enabled !== undefined) {
                        setAppInstallEnabled(Boolean(data.app_installation_enabled))
                    }
                    const managedDomain = typeof data.ptero_managed_domain === 'string' && data.ptero_managed_domain.length > 0
                        ? data.ptero_managed_domain
                        : null
                    setPteroManagedDomain(managedDomain)
                    setPteroDomainMode(managedDomain ? 'managed' : 'custom')
                })
                .catch(err => {
                    console.error('Failed to load deployment options:', err)
                    setError('Failed to fetch deployment plans and nodes from server.')
                })
                .finally(() => setLoading(false))
        }
    }, [opened, isFreePass])

    useEffect(() => {
        if (!installPterodactyl || pteroDomainMode !== 'managed' || !pteroManagedDomain) {
            return
        }
        const slug = pteroSubdomain.trim().toLowerCase()
        if (slug.length < 3) {
            setPteroSubdomainCheck({
                checking: false,
                result: slug.length > 0
                    ? { available: false, slug, reason: 'Subdomain must be at least 3 characters.', panel_fqdn: null, wings_fqdn: null }
                    : null,
            })
            return
        }

        let cancelled = false
        setPteroSubdomainCheck({ checking: true, result: null })
        const timer = setTimeout(() => {
            checkPterodactylSubdomain(slug)
                .then(res => {
                    if (!cancelled) setPteroSubdomainCheck({ checking: false, result: res })
                })
                .catch(() => {
                    if (!cancelled) {
                        setPteroSubdomainCheck({
                            checking: false,
                            result: { available: false, slug, reason: 'Unable to check subdomain availability.', panel_fqdn: null, wings_fqdn: null },
                        })
                    }
                })
        }, 350)

        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [installPterodactyl, pteroDomainMode, pteroManagedDomain, pteroSubdomain])

    const goToStep = (next: number) => {
        if (isFreePass && next === 1) return
        setDir(next > step ? 1 : -1)
        setStep(next)
    }

    useEffect(() => {
        if (!submitting || !createdServer?.id || isProvisioned) return

        let currentStepIdx = 0
        let backendReady = false

        const stepTimer = setInterval(() => {
            currentStepIdx += 1
            if (currentStepIdx <= 5) {
                setProvisionStep(currentStepIdx)
            }

            if (currentStepIdx >= 5 && backendReady) {
                clearInterval(stepTimer)
                setIsProvisioned(true)
            }
        }, 3200)

        const pollInterval = setInterval(async () => {
            try {
                const res = await http.get(`/api/client/servers/${createdServer.id}`)
                const serverData = res.data?.data || res.data
                const status = serverData?.status

                if (status === null || status === '' || status === 'active') {
                    backendReady = true
                    clearInterval(pollInterval)

                    if (currentStepIdx >= 5) {
                        clearInterval(stepTimer)
                        setIsProvisioned(true)
                    }
                } else if (status === 'install_failed') {
                    clearInterval(pollInterval)
                    clearInterval(stepTimer)
                    setError('Server provision job failed on target hypervisor. Please contact support.')
                    setSubmitting(false)
                }
            } catch (e) {
            }
        }, 2000)

        return () => {
            clearInterval(stepTimer)
            clearInterval(pollInterval)
        }
    }, [submitting, createdServer?.id, isProvisioned])

    const computedServerName = serverName.trim() || randomVpsName
    const rawHostname = (hostnamePrefix.trim() || (serverName.trim() ? serverName.trim() : randomVpsName))
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/^-+|-+$/g, '') || randomVpsName
    const computedFullHostname = `${rawHostname}.vertex-vms.host`

    const hostnamePlaceholder = (serverName.trim()
        ? serverName.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '')
        : randomVpsName) || randomVpsName

    const selectedPlan = plans.find(p => p.id === selectedPlanId) || plans[0]
    const selectedNode = nodes.find(n => n.id === selectedNodeId) || nodes[0]
    const userCredits = user?.credits ?? 0
    const rawPrice = Number(selectedPlan?.price) || 0
    const finalPrice = isFreePass ? 0 : (isYearly ? Math.round(rawPrice * 12 * 0.85) : rawPrice)

    const handleDeploy = async () => {
        if (isFreePassPreview) {
            setError('Admin Test Mode Preview: Real VPS deployment is disabled in test mode.')
            return
        }
        if (!selectedPlan || !selectedNode) {
            setError('Please select a hardware plan and target node.')
            return
        }
        if (!isFreePass && userCredits < finalPrice) {
            setError(`Insufficient BOLTs balance. Required: ${finalPrice.toFixed(2)}, Available: ${userCredits.toFixed(2)}.`)
            return
        }
        if (!rootPassword || rootPassword.length < 8) {
            setError('Root password must be at least 8 characters.')
            return
        }

        const effectiveTemplate = effectiveSelectedTemplate
        if (!effectiveTemplate) {
            setError(
                installPterodactyl
                    ? 'No Ubuntu or Debian OS template is available on the selected node for Pterodactyl.'
                    : installIncusBot
                    ? 'No Ubuntu 22.04+, Ubuntu 24.04+, or Debian 12+ template is available on the selected node for Incus Discord Bot.'
                    : 'No suitable OS template found. Please select an OS or contact support.'
            )
            return
        }

        setSubmitting(true)
        setError(null)
        setProvisionStep(0)
        setIsProvisioned(false)

        try {
            const res = await http.post('/api/client/deploy', {
                plan_id: selectedPlan.id,
                node_id: selectedNode.id,
                template_uuid: effectiveTemplate.uuid,
                name: computedServerName,
                hostname: computedFullHostname,
                account_password: rootPassword,
                start_on_completion: (installPterodactyl || installIncusBot) ? true : startOnCompletion,
                ...(isFreePass && freePass?.inventoryId ? { reward_inventory_id: freePass.inventoryId } : {}),
                ...(installPterodactyl && appInstallEnabled ? {
                    install_pterodactyl: true,
                    ptero_domain_mode: pteroDomainMode,
                    ...(pteroDomainMode === 'managed'
                        ? { ptero_subdomain: pteroSubdomain.trim().toLowerCase() }
                        : {
                            cf_tunnel_token: cleanPteroToken,
                            panel_fqdn: pteroPanelFqdn.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''),
                            wings_fqdn: pteroWingsFqdn.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''),
                        }),
                    admin_email: pteroAdminEmail.trim(),
                    admin_username: pteroAdminUsername.trim(),
                    admin_firstname: pteroAdminFirstname.trim(),
                    admin_lastname: pteroAdminLastname.trim(),
                    timezone: getBrowserTimezone(),
                } : {}),
                ...(installIncusBot && appInstallEnabled ? {
                    install_incus_bot: true,
                    incus_discord_token: incusDiscordToken.trim(),
                    incus_guild_id: incusGuildId.trim(),
                    incus_main_admin_id: incusMainAdminId.trim(),
                    incus_admin_role_id: incusAdminRoleId.trim(),
                    incus_log_channel_id: incusLogChannelId.trim() || undefined,
                    incus_free_uptime_seconds: Math.max(0, parseInt(incusFreeUptimeSeconds, 10) || 0),
                    incus_prefix_commands_enabled: incusPrefixEnabled,
                    incus_command_prefix: (incusCommandPrefix.trim() || '!').slice(0, 3),
                    incus_install_vmguard: incusInstallVmguard,
                    incus_vmguard_webhook_url: incusInstallVmguard && incusVmguardWebhookUrl.trim() ? incusVmguardWebhookUrl.trim() : undefined,
                    incus_vmguard_mode: incusVmguardMode,
                } : {}),
            })

            if (res.data.user_credits !== undefined) updateCredits(res.data.user_credits)

            // If Pterodactyl was requested, navigate to the install status tracker
            if (installPterodactyl && appInstallEnabled && res.data.ptero_deploy_id) {
                onClose()
                navigate(`/deploy/pterodactyl/${res.data.ptero_deploy_id}`)
                return
            }

            // If Incus Discord Bot was requested, navigate to the server's Apps tab
            if (installIncusBot && appInstallEnabled && res.data.incus_bot_deploy_id && res.data.server?.id) {
                onClose()
                navigate(`/servers/${res.data.server.id}/apps`)
                return
            }

            if (res.data.server) {
                setCreatedServer({
                    id: res.data.server.id,
                    name: res.data.server.name,
                })
            }
            onSuccess()
        } catch (e: any) {
            setError(e.response?.data?.message || 'Failed to deploy server instance.')
            setSubmitting(false)
        }
    }

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={null}
            size='xl'
            centered
            withCloseButton={false}
            padding={0}
            radius={24}
            styles={{
                modal: {
                    backgroundColor: '#000000',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    boxShadow: '0px 0px 80px 0px rgba(9, 0, 255, 0.3)',
                    overflow: 'hidden',
                },
                inner: {
                    overflow: 'hidden',
                    padding: 0,
                },
                body: {
                    overflow: 'hidden',
                    padding: 0,
                },
                overlay: {
                    backgroundColor: 'rgba(0,0,0,0.85)',
                    backdropFilter: 'blur(16px)',
                },
            }}
        >
            <div className='relative bg-black min-h-[620px] overflow-hidden text-white rounded-[24px]' ref={modalRef}>
                <style>{`
                    .custom-vps-scrollbar::-webkit-scrollbar {
                        width: 6px;
                    }
                    .custom-vps-scrollbar::-webkit-scrollbar-track {
                        background: rgba(0, 0, 0, 0.25);
                        border-radius: 9999px;
                    }
                    .custom-vps-scrollbar::-webkit-scrollbar-thumb {
                        background: rgba(59, 130, 246, 0.4);
                        border-radius: 9999px;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                    }
                    .custom-vps-scrollbar::-webkit-scrollbar-thumb:hover {
                        background: rgba(59, 130, 246, 0.75);
                    }
                `}</style>

                <div className='absolute top-0 left-0 right-0 h-96 w-full overflow-hidden [mask-image:radial-gradient(50%_50%,white,transparent)] pointer-events-none z-0'>
                    <SparklesComp
                        id='vps-modal-sparkles'
                        density={1800}
                        direction='bottom'
                        speed={1}
                        color='#FFFFFF'
                        className='absolute inset-x-0 bottom-0 h-full w-full [mask-image:radial-gradient(50%_50%,white,transparent_85%)]'
                    />
                </div>

                <div className='absolute left-0 top-[-114px] w-full h-full flex flex-col items-start justify-start overflow-hidden p-0 z-0 pointer-events-none'>
                    <div className='framer-1i5axl2 w-full'>
                        <div
                            className='absolute left-[-568px] right-[-568px] top-0 h-[2053px] flex-none rounded-full'
                            style={{
                                border: '200px solid #3131f5',
                                filter: 'blur(92px)',
                                WebkitFilter: 'blur(92px)',
                                opacity: 0.25,
                            }}
                        />
                        <div
                            className='absolute left-[-568px] right-[-568px] top-0 h-[2053px] flex-none rounded-full'
                            style={{
                                border: '200px solid #3131f5',
                                filter: 'blur(92px)',
                                WebkitFilter: 'blur(92px)',
                                opacity: 0.25,
                            }}
                        />
                    </div>
                </div>

                <div
                    className='absolute top-0 left-[10%] right-[10%] w-[80%] h-full z-0 pointer-events-none'
                    style={{
                        backgroundImage: `radial-gradient(circle at center, #206ce8 0%, transparent 70%)`,
                        opacity: 0.5,
                        mixBlendMode: 'multiply',
                    }}
                />

                <div className='relative z-10 px-5 pt-3 pb-6 sm:px-7 sm:pt-4 sm:pb-6 flex flex-col justify-between min-h-[620px]'>
                    <div>
                        <div className='flex items-center justify-end mb-1'>
                            <button
                                type='button'
                                onClick={onClose}
                                className='group w-8 h-8 rounded-full bg-neutral-900/60 hover:bg-neutral-800/80 border border-neutral-800 hover:border-neutral-700 text-gray-400 hover:text-white backdrop-blur-md shadow-md transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-95'
                                aria-label='Close modal'
                            >
                                <XMarkIcon className='w-4 h-4 text-gray-300 group-hover:text-white transition-transform duration-200 group-hover:rotate-90' />
                            </button>
                        </div>

                        <div className='text-center max-w-xl mx-auto mt-0 mb-2 space-y-1'>
                            <h2 className='text-2xl sm:text-3xl font-medium text-white flex justify-center'>
                                <VerticalCutReveal
                                    splitBy='words'
                                    staggerDuration={0.12}
                                    staggerFrom='first'
                                    reverse={true}
                                    containerClassName='justify-center gap-1.5'
                                    transition={{
                                        type: 'spring',
                                        stiffness: 250,
                                        damping: 40,
                                        delay: 0,
                                    }}
                                >
                                    Deploy High Performance VPS
                                </VerticalCutReveal>
                            </h2>
                            <p className='text-xs text-gray-300 font-normal'>
                                Instant automated provisioning backed by NVMe storage and dedicated resources.
                            </p>
                        </div>

                        <StepPillSwitch
                            currentStep={step}
                            onSelectStep={goToStep}
                            appInstallEnabled={appInstallEnabled}
                            planLocked={isFreePass}
                        />

                        {isFreePass && (
                            <div className='mx-auto mt-2 max-w-2xl rounded-xl border border-emerald-500/[0.35] bg-emerald-500/10 px-3.5 py-2 text-center text-xs text-emerald-200 flex flex-wrap items-center justify-center gap-2'>
                                <LockClosedIcon className='w-3.5 h-3.5 text-emerald-400 shrink-0' />
                                <span>
                                    <strong className='text-emerald-300'>FREE VPS NANO PASS ACTIVE</strong> — Plan locked to{' '}
                                    <span className='font-bold text-white'>{selectedPlan?.name ?? 'VPS Nano'}</span> (0 BOLTs).
                                    {isFreePassPreview && (
                                        <span className='ml-1.5 text-amber-300 font-semibold'>
                                            [Admin Test Mode — Real launch disabled]
                                        </span>
                                    )}
                                </span>
                            </div>
                        )}
                    </div>

                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className='mx-auto my-2 p-3 max-w-lg bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400 font-semibold text-center'
                            >
                                {error}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className='relative mt-2 mb-3 flex-1 flex flex-col justify-center'>
                        <LoadingOverlay visible={loading} radius='lg' />

                        <AnimatePresence>
                            {submitting && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.97 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.97 }}
                                    className='absolute inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-blue-950/90 via-neutral-950/80 to-blue-950/90 backdrop-blur-xl px-6 py-6 text-center rounded-2xl border border-blue-500/20 shadow-xl'
                                >
                                    {!isProvisioned ? (
                                        <div className='flex flex-col items-center justify-center gap-4 w-full my-auto'>
                                            <div className='space-y-1.5 max-w-sm'>
                                                <h3 className='text-lg sm:text-xl font-bold text-white tracking-wide flex items-center justify-center gap-2'>
                                                    <SparklesIcon className='w-5 h-5 text-blue-400 animate-pulse' />
                                                    Provisioning VPS Instance...
                                                </h3>
                                                <p className='text-xs text-gray-400'>
                                                    Executing Horizon jobs on <span className='text-blue-400 font-semibold'>{selectedNode?.name}</span>
                                                </p>
                                            </div>

                                            <OnboardCard
                                                duration={2500}
                                                currentStep={provisionStep}
                                                isCompletedAll={isProvisioned}
                                            />
                                        </div>
                                    ) : (
                                        <motion.div
                                            initial={{ opacity: 0, y: 15 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.4 }}
                                            className='flex flex-col items-center justify-center h-full max-w-md w-full my-auto py-1 space-y-3'
                                        >
                                            <div className='space-y-1 text-center shrink-0'>
                                                <div className='w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto shadow-lg shadow-emerald-950/60 ring-2 ring-emerald-500/30'>
                                                    <CheckCircleIcon className='w-5 h-5' />
                                                </div>
                                                <h3 className='text-lg font-bold text-white tracking-tight'>
                                                    Server Instance Online!
                                                </h3>
                                                <p className='text-xs text-gray-300 max-w-xs mx-auto leading-relaxed'>
                                                    <span className='font-bold text-emerald-400'>{serverName}</span> has been successfully provisioned and booted on <span className='text-blue-400 font-semibold'>{selectedNode?.name}</span>.
                                                </p>
                                            </div>

                                            <div className='w-full shrink-0'>
                                                <OnboardCard isCompletedAll={true} />
                                            </div>

                                            <div className='flex items-center justify-center gap-3 pt-1 shrink-0'>
                                                <button
                                                    type='button'
                                                    onClick={() => {
                                                        setSubmitting(false)
                                                        setIsProvisioned(false)
                                                        onClose()
                                                    }}
                                                    className='py-2.5 px-6 rounded-xl bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-800 text-gray-300 hover:text-white font-bold text-xs cursor-pointer transition shadow-md'
                                                >
                                                    OK
                                                </button>
                                                <button
                                                    type='button'
                                                    onClick={() => {
                                                        const targetId = createdServer?.id
                                                        setSubmitting(false)
                                                        setIsProvisioned(false)
                                                        onClose()
                                                        if (targetId) {
                                                            navigate(`/servers/${targetId}`)
                                                        }
                                                    }}
                                                    className='py-2.5 px-7 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 shadow-lg shadow-blue-800/50 border border-blue-400 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95'
                                                >
                                                    Manage Server <ArrowRightIcon className='w-4 h-4' />
                                                </button>
                                            </div>
                                        </motion.div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className='w-full'>
                            <motion.div
                                key={step}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.22, ease: 'easeOut' }}
                                className='w-full'
                            >
                                {step === 1 && (() => {
                                    const totalPlanPages = Math.max(1, Math.ceil(plans.length / PLANS_PER_PAGE))
                                    const currentPlans = plans.slice((planPage - 1) * PLANS_PER_PAGE, planPage * PLANS_PER_PAGE)

                                    const handlePlanPageChange = (newPage: number) => {
                                        if (newPage < 1 || newPage > totalPlanPages || newPage === planPage) return
                                        setPlanPageDir(newPage > planPage ? 1 : -1)
                                        setPlanPage(newPage)
                                    }

                                    return (
                                        <div className='space-y-4 max-w-4xl mx-auto'>
                                            {/* Animated Cards Grid Container */}
                                            <div className='relative min-h-[360px] flex flex-col justify-center'>
                                                <motion.div
                                                    key={planPage}
                                                    initial={{ opacity: 0, x: planPageDir * 15 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    transition={{ duration: 0.2, ease: 'easeOut' }}
                                                    className='grid grid-cols-1 sm:grid-cols-3 gap-4 py-2'
                                                >
                                                    {currentPlans.map((plan) => {
                                                        const isSelected = selectedPlanId === plan.id
                                                        const rawPlanPrice = Number(plan.price) || 0
                                                        const planPriceValue = isYearly ? Math.round(rawPlanPrice * 12 * 0.85) : rawPlanPrice

                                                            return (
                                                                <Card
                                                                    key={plan.id}
                                                                    onClick={() => setSelectedPlanId(plan.id)}
                                                                    className={cn(
                                                                        'relative cursor-pointer transition-all duration-300 text-white border-neutral-800 flex flex-col justify-between',
                                                                        isSelected
                                                                            ? 'bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 shadow-[0px_-13px_300px_0px_#0900ff] z-20 border-blue-500 ring-2 ring-blue-500/40'
                                                                            : 'bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 z-10 hover:border-neutral-700'
                                                                    )}
                                                                >
                                                                    <CardHeader className='text-left p-5 pb-3'>
                                                                        <div className='flex justify-between items-center mb-1'>
                                                                            <h3 className='text-xl font-bold text-white'>{plan.name}</h3>
                                                                            {isSelected && (
                                                                                <CheckCircleIcon className='w-5 h-5 text-blue-400 shrink-0' />
                                                                            )}
                                                                        </div>
                                                                        <div className='flex items-baseline my-2'>
                                                                            <span className='text-3xl font-semibold flex items-center gap-1 text-amber-400'>
                                                                                <BoltSvgIcon className='w-5 h-5 text-amber-400 shrink-0' />
                                                                                <NumberFlow
                                                                                    value={planPriceValue}
                                                                                    className='text-3xl font-semibold text-amber-400'
                                                                                />
                                                                            </span>
                                                                            <span className='text-gray-300 text-xs ml-1.5 font-medium'>
                                                                                BOLTs/{isYearly ? 'yr' : 'mo'}
                                                                            </span>
                                                                        </div>
                                                                        <p className='text-xs text-gray-400 line-clamp-2 min-h-[32px]'>
                                                                            {plan.description || 'Optimized cloud instance for high concurrency workloads.'}
                                                                        </p>
                                                                    </CardHeader>

                                                                    <CardContent className='p-5 pt-0 mt-auto'>
                                                                        <button
                                                                            type='button'
                                                                            onClick={(e) => {
                                                                                e.stopPropagation()
                                                                                setSelectedPlanId(plan.id)
                                                                                goToStep(2)
                                                                            }}
                                                                            className={cn(
                                                                                'w-full py-2.5 px-4 text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-2',
                                                                                isSelected
                                                                                    ? 'bg-gradient-to-t from-blue-500 to-blue-600 shadow-lg shadow-blue-800 border border-blue-500 text-white'
                                                                                    : 'bg-gradient-to-t from-neutral-950 to-neutral-700 shadow-lg shadow-neutral-900 border border-neutral-800 text-white hover:border-neutral-600'
                                                                            )}
                                                                        >
                                                                            {isSelected ? 'Selected' : 'Select Plan'}
                                                                        </button>

                                                                        <div className='space-y-2 pt-4 border-t border-neutral-700/80 mt-4 text-xs'>
                                                                            <div className='flex items-center gap-2 text-gray-300'>
                                                                                <span className='h-2 w-2 bg-blue-500 rounded-full shrink-0' />
                                                                                <CpuChipIcon className='w-3.5 h-3.5 text-blue-400 shrink-0' />
                                                                                <span>{plan.cpu} vCPU Cores</span>
                                                                            </div>
                                                                            <div className='flex items-center gap-2 text-gray-300'>
                                                                                <span className='h-2 w-2 bg-emerald-500 rounded-full shrink-0' />
                                                                                <ServerIcon className='w-3.5 h-3.5 text-emerald-400 shrink-0' />
                                                                                <span>
                                                                                    {plan.ram >= 1024 ? `${(plan.ram / 1024).toFixed(0)} GB` : `${plan.ram} MB`} RAM
                                                                                </span>
                                                                            </div>
                                                                            <div className='flex items-center gap-2 text-gray-300'>
                                                                                <span className='h-2 w-2 bg-indigo-500 rounded-full shrink-0' />
                                                                                <CircleStackIcon className='w-3.5 h-3.5 text-indigo-400 shrink-0' />
                                                                                <span>{plan.disk} GB NVMe SSD</span>
                                                                            </div>
                                                                        </div>
                                                                    </CardContent>
                                                                </Card>
                                                            )
                                                        })}
                                                    </motion.div>
                                            </div>

                                            {/* Pagination Controls Bar */}
                                            {totalPlanPages > 1 && (
                                                <div className='flex flex-wrap items-center justify-between gap-3 pt-1 px-1'>
                                                    <div className='flex items-center gap-2 text-xs text-gray-400 font-medium'>
                                                        <span className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900/90 border border-neutral-800 text-[11px] text-gray-300 shadow-inner'>
                                                            <ServerStackIcon className='w-3.5 h-3.5 text-blue-400' />
                                                            <span>
                                                                Showing <strong className='text-white font-semibold'>{(planPage - 1) * PLANS_PER_PAGE + 1}–{Math.min(planPage * PLANS_PER_PAGE, plans.length)}</strong> of <strong className='text-white font-semibold'>{plans.length}</strong> plans
                                                            </span>
                                                        </span>
                                                    </div>

                                                    <div className='flex items-center gap-2'>
                                                        {/* Prev Button */}
                                                        <button
                                                            type='button'
                                                            onClick={() => handlePlanPageChange(planPage - 1)}
                                                            disabled={planPage <= 1}
                                                            className='group h-8 px-3 rounded-xl bg-neutral-900/90 hover:bg-neutral-800/90 border border-neutral-800 hover:border-neutral-700 disabled:opacity-30 disabled:hover:bg-neutral-900/90 disabled:hover:border-neutral-800 disabled:cursor-not-allowed text-gray-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 cursor-pointer active:scale-95 shadow-md'
                                                        >
                                                            <ChevronLeftIcon className='w-3.5 h-3.5 text-gray-400 group-hover:text-blue-400 group-disabled:text-gray-600 transition-colors' />
                                                            <span>Prev</span>
                                                        </button>

                                                        {/* Page Number Pills with spring motion highlight */}
                                                        <div className='relative flex items-center p-1 rounded-xl bg-neutral-900/90 border border-neutral-800/90 backdrop-blur-md gap-1 shadow-inner'>
                                                            {Array.from({ length: totalPlanPages }, (_, i) => i + 1).map((pageNum) => {
                                                                const isActive = planPage === pageNum
                                                                const pageHasSelectedPlan = plans
                                                                    .slice((pageNum - 1) * PLANS_PER_PAGE, pageNum * PLANS_PER_PAGE)
                                                                    .some((p) => p.id === selectedPlanId)

                                                                return (
                                                                    <button
                                                                        key={pageNum}
                                                                        type='button'
                                                                        onClick={() => handlePlanPageChange(pageNum)}
                                                                        className={cn(
                                                                            'relative z-10 min-w-[30px] h-6 px-2 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer',
                                                                            isActive
                                                                                ? 'text-white font-bold'
                                                                                : 'text-gray-400 hover:text-gray-200 hover:bg-neutral-800/50'
                                                                        )}
                                                                    >
                                                                        {isActive && (
                                                                            <motion.span
                                                                                layoutId='activePlanPageIndicator'
                                                                                className='absolute inset-0 rounded-lg bg-gradient-to-t from-blue-600 to-blue-500 border border-blue-400 shadow-md shadow-blue-600/50'
                                                                                transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                                                                            />
                                                                        )}
                                                                        <span className='relative z-10 flex items-center gap-1'>
                                                                            <span>{pageNum}</span>
                                                                            {pageHasSelectedPlan && !isActive && (
                                                                                <span className='w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.8)]' />
                                                                            )}
                                                                        </span>
                                                                    </button>
                                                                )
                                                            })}
                                                        </div>

                                                        {/* Next Button */}
                                                        <button
                                                            type='button'
                                                            onClick={() => handlePlanPageChange(planPage + 1)}
                                                            disabled={planPage >= totalPlanPages}
                                                            className='group h-8 px-3 rounded-xl bg-neutral-900/90 hover:bg-neutral-800/90 border border-neutral-800 hover:border-neutral-700 disabled:opacity-30 disabled:hover:bg-neutral-900/90 disabled:hover:border-neutral-800 disabled:cursor-not-allowed text-gray-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 cursor-pointer active:scale-95 shadow-md'
                                                        >
                                                            <span>Next</span>
                                                            <ChevronRightIcon className='w-3.5 h-3.5 text-gray-400 group-hover:text-blue-400 group-disabled:text-gray-600 transition-colors' />
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Bottom Step Action Bar */}
                                            <div className='flex items-center justify-between pt-3 pb-2 border-t border-neutral-800/80'>
                                                <div className='text-xs text-gray-400'>
                                                    {selectedPlan ? (
                                                        <span className='flex items-center gap-2'>
                                                            <span className='text-[11px] font-medium text-gray-400'>Selected:</span>
                                                            <span className='font-bold text-white bg-blue-500/10 text-blue-300 border border-blue-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1.5'>
                                                                <CheckCircleIcon className='w-3.5 h-3.5 text-blue-400' />
                                                                {selectedPlan.name}
                                                            </span>
                                                        </span>
                                                    ) : (
                                                        <span className='text-xs text-gray-500'>Please select a plan to continue</span>
                                                    )}
                                                </div>

                                                <button
                                                    type='button'
                                                    onClick={() => goToStep(2)}
                                                    disabled={!selectedPlanId}
                                                    className='py-2.5 px-6 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 shadow-lg shadow-blue-800/50 border border-blue-400 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95 disabled:opacity-40 disabled:pointer-events-none'
                                                >
                                                    Next: OS & Node <ArrowRightIcon className='w-4 h-4' />
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })()}

                                {step === 2 && (
                                    <div className='space-y-5 max-w-3xl mx-auto'>
                                        <div>
                                            <h3 className='text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-2'>
                                                <ComputerDesktopIcon className='w-4 h-4 text-blue-400' />
                                                Choose Operating System
                                            </h3>
                                            <div>
                                                {availableTemplates.length === 0 ? (
                                                    <div className='text-center py-6 text-xs text-gray-400 bg-neutral-900/40 rounded-xl border border-neutral-800'>
                                                        No operating system templates available.
                                                    </div>
                                                ) : (
                                                    <div className='space-y-3.5'>
                                                        {/* Tier 1: Operating System Distribution Cards */}
                                                        <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
                                                            {osFamilies.map((family) => {
                                                                const isFamilyActive = activeFamily?.id === family.id
                                                                return (
                                                                    <Card
                                                                        key={family.id}
                                                                        onClick={() => {
                                                                            if (family.templates.length > 0) {
                                                                                // If not already on a version in this family, select the first/latest version
                                                                                if (!family.templates.some(t => t.template.id === selectedTemplateId)) {
                                                                                    setSelectedTemplateId(family.templates[0].template.id)
                                                                                }
                                                                            }
                                                                        }}
                                                                        className={cn(
                                                                            'p-3.5 cursor-pointer transition-all duration-200 text-white border-neutral-800 flex flex-col justify-between gap-3 relative group rounded-2xl',
                                                                            isFamilyActive
                                                                                ? 'bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border-blue-500 shadow-[0px_0px_20px_0px_#0900ff] ring-1 ring-blue-500/50'
                                                                                : 'bg-neutral-900/60 hover:bg-neutral-800/80 hover:border-neutral-700'
                                                                        )}
                                                                    >
                                                                        <div className='flex items-center justify-between w-full'>
                                                                            <img src={family.icon_svg} alt={family.name} className='w-8 h-8 object-contain shrink-0' />
                                                                            {isFamilyActive ? (
                                                                                <CheckCircleIcon className='w-4 h-4 text-blue-400 shrink-0' />
                                                                            ) : (
                                                                                <span className='w-2 h-2 rounded-full bg-neutral-700 group-hover:bg-neutral-600 transition' />
                                                                            )}
                                                                        </div>
                                                                        <div>
                                                                            <span className='text-xs font-bold block truncate text-white'>{family.name}</span>
                                                                            <span className='text-[10px] text-gray-400 block truncate mt-0.5'>
                                                                                {family.templates.length} {family.templates.length === 1 ? 'version' : 'versions'}
                                                                            </span>
                                                                        </div>
                                                                    </Card>
                                                                )
                                                            })}
                                                        </div>

                                                        {/* Tier 2: Version Selector for Active OS Family */}
                                                        {activeFamily && activeFamily.templates.length > 0 && (
                                                            <motion.div
                                                                key={activeFamily.id}
                                                                initial={{ opacity: 0, y: 6 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                transition={{ duration: 0.2 }}
                                                                className='p-3.5 rounded-2xl bg-black/40 border border-neutral-800/80 backdrop-blur-sm space-y-2.5'
                                                            >
                                                                <div className='flex items-center justify-between px-0.5'>
                                                                    <div className='flex items-center gap-1.5'>
                                                                        <span className='text-[11px] font-bold uppercase tracking-wider text-gray-300'>
                                                                            Available {activeFamily.name} Versions
                                                                        </span>
                                                                        <span className='text-[10px] text-blue-400 font-semibold px-1.5 py-0.2 rounded-full bg-blue-500/10 border border-blue-500/20'>
                                                                            {activeFamily.templates.length}
                                                                        </span>
                                                                    </div>
                                                                    <span className='text-[10px] text-gray-500'>Click version to select</span>
                                                                </div>

                                                                <div className='grid grid-cols-1 sm:grid-cols-3 gap-2.5'>
                                                                    {activeFamily.templates.map(({ template, versionLabel, badge }) => {
                                                                        const isSelected = selectedTemplateId === template.id
                                                                        const displayTitle = versionLabel.toLowerCase().includes(activeFamily.name.toLowerCase())
                                                                            ? versionLabel
                                                                            : `${activeFamily.name} ${versionLabel}`

                                                                        return (
                                                                            <div
                                                                                key={template.id}
                                                                                onClick={() => setSelectedTemplateId(template.id)}
                                                                                className={cn(
                                                                                    'p-3 rounded-xl cursor-pointer transition-all duration-200 border flex items-center justify-between gap-3',
                                                                                    isSelected
                                                                                        ? 'bg-gradient-to-r from-blue-950/60 to-neutral-900 border-blue-500/80 shadow-[0_0_15px_rgba(59,130,246,0.25)] ring-1 ring-blue-500/50'
                                                                                        : 'bg-neutral-900/60 border-neutral-800 hover:bg-neutral-800/80 hover:border-neutral-700'
                                                                                )}
                                                                            >
                                                                                <div className='min-w-0 flex-1'>
                                                                                    <div className='flex items-center gap-1.5'>
                                                                                        <span className={cn('text-xs font-bold truncate', isSelected ? 'text-white' : 'text-gray-200')}>
                                                                                            {displayTitle}
                                                                                        </span>
                                                                                        {badge && (
                                                                                            <span className={cn(
                                                                                                'text-[9px] px-1.5 py-0.2 rounded-md font-semibold border shrink-0',
                                                                                                badge === 'LTS' || badge === 'Enterprise'
                                                                                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                                                                                    : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                                                                                            )}>
                                                                                                {badge}
                                                                                            </span>
                                                                                        )}
                                                                                    </div>
                                                                                    <span className='text-[10px] text-gray-400 block truncate mt-0.5'>{template.name}</span>
                                                                                </div>
                                                                                {isSelected && <CheckCircleIcon className='w-4 h-4 text-blue-400 shrink-0' />}
                                                                            </div>
                                                                        )
                                                                    })}
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <h3 className='text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-2'>
                                                <ServerStackIcon className='w-4 h-4 text-blue-400' />
                                                Choose Datacenter Node
                                            </h3>
                                            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                                                {nodes.length === 0 ? (
                                                    <div className='col-span-1 sm:col-span-2 text-center py-6 text-xs text-gray-400 bg-neutral-900/40 rounded-xl border border-neutral-800'>
                                                        No datacenter nodes available.
                                                    </div>
                                                ) : (
                                                    nodes.map((node) => {
                                                        const isSelected = selectedNodeId === node.id
                                                        return (
                                                            <Card
                                                                key={node.id}
                                                                onClick={() => {
                                                                    setSelectedNodeId(node.id)
                                                                    // Switch to valid template for new node if current selection belongs elsewhere
                                                                    const validForNode = templates.filter(t => t.node_id === null || t.node_id === node.id)
                                                                    if (validForNode.length > 0 && !validForNode.some(t => t.id === selectedTemplateId)) {
                                                                        setSelectedTemplateId(validForNode[0].id)
                                                                    }
                                                                }}
                                                                className={cn(
                                                                    'p-4 cursor-pointer transition-all duration-200 text-white border-neutral-800 flex items-center justify-between',
                                                                    isSelected
                                                                        ? 'bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border-blue-500 shadow-[0px_0px_20px_0px_#0900ff] ring-1 ring-blue-500/50'
                                                                        : 'bg-neutral-900/60 hover:bg-neutral-800/80 hover:border-neutral-700'
                                                                )}
                                                            >
                                                                <div className='flex items-center gap-3'>
                                                                    <img src={node.flag} alt={node.name} className='w-6 h-4 rounded-sm object-cover shrink-0' />
                                                                    <div className='text-xs font-bold text-white flex items-center gap-2'>
                                                                        {node.name}
                                                                        <span className='text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full border border-emerald-500/30 font-semibold'>
                                                                            Online
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                                {isSelected && <CheckCircleIcon className='w-4 h-4 text-blue-400 shrink-0' />}
                                                            </Card>
                                                        )
                                                    })
                                                )}
                                            </div>
                                        </div>

                                        <div className='flex justify-between items-center pt-3 border-t border-neutral-800'>
                                            {isFreePass ? (
                                                <div className='inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-300'>
                                                    <LockClosedIcon className='w-3.5 h-3.5' />
                                                    Plan Locked: {selectedPlan?.name ?? 'VPS Nano'} · FREE PASS
                                                </div>
                                            ) : (
                                                <button
                                                    type='button'
                                                    onClick={() => goToStep(1)}
                                                    className='py-2.5 px-5 rounded-xl bg-neutral-900 border border-neutral-800 text-gray-300 hover:text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition'
                                                >
                                                    <ArrowLeftIcon className='w-4 h-4' /> Back
                                                </button>
                                            )}
                                            <button
                                                type='button'
                                                onClick={() => goToStep(appInstallEnabled ? 3 : 4)}
                                                className='py-2.5 px-6 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 shadow-lg shadow-blue-800 border border-blue-500 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95'
                                            >
                                                {appInstallEnabled ? 'Next: Apps' : 'Next: Credentials'} <ArrowRightIcon className='w-4 h-4' />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {step === 3 && (
                                    <div className='space-y-5 max-w-3xl mx-auto'>
                                        <h3 className='text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2'>
                                            <CubeTransparentIcon className='w-4 h-4 text-blue-400' />
                                            Optional Apps to Install
                                        </h3>

                                        <div
                                            onClick={() => {
                                                setInstallPterodactyl(v => {
                                                    const next = !v
                                                    if (next) setInstallIncusBot(false)
                                                    return next
                                                })
                                                setPteroOsWarningAccepted(false)
                                            }}
                                            className={cn(
                                                'relative cursor-pointer rounded-2xl border p-4 transition-all duration-200 flex items-start gap-4 group',
                                                installPterodactyl
                                                    ? 'bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border-blue-500 shadow-[0px_0px_20px_0px_#0900ff] ring-1 ring-blue-500/50'
                                                    : 'bg-neutral-900/60 border-neutral-800 hover:bg-neutral-800/80 hover:border-neutral-700'
                                            )}
                                        >
                                            <div className={cn(
                                                'w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-colors',
                                                installPterodactyl
                                                    ? 'bg-blue-500/[0.15] border-blue-500/40 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.25)]'
                                                    : 'bg-neutral-800/90 border-neutral-700/80 text-blue-400/80 group-hover:border-blue-500/30 group-hover:text-blue-400'
                                            )}>
                                                <ServerStackIcon className='w-5 h-5' />
                                            </div>
                                            <div className='flex-1 min-w-0'>
                                                <div className='flex items-center justify-between gap-2'>
                                                    <span className='text-sm font-bold text-white'>Pterodactyl Panel + Wings</span>
                                                    {installPterodactyl ? (
                                                        <CheckCircleIcon className='w-5 h-5 text-blue-400 shrink-0' />
                                                    ) : (
                                                        <span className='w-5 h-5 rounded-full border border-neutral-700 group-hover:border-neutral-500 shrink-0 transition-colors' />
                                                    )}
                                                </div>
                                                <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                                                    Full automated install of Pterodactyl Panel, Wings daemon, Docker, MariaDB, PHP 8.3 and Cloudflare Tunnel. No public IPv4 needed.
                                                </p>
                                                <div className='flex flex-wrap items-center gap-2 mt-2.5'>
                                                    <span className='text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/30 font-semibold'>Free</span>
                                                    <span className='text-[10px] bg-neutral-800/90 text-gray-300 px-2 py-0.5 rounded-md border border-neutral-700 font-semibold'>Ubuntu 22.04+ / Debian 11+</span>
                                                    <span className='text-[10px] bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded-md border border-blue-500/25 font-semibold'>~5 min setup</span>
                                                </div>
                                            </div>
                                        </div>

                                        <AnimatePresence>
                                            {pteroNoCompatibleTemplate && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -8 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -8 }}
                                                    className='flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-neutral-900/90 p-4'
                                                >
                                                    <div className='w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/25 flex items-center justify-center shrink-0'>
                                                        <ExclamationTriangleIcon className='w-4 h-4 text-rose-400' />
                                                    </div>
                                                    <div className='flex-1 min-w-0'>
                                                        <p className='text-xs font-bold text-white mb-1'>No compatible OS template on this node</p>
                                                        <p className='text-xs text-gray-400 leading-relaxed'>
                                                            The Pterodactyl auto-installer requires <strong className='text-gray-200'>Ubuntu 22.04+ or Debian 11+</strong>, and none are available on <strong className='text-white'>{selectedNode?.name ?? 'this node'}</strong>. Please switch to another node or deselect Pterodactyl.
                                                        </p>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        <AnimatePresence>
                                            {installPterodactyl && pteroNeedsOsSwitch && !pteroOsWarningAccepted && pteroFallbackTemplate && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -8 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -8 }}
                                                    className='flex items-start gap-3.5 rounded-2xl border border-amber-500/[0.35] bg-neutral-900/90 backdrop-blur-sm p-4 shadow-lg'
                                                >
                                                    <div className='w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0 mt-0.5'>
                                                        <ExclamationTriangleIcon className='w-4 h-4 text-amber-400' />
                                                    </div>
                                                    <div className='flex-1 min-w-0'>
                                                        <p className='text-xs font-bold text-white mb-1'>Switch OS to {pteroFallbackTemplate.name}?</p>
                                                        <p className='text-xs text-gray-400 leading-relaxed'>
                                                            You selected <strong className='text-white'>{selectedTemplate?.name ?? 'an incompatible OS'}</strong>.
                                                            Pterodactyl requires <strong className='text-gray-200'>Ubuntu 22.04+ or Debian 11+</strong> for PHP 8.3. Confirm to deploy with <strong className='text-blue-300'>{pteroFallbackTemplate.name}</strong> instead.
                                                        </p>
                                                        <div className='flex flex-wrap gap-2 mt-3'>
                                                            <button
                                                                type='button'
                                                                onClick={e => { e.stopPropagation(); setPteroOsWarningAccepted(true) }}
                                                                className='text-xs font-bold px-3.5 py-1.5 rounded-xl bg-gradient-to-t from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 border border-blue-400/80 text-white shadow-md shadow-blue-900/40 transition cursor-pointer active:scale-95'
                                                            >
                                                                Yes, switch to {pteroFallbackTemplate.name}
                                                            </button>
                                                            <button
                                                                type='button'
                                                                onClick={e => { e.stopPropagation(); setInstallPterodactyl(false) }}
                                                                className='text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-gray-300 hover:text-white transition cursor-pointer'
                                                            >
                                                                No, deselect Pterodactyl
                                                            </button>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        <AnimatePresence>
                                            {installPterodactyl && !pteroNoCompatibleTemplate && (!pteroNeedsOsSwitch || pteroOsWarningAccepted) && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className='overflow-hidden'
                                                >
                                                    <div className='rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 p-5 space-y-4'>
                                                        <div className='flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-800'>
                                                            <h4 className='text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2'>
                                                                <ServerStackIcon className='w-4 h-4 text-blue-400' />
                                                                Pterodactyl Configuration
                                                            </h4>
                                                            <div className='flex flex-wrap items-center gap-2'>
                                                                <a
                                                                    href='/guides/pterodactyl'
                                                                    target='_blank'
                                                                    rel='noreferrer'
                                                                    className='text-[11px] font-semibold text-blue-400 hover:text-blue-300 transition-colors'
                                                                >
                                                                    Step-by-step setup guide →
                                                                </a>
                                                                {pteroNeedsOsSwitch && pteroFallbackTemplate && (
                                                                    <span className='text-[10px] text-blue-300 font-semibold px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/25'>
                                                                        OS: {pteroFallbackTemplate.name}
                                                                    </span>
                                                                )}
                                                                <span className={cn(
                                                                    'text-[10px] font-semibold px-2 py-0.5 rounded-md border',
                                                                    pteroManagedDomain
                                                                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                                                                        : 'bg-blue-500/10 text-blue-300 border-blue-500/25'
                                                                )}>
                                                                    {pteroManagedDomain ? '1-Click Auto-DNS Ready' : 'Cloudflare Tunnel'}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {pteroManagedDomain && (
                                                            <div className='grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/50 border border-neutral-800'>
                                                                <button
                                                                    type='button'
                                                                    onClick={() => setPteroDomainMode('managed')}
                                                                    className={cn(
                                                                        'py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer',
                                                                        pteroDomainMode === 'managed'
                                                                            ? 'bg-gradient-to-t from-blue-600 to-blue-500 border border-blue-400/80 text-white shadow-md shadow-blue-600/30'
                                                                            : 'text-gray-400 hover:text-white hover:bg-neutral-800/50'
                                                                    )}
                                                                >
                                                                    Vertex Subdomain (Auto-DNS)
                                                                </button>
                                                                <button
                                                                    type='button'
                                                                    onClick={() => setPteroDomainMode('custom')}
                                                                    className={cn(
                                                                        'py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer',
                                                                        pteroDomainMode === 'custom'
                                                                            ? 'bg-gradient-to-t from-blue-600 to-blue-500 border border-blue-400/80 text-white shadow-md shadow-blue-600/30'
                                                                            : 'text-gray-400 hover:text-white hover:bg-neutral-800/50'
                                                                    )}
                                                                >
                                                                    Use My Own Domain
                                                                </button>
                                                            </div>
                                                        )}

                                                        {pteroDomainMode === 'managed' && pteroManagedDomain ? (
                                                            <div className='space-y-2.5'>
                                                                <div className='flex items-center justify-between'>
                                                                    <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                                                        Choose Subdomain <span className='text-blue-400'>*</span>
                                                                    </label>
                                                                    <button
                                                                        type='button'
                                                                        onClick={() => setPteroSubdomain(`srv-${Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 5)}`)}
                                                                        className='px-2 py-0.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-gray-300 hover:text-white text-[10px] font-bold flex items-center gap-1 transition border border-neutral-700 cursor-pointer active:scale-95'
                                                                    >
                                                                        <ArrowPathIcon className='w-3 h-3 text-blue-400' /> Random
                                                                    </button>
                                                                </div>
                                                                <div className='flex items-center w-full'>
                                                                    <input
                                                                        type='text'
                                                                        value={pteroSubdomain}
                                                                        onChange={e => setPteroSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                                                                        placeholder='myserver'
                                                                        maxLength={30}
                                                                        className='flex-1 px-4 py-2.5 rounded-l-xl border border-r-0 border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                                                    />
                                                                    <div className='px-3.5 py-2.5 rounded-r-xl border border-neutral-700 bg-neutral-800/90 text-blue-400 font-mono text-xs font-bold shrink-0 select-none'>
                                                                        .{pteroManagedDomain}
                                                                    </div>
                                                                </div>
                                                                {pteroSubdomainCheck.checking ? (
                                                                    <p className='text-[11px] text-blue-300 flex items-center gap-1.5'>
                                                                        <ArrowPathIcon className='w-3.5 h-3.5 animate-spin' /> Checking availability…
                                                                    </p>
                                                                ) : pteroSubdomainCheck.result ? (
                                                                    pteroSubdomainCheck.result.available ? (
                                                                        <div className='rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-[11px] text-emerald-300 space-y-0.5'>
                                                                            <p className='font-semibold flex items-center gap-1.5'>
                                                                                <CheckCircleIcon className='w-3.5 h-3.5 text-emerald-400 shrink-0' />
                                                                                Available — Cloudflare Tunnel &amp; DNS records will be created automatically
                                                                            </p>
                                                                            <p className='font-mono text-[10px] text-gray-300'>
                                                                                Panel: https://{pteroSubdomainCheck.result.panel_fqdn} · Wings: {pteroSubdomainCheck.result.wings_fqdn}
                                                                            </p>
                                                                        </div>
                                                                    ) : (
                                                                        <p className='text-[11px] text-rose-300'>
                                                                            {pteroSubdomainCheck.result.reason || 'Subdomain unavailable.'}
                                                                        </p>
                                                                    )
                                                                ) : null}
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <div className='space-y-1.5'>
                                                                    <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                                                        Cloudflare Tunnel Token <span className='text-blue-400'>*</span>
                                                                    </label>
                                                                    <div className='relative'>
                                                                        <input
                                                                            type={pteroShowToken ? 'text' : 'password'}
                                                                            value={pteroCfToken}
                                                                            onChange={e => setPteroCfToken(e.target.value)}
                                                                            placeholder='eyJhIjoiY...'
                                                                            className='w-full px-4 pr-11 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                                                        />
                                                                        <button
                                                                            type='button'
                                                                            onClick={() => setPteroShowToken(v => !v)}
                                                                            className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition cursor-pointer'
                                                                        >
                                                                            {pteroShowToken ? <EyeSlashIcon className='w-4 h-4' /> : <EyeIcon className='w-4 h-4' />}
                                                                        </button>
                                                                    </div>
                                                                    <p className='text-[10px] text-gray-500'>
                                                                        {pteroCfToken.trim() && cleanPteroToken !== pteroCfToken.trim() && cleanPteroToken.length >= 20 ? (
                                                                            <span className='text-emerald-400 font-medium'>Token extracted automatically from Cloudflare command</span>
                                                                        ) : (
                                                                            'Zero Trust → Tunnels → Create tunnel → paste token or full install command'
                                                                        )}
                                                                    </p>
                                                                </div>

                                                                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                                                                    {[
                                                                        { label: 'Panel Domain', value: pteroPanelFqdn, onChange: setPteroPanelFqdn, placeholder: 'panel.yourdomain.com', hint: 'Route to http://localhost:80' },
                                                                        { label: 'Wings Domain', value: pteroWingsFqdn, onChange: setPteroWingsFqdn, placeholder: 'wings.yourdomain.com', hint: 'Route to http://localhost:8080' },
                                                                    ].map(field => (
                                                                        <div key={field.label} className='space-y-1.5'>
                                                                            <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                                                                {field.label} <span className='text-blue-400'>*</span>
                                                                            </label>
                                                                            <input
                                                                                type='text'
                                                                                value={field.value}
                                                                                onChange={e => field.onChange(e.target.value)}
                                                                                placeholder={field.placeholder}
                                                                                className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                                                            />
                                                                            {field.hint && <p className='text-[10px] text-gray-500 font-mono'>{field.hint}</p>}
                                                                        </div>
                                                                    ))}
                                                                </div>

                                                                <div className='rounded-xl bg-black/40 border border-neutral-800 px-3.5 py-2.5 text-[11px] text-gray-400 leading-relaxed flex flex-wrap items-center justify-between gap-2'>
                                                                    <span>
                                                                        <span className='text-blue-400 font-semibold'>Tunnel routes:</span> In Cloudflare Zero Trust → Public Hostnames, use <code className='text-gray-200 font-mono'>HTTP</code> (not HTTPS) for both <code className='text-gray-200 font-mono'>http://localhost:80</code> and <code className='text-gray-200 font-mono'>http://localhost:8080</code>.
                                                                    </span>
                                                                    <a
                                                                        href='/guides/pterodactyl#cloudflare-routes'
                                                                        target='_blank'
                                                                        rel='noreferrer'
                                                                        className='text-blue-400 hover:text-blue-300 font-semibold whitespace-nowrap transition-colors'
                                                                    >
                                                                        Route guide →
                                                                    </a>
                                                                </div>
                                                            </>
                                                        )}

                                                        <div className='pt-3 border-t border-neutral-800 space-y-3'>
                                                            <div className='flex items-center justify-between text-xs'>
                                                                <span className='text-gray-400'>
                                                                    Admin Login: <span className='font-mono text-white'>{pteroAdminEmail || 'auto'}</span> <span className='text-gray-500'>({pteroAdminUsername || 'admin'})</span>
                                                                </span>
                                                                <button
                                                                    type='button'
                                                                    onClick={() => setPteroShowAdminFields(v => !v)}
                                                                    className='px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[11px] font-semibold text-blue-300 hover:text-white transition cursor-pointer'
                                                                >
                                                                    {pteroShowAdminFields ? 'Hide' : 'Customize'}
                                                                </button>
                                                            </div>

                                                            {pteroShowAdminFields && (
                                                                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                                                                    {[
                                                                        { label: 'Admin Email', value: pteroAdminEmail, onChange: setPteroAdminEmail, placeholder: 'admin@example.com', hint: '' },
                                                                        { label: 'Admin Username', value: pteroAdminUsername, onChange: setPteroAdminUsername, placeholder: 'admin', hint: 'Alphanumeric only' },
                                                                        { label: 'First Name', value: pteroAdminFirstname, onChange: setPteroAdminFirstname, placeholder: 'Alex', hint: '' },
                                                                        { label: 'Last Name', value: pteroAdminLastname, onChange: setPteroAdminLastname, placeholder: 'Smith', hint: '' },
                                                                    ].map(field => (
                                                                        <div key={field.label} className='space-y-1.5'>
                                                                            <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                                                                {field.label} <span className='text-blue-400'>*</span>
                                                                            </label>
                                                                            <input
                                                                                type='text'
                                                                                value={field.value}
                                                                                onChange={e => field.onChange(e.target.value)}
                                                                                placeholder={field.placeholder}
                                                                                className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                                                            />
                                                                            {field.hint && <p className='text-[10px] text-gray-500'>{field.hint}</p>}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className={cn(
                                                            'flex items-center gap-2 text-xs font-medium rounded-xl px-3.5 py-2.5 border transition-colors',
                                                            pterodactylFormComplete
                                                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-semibold'
                                                                : 'bg-black/40 border-neutral-800 text-gray-400'
                                                        )}>
                                                            {pterodactylFormComplete
                                                                ? <><CheckCircleIcon className='w-4 h-4 shrink-0 text-emerald-400' /> Ready to deploy Pterodactyl</>
                                                                : <><ShieldCheckIcon className='w-4 h-4 shrink-0 text-blue-400/80' /> {pteroDomainMode === 'managed' && pteroManagedDomain ? 'Choose an available subdomain above to continue' : 'Enter your Cloudflare Tunnel token and domains above to continue'}</>}
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        {/* ── App 2: Incus Discord VPS Bot + VMGuard ── */}
                                        <div
                                            onClick={() => {
                                                setInstallIncusBot(v => {
                                                    const next = !v
                                                    if (next) setInstallPterodactyl(false)
                                                    return next
                                                })
                                                setIncusOsWarningAccepted(false)
                                            }}
                                            className={cn(
                                                'relative cursor-pointer rounded-2xl border p-4 transition-all duration-200 flex items-start gap-4 group',
                                                installIncusBot
                                                    ? 'bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border-indigo-500 shadow-[0px_0px_20px_0px_rgba(99,102,241,0.55)] ring-1 ring-indigo-500/50'
                                                    : 'bg-neutral-900/60 border-neutral-800 hover:bg-neutral-800/80 hover:border-neutral-700'
                                            )}
                                        >
                                            <div className={cn(
                                                'w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-colors',
                                                installIncusBot
                                                    ? 'bg-indigo-500/[0.15] border-indigo-500/40 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.25)]'
                                                    : 'bg-neutral-800/90 border-neutral-700/80 text-indigo-400/80 group-hover:border-indigo-500/30 group-hover:text-indigo-400'
                                            )}>
                                                <CommandLineIcon className='w-5 h-5' />
                                            </div>
                                            <div className='flex-1 min-w-0'>
                                                <div className='flex items-center justify-between gap-2'>
                                                    <span className='text-sm font-bold text-white'>Incus Discord VPS Bot + VMGuard</span>
                                                    {installIncusBot ? (
                                                        <CheckCircleIcon className='w-5 h-5 text-indigo-400 shrink-0' />
                                                    ) : (
                                                        <span className='w-5 h-5 rounded-full border border-neutral-700 group-hover:border-neutral-500 shrink-0 transition-colors' />
                                                    )}
                                                </div>
                                                <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                                                    Turn your VPS into a Discord-managed Incus container/VM host with instant tmate web/SSH terminals, strict no-host-port-forwarding isolation, and optional VMGuard anti-miner protection.
                                                </p>
                                                <div className='flex flex-wrap items-center gap-2 mt-2.5'>
                                                    <span className='text-[10px] bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded-md border border-amber-500/30 font-semibold'>
                                                        {user?.rootAdmin ? 'Free (Admin)' : '3 Sponsored Links'}
                                                    </span>
                                                    <span className='text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/30 font-semibold'>tmate Terminal · No Host Ports</span>
                                                    <span className='text-[10px] bg-neutral-800/90 text-gray-300 px-2 py-0.5 rounded-md border border-neutral-700 font-semibold'>Ubuntu 22.04+ / Debian 12+</span>
                                                    <span className='text-[10px] bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded-md border border-indigo-500/25 font-semibold'>~4 min setup</span>
                                                </div>
                                            </div>
                                        </div>

                                        <AnimatePresence>
                                            {incusNoCompatibleTemplate && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -8 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -8 }}
                                                    className='flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-neutral-900/90 p-4'
                                                >
                                                    <div className='w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/25 flex items-center justify-center shrink-0'>
                                                        <ExclamationTriangleIcon className='w-4 h-4 text-rose-400' />
                                                    </div>
                                                    <div className='flex-1 min-w-0'>
                                                        <p className='text-xs font-bold text-white mb-1'>No compatible OS template on this node</p>
                                                        <p className='text-xs text-gray-400 leading-relaxed'>
                                                            The Incus Discord Bot auto-installer requires <strong className='text-gray-200'>Ubuntu 22.04+, Ubuntu 24.04+, or Debian 12+</strong>, and none are available on <strong className='text-white'>{selectedNode?.name ?? 'this node'}</strong>. Please switch nodes or deselect Incus Bot.
                                                        </p>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        <AnimatePresence>
                                            {installIncusBot && incusNeedsOsSwitch && !incusOsWarningAccepted && incusFallbackTemplate && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -8 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -8 }}
                                                    className='flex items-start gap-3.5 rounded-2xl border border-amber-500/[0.35] bg-neutral-900/90 backdrop-blur-sm p-4 shadow-lg'
                                                >
                                                    <div className='w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0 mt-0.5'>
                                                        <ExclamationTriangleIcon className='w-4 h-4 text-amber-400' />
                                                    </div>
                                                    <div className='flex-1 min-w-0'>
                                                        <p className='text-xs font-bold text-white mb-1'>Switch OS to {incusFallbackTemplate.name}?</p>
                                                        <p className='text-xs text-gray-400 leading-relaxed'>
                                                            You selected <strong className='text-white'>{selectedTemplate?.name ?? 'an incompatible OS'}</strong>.
                                                            Incus requires <strong className='text-gray-200'>Ubuntu 22.04+, Ubuntu 24.04+, or Debian 12+</strong>. Confirm to deploy with <strong className='text-indigo-300'>{incusFallbackTemplate.name}</strong> instead.
                                                        </p>
                                                        <div className='flex flex-wrap gap-2 mt-3'>
                                                            <button
                                                                type='button'
                                                                onClick={e => { e.stopPropagation(); setIncusOsWarningAccepted(true) }}
                                                                className='text-xs font-bold px-3.5 py-1.5 rounded-xl bg-gradient-to-t from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 border border-indigo-400/80 text-white shadow-md shadow-indigo-900/40 transition cursor-pointer active:scale-95'
                                                            >
                                                                Yes, switch to {incusFallbackTemplate.name}
                                                            </button>
                                                            <button
                                                                type='button'
                                                                onClick={e => { e.stopPropagation(); setInstallIncusBot(false) }}
                                                                className='text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-gray-300 hover:text-white transition cursor-pointer'
                                                            >
                                                                No, deselect Incus Bot
                                                            </button>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        <AnimatePresence>
                                            {installIncusBot && !incusNoCompatibleTemplate && (!incusNeedsOsSwitch || incusOsWarningAccepted) && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className='overflow-hidden'
                                                >
                                                    <div className='rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 p-5 space-y-4'>
                                                        <div className='flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-800'>
                                                            <h4 className='text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2'>
                                                                <CommandLineIcon className='w-4 h-4 text-indigo-400' />
                                                                Incus Discord Bot Configuration
                                                            </h4>
                                                            <div className='flex flex-wrap items-center gap-2'>
                                                                {incusNeedsOsSwitch && incusFallbackTemplate && (
                                                                    <span className='text-[10px] text-indigo-300 font-semibold px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/25'>
                                                                        OS: {incusFallbackTemplate.name}
                                                                    </span>
                                                                )}
                                                                <span className='text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'>
                                                                    Port Forwarding Locked OFF
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* 3-Link Shrinkme Ad Unlock Gate (Free non-admin users) */}
                                                        {incusAdUnlock && !incusAdUnlock.unlocked && (
                                                            <div className='rounded-xl border border-amber-500/[0.35] bg-amber-950/20 p-4 space-y-3'>
                                                                <div className='flex items-start justify-between gap-3'>
                                                                    <div className='flex items-start gap-2.5'>
                                                                        <LockClosedIcon className='w-4 h-4 text-amber-400 shrink-0 mt-0.5' />
                                                                        <div>
                                                                            <p className='text-xs font-bold text-amber-200'>
                                                                                Unlock Free-Tier Auto-Install ({incusAdUnlock.display} links)
                                                                            </p>
                                                                            <p className='text-[11px] text-amber-200/75 mt-0.5 leading-relaxed'>
                                                                                Complete {incusAdUnlock.links_required} sponsored links to unlock the Incus Discord Bot installer. Keep this tab open while verifying.
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                    <span className='text-xs font-mono font-bold text-amber-300 shrink-0'>
                                                                        {incusAdUnlock.display}
                                                                    </span>
                                                                </div>
                                                                <div className='w-full h-1.5 rounded-full bg-black/50 overflow-hidden'>
                                                                    <div
                                                                        className='h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300'
                                                                        style={{ width: `${Math.min(100, Math.round((incusAdUnlock.completed / Math.max(1, incusAdUnlock.links_required)) * 100))}%` }}
                                                                    />
                                                                </div>
                                                                {incusUnlockError && (
                                                                    <p className='text-[11px] text-rose-300'>{incusUnlockError}</p>
                                                                )}
                                                                <div className='flex flex-wrap items-center gap-2'>
                                                                    <button
                                                                        type='button'
                                                                        onClick={handleStartIncusUnlock}
                                                                        disabled={incusUnlockLoading}
                                                                        className='px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-neutral-950 font-bold text-xs transition cursor-pointer active:scale-95 disabled:opacity-50'
                                                                    >
                                                                        {incusUnlockLoading
                                                                            ? 'Generating Link…'
                                                                            : `Complete Link ${incusAdUnlock.completed + 1} of ${incusAdUnlock.links_required}`}
                                                                    </button>
                                                                    <button
                                                                        type='button'
                                                                        onClick={refreshIncusUnlockStatus}
                                                                        className='px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-gray-200 text-xs font-semibold transition cursor-pointer'
                                                                    >
                                                                        Refresh Progress
                                                                    </button>
                                                                    {incusWaitingForLink && (
                                                                        <span className='text-[11px] text-amber-300/90 flex items-center gap-1'>
                                                                            <ArrowPathIcon className='w-3.5 h-3.5 animate-spin' /> Waiting for verification…
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}

                                                        <div className='space-y-1.5'>
                                                            <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                                                Discord Bot Token <span className='text-indigo-400'>*</span>
                                                            </label>
                                                            <div className='relative'>
                                                                <input
                                                                    type={incusShowToken ? 'text' : 'password'}
                                                                    value={incusDiscordToken}
                                                                    onChange={e => setIncusDiscordToken(e.target.value)}
                                                                    placeholder='MTIzNDU2Nzg5MDEyMzQ1Njc4OQ...'
                                                                    className='w-full px-4 pr-11 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-indigo-500 transition'
                                                                />
                                                                <button
                                                                    type='button'
                                                                    onClick={() => setIncusShowToken(v => !v)}
                                                                    className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition cursor-pointer'
                                                                >
                                                                    {incusShowToken ? <EyeSlashIcon className='w-4 h-4' /> : <EyeIcon className='w-4 h-4' />}
                                                                </button>
                                                            </div>
                                                            <p className='text-[10px] text-gray-500'>
                                                                Enable <strong className='text-gray-300'>Server Members</strong> &amp; <strong className='text-gray-300'>Message Content</strong> intents in Discord Developer Portal.
                                                            </p>
                                                            {(() => {
                                                                const first = incusDiscordToken.trim().split('.')[0]
                                                                let appId: string | null = null
                                                                if (first && first.length >= 16) {
                                                                    try {
                                                                        const norm = first.replace(/-/g, '+').replace(/_/g, '/')
                                                                        const decoded = atob(norm + '='.repeat((4 - (norm.length % 4)) % 4)).trim()
                                                                        if (/^\d{15,21}$/.test(decoded)) appId = decoded
                                                                    } catch {}
                                                                }
                                                                const inviteUrl = appId
                                                                    ? `https://discord.com/oauth2/authorize?client_id=${appId}&permissions=8&scope=bot%20applications.commands`
                                                                    : 'https://discord.com/developers/applications'
                                                                return (
                                                                    <div className='mt-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2'>
                                                                        <p className='text-[11px] text-indigo-100 leading-relaxed'>
                                                                            <strong className='text-white'>Invite required:</strong> Add your bot to your Discord server with <code className='font-mono text-indigo-200'>bot</code> + <code className='font-mono text-indigo-200'>applications.commands</code> scopes before deploying.
                                                                        </p>
                                                                        <a
                                                                            href={inviteUrl}
                                                                            target='_blank'
                                                                            rel='noreferrer'
                                                                            onClick={e => e.stopPropagation()}
                                                                            className='px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/70 text-white text-[11px] font-bold whitespace-nowrap text-center transition shrink-0'
                                                                        >
                                                                            {appId ? 'Invite Bot →' : 'Dev Portal →'}
                                                                        </a>
                                                                    </div>
                                                                )
                                                            })()}
                                                        </div>

                                                        <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                                                            {[
                                                                { label: 'Discord Guild ID', value: incusGuildId, onChange: setIncusGuildId, placeholder: '123456789012345678' },
                                                                { label: 'Main Admin User ID', value: incusMainAdminId, onChange: setIncusMainAdminId, placeholder: '123456789012345678' },
                                                                { label: 'Admin Role ID', value: incusAdminRoleId, onChange: setIncusAdminRoleId, placeholder: '123456789012345678' },
                                                            ].map(field => (
                                                                <div key={field.label} className='space-y-1.5'>
                                                                    <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                                                        {field.label} <span className='text-indigo-400'>*</span>
                                                                    </label>
                                                                    <input
                                                                        type='text'
                                                                        value={field.value}
                                                                        onChange={e => field.onChange(e.target.value.replace(/[^\d]/g, ''))}
                                                                        placeholder={field.placeholder}
                                                                        className='w-full px-3.5 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-indigo-500 transition'
                                                                    />
                                                                </div>
                                                            ))}
                                                        </div>

                                                        {/* Optional VMGuard block */}
                                                        <div className='pt-3 border-t border-neutral-800 space-y-3'>
                                                            <label className='flex items-start gap-2.5 cursor-pointer'>
                                                                <input
                                                                    type='checkbox'
                                                                    checked={incusInstallVmguard}
                                                                    onChange={e => setIncusInstallVmguard(e.target.checked)}
                                                                    className='mt-0.5 rounded border-neutral-700 text-indigo-600 focus:ring-indigo-500 bg-black'
                                                                />
                                                                <span className='text-xs text-gray-200 font-semibold'>
                                                                    Install VMGuard Anti-Abuse Monitor <span className='text-[10px] text-indigo-300 font-normal'>(Recommended)</span>
                                                                    <span className='block text-[11px] text-gray-400 font-normal mt-0.5'>
                                                                        Detects crypto miners, stratum pools, and sustained CPU abuse inside Incus containers.
                                                                    </span>
                                                                </span>
                                                            </label>

                                                            {incusInstallVmguard && (
                                                                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 pl-6'>
                                                                    <div className='space-y-1.5'>
                                                                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                                                            Enforcement Mode
                                                                        </label>
                                                                        <select
                                                                            value={incusVmguardMode}
                                                                            onChange={e => setIncusVmguardMode(e.target.value as 'ALERT_ONLY' | 'TERMINATE_CONFIRMED')}
                                                                            className='w-full px-3.5 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white text-xs focus:outline-none focus:border-indigo-500 transition'
                                                                        >
                                                                            <option value='ALERT_ONLY'>Alert Only (Safe Default)</option>
                                                                            <option value='TERMINATE_CONFIRMED'>Auto-Terminate Confirmed Abuse</option>
                                                                        </select>
                                                                    </div>
                                                                    <div className='space-y-1.5'>
                                                                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                                                            Discord Alert Webhook (Optional)
                                                                        </label>
                                                                        <input
                                                                            type='url'
                                                                            value={incusVmguardWebhookUrl}
                                                                            onChange={e => setIncusVmguardWebhookUrl(e.target.value)}
                                                                            placeholder='https://discord.com/api/webhooks/...'
                                                                            className='w-full px-3.5 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-indigo-500 transition'
                                                                        />
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Optional Advanced Settings */}
                                                        <div className='pt-2 border-t border-neutral-800 space-y-3'>
                                                            <div className='flex items-center justify-between text-xs'>
                                                                <span className='text-gray-400'>
                                                                    Defaults: Free uptime <span className='font-mono text-white'>{incusFreeUptimeSeconds}s</span> · Prefix <span className='font-mono text-white'>{incusPrefixEnabled ? incusCommandPrefix : 'off'}</span>
                                                                </span>
                                                                <button
                                                                    type='button'
                                                                    onClick={() => setIncusShowAdvanced(v => !v)}
                                                                    className='px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[11px] font-semibold text-indigo-300 hover:text-white transition cursor-pointer'
                                                                >
                                                                    {incusShowAdvanced ? 'Hide' : 'Advanced'}
                                                                </button>
                                                            </div>

                                                            {incusShowAdvanced && (
                                                                <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                                                                    <div className='space-y-1.5'>
                                                                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>Log Channel ID</label>
                                                                        <input
                                                                            type='text'
                                                                            value={incusLogChannelId}
                                                                            onChange={e => setIncusLogChannelId(e.target.value.replace(/[^\d]/g, ''))}
                                                                            placeholder='Optional'
                                                                            className='w-full px-3.5 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-indigo-500 transition'
                                                                        />
                                                                    </div>
                                                                    <div className='space-y-1.5'>
                                                                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>Free Uptime (sec)</label>
                                                                        <input
                                                                            type='number'
                                                                            min={0}
                                                                            max={604800}
                                                                            value={incusFreeUptimeSeconds}
                                                                            onChange={e => setIncusFreeUptimeSeconds(e.target.value)}
                                                                            className='w-full px-3.5 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs focus:outline-none focus:border-indigo-500 transition'
                                                                        />
                                                                    </div>
                                                                    <div className='space-y-1.5'>
                                                                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>Command Prefix</label>
                                                                        <div className='flex items-center gap-2'>
                                                                            <input
                                                                                type='checkbox'
                                                                                checked={incusPrefixEnabled}
                                                                                onChange={e => setIncusPrefixEnabled(e.target.checked)}
                                                                                className='rounded border-neutral-700 text-indigo-600 bg-black'
                                                                            />
                                                                            <input
                                                                                type='text'
                                                                                maxLength={3}
                                                                                disabled={!incusPrefixEnabled}
                                                                                value={incusCommandPrefix}
                                                                                onChange={e => setIncusCommandPrefix(e.target.value)}
                                                                                className='w-full px-3 py-2 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs disabled:opacity-40 focus:outline-none focus:border-indigo-500 transition'
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className={cn(
                                                            'flex items-center gap-2 text-xs font-medium rounded-xl px-3.5 py-2.5 border transition-colors',
                                                            incusBotFormComplete
                                                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-semibold'
                                                                : 'bg-black/40 border-neutral-800 text-gray-400'
                                                        )}>
                                                            {incusBotFormComplete
                                                                ? <><CheckCircleIcon className='w-4 h-4 shrink-0 text-emerald-400' /> Ready to deploy Incus Discord Bot{incusInstallVmguard ? ' + VMGuard' : ''}</>
                                                                : <><ShieldCheckIcon className='w-4 h-4 shrink-0 text-indigo-400/80' /> {!incusUnlocked ? 'Complete the 3 sponsored links above to unlock installation' : 'Enter your Discord Bot Token, Guild ID, Main Admin ID, and Admin Role ID above'}</>}
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        <div className='flex justify-between items-center pt-3 border-t border-neutral-800'>
                                            <button
                                                type='button'
                                                onClick={() => goToStep(2)}
                                                className='py-2.5 px-5 rounded-xl bg-neutral-900 border border-neutral-800 text-gray-300 hover:text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition'
                                            >
                                                <ArrowLeftIcon className='w-4 h-4' /> Back
                                            </button>
                                            <button
                                                type='button'
                                                onClick={() => goToStep(4)}
                                                disabled={!(pterodactylFormComplete && incusBotFormComplete)}
                                                title={!(pterodactylFormComplete && incusBotFormComplete) ? 'Complete or deselect the selected app to proceed' : undefined}
                                                className='py-2.5 px-6 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 shadow-lg shadow-blue-800/50 border border-blue-400 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed'
                                            >
                                                Next: Credentials <ArrowRightIcon className='w-4 h-4' />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* ── STEP 4: Credentials ── */}
                                {step === 4 && (
                                    <div className='space-y-5 max-w-2xl mx-auto'>
                                        <h3 className='text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2'>
                                            <PasswordIcon className='w-4 h-4 text-amber-400' />
                                            Instance Credentials & Identification
                                        </h3>

                                        <Card className='p-5 bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border-neutral-800 space-y-4 text-white'>
                                            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                                                <div>
                                                    <div className='flex items-center justify-between mb-1.5'>
                                                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>Server Label</label>
                                                        <button
                                                            type='button'
                                                            onClick={() => setRandomVpsName(generateRandomVpsName())}
                                                            title='Generate new random name'
                                                            className='px-2 py-0.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-gray-300 hover:text-white text-[10px] font-bold flex items-center gap-1 transition border border-neutral-700 cursor-pointer active:scale-95'
                                                        >
                                                            <ArrowPathIcon className='w-3 h-3 text-blue-400' /> Gen
                                                        </button>
                                                    </div>
                                                    <input
                                                        type='text'
                                                        value={serverName}
                                                        onChange={e => setServerName(e.target.value)}
                                                        className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-semibold text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                                        placeholder={randomVpsName}
                                                    />
                                                    <p className='text-[10px] text-gray-500 mt-1'>
                                                        Leave empty to use <span className='font-mono text-gray-400'>{randomVpsName}</span>
                                                    </p>
                                                </div>
                                                <div>
                                                    <div className='flex items-center justify-between mb-1.5'>
                                                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>Hostname FQDN</label>
                                                    </div>
                                                    <div className='flex items-center w-full'>
                                                        <input
                                                            type='text'
                                                            value={hostnamePrefix}
                                                            onChange={e => setHostnamePrefix(e.target.value)}
                                                            className='w-full px-3.5 py-2.5 rounded-l-xl border border-r-0 border-neutral-700 bg-black/60 text-white font-mono text-[11px] placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                                            placeholder={hostnamePlaceholder}
                                                        />
                                                        <div className='px-3.5 py-2.5 rounded-r-xl border border-neutral-700 bg-neutral-800/90 text-blue-400 font-mono text-[11px] font-bold shrink-0 select-none flex items-center shadow-inner tracking-tight'>
                                                            .vertex-vms.host
                                                        </div>
                                                    </div>
                                                    <p className='text-[10px] text-gray-500 mt-1 truncate'>
                                                        Resolves to: <span className='font-mono text-blue-400/90'>{computedFullHostname}</span>
                                                    </p>
                                                </div>
                                            </div>

                                            <div className='space-y-2 pt-2 border-t border-neutral-800'>
                                                <div className='flex items-center justify-between'>
                                                    <label className='text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5'>
                                                        Root Password
                                                    </label>
                                                    <span className='text-[9px] text-emerald-400 flex items-center gap-1 font-semibold'>
                                                        <ShieldCheckIcon className='w-3 h-3' /> Encrypted
                                                    </span>
                                                </div>
                                                <div className='relative'>
                                                    <input
                                                        type={showPassword ? 'text' : 'password'}
                                                        value={rootPassword}
                                                        onChange={e => setRootPassword(e.target.value)}
                                                        className='w-full pl-4 pr-24 py-2.5 rounded-xl border border-neutral-700 bg-black/80 text-white font-mono text-sm focus:outline-none focus:border-blue-500 transition'
                                                    />
                                                    <div className='absolute right-2 top-2 flex items-center gap-1.5'>
                                                        <button
                                                            type='button'
                                                            onClick={() => setShowPassword(!showPassword)}
                                                            className='p-1.5 rounded-lg text-gray-400 hover:text-white bg-neutral-800 hover:bg-neutral-700 transition cursor-pointer'
                                                        >
                                                            {showPassword ? <EyeSlashIcon className='w-3.5 h-3.5' /> : <EyeIcon className='w-3.5 h-3.5' />}
                                                        </button>
                                                        <button
                                                            type='button'
                                                            onClick={() => setRootPassword(generateSecurePassword())}
                                                            className='px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-gray-200 text-[10px] font-bold flex items-center gap-1 transition border border-neutral-700 cursor-pointer'
                                                        >
                                                            <ArrowPathIcon className='w-3 h-3' /> Gen
                                                        </button>
                                                    </div>
                                                </div>
                                                <label className='inline-flex items-center gap-2 text-xs text-gray-400 font-medium cursor-pointer pt-2'>
                                                    <input
                                                        type='checkbox'
                                                        checked={startOnCompletion}
                                                        onChange={e => setStartOnCompletion(e.target.checked)}
                                                        className='rounded border-neutral-700 text-blue-600 focus:ring-blue-500 bg-black'
                                                    />
                                                    Auto-boot server instance immediately after setup
                                                </label>
                                            </div>
                                        </Card>

                                        <div className='flex justify-between items-center pt-3 border-t border-neutral-800'>
                                            <button
                                                type='button'
                                                onClick={() => goToStep(appInstallEnabled ? 3 : 2)}
                                                className='py-2.5 px-5 rounded-xl bg-neutral-900 border border-neutral-800 text-gray-300 hover:text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition'
                                            >
                                                <ArrowLeftIcon className='w-4 h-4' /> Back
                                            </button>
                                            <button
                                                type='button'
                                                onClick={() => goToStep(5)}
                                                className='py-2.5 px-6 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 shadow-lg shadow-blue-800 border border-blue-500 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95'
                                            >
                                                Review & Confirm <ArrowRightIcon className='w-4 h-4' />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* ── STEP 5: Review & Deploy ── */}
                                {step === 5 && (
                                    <div className='space-y-5 max-w-2xl mx-auto'>
                                        <h3 className='text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2'>
                                            <SparklesIcon className='w-4 h-4 text-blue-400' />
                                            Final Confirmation & Provisioning
                                        </h3>

                                        <Card className='p-6 bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border-neutral-800 shadow-[0px_-13px_300px_0px_#0900ff] text-white relative overflow-hidden'>
                                            <div className='flex items-center gap-4 pb-4 border-b border-neutral-700 mb-4'>
                                                {effectiveSelectedTemplate && (
                                                    <img src={effectiveSelectedTemplate.icon_svg} alt={effectiveSelectedTemplate.name} className='w-10 h-10 object-contain shrink-0' />
                                                )}
                                                <div>
                                                    <h3 className='text-xl font-bold text-white'>{computedServerName}</h3>
                                                    <p className='text-xs text-gray-400 font-mono mt-0.5'>{computedFullHostname}</p>
                                                </div>
                                                <div className='ml-auto flex flex-col items-end gap-1'>
                                                    <span className='px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30'>
                                                        {effectiveSelectedTemplate?.name}
                                                    </span>
                                                    {installPterodactyl && appInstallEnabled && (
                                                        <span className='px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1'>
                                                            <ServerStackIcon className='w-3 h-3' /> Pterodactyl
                                                        </span>
                                                    )}
                                                    {installIncusBot && appInstallEnabled && (
                                                        <span className='px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center gap-1'>
                                                            <CommandLineIcon className='w-3 h-3' /> Incus Bot{incusInstallVmguard ? ' + VMGuard' : ''}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-4'>
                                                {[
                                                    { label: 'Plan', val: selectedPlan?.name ?? 'Standard Plan' },
                                                    { label: 'vCPU', val: `${selectedPlan?.cpu ?? 1} Cores` },
                                                    { label: 'RAM', val: (selectedPlan?.ram ?? 0) >= 1024 ? `${((selectedPlan?.ram ?? 0) / 1024).toFixed(0)} GB` : `${selectedPlan?.ram ?? 0} MB` },
                                                    { label: 'Node', val: selectedNode?.name ?? '—' },
                                                ].map(item => (
                                                    <div key={item.label} className='bg-black/50 border border-neutral-800 rounded-xl p-3'>
                                                        <span className='text-gray-400 text-[10px] font-bold uppercase block'>{item.label}</span>
                                                        <span className='font-bold text-white block mt-0.5 truncate'>{item.val}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            {installPterodactyl && appInstallEnabled && (
                                                <div className='flex items-center justify-between bg-black/50 border border-blue-500/30 rounded-xl px-3.5 py-2.5 mb-3'>
                                                    <span className='text-xs flex items-center gap-2 font-semibold text-blue-300'>
                                                        <ServerStackIcon className='w-4 h-4 text-blue-400 shrink-0' />
                                                        Pterodactyl Panel + Wings
                                                    </span>
                                                    <span className='text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-md'>Included</span>
                                                </div>
                                            )}
                                            {installIncusBot && appInstallEnabled && (
                                                <div className='flex items-center justify-between bg-black/50 border border-indigo-500/30 rounded-xl px-3.5 py-2.5 mb-3'>
                                                    <span className='text-xs flex items-center gap-2 font-semibold text-indigo-300'>
                                                        <CommandLineIcon className='w-4 h-4 text-indigo-400 shrink-0' />
                                                        Incus Discord VPS Bot{incusInstallVmguard ? ` + VMGuard (${incusVmguardMode === 'TERMINATE_CONFIRMED' ? 'Auto-Terminate' : 'Alert-Only'})` : ''}
                                                    </span>
                                                    <span className='text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-md'>Unlocked</span>
                                                </div>
                                            )}

                                            <div className='flex items-center justify-between bg-black/50 border border-neutral-800 rounded-xl p-3 text-xs'>
                                                <span className='text-gray-400 font-medium'>Calculated Cost</span>
                                                {isFreePass ? (
                                                    <span className='font-bold text-emerald-400 flex items-center gap-1.5 text-sm'>
                                                        <span className='line-through text-xs text-gray-500 font-normal'>{rawPrice}</span>
                                                        0 BOLTs · FREE NANO PASS
                                                    </span>
                                                ) : (
                                                    <span className='font-bold text-amber-400 flex items-center gap-1 text-sm'>
                                                        <BoltSvgIcon className='w-4 h-4 text-amber-400 shrink-0' />
                                                        <NumberFlow value={finalPrice} /> BOLTs/{isYearly ? 'year' : 'month'}
                                                    </span>
                                                )}
                                            </div>
                                        </Card>

                                        {/* Deployment Action Bar */}
                                        <div className='flex items-center justify-between p-4 rounded-xl bg-neutral-900 border border-neutral-800'>
                                            <div>
                                                <span className='text-[10px] text-gray-400 font-bold uppercase block'>Available Credits</span>
                                                <span className='text-sm font-bold text-white flex items-center gap-1 mt-0.5'>
                                                    <BoltSvgIcon className='w-4 h-4 text-amber-400 shrink-0' />
                                                    {userCredits.toFixed(2)} BOLTs
                                                </span>
                                            </div>

                                            <div className='flex items-center gap-3'>
                                                <button
                                                    type='button'
                                                    onClick={() => goToStep(4)}
                                                    className='py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-gray-300 font-bold text-xs cursor-pointer transition'
                                                >
                                                    Back
                                                </button>
                                                <button
                                                    type='button'
                                                    onClick={handleDeploy}
                                                    disabled={(!isFreePass && userCredits < finalPrice) || submitting}
                                                    className='py-3 px-7 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 shadow-lg shadow-blue-800 border border-blue-500 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95 disabled:opacity-40'
                                                >
                                                    <RocketLaunchIcon className='w-4 h-4' />
                                                    {submitting
                                                        ? 'Deploying Instance…'
                                                        : isFreePass
                                                            ? 'Redeem Pass & Launch VPS'
                                                            : 'Launch Instance'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                            </motion.div>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default VpsDeployModal
