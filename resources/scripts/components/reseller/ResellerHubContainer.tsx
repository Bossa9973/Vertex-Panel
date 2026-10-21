import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
    Wallet,
    Link as LinkIcon,
    DollarSign,
    Copy,
    Check,
    Plus,
    ArrowUpRight,
    Lock,
    ShieldCheck,
    Settings,
    Layers,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    ExternalLink,
    Percent,
    Code2,
    Globe,
    Palette,
    RefreshCw,
    Eye,
    Sparkles,
    Monitor,
    Trash2,
    Key,
    UserCheck,
    Loader2,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import useNotify from '@/util/useNotify'
import {
    getResellerOverview,
    getResellerPlans,
    saveResellerPlanMarkup,
    getResellerPaymentLinks,
    createResellerPaymentLink,
    submitResellerWithdrawal,
    getResellerWithdrawals,
    getResellerStorefront,
    saveResellerStorefront,
    rotateResellerStorefrontToken,
    getMiniPanelTokens,
    generateMiniPanelToken,
    revokeMiniPanelToken,
    getResellerNodes,
    ResellerNode,
    CoinBalance,
    ResellerPlanConfig,
    PaymentLink,
    ResellerWithdrawal,
    ResellerStorefrontConfig,
    StorefrontDataResponse,
    CustomerPanelToken,
} from '@/api/reseller'

export default function ResellerHubContainer() {
    const notify = useNotify()
    const [loading, setLoading] = useState(true)
    const [isReseller, setIsReseller] = useState(false)
    const [balances, setBalances] = useState<CoinBalance[]>([])
    const [stats, setStats] = useState({ total_links: 0, paid_links: 0, total_withdrawals: 0, min_withdrawal_usd: 10 })

    const [activeTab, setActiveTab] = useState<'links' | 'plans' | 'storefront' | 'withdrawals' | 'panels'>('links')

    // Storefront state
    const [storefrontData, setStorefrontData] = useState<StorefrontDataResponse | null>(null)
    const [storefrontLoading, setStorefrontLoading] = useState(false)
    const [storefrontSaving, setStorefrontSaving] = useState(false)
    const [storefrontForm, setStorefrontForm] = useState<Partial<ResellerStorefrontConfig>>({})
    const [copiedCodeType, setCopiedCodeType] = useState<'script' | 'iframe' | 'url' | null>(null)
    const [saveSuccessMsg, setSaveSuccessMsg] = useState(false)

    // Links state
    const [links, setLinks] = useState<PaymentLink[]>([])
    const [plans, setPlans] = useState<ResellerPlanConfig[]>([])
    const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null)
    const [nodes, setNodes] = useState<ResellerNode[]>([])
    const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null)
    const [serverName, setServerName] = useState('')
    const [selectedCoin, setSelectedCoin] = useState('USDT')
    const [copiedUuid, setCopiedUuid] = useState<string | null>(null)
    const [linkCreating, setLinkCreating] = useState(false)
    const [createdUrl, setCreatedUrl] = useState<string | null>(null)

    // Plans markup state
    const [savingPlanId, setSavingPlanId] = useState<number | null>(null)
    const [planMarkups, setPlanMarkups] = useState<{ [key: number]: { model_type: 'own_inventory' | 'zero_cost'; markup_percent: number; custom_price: number } }>({})

    // Withdrawals state
    const [withdrawals, setWithdrawals] = useState<ResellerWithdrawal[]>([])
    const [withdrawCoin, setWithdrawCoin] = useState('USDT')
    const [withdrawAmount, setWithdrawAmount] = useState('')
    const [withdrawAddress, setWithdrawAddress] = useState('')
    const [withdrawLoading, setWithdrawLoading] = useState(false)
    const [withdrawMessage, setWithdrawMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

    // Customer Panels (Mini Panel Tokens) state
    const [panelTokens, setPanelTokens] = useState<CustomerPanelToken[]>([])
    const [panelTokensLoading, setPanelTokensLoading] = useState(false)
    const [genServerId, setGenServerId] = useState('')
    const [genLabel, setGenLabel] = useState('')
    const [genExpireDays, setGenExpireDays] = useState('90')
    const [genLoading, setGenLoading] = useState(false)
    const [genResult, setGenResult] = useState<{ token: string; expires_at: string } | null>(null)
    const [revokeLoading, setRevokeLoading] = useState<string | null>(null)
    const [copiedPanelToken, setCopiedPanelToken] = useState<string | null>(null)
    const [panelBaseUrl, setPanelBaseUrl] = useState('')

    useEffect(() => {
        loadOverviewData()
    }, [])

    const loadOverviewData = async () => {
        setLoading(true)
        try {
            const overview = await getResellerOverview()
            setIsReseller(overview.is_reseller)
            setBalances(overview.balances)
            setStats(overview.stats)

            const plansData = await getResellerPlans()
            setPlans(plansData.plans)
            if (plansData.plans.length > 0) {
                setSelectedPlanId(plansData.plans[0].vps_plan_id)
            }

            try {
                const nodesData = await getResellerNodes()
                setNodes(nodesData.nodes)
                if (nodesData.nodes.length > 0) {
                    setSelectedNodeId(nodesData.nodes[0].id)
                }
            } catch {
                // Keep default
            }

            const initialMarkups: any = {}
            plansData.plans.forEach(p => {
                initialMarkups[p.vps_plan_id] = {
                    model_type: p.model_type,
                    markup_percent: p.markup_percent,
                    custom_price: p.custom_price,
                }
            })
            setPlanMarkups(initialMarkups)

            const linksData = await getResellerPaymentLinks()
            setLinks(linksData.links.data)

            const withdrawData = await getResellerWithdrawals()
            setWithdrawals(withdrawData.withdrawals.data)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handleCreateLink = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedPlanId || !serverName) return

        setLinkCreating(true)
        setCreatedUrl(null)
        try {
            const res = await createResellerPaymentLink({
                vps_plan_id: selectedPlanId,
                node_id: selectedNodeId || 1,
                template_uuid: '19fb49d7-2d07-414c-adce-ddb4827742cd',
                server_name: serverName,
                coin: selectedCoin,
            })
            const publicUrl = `${window.location.origin}/pay/${res.payment_link.uuid}`
            setCreatedUrl(res.checkout_url || publicUrl)
            setServerName('')
            // refresh links
            const linksData = await getResellerPaymentLinks()
            setLinks(linksData.links.data)
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to create payment link', color: 'red' })
        } finally {
            setLinkCreating(false)
        }
    }

    const handleSaveMarkup = async (planId: number) => {
        const markup = planMarkups[planId]
        if (!markup) return

        setSavingPlanId(planId)
        try {
            await saveResellerPlanMarkup({
                vps_plan_id: planId,
                model_type: markup.model_type,
                markup_percent: Number(markup.markup_percent),
                custom_price: Number(markup.custom_price),
            })
            notify({ title: 'Success', message: 'Markup saved successfully!', color: 'green' })
            loadOverviewData()
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to save markup', color: 'red' })
        } finally {
            setSavingPlanId(null)
        }
    }

    const handleWithdraw = async (e: React.FormEvent) => {
        e.preventDefault()
        setWithdrawMessage(null)
        setWithdrawLoading(true)
        try {
            const res = await submitResellerWithdrawal({
                coin: withdrawCoin,
                amount: Number(withdrawAmount),
                wallet_address: withdrawAddress,
            })
            setWithdrawMessage({ type: 'success', text: res.message })
            setWithdrawAmount('')
            setWithdrawAddress('')
            loadOverviewData()
        } catch (err: any) {
            setWithdrawMessage({ type: 'error', text: err?.response?.data?.message || 'Withdrawal failed' })
        } finally {
            setWithdrawLoading(false)
        }
    }

    const copyToClipboard = (url: string, uuid: string) => {
        navigator.clipboard.writeText(url)
        setCopiedUuid(uuid)
        setTimeout(() => setCopiedUuid(null), 2000)
    }

    const loadStorefrontData = async () => {
        setStorefrontLoading(true)
        try {
            const res = await getResellerStorefront()
            setStorefrontData(res)
            setStorefrontForm({
                name: res.storefront.name,
                tagline: res.storefront.tagline,
                slug: res.storefront.slug,
                primary_color: res.storefront.primary_color,
                accent_color: res.storefront.accent_color,
                theme_mode: res.storefront.theme_mode,
                custom_css: res.storefront.custom_css || '',
                enabled_plans: res.storefront.enabled_plans || [],
                enabled_coins: res.storefront.enabled_coins || ['USDT', 'SOL', 'BTC', 'LTC', 'ETH'],
                support_link: res.storefront.support_link || '',
                is_active: res.storefront.is_active,
            })
        } catch (err) {
            console.error(err)
        } finally {
            setStorefrontLoading(false)
        }
    }

    const handleSaveStorefront = async (e: React.FormEvent) => {
        e.preventDefault()
        setStorefrontSaving(true)
        setSaveSuccessMsg(false)
        try {
            await saveResellerStorefront(storefrontForm)
            setSaveSuccessMsg(true)
            await loadStorefrontData()
            setTimeout(() => setSaveSuccessMsg(false), 3000)
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to save storefront configuration', color: 'red' })
        } finally {
            setStorefrontSaving(false)
        }
    }

    const handleRotateToken = async () => {
        if (!confirm('Are you sure you want to generate a new embed token? Existing embed script tags on your website will need to be updated.')) return
        try {
            await rotateResellerStorefrontToken()
            await loadStorefrontData()
            notify({ title: 'Success', message: 'New embed token generated successfully!', color: 'green' })
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to rotate embed token', color: 'red' })
        }
    }

    const handleCopySnippet = (text: string, type: 'script' | 'iframe' | 'url') => {
        navigator.clipboard.writeText(text)
        setCopiedCodeType(type)
        setTimeout(() => setCopiedCodeType(null), 2500)
    }

    // ── Customer Panels (Mini Panel Token) handlers ────────────────────────────
    const loadPanelTokens = async () => {
        setPanelTokensLoading(true)
        try {
            const res = await getMiniPanelTokens()
            setPanelTokens(res.tokens)
        } catch (err) {
            console.error(err)
        } finally {
            setPanelTokensLoading(false)
        }
    }

    const handleGenerateToken = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!genServerId) return
        setGenLoading(true)
        setGenResult(null)
        try {
            const res = await generateMiniPanelToken({
                server_id: Number(genServerId),
                customer_label: genLabel || undefined,
                expires_days: Number(genExpireDays) || 90,
            })
            setGenResult(res)
            await loadPanelTokens()
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to generate token', color: 'red' })
        } finally {
            setGenLoading(false)
        }
    }

    const handleRevokeToken = async (token: string) => {
        if (!confirm('Revoke this customer access token? The customer will immediately lose access to their panel.')) return
        setRevokeLoading(token)
        try {
            await revokeMiniPanelToken(token)
            await loadPanelTokens()
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to revoke token', color: 'red' })
        } finally {
            setRevokeLoading(null)
        }
    }

    const handleCopyPanelLink = (token: string) => {
        const url = panelBaseUrl
            ? `${panelBaseUrl.replace(/\/$/, '')}/?token=${token}`
            : `/?token=${token}`
        navigator.clipboard.writeText(url)
        setCopiedPanelToken(token)
        setTimeout(() => setCopiedPanelToken(null), 2000)
    }


    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-cyan-500"></div>
            </div>
        )
    }

    if (!isReseller) {
        return (
            <div className="p-8 text-center max-w-xl mx-auto my-12 bg-slate-900/80 border border-slate-800 rounded-2xl backdrop-blur-xl">
                <Lock className="w-12 h-12 text-amber-400 mx-auto mb-4 animate-pulse" />
                <h2 className="text-2xl font-bold text-white mb-2">Reseller Access Required</h2>
                <p className="text-slate-400 text-sm mb-6">
                    Reseller Panel privileges have not been enabled for your account yet. Access is strictly granted by platform administrators.
                </p>
                <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-400 py-1.5 px-4 text-xs">
                    Contact Admin for Authorization
                </Badge>
            </div>
        )
    }

    return (
        <div className="space-y-8 p-4 md:p-6 max-w-7xl mx-auto">
            {/* Top Banner Header */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/40 border border-cyan-500/20 p-6 md:p-8 backdrop-blur-2xl shadow-2xl">
                <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30 px-3 py-1 font-mono text-xs uppercase tracking-wider">
                                Verified Reseller Partner
                            </Badge>
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Platform Protected
                            </span>
                        </div>
                        <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                            Reseller Hub & Wallet
                        </h1>
                        <p className="text-slate-400 text-sm mt-1 max-w-xl">
                            Manage custom plan markups (up to 30% on 0-cost), generate server payment links, and withdraw earnings in zero-swap crypto assets.
                        </p>
                    </div>

                    {/* Header Quick Stats */}
                    <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
                        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center min-w-[120px]">
                            <span className="text-xs text-slate-400 block">Total Links</span>
                            <span className="text-xl font-bold text-white">{stats.total_links}</span>
                        </div>
                        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center min-w-[120px]">
                            <span className="text-xs text-slate-400 block">Paid Orders</span>
                            <span className="text-xl font-bold text-emerald-400">{stats.paid_links}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Zero-Swap Crypto Balances Ledger */}
            <div>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-cyan-400" /> Zero-Swap Crypto Coin Balances
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {balances.map(b => (
                        <motion.div key={b.coin} whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
                            <Card className="bg-slate-900/70 border-slate-800 hover:border-cyan-500/40 p-4 rounded-2xl backdrop-blur-xl relative overflow-hidden">
                                <div className="flex items-center justify-between mb-2">
                                    <Badge variant="outline" className="font-bold border-cyan-500/30 text-cyan-400 bg-cyan-500/10">
                                        {b.coin}
                                    </Badge>
                                    <span className="text-[10px] text-slate-500 font-mono">LEDGER POOL</span>
                                </div>
                                <div className="mt-2">
                                    <span className="text-2xl font-extrabold text-white tracking-tight">
                                        {b.available_balance.toFixed(4)}
                                    </span>
                                    <span className="text-xs font-mono text-slate-400 ml-1.5">{b.coin}</span>
                                </div>
                                {b.locked_balance > 0 && (
                                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                                        <span className="flex items-center gap-1 text-amber-400">
                                            <Lock className="w-3 h-3" /> Locked:
                                        </span>
                                        <span className="font-mono text-amber-300">{b.locked_balance.toFixed(4)}</span>
                                    </div>
                                )}
                            </Card>
                        </motion.div>
                    ))}
                </div>
            </div>

            {/* Tabs Navigation */}
            <div className="flex border-b border-slate-800 space-x-6 text-sm font-semibold">
                <button
                    onClick={() => setActiveTab('links')}
                    className={cn(
                        'pb-3 border-b-2 transition-all flex items-center gap-2',
                        activeTab === 'links'
                            ? 'border-cyan-500 text-cyan-400'
                            : 'border-transparent text-slate-400 hover:text-white'
                    )}
                >
                    <LinkIcon className="w-4 h-4" /> Server Payment Links
                </button>
                <button
                    onClick={() => setActiveTab('plans')}
                    className={cn(
                        'pb-3 border-b-2 transition-all flex items-center gap-2',
                        activeTab === 'plans'
                            ? 'border-cyan-500 text-cyan-400'
                            : 'border-transparent text-slate-400 hover:text-white'
                    )}
                >
                    <Percent className="w-4 h-4" /> Plans & Markup Manager
                </button>
                <button
                    onClick={() => {
                        setActiveTab('storefront')
                        loadStorefrontData()
                    }}
                    className={cn(
                        'pb-3 border-b-2 transition-all flex items-center gap-2',
                        activeTab === 'storefront'
                            ? 'border-cyan-500 text-cyan-400'
                            : 'border-transparent text-slate-400 hover:text-white'
                    )}
                >
                    <Code2 className="w-4 h-4" /> Storefront &amp; Embed Generator
                </button>
                <button
                    onClick={() => {
                        setActiveTab('panels')
                        if (panelTokens.length === 0) loadPanelTokens()
                    }}
                    className={cn(
                        'pb-3 border-b-2 transition-all flex items-center gap-2',
                        activeTab === 'panels'
                            ? 'border-cyan-500 text-cyan-400'
                            : 'border-transparent text-slate-400 hover:text-white'
                    )}
                >
                    <Monitor className="w-4 h-4" /> Customer Panels
                </button>
                <button
                    onClick={() => setActiveTab('withdrawals')}
                    className={cn(
                        'pb-3 border-b-2 transition-all flex items-center gap-2',
                        activeTab === 'withdrawals'
                            ? 'border-cyan-500 text-cyan-400'
                            : 'border-transparent text-slate-400 hover:text-white'
                    )}
                >
                    <DollarSign className="w-4 h-4" /> Crypto Withdrawals ($10 Min)
                </button>
            </div>

            {/* TAB 1: Payment Links */}
            {activeTab === 'links' && (
                <div className="space-y-6">
                    {/* Create Link Card */}
                    <Card className="bg-slate-900/60 border-slate-800 p-6 rounded-2xl">
                        <h4 className="text-md font-bold text-white mb-4 flex items-center gap-2">
                            <Plus className="w-4 h-4 text-cyan-400" /> Generate Server Payment Link for Client
                        </h4>
                        <form onSubmit={handleCreateLink} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Target VPS Plan</label>
                                <select
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                                    value={selectedPlanId || ''}
                                    onChange={e => setSelectedPlanId(Number(e.target.value))}
                                >
                                    {plans.map(p => (
                                        <option key={p.vps_plan_id} value={p.vps_plan_id}>
                                            {p.name} — ${p.custom_price}/mo ({p.model_type === 'zero_cost' ? `${p.markup_percent}% Markup` : 'Own Inv'})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Datacenter Node</label>
                                <select
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                                    value={selectedNodeId || ''}
                                    onChange={e => setSelectedNodeId(Number(e.target.value))}
                                >
                                    {nodes.map(n => (
                                        <option key={n.id} value={n.id}>
                                            {n.name} ({n.location})
                                        </option>
                                    ))}
                                    {nodes.length === 0 && <option value="1">Primary High-Performance Node</option>}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Server Name</label>
                                <input
                                    placeholder="e.g. Client-VPS-Node01"
                                    value={serverName}
                                    onChange={e => setServerName(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Payment Crypto Coin</label>
                                <select
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                                    value={selectedCoin}
                                    onChange={e => setSelectedCoin(e.target.value)}
                                >
                                    <option value="USDT">USDT (TRC-20 / ERC-20)</option>
                                    <option value="SOL">SOL (Solana)</option>
                                    <option value="BTC">BTC (Bitcoin)</option>
                                    <option value="LTC">LTC (Litecoin)</option>
                                    <option value="ETH">ETH (Ethereum)</option>
                                </select>
                            </div>
                            <div className="flex items-end">
                                <button
                                    type="submit"
                                    disabled={linkCreating || !serverName}
                                    className="w-full bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold py-2 rounded-lg text-sm transition shadow-lg shadow-cyan-500/20"
                                >
                                    {linkCreating ? 'Generating...' : 'Generate Link'}
                                </button>
                            </div>
                        </form>

                        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-3">
                            <span className="flex items-center gap-1.5">
                                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                                Gateway: <strong className="text-slate-300">NOWPayments Crypto Engine</strong> (Direct in-page QR + Hosted Invoice)
                            </span>
                            <span className="font-mono text-cyan-400">Zero foreign exchange slippage</span>
                        </div>

                        {createdUrl && (
                            <div className="mt-4 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between">
                                <div className="truncate mr-4">
                                    <span className="text-xs text-emerald-400 font-bold block mb-1">Payment Link Ready for Client:</span>
                                    <span className="text-sm font-mono text-white truncate">{createdUrl}</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        onClick={() => copyToClipboard(createdUrl, 'new')}
                                        className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg flex items-center transition"
                                    >
                                        {copiedUuid === 'new' ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                                        Copy Link
                                    </button>
                                    <a
                                        href={createdUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="bg-slate-800 hover:bg-slate-700 text-white text-xs px-3 py-1.5 rounded-lg flex items-center transition border border-slate-700"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5 mr-1" />
                                        Open
                                    </a>
                                </div>
                            </div>
                        )}
                    </Card>

                    {/* Payment Links Table */}
                    <Card className="bg-slate-900/60 border-slate-800 rounded-2xl overflow-hidden">
                        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                            <h4 className="font-bold text-white text-sm">Active & Historic Payment Links</h4>
                            <span className="text-xs text-slate-400 font-mono">NOWPayments Powered</span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase bg-slate-950/40">
                                        <th className="p-3">Server Name</th>
                                        <th className="p-3">Model</th>
                                        <th className="p-3">Retail Price</th>
                                        <th className="p-3">Reseller Profit</th>
                                        <th className="p-3">Coin</th>
                                        <th className="p-3">Status</th>
                                        <th className="p-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {links.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="p-6 text-center text-slate-500">
                                                No payment links created yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        links.map(link => {
                                            const url = `${window.location.origin}/pay/${link.uuid}`
                                            return (
                                                <tr key={link.id} className="border-b border-slate-800/60 hover:bg-slate-800/20">
                                                    <td className="p-3 font-semibold text-white">{link.server_name}</td>
                                                    <td className="p-3">
                                                        <Badge variant="outline" className="text-[10px] uppercase border-slate-700">
                                                            {link.model_type}
                                                        </Badge>
                                                    </td>
                                                    <td className="p-3 font-mono text-slate-200">${link.selling_price}</td>
                                                    <td className="p-3 font-mono text-emerald-400">+${link.markup_amount}</td>
                                                    <td className="p-3 font-mono text-cyan-400">{link.coin}</td>
                                                    <td className="p-3">
                                                        {link.status === 'paid' ? (
                                                            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                                                                PAID & PROVISIONED
                                                            </Badge>
                                                        ) : (
                                                            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px]">
                                                                PENDING PAYMENT
                                                            </Badge>
                                                        )}
                                                    </td>
                                                    <td className="p-3 text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button
                                                                onClick={() => copyToClipboard(url, link.uuid)}
                                                                title="Copy Public Checkout Link"
                                                                className="text-xs bg-slate-950 border border-slate-800 text-slate-300 hover:text-white px-2.5 py-1 rounded-md flex items-center transition"
                                                            >
                                                                {copiedUuid === link.uuid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                                                                {copiedUuid === link.uuid ? 'Copied' : 'Copy'}
                                                            </button>
                                                            <a
                                                                href={url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                title="Open Checkout Page"
                                                                className="text-xs bg-slate-950 border border-slate-800 text-slate-400 hover:text-white p-1 rounded-md transition"
                                                            >
                                                                <ExternalLink className="w-3.5 h-3.5" />
                                                            </a>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>
            )}

            {/* TAB 2: Plans & Markup Manager */}
            {activeTab === 'plans' && (
                <div className="space-y-6">
                    <div className="p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl flex items-start gap-3">
                        <Percent className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                        <div className="text-xs text-slate-300">
                            <span className="font-bold text-white block mb-0.5">Markup Rules & Capping:</span>
                            For <strong>0-Cost (Dropshipping)</strong> model, custom markups are capped up to <strong>30% max</strong> over our base plan price. For <strong>Own Inventory</strong> model, custom wholesale prices can be set freely.
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {plans.map(p => {
                            const config = planMarkups[p.vps_plan_id] || { model_type: p.model_type, markup_percent: p.markup_percent, custom_price: p.custom_price }

                            return (
                                <Card key={p.vps_plan_id} className="bg-slate-900/60 border-slate-800 p-6 rounded-2xl space-y-4">
                                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                        <h4 className="font-bold text-white text-lg">{p.name}</h4>
                                        <Badge className="bg-slate-800 text-slate-300 font-mono text-xs">
                                            Base: ${p.base_price}/mo
                                        </Badge>
                                    </div>

                                    <div className="text-xs text-slate-400 space-y-1 font-mono">
                                        <div>CPU: {p.cpu} Core(s)</div>
                                        <div>RAM: {p.ram} MB</div>
                                        <div>Disk: {p.disk} GB NVMe</div>
                                    </div>

                                    <div className="space-y-3 pt-2">
                                        <div>
                                            <label className="text-xs text-slate-400 mb-1 block">Operating Model</label>
                                            <select
                                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
                                                value={config.model_type}
                                                onChange={e => {
                                                    const mType = e.target.value as any
                                                    setPlanMarkups({
                                                        ...planMarkups,
                                                        [p.vps_plan_id]: { ...config, model_type: mType },
                                                    })
                                                }}
                                            >
                                                <option value="zero_cost">0-Cost Dropshipping (Max 30% Markup)</option>
                                                <option value="own_inventory">Own Inventory (Custom Price)</option>
                                            </select>
                                        </div>

                                        {config.model_type === 'zero_cost' ? (
                                            <div>
                                                <label className="text-xs text-slate-400 mb-1 block flex justify-between">
                                                    <span>Markup Percentage</span>
                                                    <span className="text-cyan-400 font-bold">{config.markup_percent}% (Max 30%)</span>
                                                </label>
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="30"
                                                    step="1"
                                                    value={config.markup_percent}
                                                    onChange={e => {
                                                        const pct = Number(e.target.value)
                                                        const calcPrice = roundTwo(p.base_price * (1 + pct / 100))
                                                        setPlanMarkups({
                                                            ...planMarkups,
                                                            [p.vps_plan_id]: { ...config, markup_percent: pct, custom_price: calcPrice },
                                                        })
                                                    }}
                                                    className="w-full accent-cyan-500 cursor-pointer"
                                                />
                                                <div className="text-xs text-slate-400 font-mono mt-1 text-right">
                                                    Client Retail: <span className="text-emerald-400 font-bold">${roundTwo(p.base_price * (1 + config.markup_percent / 100))}</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div>
                                                <label className="text-xs text-slate-400 mb-1 block">Custom Selling Price ($)</label>
                                                <input
                                                    type="number"
                                                    step="0.5"
                                                    value={config.custom_price}
                                                    onChange={e => {
                                                        setPlanMarkups({
                                                            ...planMarkups,
                                                            [p.vps_plan_id]: { ...config, custom_price: Number(e.target.value) },
                                                        })
                                                    }}
                                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs"
                                                />
                                            </div>
                                        )}

                                        <button
                                            onClick={() => handleSaveMarkup(p.vps_plan_id)}
                                            disabled={savingPlanId === p.vps_plan_id}
                                            className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-2 rounded-lg transition"
                                        >
                                            {savingPlanId === p.vps_plan_id ? 'Saving...' : 'Save Config'}
                                        </button>
                                    </div>
                                </Card>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* TAB 3: Crypto Withdrawals */}
            {activeTab === 'withdrawals' && (
                <div className="space-y-6">
                    <Card className="bg-slate-900/60 border-slate-800 p-6 rounded-2xl">
                        <h4 className="text-md font-bold text-white mb-2 flex items-center gap-2">
                            <DollarSign className="w-5 h-5 text-emerald-400" /> Request Zero-Swap Crypto Payout
                        </h4>
                        <p className="text-xs text-slate-400 mb-6">
                            Minimum withdrawal threshold is <strong>$10 USD equivalent</strong>. Funds are paid out in the exact cryptocurrency asset earned from your client sales, incurring 0 platform swap fees.
                        </p>

                        <form onSubmit={handleWithdraw} className="space-y-4 max-w-xl">
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Select Coin Ledger</label>
                                <select
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white"
                                    value={withdrawCoin}
                                    onChange={e => setWithdrawCoin(e.target.value)}
                                >
                                    {balances.map(b => (
                                        <option key={b.coin} value={b.coin}>
                                            {b.coin} (Available: {b.available_balance.toFixed(4)})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Withdrawal Amount ({withdrawCoin})</label>
                                <input
                                    type="number"
                                    step="any"
                                    placeholder="e.g. 15.00"
                                    value={withdrawAmount}
                                    onChange={e => setWithdrawAmount(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono text-sm"
                                />
                            </div>

                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Destination Crypto Wallet Address</label>
                                <input
                                    placeholder={`Enter your ${withdrawCoin} wallet address`}
                                    value={withdrawAddress}
                                    onChange={e => setWithdrawAddress(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono text-sm"
                                />
                            </div>

                            {withdrawMessage && (
                                <div
                                    className={cn(
                                        'p-3 rounded-xl text-xs border',
                                        withdrawMessage.type === 'success'
                                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                            : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                    )}
                                >
                                    {withdrawMessage.text}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={withdrawLoading || !withdrawAmount || !withdrawAddress}
                                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-6 py-2.5 rounded-lg transition"
                            >
                                {withdrawLoading ? 'Submitting...' : 'Submit Withdrawal Request'}
                            </button>
                        </form>
                    </Card>

                    {/* Withdrawal History Table */}
                    <Card className="bg-slate-900/60 border-slate-800 rounded-2xl overflow-hidden">
                        <div className="p-4 border-b border-slate-800">
                            <h4 className="font-bold text-white text-sm">Payout History & Status</h4>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase bg-slate-950/40">
                                        <th className="p-3">Date</th>
                                        <th className="p-3">Amount</th>
                                        <th className="p-3">Coin</th>
                                        <th className="p-3">Wallet Address</th>
                                        <th className="p-3">Status</th>
                                        <th className="p-3">TxID Hash</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {withdrawals.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="p-6 text-center text-slate-500">
                                                No withdrawal requests submitted yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        withdrawals.map(w => (
                                            <tr key={w.id} className="border-b border-slate-800/60 hover:bg-slate-800/20">
                                                <td className="p-3 font-mono text-xs text-slate-400">
                                                    {new Date(w.created_at).toLocaleDateString()}
                                                </td>
                                                <td className="p-3 font-mono font-bold text-white">{w.amount}</td>
                                                <td className="p-3 font-mono text-cyan-400">{w.coin}</td>
                                                <td className="p-3 font-mono text-xs text-slate-300 truncate max-w-[180px]">
                                                    {w.wallet_address}
                                                </td>
                                                <td className="p-3">
                                                    {w.status === 'approved' ? (
                                                        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                                                            APPROVED & PAID
                                                        </Badge>
                                                    ) : w.status === 'rejected' ? (
                                                        <Badge className="bg-rose-500/20 text-rose-400 border-rose-500/30 text-[10px]">
                                                            REJECTED / REFUNDED
                                                        </Badge>
                                                    ) : (
                                                        <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px]">
                                                            PENDING APPROVAL
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="p-3 font-mono text-xs text-slate-400">
                                                    {w.tx_hash ? (
                                                        <span className="text-cyan-400 truncate block max-w-[140px]" title={w.tx_hash}>
                                                            {w.tx_hash}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-600">—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>
            )}

            {/* TAB 3: Storefront & Embed Generator */}
            {activeTab === 'storefront' && (
                <div className="space-y-6">
                    {/* Anti-Tamper Security Banner */}
                    <Card className="bg-gradient-to-r from-purple-950/40 via-slate-900/80 to-slate-900/80 border-purple-500/30 p-5 rounded-2xl relative overflow-hidden">
                        <div className="flex items-start gap-4">
                            <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30 mt-0.5">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div className="space-y-1">
                                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                                    <span>Anti-Tamper & Cryptographically Enforced Integration</span>
                                    <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                                        SECURE
                                    </Badge>
                                </h4>
                                <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                                    Visitors and resellers cannot alter prices, specs, or payment destinations via inspect element or client scripts. 
                                    The embed script and hosted page resolve prices directly from your saved database configuration on the Vertex core server.
                                </p>
                            </div>
                        </div>
                    </Card>

                    {storefrontLoading && !storefrontData ? (
                        <div className="p-12 text-center text-slate-400">Loading storefront settings...</div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* Left: Configuration Form */}
                            <div className="lg:col-span-7 space-y-6">
                                <Card className="bg-slate-900/60 border-slate-800 p-6 rounded-2xl">
                                    <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                        <Palette className="w-4 h-4 text-purple-400" /> Storefront Customizer & CSS
                                    </h3>

                                    <form onSubmit={handleSaveStorefront} className="space-y-5">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                                                Storefront Name
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={storefrontForm.name || ''}
                                                onChange={e => setStorefrontForm({ ...storefrontForm, name: e.target.value })}
                                                placeholder="e.g. Apex Cloud"
                                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                                                Hero Subtitle / Tagline
                                            </label>
                                            <input
                                                type="text"
                                                value={storefrontForm.tagline || ''}
                                                onChange={e => setStorefrontForm({ ...storefrontForm, tagline: e.target.value })}
                                                placeholder="e.g. High-performance cloud instances deployed in seconds."
                                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                                                Vanity URL Slug
                                            </label>
                                            <div className="flex items-center">
                                                <span className="px-3 py-2 bg-slate-900 border border-r-0 border-slate-800 rounded-l-xl text-xs font-mono text-slate-400">
                                                    /store/
                                                </span>
                                                <input
                                                    type="text"
                                                    required
                                                    value={storefrontForm.slug || ''}
                                                    onChange={e => setStorefrontForm({ ...storefrontForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                                                    placeholder="your-brand"
                                                    className="w-full bg-slate-950 border border-slate-800 rounded-r-xl px-3.5 py-2 text-sm text-white font-mono focus:outline-none focus:border-purple-500 transition-colors"
                                                />
                                            </div>
                                            <p className="text-[11px] text-slate-500 mt-1">Lowercase letters, numbers, and dashes only.</p>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                                                    Primary Brand Color
                                                </label>
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="color"
                                                        value={storefrontForm.primary_color || '#7b39fc'}
                                                        onChange={e => setStorefrontForm({ ...storefrontForm, primary_color: e.target.value })}
                                                        className="w-9 h-9 rounded-lg border border-slate-800 bg-transparent cursor-pointer"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={storefrontForm.primary_color || '#7b39fc'}
                                                        onChange={e => setStorefrontForm({ ...storefrontForm, primary_color: e.target.value })}
                                                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                                                    Accent Color
                                                </label>
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="color"
                                                        value={storefrontForm.accent_color || '#f87b52'}
                                                        onChange={e => setStorefrontForm({ ...storefrontForm, accent_color: e.target.value })}
                                                        className="w-9 h-9 rounded-lg border border-slate-800 bg-transparent cursor-pointer"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={storefrontForm.accent_color || '#f87b52'}
                                                        onChange={e => setStorefrontForm({ ...storefrontForm, accent_color: e.target.value })}
                                                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Custom CSS Code Editor */}
                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label className="block text-xs font-semibold text-slate-300">
                                                    Custom CSS Overrides
                                                </label>
                                                <span className="text-[10px] font-mono text-purple-400">Scoped in Shadow DOM</span>
                                            </div>
                                            <textarea
                                                rows={6}
                                                value={storefrontForm.custom_css || ''}
                                                onChange={e => setStorefrontForm({ ...storefrontForm, custom_css: e.target.value })}
                                                placeholder={`/* Add custom CSS rules. They will be injected safely inside your storefront. */\n.vtx-card {\n    border-radius: 20px;\n}\n.vtx-btn {\n    text-transform: uppercase;\n}`}
                                                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-200 focus:outline-none focus:border-purple-500 leading-relaxed"
                                            />
                                        </div>

                                        {/* Enabled Plans Checklist */}
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-300 mb-2">
                                                Visible Storefront Plans
                                            </label>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                                                {plans.map(p => {
                                                    const enabledList = storefrontForm.enabled_plans || []
                                                    const isSelected = enabledList.length === 0 || enabledList.includes(p.vps_plan_id)
                                                    return (
                                                        <label
                                                            key={p.vps_plan_id}
                                                            className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer p-1.5 rounded-lg hover:bg-slate-900 transition-colors"
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={isSelected}
                                                                onChange={e => {
                                                                    let current = enabledList.length === 0 ? plans.map(x => x.vps_plan_id) : [...enabledList]
                                                                    if (e.target.checked) {
                                                                        if (!current.includes(p.vps_plan_id)) current.push(p.vps_plan_id)
                                                                    } else {
                                                                        current = current.filter(id => id !== p.vps_plan_id)
                                                                    }
                                                                    setStorefrontForm({ ...storefrontForm, enabled_plans: current })
                                                                }}
                                                                className="rounded border-slate-700 bg-slate-900 text-purple-600 focus:ring-purple-500"
                                                            />
                                                            <span className="font-medium text-white">{p.name}</span>
                                                            <span className="text-[11px] text-slate-500 font-mono">(${p.custom_price}/mo)</span>
                                                        </label>
                                                    )
                                                })}
                                            </div>
                                        </div>

                                        {/* Support link */}
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                                                Support Link / Discord / Helpdesk
                                            </label>
                                            <input
                                                type="url"
                                                value={storefrontForm.support_link || ''}
                                                onChange={e => setStorefrontForm({ ...storefrontForm, support_link: e.target.value })}
                                                placeholder="https://discord.gg/yourserver"
                                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                                            />
                                        </div>

                                        {saveSuccessMsg && (
                                            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                                                <CheckCircle2 className="w-4 h-4" />
                                                <span>Storefront settings saved and live immediately!</span>
                                            </div>
                                        )}

                                        <button
                                            type="submit"
                                            disabled={storefrontSaving}
                                            className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white transition-all shadow-lg shadow-purple-600/20 disabled:opacity-50"
                                        >
                                            {storefrontSaving ? 'Saving Configuration...' : 'Save Storefront Settings'}
                                        </button>
                                    </form>
                                </Card>
                            </div>

                            {/* Right: Embed Code Generators */}
                            <div className="lg:col-span-5 space-y-6">
                                {/* Option 1: 1-Line Embed Script */}
                                <Card className="bg-slate-900/60 border-slate-800 p-5 rounded-2xl space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Code2 className="w-4 h-4 text-purple-400" />
                                            <span className="font-bold text-sm text-white">1-Line Embed Script</span>
                                        </div>
                                        <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-[10px]">
                                            ~14 KB &bull; SHADOW DOM
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-slate-400 leading-relaxed">
                                        Drop this snippet anywhere on your website (WordPress, Webflow, custom HTML). 
                                        Renders isolated inside Shadow DOM so it never interferes with your site's styles.
                                    </p>
                                    <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-purple-200 overflow-x-auto">
                                        <pre className="whitespace-pre-wrap select-all">
                                            {storefrontData?.embed_script_tag || '<div id="vertex-storefront" data-store="..."></div>\n<script src=".../storefront/embed.js" async></script>'}
                                        </pre>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleCopySnippet(storefrontData?.embed_script_tag || '', 'script')}
                                        className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
                                    >
                                        {copiedCodeType === 'script' ? (
                                            <>
                                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                <span>Copied Embed Script!</span>
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="w-3.5 h-3.5" />
                                                <span>Copy Embed Script</span>
                                            </>
                                        )}
                                    </button>
                                </Card>

                                {/* Option 2: iFrame Snippet */}
                                <Card className="bg-slate-900/60 border-slate-800 p-5 rounded-2xl space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Layers className="w-4 h-4 text-cyan-400" />
                                            <span className="font-bold text-sm text-white">Sandboxed iFrame Snippet</span>
                                        </div>
                                        <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30 text-[10px]">
                                            ZERO-CODE
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-slate-400 leading-relaxed">
                                        Embed as an iframe widget into page builders like Elementor, Squarespace, or Shopify.
                                    </p>
                                    <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-cyan-200 overflow-x-auto">
                                        <pre className="whitespace-pre-wrap select-all">
                                            {storefrontData?.iframe_code || '<iframe src="..." width="100%" height="850"></iframe>'}
                                        </pre>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleCopySnippet(storefrontData?.iframe_code || '', 'iframe')}
                                        className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
                                    >
                                        {copiedCodeType === 'iframe' ? (
                                            <>
                                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                <span>Copied iFrame Code!</span>
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="w-3.5 h-3.5" />
                                                <span>Copy iFrame Code</span>
                                            </>
                                        )}
                                    </button>
                                </Card>

                                {/* Option 3: Dedicated Hosted Page */}
                                <Card className="bg-slate-900/60 border-slate-800 p-5 rounded-2xl space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Globe className="w-4 h-4 text-emerald-400" />
                                            <span className="font-bold text-sm text-white">Dedicated Hosted Page</span>
                                        </div>
                                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                                            LIVE URL
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-slate-400 leading-relaxed">
                                        A standalone white-label website hosted directly on the platform. Share the link directly with your customers.
                                    </p>
                                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-emerald-300 truncate">
                                        {storefrontData?.hosted_url || 'https://vertexnodes.net/store/your-slug'}
                                    </div>
                                    <div className="flex gap-2">
                                        <a
                                            href={storefrontData?.hosted_url || '#'}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
                                        >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                            <span>Open Storefront</span>
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => handleCopySnippet(storefrontData?.hosted_url || '', 'url')}
                                            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
                                        >
                                            {copiedCodeType === 'url' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                        </button>
                                    </div>
                                </Card>

                                {/* Token Rotation */}
                                <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 flex items-center justify-between">
                                    <div>
                                        <span className="text-xs font-semibold text-white block">Embed Security Token</span>
                                        <span className="text-[11px] font-mono text-slate-500">
                                            {storefrontData?.storefront.uuid ? `UUID: ${storefrontData.storefront.uuid}` : ''}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleRotateToken}
                                        className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-purple-500/50 text-[11px] font-mono text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
                                    >
                                        <RefreshCw className="w-3 h-3 text-purple-400" />
                                        <span>Rotate Token</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 5: Customer Panels (Mini Panel Tokens) */}
            {activeTab === 'panels' && (
                <div className="space-y-6">
                    {/* Instructions card */}
                    <Card className="bg-slate-900/60 border-slate-800 p-6 rounded-2xl">
                        <h4 className="text-md font-bold text-white mb-2 flex items-center gap-2">
                            <Monitor className="w-4 h-4 text-cyan-400" /> Customer Panel Links
                        </h4>
                        <p className="text-slate-400 text-sm mb-4">
                            After a customer pays for a VPS, generate a unique panel link and send it to them.
                            They open it in their browser — no account needed. The link gives them power controls and a browser console.
                        </p>
                        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
                            <label className="text-xs text-slate-400 mb-1 block">Your Vercel Mini Panel Base URL</label>
                            <input
                                type="url"
                                placeholder="https://your-panel.vercel.app"
                                value={panelBaseUrl}
                                onChange={e => setPanelBaseUrl(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                            />
                            <p className="text-[11px] text-slate-500 mt-1">
                                Links will be formatted as: <code className="text-slate-400">{panelBaseUrl || 'https://your-panel.vercel.app'}/?token=mp_xxx</code>
                            </p>
                        </div>
                    </Card>

                    {/* Generate Token Form */}
                    <Card className="bg-slate-900/60 border-slate-800 p-6 rounded-2xl">
                        <h4 className="text-md font-bold text-white mb-4 flex items-center gap-2">
                            <Key className="w-4 h-4 text-purple-400" /> Generate New Panel Access Token
                        </h4>
                        <form onSubmit={handleGenerateToken} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Server ID</label>
                                <input
                                    type="number"
                                    placeholder="e.g. 42"
                                    value={genServerId}
                                    onChange={e => setGenServerId(e.target.value)}
                                    required
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                                />
                                <p className="text-[11px] text-slate-500 mt-1">From your paid order</p>
                            </div>
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Customer Label (optional)</label>
                                <input
                                    type="text"
                                    placeholder="e.g. client@email.com"
                                    value={genLabel}
                                    onChange={e => setGenLabel(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Expires (days)</label>
                                <select
                                    value={genExpireDays}
                                    onChange={e => setGenExpireDays(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                                >
                                    <option value="30">30 days</option>
                                    <option value="60">60 days</option>
                                    <option value="90">90 days (default)</option>
                                    <option value="180">180 days</option>
                                    <option value="365">1 year</option>
                                </select>
                            </div>
                            <div className="flex items-end">
                                <button
                                    type="submit"
                                    disabled={genLoading || !genServerId}
                                    className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                                >
                                    {genLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
                                    Generate Token
                                </button>
                            </div>
                        </form>

                        {genResult && (
                            <div className="mt-4 p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30">
                                <p className="text-xs text-emerald-400 font-semibold mb-2 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Token generated! Share this link with your customer:
                                </p>
                                <div className="flex gap-2">
                                    <code className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-emerald-300 truncate">
                                        {panelBaseUrl ? `${panelBaseUrl.replace(/\/$/, '')}/?token=${genResult.token}` : `/?token=${genResult.token}`}
                                    </code>
                                    <button
                                        onClick={() => handleCopyPanelLink(genResult.token)}
                                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1 transition-colors"
                                    >
                                        {copiedPanelToken === genResult.token ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                    </button>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-1">Expires: {new Date(genResult.expires_at).toLocaleDateString()}</p>
                            </div>
                        )}
                    </Card>

                    {/* Existing Tokens Table */}
                    <Card className="bg-slate-900/60 border-slate-800 p-6 rounded-2xl">
                        <div className="flex items-center justify-between mb-4">
                            <h4 className="text-md font-bold text-white flex items-center gap-2">
                                <UserCheck className="w-4 h-4 text-cyan-400" /> Active Customer Tokens ({panelTokens.filter(t => !t.revoked).length})
                            </h4>
                            <button
                                onClick={loadPanelTokens}
                                disabled={panelTokensLoading}
                                className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${panelTokensLoading ? 'animate-spin' : ''}`} />
                                Refresh
                            </button>
                        </div>

                        {panelTokensLoading ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
                            </div>
                        ) : panelTokens.length === 0 ? (
                            <div className="text-center py-8 text-slate-500 text-sm">
                                No tokens generated yet. Generate one above to get started.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-xs text-slate-500 border-b border-slate-800">
                                            <th className="text-left pb-2 font-medium">Customer</th>
                                            <th className="text-left pb-2 font-medium">Server</th>
                                            <th className="text-left pb-2 font-medium">Expires</th>
                                            <th className="text-left pb-2 font-medium">Status</th>
                                            <th className="text-right pb-2 font-medium">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/50">
                                        {panelTokens.map(t => (
                                            <tr key={t.token} className={t.revoked ? 'opacity-40' : ''}>
                                                <td className="py-3 pr-4">
                                                    <span className="text-slate-300 text-xs">{t.label || <span className="text-slate-600 italic">Unlabeled</span>}</span>
                                                </td>
                                                <td className="py-3 pr-4">
                                                    <span className="text-slate-400 text-xs">{t.server?.name || `Server #${t.server?.id}`}</span>
                                                </td>
                                                <td className="py-3 pr-4">
                                                    <span className="text-slate-500 text-xs">
                                                        {t.expires_at ? new Date(t.expires_at).toLocaleDateString() : 'Never'}
                                                    </span>
                                                </td>
                                                <td className="py-3 pr-4">
                                                    {t.revoked ? (
                                                        <Badge className="bg-red-500/10 text-red-400 border-red-500/20 text-[11px]">Revoked</Badge>
                                                    ) : t.is_valid ? (
                                                        <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[11px]">Active</Badge>
                                                    ) : (
                                                        <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-[11px]">Expired</Badge>
                                                    )}
                                                </td>
                                                <td className="py-3 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {!t.revoked && (
                                                            <button
                                                                onClick={() => handleCopyPanelLink(t.token)}
                                                                title="Copy panel link"
                                                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                                                            >
                                                                {copiedPanelToken === t.token ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                                            </button>
                                                        )}
                                                        {!t.revoked && (
                                                            <button
                                                                onClick={() => handleRevokeToken(t.token)}
                                                                disabled={revokeLoading === t.token}
                                                                title="Revoke access"
                                                                className="p-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/40 text-red-400 hover:text-red-300 transition-colors"
                                                            >
                                                                {revokeLoading === t.token ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>
                </div>
            )}
        </div>
    )
}


function roundTwo(val: number) {
    return Math.round(val * 100) / 100
}
