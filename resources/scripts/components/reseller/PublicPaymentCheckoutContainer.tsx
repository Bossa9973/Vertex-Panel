import React, { useEffect, useState, useRef } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
    Cpu,
    HardDrive,
    Server as ServerIcon,
    CheckCircle2,
    XCircle,
    ExternalLink,
    Lock,
    Coins,
    Sparkles,
    TestTube,
    Copy,
    Check,
    QrCode,
    RefreshCw,
    ArrowRight,
    ShieldCheck,
    Clock,
    Loader2,
    Globe,
} from 'lucide-react'
import {
    getPublicPaymentLinkDetails,
    createInPageCryptoPayment,
    createHostedInvoice,
    getPaymentLinkStatus,
    processPublicPaymentLink,
} from '@/api/reseller'

const SUPPORTED_COINS = [
    { id: 'USDT', name: 'USDT', network: 'TRC-20 / Tron', icon: '₮' },
    { id: 'SOL', name: 'Solana', network: 'Solana Network', icon: '◎' },
    { id: 'BTC', name: 'Bitcoin', network: 'Bitcoin Network', icon: '₿' },
    { id: 'LTC', name: 'Litecoin', network: 'Litecoin Network', icon: 'Ł' },
    { id: 'ETH', name: 'Ethereum', network: 'ERC-20', icon: 'Ξ' },
]

export default function PublicPaymentCheckoutContainer() {
    const { uuid } = useParams<{ uuid: string }>()
    const [searchParams] = useSearchParams()

    const [loading, setLoading] = useState(true)
    const [details, setDetails] = useState<any>(null)
    const [error, setError] = useState<string | null>(null)

    // Checkout mode tabs: 'inpage' | 'hosted' | 'sandbox'
    const [checkoutMode, setCheckoutMode] = useState<'inpage' | 'hosted' | 'sandbox'>('inpage')

    // In-page crypto payment state
    const [selectedCoin, setSelectedCoin] = useState('USDT')
    const [inPageLoading, setInPageLoading] = useState(false)
    const [inPagePayment, setInPagePayment] = useState<{
        payment_id: string
        payment_status: string
        pay_address: string
        pay_amount: number
        pay_currency: string
        network?: string
        qr_code_url: string
    } | null>(null)

    // Hosted invoice state
    const [hostedLoading, setHostedLoading] = useState(false)

    // Copy states
    const [copiedField, setCopiedField] = useState<'address' | 'amount' | null>(null)

    // Sandbox test state
    const [password, setPassword] = useState('')
    const [simulating, setSimulating] = useState(false)

    // Polling and confirmation state
    const [isPaid, setIsPaid] = useState(false)
    const [paidData, setPaidData] = useState<any>(null)
    const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

    const returnStatus = searchParams.get('status')

    useEffect(() => {
        if (uuid) {
            loadDetails(uuid)
        }
        return () => {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
        }
    }, [uuid])

    // Start live polling once payment session is active or if user returned from external gateway
    useEffect(() => {
        if (!uuid || isPaid) return

        const startPolling = () => {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = setInterval(async () => {
                try {
                    const st = await getPaymentLinkStatus(uuid)
                    if (st.status === 'paid') {
                        setIsPaid(true)
                        setPaidData(st)
                        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
                    }
                } catch {
                    // Ignore polling network hiccup
                }
            }, 3000)
        }

        if (inPagePayment || checkoutMode === 'hosted' || returnStatus === 'success') {
            startPolling()
        }

        return () => {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
        }
    }, [uuid, inPagePayment, checkoutMode, returnStatus, isPaid])

    const loadDetails = async (id: string) => {
        setLoading(true)
        try {
            const data = await getPublicPaymentLinkDetails(id)
            setDetails(data)

            if (data.payment_link?.status === 'paid') {
                setIsPaid(true)
                setPaidData({
                    server_id: data.payment_link.server_id,
                    server: data.server,
                    mini_panel_token: data.mini_panel_token,
                    mini_panel_url: data.mini_panel_url,
                })
            } else if (data.payment_link?.pay_address && data.payment_link?.pay_amount) {
                // If payment was already initialized in backend
                setInPagePayment({
                    payment_id: data.payment_link.nowpayments_payment_id || '',
                    payment_status: data.payment_link.nowpayments_status || 'waiting',
                    pay_address: data.payment_link.pay_address,
                    pay_amount: data.payment_link.pay_amount,
                    pay_currency: data.payment_link.pay_currency || data.payment_link.coin,
                    qr_code_url: data.payment_link.qr_code_url || `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(data.payment_link.pay_address)}`,
                })
                setSelectedCoin(data.payment_link.coin || 'USDT')
            }
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Payment link not found or expired.')
        } finally {
            setLoading(false)
        }
    }

    const handleSelectCoin = async (coinId: string) => {
        setSelectedCoin(coinId)
        if (!uuid) return

        setInPageLoading(true)
        setError(null)
        try {
            const res = await createInPageCryptoPayment(uuid, coinId)
            setInPagePayment(res)
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to generate crypto address for ' + coinId)
        } finally {
            setInPageLoading(false)
        }
    }

    const handleInitInPage = () => {
        handleSelectCoin(selectedCoin)
    }

    const handleOpenHostedInvoice = async () => {
        if (!uuid) return
        setHostedLoading(true)
        setError(null)
        try {
            const res = await createHostedInvoice(uuid)
            if (res.invoice_url) {
                window.open(res.invoice_url, '_blank')
            }
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to create NOWPayments hosted invoice.')
        } finally {
            setHostedLoading(false)
        }
    }

    const handleSimulatePayment = async (e?: React.FormEvent) => {
        if (e) e.preventDefault()
        if (!uuid) return

        setSimulating(true)
        setError(null)
        try {
            const res = await processPublicPaymentLink(uuid, { account_password: password || 'TestPass123!' })
            setIsPaid(true)
            setPaidData(res)
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Sandbox payment processing failed')
        } finally {
            setSimulating(false)
        }
    }

    const copyToClipboard = (text: string, field: 'address' | 'amount') => {
        navigator.clipboard.writeText(text)
        setCopiedField(field)
        setTimeout(() => setCopiedField(null), 2000)
    }

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[500px] space-y-3">
                <Loader2 className="w-10 h-10 text-cyan-400 animate-spin" />
                <span className="text-slate-400 text-sm font-mono">Loading payment link details...</span>
            </div>
        )
    }

    if (error && !details) {
        return (
            <div className="max-w-md mx-auto my-16 p-8 text-center bg-slate-900 border border-rose-500/30 rounded-3xl shadow-2xl">
                <div className="w-12 h-12 bg-rose-500/20 text-rose-400 rounded-full flex items-center justify-center mx-auto mb-4">
                    <XCircle className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Checkout Error</h3>
                <p className="text-slate-400 text-sm">{error}</p>
            </div>
        )
    }

    const { payment_link, plan, node, template } = details

    // SUCCESS CONFIRMATION VIEW
    if (isPaid || returnStatus === 'success') {
        const miniPanelUrl = paidData?.mini_panel_url || (paidData?.mini_panel_token ? `/mini-panel/${paidData.mini_panel_token}` : null)

        return (
            <div className="max-w-xl mx-auto my-12 p-8 text-center bg-slate-900/95 border border-emerald-500/30 rounded-3xl backdrop-blur-2xl space-y-6 shadow-2xl shadow-emerald-500/10">
                <div className="flex justify-center">
                    <div className="bg-emerald-500/20 border border-emerald-500/40 rounded-full p-5 shadow-lg shadow-emerald-500/20">
                        <CheckCircle2 className="w-16 h-16 text-emerald-400 animate-bounce" />
                    </div>
                </div>

                <div>
                    <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40 mb-2 font-mono text-xs">
                        Transaction Confirmed & Verified
                    </Badge>
                    <h2 className="text-3xl font-extrabold text-white">Payment Confirmed!</h2>
                    <p className="text-slate-300 text-sm max-w-sm mx-auto mt-2">
                        Your server <strong className="text-white">{payment_link.server_name}</strong> has been provisioned and is online.
                    </p>
                </div>

                <div className="bg-slate-950/70 border border-emerald-500/20 rounded-2xl p-5 text-left space-y-2 text-xs font-mono">
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                        <span className="text-slate-400">Server Instance</span>
                        <span className="text-white font-bold">{payment_link.server_name}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                        <span className="text-slate-400">Hardware Plan</span>
                        <span className="text-white">{plan?.name} ({plan?.cpu} Cores, {plan?.ram} MB RAM)</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                        <span className="text-slate-400">OS Image</span>
                        <span className="text-white">{template?.name || 'Linux Server'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                        <span className="text-slate-400">Paid Amount</span>
                        <span className="text-emerald-400 font-bold">${payment_link.selling_price} USD</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-400">Status</span>
                        <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                            Active & Running
                        </span>
                    </div>
                </div>

                {/* Instant Mini Panel Launch Button */}
                {miniPanelUrl ? (
                    <div className="space-y-3 pt-2">
                        <a
                            href={miniPanelUrl}
                            className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-base py-4 px-6 rounded-xl transition flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20"
                        >
                            <Sparkles className="w-5 h-5" />
                            Open Customer Mini Panel
                            <ArrowRight className="w-4 h-4 ml-1" />
                        </a>
                        <p className="text-[11px] text-slate-400">
                            No account password needed. Access power controls, web console, and live stats with your secure one-click token link.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3 pt-2">
                        <a
                            href="/servers"
                            className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm py-3 px-6 rounded-xl transition flex items-center justify-center gap-2"
                        >
                            Go to Servers Dashboard
                            <ArrowRight className="w-4 h-4" />
                        </a>
                    </div>
                )}
            </div>
        )
    }

    if (returnStatus === 'cancelled') {
        return (
            <div className="max-w-md mx-auto my-16 p-8 text-center bg-slate-900/90 border border-rose-500/30 rounded-3xl backdrop-blur-2xl space-y-4 shadow-2xl">
                <div className="flex justify-center">
                    <div className="bg-rose-500/20 rounded-full p-5">
                        <XCircle className="w-14 h-14 text-rose-400" />
                    </div>
                </div>
                <h2 className="text-2xl font-extrabold text-white">Payment Cancelled</h2>
                <p className="text-slate-400 text-sm">Your payment session was cancelled. No charge was deducted.</p>
                <button
                    onClick={() => window.location.href = window.location.pathname}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-2.5 rounded-xl transition text-sm border border-slate-700"
                >
                    Try Again
                </button>
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto my-8 p-4">
            <Card className="bg-slate-900/95 border-slate-800 p-6 md:p-8 rounded-3xl backdrop-blur-2xl space-y-6 shadow-2xl relative overflow-hidden">
                {/* Background ambient glow */}
                <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none -z-10" />

                {/* Header Summary */}
                <div className="flex items-start md:items-center justify-between border-b border-slate-800 pb-5 gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30 text-xs font-mono uppercase tracking-wider">
                                Partner Hosted VPS
                            </Badge>
                            <span className="text-xs text-slate-400">Sold by <strong className="text-slate-200">{payment_link.reseller_name}</strong></span>
                        </div>
                        <h2 className="text-2xl font-extrabold text-white tracking-tight">{payment_link.server_name}</h2>
                    </div>
                    <div className="text-right shrink-0">
                        <span className="text-3xl font-black text-white font-mono">${payment_link.selling_price}</span>
                        <span className="text-xs text-slate-400 block font-mono">/ month</span>
                    </div>
                </div>

                {/* Hardware Specs Grid */}
                <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="bg-slate-950/70 border border-slate-800/80 p-3 rounded-2xl">
                        <Cpu className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                        <span className="text-[11px] text-slate-400 block">vCPU</span>
                        <span className="font-bold text-white text-sm">{plan?.cpu ?? '-'} Core</span>
                    </div>
                    <div className="bg-slate-950/70 border border-slate-800/80 p-3 rounded-2xl">
                        <ServerIcon className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                        <span className="text-[11px] text-slate-400 block">RAM</span>
                        <span className="font-bold text-white text-sm">{plan?.ram ? `${plan.ram} MB` : '-'}</span>
                    </div>
                    <div className="bg-slate-950/70 border border-slate-800/80 p-3 rounded-2xl">
                        <HardDrive className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                        <span className="text-[11px] text-slate-400 block">NVMe Storage</span>
                        <span className="font-bold text-white text-sm">{plan?.disk ? `${plan.disk} GB` : '-'}</span>
                    </div>
                </div>

                {/* Deployment Metadata */}
                <div className="space-y-1.5 text-xs text-slate-400 font-mono bg-slate-950/40 p-4 rounded-2xl border border-slate-800/60">
                    <div className="flex justify-between">
                        <span>Datacenter Location:</span>
                        <span className="text-white font-semibold">{node ? node.name : 'Global High-Speed Node'}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Operating System:</span>
                        <span className="text-white font-semibold">{template ? template.name : 'Ubuntu Linux'}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Zero-Swap Crypto Rail:</span>
                        <span className="text-cyan-400 font-bold">{payment_link.coin}</span>
                    </div>
                </div>

                {error && (
                    <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-xl flex items-center gap-2">
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* Mode Selector Tabs */}
                <div className="grid grid-cols-3 gap-2 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => setCheckoutMode('inpage')}
                        className={`py-2 px-3 rounded-xl transition flex items-center justify-center gap-1.5 ${
                            checkoutMode === 'inpage'
                                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>In-Page Crypto</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setCheckoutMode('hosted')}
                        className={`py-2 px-3 rounded-xl transition flex items-center justify-center gap-1.5 ${
                            checkoutMode === 'hosted'
                                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>NOWPayments Link</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setCheckoutMode('sandbox')}
                        className={`py-2 px-3 rounded-xl transition flex items-center justify-center gap-1.5 ${
                            checkoutMode === 'sandbox'
                                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <TestTube className="w-3.5 h-3.5" />
                        <span>Sandbox Test</span>
                    </button>
                </div>

                {/* TAB 1: IN-PAGE CRYPTO PAY */}
                {checkoutMode === 'inpage' && (
                    <div className="space-y-4">
                        {/* Coin Selector Chips */}
                        <div>
                            <label className="text-xs text-slate-400 mb-2 block font-medium">Select Payment Cryptocurrency</label>
                            <div className="grid grid-cols-5 gap-2">
                                {SUPPORTED_COINS.map(c => {
                                    const active = selectedCoin === c.id
                                    return (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => handleSelectCoin(c.id)}
                                            className={`p-2 rounded-xl text-center border transition flex flex-col items-center justify-center ${
                                                active
                                                    ? 'bg-cyan-500/[0.15] border-cyan-500 text-white shadow-lg shadow-cyan-500/10'
                                                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                                            }`}
                                        >
                                            <span className="text-sm font-bold">{c.icon}</span>
                                            <span className="text-xs font-mono font-bold mt-0.5">{c.name}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        {inPageLoading && (
                            <div className="py-12 text-center bg-slate-950/60 border border-slate-800/80 rounded-2xl flex flex-col items-center justify-center space-y-2">
                                <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
                                <span className="text-xs text-slate-400 font-mono">Generating dedicated {selectedCoin} deposit address...</span>
                            </div>
                        )}

                        {!inPageLoading && inPagePayment && (
                            <div className="bg-slate-950/80 border border-cyan-500/30 rounded-2xl p-5 space-y-4 shadow-xl shadow-cyan-500/5">
                                <div className="flex flex-col md:flex-row items-center gap-5">
                                    {/* QR Code */}
                                    <div className="bg-white p-3 rounded-2xl shrink-0 shadow-md">
                                        <img
                                            src={inPagePayment.qr_code_url}
                                            alt="Deposit QR Code"
                                            className="w-36 h-36 rounded-lg block"
                                        />
                                    </div>

                                    {/* Amount and Address Details */}
                                    <div className="space-y-3 w-full">
                                        <div>
                                            <span className="text-[11px] text-slate-400 block mb-0.5 font-medium">Exact Amount to Send:</span>
                                            <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-3 py-2">
                                                <span className="text-base font-mono font-extrabold text-cyan-400">
                                                    {inPagePayment.pay_amount} {inPagePayment.pay_currency}
                                                </span>
                                                <button
                                                    onClick={() => copyToClipboard(String(inPagePayment.pay_amount), 'amount')}
                                                    className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded-lg flex items-center transition"
                                                >
                                                    {copiedField === 'amount' ? <Check className="w-3.5 h-3.5 text-emerald-400 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                                                    {copiedField === 'amount' ? 'Copied' : 'Copy'}
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <span className="text-[11px] text-slate-400 block mb-0.5 font-medium">Deposit Address ({inPagePayment.pay_currency}):</span>
                                            <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 gap-2">
                                                <span className="text-xs font-mono text-slate-200 truncate select-all">
                                                    {inPagePayment.pay_address}
                                                </span>
                                                <button
                                                    onClick={() => copyToClipboard(inPagePayment.pay_address, 'address')}
                                                    className="text-xs bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-2.5 py-1 rounded-lg shrink-0 flex items-center transition"
                                                >
                                                    {copiedField === 'address' ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                                                    {copiedField === 'address' ? 'Copied' : 'Copy'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Live Network Polling Pulse */}
                                <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400 font-mono">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></span>
                                        <span>Listening for on-chain block confirmation...</span>
                                    </div>
                                    <span className="text-[11px] text-slate-500">Auto-provisions instantly</span>
                                </div>
                            </div>
                        )}

                        {!inPageLoading && !inPagePayment && (
                            <button
                                onClick={handleInitInPage}
                                className="w-full bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold text-base py-4 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
                            >
                                <Coins className="w-5 h-5" />
                                Generate Deposit Address ({selectedCoin})
                            </button>
                        )}
                    </div>
                )}

                {/* TAB 2: NOWPAYMENTS HOSTED INVOICE */}
                {checkoutMode === 'hosted' && (
                    <div className="space-y-4 text-center py-2">
                        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-4">
                            <div className="w-12 h-12 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 rounded-2xl flex items-center justify-center mx-auto">
                                <ExternalLink className="w-6 h-6" />
                            </div>
                            <div>
                                <h4 className="text-lg font-bold text-white">NOWPayments Hosted Gateway</h4>
                                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                                    You will be redirected to NOWPayments secure checkout page. Choose from 200+ cryptocurrencies or wallets with instant IPN confirmation.
                                </p>
                            </div>

                            <button
                                onClick={handleOpenHostedInvoice}
                                disabled={hostedLoading}
                                className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-extrabold text-base py-4 rounded-xl transition flex items-center justify-center gap-2 shadow-xl shadow-cyan-500/20"
                            >
                                {hostedLoading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        <span>Opening Gateway...</span>
                                    </>
                                ) : (
                                    <>
                                        <Coins className="w-5 h-5" />
                                        <span>Pay ${payment_link.selling_price} via NOWPayments</span>
                                        <ExternalLink className="w-4 h-4 ml-1 opacity-70" />
                                    </>
                                )}
                            </button>

                            <div className="flex items-center justify-center gap-2 text-xs text-slate-400 font-mono">
                                <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                                <span>This page will automatically update once payment is confirmed.</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: DEVELOPER SANDBOX MODE */}
                {checkoutMode === 'sandbox' && (
                    <div className="space-y-4">
                        <div className="border border-slate-800 bg-slate-950/60 rounded-2xl p-5 space-y-3">
                            <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold">
                                <TestTube className="w-4 h-4" />
                                <span>Developer Sandbox Simulation</span>
                            </div>
                            <p className="text-xs text-slate-400">
                                Instantly deploy the server for testing and verify the post-purchase experience without executing a real on-chain transaction.
                            </p>

                            <form onSubmit={handleSimulatePayment} className="space-y-3 pt-2">
                                <div>
                                    <label className="text-xs text-slate-400 mb-1 block">Root Password (Optional)</label>
                                    <input
                                        type="password"
                                        placeholder="Default: TestPass123!"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={simulating}
                                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                                >
                                    <Sparkles className="w-4 h-4" />
                                    {simulating ? 'Provisioning Sandbox Server...' : `Deploy Sandbox VPS ($${payment_link.selling_price})`}
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {/* Footer Security Badge */}
                <div className="flex items-center justify-center gap-2 text-xs text-slate-500 border-t border-slate-800/80 pt-4">
                    <ShieldCheck className="w-4 h-4 text-cyan-400" />
                    <span>Protected by <strong className="text-slate-300">NOWPayments</strong> &bull; Non-custodial crypto settlement &bull; Instant Delivery</span>
                </div>
            </Card>
        </div>
    )
}

