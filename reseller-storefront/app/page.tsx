'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Sparkles,
  ArrowRight,
  ChevronRight,
  Globe,
  Activity,
  Cpu,
  Layers,
  ShieldCheck,
  Terminal,
  Server,
  Zap,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  X,
  Clock,
  Radio,
  HardDrive,
  Calendar,
  Sliders,
  Code2,
  Network,
  RefreshCw,
  Gauge,
  Workflow
} from 'lucide-react'
import HLSBackgroundVideo from './components/HLSBackgroundVideo'

// ─── Interfaces ─────────────────────────────────────────────────────────────
interface Plan {
  vps_plan_id: number
  name: string
  cpu: number
  ram: number
  disk: number
  custom_price: number
}

interface Template {
  uuid: string
  name: string
}

interface StoreData {
  plans: Plan[]
  templates: Template[]
}

const DEFAULT_PLANS: Plan[] = [
  { vps_plan_id: 1, name: 'Datacore Nano', cpu: 1, ram: 2048, disk: 40, custom_price: 6 },
  { vps_plan_id: 2, name: 'Datacore Rapid', cpu: 2, ram: 4096, disk: 80, custom_price: 12 },
  { vps_plan_id: 3, name: 'Datacore Compute Pro', cpu: 4, ram: 8192, disk: 160, custom_price: 24 },
  { vps_plan_id: 4, name: 'Datacore Enterprise Ultra', cpu: 8, ram: 16384, disk: 320, custom_price: 48 },
]

const DEFAULT_TEMPLATES: Template[] = [
  { uuid: 'ubuntu-24-04', name: 'Ubuntu 24.04 LTS (Noble Numbat)' },
  { uuid: 'debian-12', name: 'Debian 12 (Bookworm)' },
  { uuid: 'alpine-3-19', name: 'Alpine Linux 3.19 (Minimal)' },
  { uuid: 'arch-linux', name: 'Arch Linux (Rolling Release)' },
  { uuid: 'rocky-9', name: 'Rocky Linux 9 (RHEL Compatible)' },
]

const COINS = [
  { id: 'USDT', name: 'Tether (TRC20 / ERC20)', sym: '₮', color: '#26a17b' },
  { id: 'SOL',  name: 'Solana Network', sym: '◎', color: '#9945ff' },
  { id: 'BTC',  name: 'Bitcoin Core', sym: '₿', color: '#f7931a' },
  { id: 'LTC',  name: 'Litecoin', sym: 'Ł', color: '#345d9d' },
  { id: 'ETH',  name: 'Ethereum', sym: 'Ξ', color: '#627eea' },
]

const INITIAL_REGIONS = [
  { id: 'fra', name: 'Frankfurt (eu-central)', flag: '🇩🇪', ping: 12, jitter: 0.4, status: 'Optimal' },
  { id: 'iad', name: 'Ashburn (us-east)', flag: '🇺🇸', ping: 9, jitter: 0.2, status: 'Optimal' },
  { id: 'lhr', name: 'London (uk-south)', flag: '🇬🇧', ping: 14, jitter: 0.3, status: 'Optimal' },
  { id: 'nrt', name: 'Tokyo (ap-northeast)', flag: '🇯🇵', ping: 26, jitter: 0.6, status: 'Optimal' },
  { id: 'sin', name: 'Singapore (ap-southeast)', flag: '🇸🇬', ping: 31, jitter: 0.5, status: 'Optimal' },
  { id: 'syd', name: 'Sydney (au-east)', flag: '🇦🇺', ping: 42, jitter: 0.8, status: 'Optimal' },
]

const CODE_EXAMPLES = {
  curl: `# Deploy a high-velocity edge node via Datacore REST API
curl -X POST https://api.datacore.run/v1/instances \\
  -H "Authorization: Bearer dc_live_89f02a4b81" \\
  -H "Content-Type: application/json" \\
  -d '{
    "tier": "rapid",
    "region": "global-anycast",
    "os": "ubuntu-24.04",
    "auto_backup": true
  }'

# Response: HTTP 201 Created
# { "status": "online", "ip": "185.220.101.44", "provision_ms": 41800 }`,

  node: `import { DatacoreClient } from '@datacore/sdk'

const datacore = new DatacoreClient({ apiKey: process.env.DATACORE_KEY })

// Provision dedicated KVM instance with Anycast routing
const instance = await datacore.instances.deploy({
  tier: 'rapid',
  region: 'global-anycast',
  image: 'ubuntu-24.04',
  sshKey: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIG...',
})

console.log(\`Server Online: \${instance.ip} [Latency: \${instance.ping}ms]\`)`,

  python: `import datacore

# Initialize authenticated Datacore API client
client = datacore.Client(api_key="dc_live_89f02a4b81")

# Create edge server with automated DDoS shielding
instance = client.instances.create(
    tier="rapid",
    region="global-anycast",
    image="ubuntu-24.04",
    backups=True
)

print(f"Node active: {instance.ipv4} (assigned /64 IPv6)")`,

  terraform: `# HashiCorp Terraform / OpenTofu Infrastructure as Code
resource "datacore_instance" "edge_cluster" {
  name        = "production-edge-gateway"
  tier        = "rapid"
  region      = "anycast-mesh"
  image       = "ubuntu-24-04"
  ddos_shield = true

  tags = {
    Environment = "production"
    ManagedBy   = "terraform"
  }
}`
}

const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME || 'Datacore'
const PANEL_URL = process.env.NEXT_PUBLIC_PANEL_URL || '/dashboard'

function fmtRam(mb: number) {
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} GB` : `${mb} MB`
}

export default function StorefrontPage() {
  const [data, setData] = useState<StoreData | null>(null)
  const [loadingPlans, setLoadingPlans] = useState(true)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [orderModalOpen, setOrderModalOpen] = useState(false)
  const [demoModalOpen, setDemoModalOpen] = useState(false)

  // Order modal state
  const [orderStep, setOrderStep] = useState<'form' | 'polling' | 'success'>('form')
  const [serverName, setServerName] = useState('')
  const [templateUuid, setTemplateUuid] = useState('')
  const [selectedCoin, setSelectedCoin] = useState('USDT')
  const [orderLoading, setOrderLoading] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [successInfo, setSuccessInfo] = useState<Record<string, string>>({})
  const [paymentDetails, setPaymentDetails] = useState<{
    linkUuid?: string
    checkoutUrl?: string
    payAddress?: string
    payAmount?: number | string
    payCurrency?: string
    qrCodeUrl?: string
    miniPanelUrl?: string
  } | null>(null)
  const [copiedDepositAddress, setCopiedDepositAddress] = useState(false)
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Interactive rapid interface showcase
  const [activeTab, setActiveTab] = useState<'telemetry' | 'instances' | 'terminal' | 'fabric'>('telemetry')
  const [codeLang, setCodeLang] = useState<'curl' | 'node' | 'python' | 'terraform'>('curl')
  const [copiedCode, setCopiedCode] = useState(false)
  const [pingSweeping, setPingSweeping] = useState(false)
  const [edgeRegions, setEdgeRegions] = useState(INITIAL_REGIONS)

  // Pricing calculator state
  const [pricingMode, setPricingMode] = useState<'tiers' | 'custom'>('tiers')
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'hourly'>('monthly')
  const [customCpu, setCustomCpu] = useState(4)
  const [customRam, setCustomRam] = useState(8)
  const [customDisk, setCustomDisk] = useState(120)

  // Demo modal state
  const [demoSubmitting, setDemoSubmitting] = useState(false)
  const [demoSuccess, setDemoSuccess] = useState(false)
  const [demoWorkload, setDemoWorkload] = useState('Edge Microservices')

  // Calculate dynamic custom price
  const customMonthlyPrice = useMemo(() => {
    // $2/vCPU + $1.75/GB RAM + $0.06/GB NVMe
    const raw = customCpu * 2 + customRam * 1.75 + customDisk * 0.06
    return Math.max(8, Math.round(raw))
  }, [customCpu, customRam, customDisk])

  const customHourlyPrice = useMemo(() => {
    return (customMonthlyPrice / 730).toFixed(4)
  }, [customMonthlyPrice])

  // Fetch plans from backend or fallback to Datacore defaults
  useEffect(() => {
    fetch('/api/plans')
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status}`)
        return r.json()
      })
      .then((d: StoreData) => {
        if (d && d.plans && d.plans.length > 0) {
          setData(d)
        } else {
          setData({ plans: DEFAULT_PLANS, templates: DEFAULT_TEMPLATES })
        }
      })
      .catch(() => {
        setData({ plans: DEFAULT_PLANS, templates: DEFAULT_TEMPLATES })
      })
      .finally(() => setLoadingPlans(false))
  }, [])

  // Handle plan selection
  const handleOpenDeploy = (plan: Plan) => {
    setSelectedPlan(plan)
    setServerName(`datacore-${plan.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Math.floor(100 + Math.random() * 900)}`)
    const templates = data?.templates || DEFAULT_TEMPLATES
    setTemplateUuid(templates[0]?.uuid || 'ubuntu-24-04')
    setOrderStep('form')
    setOrderError('')
    setPaymentDetails(null)
    setOrderModalOpen(true)
  }

  // Handle Deploy for Custom Builder
  const handleDeployCustom = () => {
    const customPlan: Plan = {
      vps_plan_id: 9999,
      name: `Custom Compute (${customCpu} Cores / ${customRam}GB / ${customDisk}GB)`,
      cpu: customCpu,
      ram: customRam * 1024,
      disk: customDisk,
      custom_price: customMonthlyPrice,
    }
    handleOpenDeploy(customPlan)
  }

  // Trigger live interactive ping sweep
  const handleRunPingSweep = () => {
    if (pingSweeping) return
    setPingSweeping(true)

    // Simulate progressive network sweep
    setTimeout(() => {
      setEdgeRegions((prev) =>
        prev.map((r) => {
          const jitterDelta = (Math.random() - 0.5) * 4
          const newPing = Math.max(6, Math.round(r.ping + jitterDelta))
          return {
            ...r,
            ping: newPing,
            jitter: Number((0.2 + Math.random() * 0.5).toFixed(1)),
          }
        })
      )
      setPingSweeping(false)
    }, 900)
  }

  // Handle Order creation with In-Page Crypto & Polling
  const handleCreateOrder = async () => {
    if (!selectedPlan) return
    setOrderLoading(true)
    setOrderError('')
    setPaymentDetails(null)

    try {
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan_id: selectedPlan.vps_plan_id,
          name: serverName || `server-${Date.now()}`,
          template_uuid: templateUuid,
          coin: selectedCoin,
          cpu: selectedPlan.cpu,
          ram: selectedPlan.ram,
          disk: selectedPlan.disk,
        }),
      })

      const json = await res.json()
      if (!res.ok) throw new Error(json.message || json.error || 'Failed to initialize deployment order')

      const linkUuid = json.link_uuid || json.uuid || json.order_id
      setPaymentDetails({
        linkUuid,
        checkoutUrl: json.checkout_url || json.hosted_url,
        payAddress: json.pay_address,
        payAmount: json.pay_amount,
        payCurrency: json.pay_currency || selectedCoin,
        qrCodeUrl: json.qr_code_url,
      })

      setOrderStep('polling')

      // Poll order status
      let attempts = 0
      if (pollTimerRef.current) clearInterval(pollTimerRef.current)

      pollTimerRef.current = setInterval(async () => {
        attempts++
        try {
          const stRes = await fetch(`/api/status/${encodeURIComponent(linkUuid)}`)
          const stData = await stRes.json()
          if (stData.status === 'completed') {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current)
            setSuccessInfo({
              'Instance ID': stData.server_id ? `#${stData.server_id}` : `dc-${linkUuid.slice(0, 8)}`,
              'Server Name': serverName || selectedPlan.name,
              'vCPU / RAM': `${selectedPlan.cpu} Cores / ${fmtRam(selectedPlan.ram)}`,
              'Storage': `${selectedPlan.disk} GB NVMe`,
              'Payment Status': 'Confirmed On-Chain',
              'Payment Engine': 'NOWPayments Crypto',
            })
            if (stData.mini_panel_url) {
              setPaymentDetails((prev) => ({ ...prev, miniPanelUrl: stData.mini_panel_url }))
            }
            setOrderStep('success')
          } else if (stData.status === 'failed') {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current)
            setOrderError('Payment expired or order failed. Please retry.')
            setOrderStep('form')
          } else if (stData.pay_address && !paymentDetails?.payAddress) {
            setPaymentDetails((prev) => ({
              ...prev,
              payAddress: stData.pay_address,
              payAmount: stData.pay_amount,
              payCurrency: stData.pay_currency,
              qrCodeUrl: stData.qr_code_url,
            }))
          }
        } catch {
          // Keep polling
        }

        if (attempts > 120) {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current)
          setOrderError('Payment confirmation timed out. If you sent crypto, check your dashboard or contact support.')
          setOrderStep('form')
        }
      }, 3000)
    } catch (err: any) {
      setOrderError(err.message || 'Payment initialization failed. Please check network connection.')
    } finally {
      setOrderLoading(false)
    }
  }

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2000)
  }

  const handleBookDemo = (e: React.FormEvent) => {
    e.preventDefault()
    setDemoSubmitting(true)
    setTimeout(() => {
      setDemoSubmitting(false)
      setDemoSuccess(true)
    }, 1200)
  }

  const plansList = data?.plans || DEFAULT_PLANS
  const templatesList = data?.templates || DEFAULT_TEMPLATES

  return (
    <div className="relative min-h-screen bg-[#040508] text-slate-100 font-sans selection:bg-[#7b39fc]/40 selection:text-white overflow-x-hidden">
      
      {/* ─── 3D Constellation & Background Telemetry ────────────────────── */}
      <HLSBackgroundVideo />

      {/* ─── Navigation Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#040508]/80 border-b border-white/[0.08] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Brand Logo */}
          <a href="/" className="flex items-center gap-3 group">
            <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#7b39fc] via-[#8c4eff] to-[#f87b52] p-[1px] shadow-[0_0_18px_rgba(123,57,252,0.45)] group-hover:shadow-[0_0_26px_rgba(123,57,252,0.7)] transition-all">
              <div className="w-full h-full bg-[#040508] rounded-[7px] flex items-center justify-center">
                <Zap className="w-4 h-4 text-[#8c4eff] group-hover:text-white transition-colors" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-manrope font-extrabold text-lg tracking-tight text-white">
                {BRAND_NAME}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono tracking-widest bg-white/[0.06] border border-white/[0.1] text-slate-400">
                v3.2
              </span>
            </div>
          </a>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold tracking-wide text-slate-300">
            <a href="#hero" className="hover:text-white transition-colors">Overview</a>
            <a href="#rapid-interface" className="hover:text-white transition-colors">Rapid Interface</a>
            <a href="#pricing" className="hover:text-white transition-colors">Compute & Pricing</a>
            <a href="#fabric" className="hover:text-white transition-colors">Anycast Fabric</a>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.08] text-[11px] font-mono text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>38 Regions Online</span>
            </div>

            <button
              onClick={() => setDemoModalOpen(true)}
              className="text-xs font-semibold text-slate-300 hover:text-white px-3.5 py-1.5 rounded-lg hover:bg-white/[0.06] transition-colors hidden sm:block cursor-pointer"
            >
              Demo Sandbox
            </button>

            <a
              href="#pricing"
              className="btn-purple px-4 py-2 rounded-lg text-xs font-semibold tracking-wide flex items-center gap-1.5 cursor-pointer shadow-lg active:scale-95"
            >
              <span>Deploy Node</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </a>
          </div>

        </div>
      </header>

      {/* ─── HERO SECTION ─────────────────────────────────────────────────── */}
      <section id="hero" className="relative pt-20 pb-20 md:pt-28 md:pb-28 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col items-center text-center">
          
          {/* Release Badge */}
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-6 inline-flex items-center"
          >
            <button
              onClick={() => setDemoModalOpen(true)}
              className="glass-pill group cursor-pointer inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full text-xs transition duration-300 hover:scale-[1.02]"
            >
              <span className="px-2 py-0.5 rounded-full bg-[#7b39fc] text-[10px] font-mono font-bold uppercase tracking-wider text-white shadow-[0_0_12px_rgba(123,57,252,0.5)]">
                v3.2 Release
              </span>
              <span className="text-slate-200 tracking-wide font-medium">
                Autonomous Anycast Orchestration is Live
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
            </button>
          </motion.div>

          {/* Unified High-Tech Headline (No AI-cliché serif) */}
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-manrope font-extrabold tracking-tight text-white mb-6 max-w-5xl leading-[1.06]"
          >
            Your Networks.{' '}
            <span className="block sm:inline text-transparent bg-clip-text bg-gradient-to-r from-white via-purple-200 to-[#8c4eff] drop-shadow-[0_0_40px_rgba(140,78,255,0.35)]">
              One Rapid Interface.
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="max-w-2xl text-base sm:text-lg text-slate-300 font-normal leading-relaxed mb-10 tracking-normal"
          >
            Orchestrate high-throughput edge nodes, automated cloud instances, and low-latency anycast routing across 38 global regions — in a single unified console.
          </motion.p>

          {/* Action CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto mb-14"
          >
            <a
              href="#pricing"
              className="btn-purple w-full sm:w-auto px-7 py-3.5 rounded-xl font-manrope font-semibold text-sm tracking-wide flex items-center justify-center gap-2 group cursor-pointer shadow-xl active:scale-95 transition-all"
            >
              <span>Deploy Cloud Node</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </a>

            <button
              onClick={() => setDemoModalOpen(true)}
              className="btn-navy w-full sm:w-auto px-7 py-3.5 rounded-xl font-manrope font-semibold text-sm tracking-wide flex items-center justify-center gap-2 group cursor-pointer active:scale-95 transition-all"
            >
              <Terminal className="w-4 h-4 text-[#8c4eff] group-hover:scale-110 transition-transform" />
              <span>Book Sandbox Walkthrough</span>
            </button>
          </motion.div>

          {/* High-Fidelity Metric Highlights */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 w-full max-w-4xl text-left"
          >
            <div className="glass-card p-4 rounded-xl border border-white/[0.08] hover:border-purple-500/40 transition-all">
              <div className="flex items-center gap-2 text-[#8c4eff] mb-1">
                <Globe className="w-4 h-4" />
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Global PoPs</span>
              </div>
              <div className="text-xl sm:text-2xl font-manrope font-bold text-white">38 Regions</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Tier-IV Anycast mesh</p>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08] hover:border-purple-500/40 transition-all">
              <div className="flex items-center gap-2 text-emerald-400 mb-1">
                <Zap className="w-4 h-4" />
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Boot Velocity</span>
              </div>
              <div className="text-xl sm:text-2xl font-manrope font-bold text-white">&lt; 45s Deploy</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Bare-metal KVM hypervisor</p>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08] hover:border-purple-500/40 transition-all">
              <div className="flex items-center gap-2 text-[#f87b52] mb-1">
                <Activity className="w-4 h-4" />
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Network Latency</span>
              </div>
              <div className="text-xl sm:text-2xl font-manrope font-bold text-white">11ms Median</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Direct fiber IP transit</p>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08] hover:border-purple-500/40 transition-all">
              <div className="flex items-center gap-2 text-purple-300 mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Web3 Checkout</span>
              </div>
              <div className="text-xl sm:text-2xl font-manrope font-bold text-white">On-Chain</div>
              <p className="text-[11px] text-slate-400 mt-0.5">USDT, SOL, BTC, Cards</p>
            </div>
          </motion.div>

        </div>
      </section>

      {/* ─── "RAPID INTERFACE" INTERACTIVE WORKSPACE ───────────────────────── */}
      <section id="rapid-interface" className="relative pb-24 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="w-full glow-line mb-12" />

          {/* Interactive Shell Window */}
          <div className="glass-card rounded-2xl overflow-hidden border border-white/[0.12] shadow-[0_25px_80px_rgba(0,0,0,0.85)]">
            
            {/* Titlebar */}
            <div className="px-5 py-3.5 bg-[#07090e]/95 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#ff5f56]/80 border border-[#e0443e]" />
                  <span className="w-3 h-3 rounded-full bg-[#ffbd2e]/80 border border-[#dea123]" />
                  <span className="w-3 h-3 rounded-full bg-[#27c93f]/80 border border-[#1aab29]" />
                </div>
                <div className="h-4 w-[1px] bg-white/10 mx-2" />
                <span className="font-mono text-xs text-slate-400 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[#8c4eff]" />
                  datacore-v3.2 // telemetry-matrix // anycast-mesh
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Live Sync Active
                </span>
              </div>
            </div>

            {/* Tab Navigation with Motion Slider */}
            <div className="px-4 pt-2.5 bg-[#090d16]/80 border-b border-white/[0.06] flex items-center gap-1 overflow-x-auto">
              {[
                { id: 'telemetry', label: 'Edge Telemetry & Latency', icon: Activity },
                { id: 'instances', label: 'Cloud Instances Hub', icon: Server },
                { id: 'terminal', label: 'CLI & Multi-SDK Engine', icon: Terminal },
                { id: 'fabric', label: 'Anycast Network Fabric', icon: Layers },
              ].map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`relative flex items-center gap-2 px-4 py-2.5 rounded-t-lg font-manrope text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.02]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#8c4eff]' : 'text-slate-500'}`} />
                    <span>{tab.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="activeTabUnderline"
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#8c4eff] shadow-[0_0_12px_rgba(140,78,255,0.8)]"
                      />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Tab 1: Live Edge Latency Matrix with Interactive Ping Sweep */}
            {activeTab === 'telemetry' && (
              <div className="p-6 bg-[#06080e]/90 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-manrope font-bold text-base text-white">
                      Global Edge Telemetry & Real-Time Ping Matrix
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Sub-millisecond packet routing via BGP Anycast mesh with Tier-1 IP transit.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleRunPingSweep}
                      disabled={pingSweeping}
                      className="px-3.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-xs font-mono text-slate-200 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-[#8c4eff] ${pingSweeping ? 'animate-spin' : ''}`} />
                      <span>{pingSweeping ? 'Sweeping Edge Nodes...' : 'Run Global Ping Sweep'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {edgeRegions.map((region) => (
                    <div
                      key={region.id}
                      className={`p-3.5 rounded-xl bg-white/[0.02] border transition-all flex items-center justify-between ${
                        pingSweeping ? 'border-[#8c4eff]/60 bg-[#8c4eff]/5' : 'border-white/[0.06] hover:border-white/[0.15]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{region.flag}</span>
                        <div>
                          <div className="text-xs font-semibold text-white">{region.name}</div>
                          <div className="text-[11px] font-mono text-slate-400">Jitter: {region.jitter}ms</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-mono font-bold text-[#8c4eff]">
                          {region.ping}ms
                        </div>
                        <div className="text-[10px] font-mono text-emerald-400 flex items-center justify-end gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          {region.status}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Animated Throughput & Packet Stream */}
                <div className="p-4 rounded-xl bg-black/50 border border-white/[0.06] flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Activity className="w-5 h-5 text-[#f87b52]" />
                    <div>
                      <div className="text-xs font-semibold text-white">Aggregated Mesh Throughput</div>
                      <div className="text-xs font-mono text-slate-400">10.4 Tbps Core Capacity • 0.00% Packet Loss</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 h-7">
                    {[45, 65, 38, 82, 58, 72, 49, 91, 63, 78, 52, 86, 96, 62, 74, 83, 67, 92, 54, 79, 88].map((h, i) => (
                      <motion.div
                        key={i}
                        animate={{ height: [`${h}%`, `${Math.max(25, (h + 15) % 100)}%`, `${h}%`] }}
                        transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.1, ease: 'easeInOut' }}
                        className="w-1 rounded-t bg-gradient-to-t from-[#7b39fc] to-[#f87b52] opacity-80"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Instances Hub */}
            {activeTab === 'instances' && (
              <div className="p-6 bg-[#06080e]/90 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-manrope font-bold text-base text-white">
                      Instant Cloud Instances Configuration
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      NVMe Gen4 enterprise SSD storage with dedicated KVM virtualization.
                    </p>
                  </div>
                  <a
                    href="#pricing"
                    className="btn-purple px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 w-fit"
                  >
                    <span>View Pricing Matrix</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {plansList.map((p, idx) => (
                    <div
                      key={p.vps_plan_id}
                      className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] hover:border-[#8c4eff]/50 hover:bg-white/[0.04] transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-white">{p.name}</span>
                          {idx === 1 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#8c4eff]/20 border border-[#8c4eff]/40 text-[#8c4eff]">
                              Popular
                            </span>
                          )}
                        </div>
                        <div className="text-2xl font-extrabold font-manrope text-white mb-3">
                          ${p.custom_price}
                          <span className="text-xs font-normal text-slate-400">/mo</span>
                        </div>
                        <div className="space-y-1.5 text-xs text-slate-300 font-mono">
                          <div className="flex items-center gap-2">
                            <Cpu className="w-3.5 h-3.5 text-[#8c4eff]" />
                            <span>{p.cpu} vCPU Core{p.cpu > 1 ? 's' : ''}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <HardDrive className="w-3.5 h-3.5 text-[#f87b52]" />
                            <span>{fmtRam(p.ram)} High-Speed RAM</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Activity className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{p.disk} GB NVMe SSD</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenDeploy(p)}
                        className="mt-4 w-full py-2 rounded-lg bg-white/[0.05] hover:bg-[#7b39fc] hover:text-white border border-white/[0.1] text-xs font-semibold text-slate-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Deploy Now</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 3: Multi-Language Terminal & API Engine */}
            {activeTab === 'terminal' && (
              <div className="p-6 bg-[#06080e]/90 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-manrope font-bold text-base text-white">
                      Automate with Datacore Multi-Language SDKs
                    </h3>
                    <p className="text-xs text-slate-400">
                      Provision, scale, and route traffic with idempotent JSON APIs or declarative Terraform.
                    </p>
                  </div>

                  {/* Language Selector */}
                  <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-lg border border-white/[0.08]">
                    {(['curl', 'node', 'python', 'terraform'] as const).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => setCodeLang(lang)}
                        className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-all cursor-pointer ${
                          codeLang === lang
                            ? 'bg-[#7b39fc] text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {lang === 'node' ? 'Node.js' : lang.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative rounded-xl bg-black/70 border border-white/[0.08] overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.06] bg-white/[0.02]">
                    <span className="text-[11px] font-mono text-slate-400">
                      {codeLang === 'curl' && 'bash / terminal'}
                      {codeLang === 'node' && 'typescript / node.js'}
                      {codeLang === 'python' && 'python 3.10+'}
                      {codeLang === 'terraform' && 'terraform / main.tf'}
                    </span>
                    <button
                      onClick={() => handleCopyCode(CODE_EXAMPLES[codeLang])}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-xs font-mono text-slate-200 transition-colors cursor-pointer"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#8c4eff]" />}
                      <span>{copiedCode ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>

                  <pre className="p-4 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto selection:bg-[#7b39fc]/30">
                    <code>{CODE_EXAMPLES[codeLang]}</code>
                  </pre>
                </div>
              </div>
            )}

            {/* Tab 4: Network Fabric Architecture */}
            {activeTab === 'fabric' && (
              <div className="p-6 bg-[#06080e]/90 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-manrope font-bold text-base text-white">
                      BGP Anycast Routing & Volumetric Shield Architecture
                    </h3>
                    <p className="text-xs text-slate-400">
                      Single global IP announced from all edge PoPs. Inbound packets hit the nearest Tier-1 node.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-purple-500/10 border border-purple-500/30 text-purple-300">
                    AS59620 Datacore Mesh
                  </span>
                </div>

                {/* Architecture Flow Diagram */}
                <div className="p-5 rounded-xl bg-black/60 border border-white/[0.08] space-y-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
                    Packet Lifecycle & Failover Topology
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.08]">
                      <div className="text-[10px] font-mono text-[#8c4eff] mb-1">01 / Ingestion</div>
                      <div className="text-xs font-bold text-white mb-1">Client Request</div>
                      <p className="text-[11px] text-slate-400">
                        Browser or API query hits closest Anycast edge PoP via BGP routing.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.08]">
                      <div className="text-[10px] font-mono text-[#f87b52] mb-1">02 / Scrubbing</div>
                      <div className="text-xs font-bold text-white mb-1">Inline DDoS Filter</div>
                      <p className="text-[11px] text-slate-400">
                        Multi-terabit volumetric scrubbing mitigates L3/L4 floods in &lt; 1.5 seconds.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.08]">
                      <div className="text-[10px] font-mono text-purple-400 mb-1">03 / Encapsulation</div>
                      <div className="text-xs font-bold text-white mb-1">Vertex Tunnel</div>
                      <p className="text-[11px] text-slate-400">
                        Zero-trust encrypted tunnel forwards sanitized traffic to compute host.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.08]">
                      <div className="text-[10px] font-mono text-emerald-400 mb-1">04 / Execution</div>
                      <div className="text-xs font-bold text-white mb-1">KVM Bare Metal</div>
                      <p className="text-[11px] text-slate-400">
                        Dedicated virtual server processes requests with sub-1ms container I/O.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08]">
                    <div className="flex items-center gap-2 text-[#8c4eff] font-semibold text-xs mb-1">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Volumetric DDoS Scrubbing</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Inline terabit filters scrub Layer 3, 4, and 7 attacks in under 1.5 seconds with zero dropped legitimate packets.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08]">
                    <div className="flex items-center gap-2 text-[#f87b52] font-semibold text-xs mb-1">
                      <Globe className="w-4 h-4" />
                      <span>Direct IX Peering</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Direct cross-connects with DE-CIX, AMS-IX, LINX, Equinix, and Tier-1 carriers eliminate transit hops.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08]">
                    <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs mb-1">
                      <Zap className="w-4 h-4" />
                      <span>Sub-150ms Automatic Failover</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      If an edge link experiences degradation, BGP automatically re-announces the IP route to the nearest healthy datacenter.
                    </p>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>
      </section>

      {/* ─── CLOUD INSTANCES & CUSTOM BUILDER ───────────────────────────────── */}
      <section id="pricing" className="relative py-20 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-manrope font-extrabold text-white tracking-tight">
              High-Velocity Compute
            </h2>
            <p className="text-slate-400 text-sm sm:text-base mt-3">
              Deploy pre-configured production nodes or dial in custom vCPU, RAM, and NVMe specs with real-time pricing.
            </p>

            {/* Toggle: Presets vs Custom Slider & Billing Mode */}
            <div className="mt-8 inline-flex flex-wrap items-center justify-center gap-3 p-1.5 rounded-xl bg-[#090d16] border border-white/[0.08]">
              <button
                onClick={() => setPricingMode('tiers')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  pricingMode === 'tiers'
                    ? 'bg-[#7b39fc] text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Standard Tiers
              </button>
              <button
                onClick={() => setPricingMode('custom')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  pricingMode === 'custom'
                    ? 'bg-[#7b39fc] text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Custom Spec Builder</span>
              </button>

              <div className="h-4 w-[1px] bg-white/10 mx-1 hidden sm:block" />

              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-lg">
                <button
                  onClick={() => setBillingPeriod('monthly')}
                  className={`px-3 py-1 rounded text-[11px] font-mono transition-all cursor-pointer ${
                    billingPeriod === 'monthly' ? 'bg-white/10 text-white font-bold' : 'text-slate-400'
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingPeriod('hourly')}
                  className={`px-3 py-1 rounded text-[11px] font-mono transition-all cursor-pointer ${
                    billingPeriod === 'hourly' ? 'bg-white/10 text-white font-bold' : 'text-slate-400'
                  }`}
                >
                  Hourly
                </button>
              </div>
            </div>
          </div>

          {/* View 1: Standard Preset Tiers */}
          {pricingMode === 'tiers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {plansList.map((plan, index) => {
                const isFeatured = index === 1 || plan.name.toLowerCase().includes('rapid')
                const displayPrice =
                  billingPeriod === 'monthly'
                    ? `$${plan.custom_price}`
                    : `$${(plan.custom_price / 730).toFixed(4)}`
                const periodLabel = billingPeriod === 'monthly' ? '/month' : '/hour'

                return (
                  <div
                    key={plan.vps_plan_id}
                    className={`glass-card glass-card-hover rounded-2xl p-6 flex flex-col justify-between relative ${
                      isFeatured ? 'border-[#8c4eff]/70 shadow-[0_0_40px_rgba(140,78,255,0.25)]' : 'border-white/[0.08]'
                    }`}
                  >
                    {isFeatured && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-gradient-to-r from-[#8c4eff] to-[#f87b52] text-white shadow-[0_0_15px_rgba(140,78,255,0.5)]">
                        Most Popular
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="font-manrope font-bold text-lg text-white">
                          {plan.name}
                        </span>
                        <Server className={`w-5 h-5 ${isFeatured ? 'text-[#8c4eff]' : 'text-slate-500'}`} />
                      </div>

                      <div className="flex items-baseline gap-1 mb-6">
                        <span className="text-4xl font-manrope font-extrabold text-white">
                          {displayPrice}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">{periodLabel}</span>
                      </div>

                      <div className="space-y-3 text-xs text-slate-300 font-medium pb-6 border-b border-white/[0.08]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Cpu className="w-3.5 h-3.5 text-[#8c4eff]" /> Compute
                          </span>
                          <span className="font-mono text-white">{plan.cpu} vCPU Core{plan.cpu > 1 ? 's' : ''}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <HardDrive className="w-3.5 h-3.5 text-[#f87b52]" /> Memory
                          </span>
                          <span className="font-mono text-white">{fmtRam(plan.ram)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Activity className="w-3.5 h-3.5 text-emerald-400" /> NVMe Disk
                          </span>
                          <span className="font-mono text-white">{plan.disk} GB Gen4</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-purple-400" /> Bandwidth
                          </span>
                          <span className="font-mono text-white">Unmetered 1Gbps</span>
                        </div>
                      </div>

                      <ul className="mt-6 space-y-2 text-xs text-slate-400">
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          <span>Dedicated IPv4 + /64 IPv6</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          <span>Full Root & SSH Key Access</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          <span>Automated DDoS Mitigation</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      onClick={() => handleOpenDeploy(plan)}
                      className={`mt-8 w-full py-3 rounded-xl font-manrope font-semibold text-xs tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        isFeatured ? 'btn-purple' : 'btn-navy hover:border-[#8c4eff]/50'
                      }`}
                    >
                      <span>Deploy Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* View 2: Custom Resource Slider Builder */}
          {pricingMode === 'custom' && (
            <div className="glass-card rounded-2xl p-6 sm:p-8 border border-[#8c4eff]/40 shadow-2xl max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                
                {/* Sliders Column */}
                <div className="md:col-span-2 space-y-6">
                  {/* vCPU Slider */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-mono font-semibold text-slate-300 flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-[#8c4eff]" />
                        <span>vCPU Compute Cores</span>
                      </label>
                      <span className="text-sm font-mono font-bold text-white bg-white/[0.06] px-2 py-0.5 rounded border border-white/[0.1]">
                        {customCpu} Cores
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="16"
                      step="1"
                      value={customCpu}
                      onChange={(e) => setCustomCpu(Number(e.target.value))}
                      className="w-full h-2 bg-black/60 rounded-lg appearance-none cursor-pointer accent-[#7b39fc]"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                      <span>1 Core</span>
                      <span>4 Cores</span>
                      <span>8 Cores</span>
                      <span>16 Cores</span>
                    </div>
                  </div>

                  {/* RAM Slider */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-mono font-semibold text-slate-300 flex items-center gap-2">
                        <HardDrive className="w-4 h-4 text-[#f87b52]" />
                        <span>High-Speed Memory (RAM)</span>
                      </label>
                      <span className="text-sm font-mono font-bold text-white bg-white/[0.06] px-2 py-0.5 rounded border border-white/[0.1]">
                        {customRam} GB
                      </span>
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="32"
                      step="2"
                      value={customRam}
                      onChange={(e) => setCustomRam(Number(e.target.value))}
                      className="w-full h-2 bg-black/60 rounded-lg appearance-none cursor-pointer accent-[#f87b52]"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                      <span>2 GB</span>
                      <span>8 GB</span>
                      <span>16 GB</span>
                      <span>32 GB</span>
                    </div>
                  </div>

                  {/* NVMe Disk Slider */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-mono font-semibold text-slate-300 flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-400" />
                        <span>Gen4 Enterprise NVMe Disk</span>
                      </label>
                      <span className="text-sm font-mono font-bold text-white bg-white/[0.06] px-2 py-0.5 rounded border border-white/[0.1]">
                        {customDisk} GB
                      </span>
                    </div>
                    <input
                      type="range"
                      min="25"
                      max="500"
                      step="25"
                      value={customDisk}
                      onChange={(e) => setCustomDisk(Number(e.target.value))}
                      className="w-full h-2 bg-black/60 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                      <span>25 GB</span>
                      <span>120 GB</span>
                      <span>250 GB</span>
                      <span>500 GB</span>
                    </div>
                  </div>
                </div>

                {/* Summary & Deploy Column */}
                <div className="p-5 rounded-xl bg-black/50 border border-white/[0.08] flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                      Calculated Rate
                    </div>
                    <div className="text-3xl font-manrope font-extrabold text-white">
                      {billingPeriod === 'monthly' ? `$${customMonthlyPrice}` : `$${customHourlyPrice}`}
                      <span className="text-xs font-normal text-slate-400 font-mono ml-1">
                        {billingPeriod === 'monthly' ? '/month' : '/hour'}
                      </span>
                    </div>

                    <div className="space-y-2 mt-5 text-xs text-slate-300 font-mono border-t border-white/[0.08] pt-4">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Compute:</span>
                        <span>{customCpu} vCPU</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Memory:</span>
                        <span>{customRam} GB RAM</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Storage:</span>
                        <span>{customDisk} GB NVMe</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Transit:</span>
                        <span className="text-emerald-400">Unmetered 1G</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleDeployCustom}
                    className="btn-purple w-full py-3 rounded-xl font-manrope font-semibold text-xs tracking-wide flex items-center justify-center gap-2 mt-6 cursor-pointer shadow-lg active:scale-95"
                  >
                    <span>Deploy Custom Node</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

              </div>
            </div>
          )}

        </div>
      </section>

      {/* ─── FOOTER ────────────────────────────────────────────────────────── */}
      <footer className="relative border-t border-white/[0.08] bg-[#030407] py-12 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#7b39fc] to-[#f87b52] flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-manrope font-bold text-sm text-white">
              {BRAND_NAME}
            </span>
            <span className="text-xs text-slate-500">© 2026 Datacore Networks. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6 text-xs text-slate-400 font-medium">
            <a href="#hero" className="hover:text-white transition-colors">Overview</a>
            <a href="#rapid-interface" className="hover:text-white transition-colors">Interface</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href={PANEL_URL} className="hover:text-white transition-colors">Console</a>
          </div>
        </div>
      </footer>

      {/* ─── DEPLOYMENT & PAYMENT MODAL ────────────────────────────────────── */}
      {orderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="glass-card rounded-2xl w-full max-w-lg border border-white/[0.15] shadow-2xl p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => {
                setOrderModalOpen(false)
                if (pollTimerRef.current) clearInterval(pollTimerRef.current)
              }}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Step 1: Form */}
            {orderStep === 'form' && (
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#8c4eff] uppercase tracking-wider mb-1">
                  <Zap className="w-3.5 h-3.5" /> Rapid Provisioning
                </div>
                <h3 className="text-xl sm:text-2xl font-manrope font-bold text-white mb-1">
                  Deploy {selectedPlan?.name}
                </h3>
                <p className="text-xs text-slate-400 mb-6">
                  ${selectedPlan?.custom_price}/mo • {selectedPlan?.cpu} vCPU • {selectedPlan ? fmtRam(selectedPlan.ram) : ''} RAM • {selectedPlan?.disk} GB NVMe
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Server Hostname
                    </label>
                    <input
                      type="text"
                      value={serverName}
                      onChange={(e) => setServerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-black/50 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#7b39fc] transition-colors font-mono"
                      placeholder="e.g. edge-node-01"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Operating System
                    </label>
                    <select
                      value={templateUuid}
                      onChange={(e) => setTemplateUuid(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-black/50 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#7b39fc] transition-colors"
                    >
                      {templatesList.map((t) => (
                        <option key={t.uuid} value={t.uuid} className="bg-[#0b0f19]">
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Payment Gateway (Instant Crypto Verification)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {COINS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCoin(c.id)}
                          className={`p-2.5 rounded-lg border text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                            selectedCoin === c.id
                              ? 'border-[#7b39fc] bg-[#7b39fc]/15 text-white shadow-[0_0_15px_rgba(123,57,252,0.3)]'
                              : 'border-white/[0.08] bg-black/30 text-slate-400 hover:border-white/20'
                          }`}
                        >
                          <span className="text-base" style={{ color: c.color }}>{c.sym}</span>
                          <span>{c.id}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {orderError && (
                  <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400">
                    {orderError}
                  </div>
                )}

                <div className="mt-8">
                  <button
                    onClick={handleCreateOrder}
                    disabled={orderLoading}
                    className="btn-purple w-full py-3 rounded-xl font-manrope font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {orderLoading ? (
                      <span className="inline-flex items-center gap-2">
                        <Activity className="w-4 h-4 animate-spin" />
                        Generating Payment Invoice...
                      </span>
                    ) : (
                      <>
                        <span>Continue to Payment (${selectedPlan?.custom_price})</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: In-Page Crypto Pay & Polling */}
            {orderStep === 'polling' && (
              <div className="py-2 space-y-4">
                <div className="text-center">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#7b39fc]/20 border border-[#7b39fc]/40 text-[#f87b52] text-[11px] font-mono mb-2">
                    <Radio className="w-3.5 h-3.5 animate-pulse text-[#7b39fc]" />
                    <span>NOWPAYMENTS DIRECT CRYPTO GATEWAY</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-manrope font-bold text-white">
                    {paymentDetails?.payAmount
                      ? `Send ${paymentDetails.payAmount} ${paymentDetails.payCurrency?.toUpperCase()}`
                      : 'Awaiting On-Chain Payment'}
                  </h3>
                  <p className="text-xs text-slate-300 max-w-sm mx-auto mt-1">
                    Scan the QR code or transfer the exact amount to the verified deposit address below.
                  </p>
                </div>

                {paymentDetails?.payAddress ? (
                  <div className="space-y-3">
                    {/* QR Code & Pay Amount Banner */}
                    <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-black/60 border border-white/[0.1]">
                      <div className="bg-white p-2 rounded-lg shadow-lg flex-shrink-0">
                        <img
                          src={
                            paymentDetails.qrCodeUrl ||
                            `https://api.qrserver.com/v1/create-qr-code/?size=112x112&data=${encodeURIComponent(paymentDetails.payAddress)}`
                          }
                          alt="Deposit QR"
                          className="w-28 h-28 object-contain"
                        />
                      </div>

                      <div className="space-y-2 flex-1 text-left w-full">
                        <div>
                          <span className="text-[10px] uppercase font-mono text-slate-400">Total Due</span>
                          <div className="text-lg font-bold text-emerald-400 font-mono flex items-center gap-1.5">
                            <span>{paymentDetails.payAmount}</span>
                            <span className="text-xs uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-300">
                              {paymentDetails.payCurrency?.toUpperCase()}
                            </span>
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] uppercase font-mono text-slate-400">Deposit Address</span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] font-mono text-slate-200 bg-white/[0.04] p-1.5 rounded border border-white/[0.08] break-all select-all flex-1">
                              {paymentDetails.payAddress}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(paymentDetails.payAddress || '')
                                setCopiedDepositAddress(true)
                                setTimeout(() => setCopiedDepositAddress(false), 2000)
                              }}
                              className="p-2 rounded-lg bg-white/[0.08] hover:bg-[#7b39fc] text-white transition-colors flex-shrink-0 cursor-pointer"
                              title="Copy Address"
                            >
                              {copiedDepositAddress ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-[11px] text-yellow-300 flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" />
                      <span>Send ONLY {paymentDetails.payCurrency?.toUpperCase()} to this address. Provisions instantly upon 1 blockchain confirmation.</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-1">
                      <div className="flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-[#7b39fc] animate-spin" />
                        <span>Mempool listener active (checks every 3s)...</span>
                      </div>
                      {paymentDetails.checkoutUrl && (
                        <a
                          href={paymentDetails.checkoutUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#f87b52] hover:underline flex items-center gap-1"
                        >
                          <span>Hosted Invoice</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-[#7b39fc]/20 border border-[#7b39fc]/40 mx-auto flex items-center justify-center animate-pulse">
                      <Activity className="w-6 h-6 text-[#7b39fc] animate-spin" />
                    </div>
                    <div className="text-[11px] font-mono text-[#f87b52] animate-pulse">
                      Checking blockchain every 3 seconds...
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Success */}
            {orderStep === 'success' && (
              <div className="py-4 space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="text-center">
                  <h3 className="text-2xl font-manrope font-bold text-white">
                    Node is Live & Running!
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Your virtual server has been initialized and assigned dedicated edge routing.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-black/50 border border-white/[0.08] space-y-2 text-xs font-mono">
                  {Object.entries(successInfo).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between py-1 border-b border-white/[0.04]">
                      <span className="text-slate-400">{k}:</span>
                      <span className="text-white font-semibold">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  {paymentDetails?.miniPanelUrl ? (
                    <a
                      href={paymentDetails.miniPanelUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-purple flex-1 py-2.5 rounded-xl font-semibold text-xs text-center flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Launch Mini Panel</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <a
                      href={PANEL_URL}
                      className="btn-purple flex-1 py-2.5 rounded-xl font-semibold text-xs text-center flex items-center justify-center gap-1.5"
                    >
                      <span>Manage in Dashboard</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    onClick={() => {
                      setOrderModalOpen(false)
                      setPaymentDetails(null)
                    }}
                    className="btn-navy px-4 py-2.5 rounded-xl font-semibold text-xs cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* ─── "BOOK A FREE DEMO" MODAL ──────────────────────────────────────── */}
      {demoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="glass-card rounded-2xl w-full max-w-md border border-white/[0.15] shadow-2xl p-6 sm:p-8 relative">
            
            <button
              onClick={() => setDemoModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {!demoSuccess ? (
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#f87b52] uppercase tracking-wider mb-1">
                  <Calendar className="w-3.5 h-3.5" /> Datacore v3.2 Experience
                </div>
                <h3 className="text-2xl font-manrope font-bold text-white mb-2">
                  Book a Free Demo
                </h3>
                <p className="text-xs text-slate-300 mb-6">
                  Schedule a 15-minute live technical walkthrough of Datacore's rapid interface, or spin up an instant sandbox node.
                </p>

                <form onSubmit={handleBookDemo} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Work email</label>
                    <input
                      type="email"
                      required
                      placeholder="engineer@company.com"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-black/50 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#7b39fc] transition-colors font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Target Workload</label>
                    <select
                      value={demoWorkload}
                      onChange={(e) => setDemoWorkload(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-black/50 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#7b39fc] transition-colors"
                    >
                      <option value="Edge Microservices" className="bg-[#0b0f19]">Edge Microservices & API Gateway</option>
                      <option value="Gaming & Voice Servers" className="bg-[#0b0f19]">High-Tick Gaming & Voice Nodes</option>
                      <option value="Anycast Proxy & CDN" className="bg-[#0b0f19]">Global Anycast Proxy & CDN</option>
                      <option value="AI & LLM Inference" className="bg-[#0b0f19]">GPU & High-Compute AI Workloads</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={demoSubmitting}
                    className="btn-purple w-full py-3 rounded-xl font-manrope font-semibold text-sm flex items-center justify-center gap-2 mt-6 cursor-pointer"
                  >
                    {demoSubmitting ? (
                      <span>Scheduling session...</span>
                    ) : (
                      <>
                        <span>Confirm Free Demo</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#7b39fc] to-[#f87b52] mx-auto flex items-center justify-center">
                  <Check className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-manrope font-bold text-white">
                  Demo Confirmed!
                </h3>
                <p className="text-xs text-slate-300">
                  We've reserved your session for <span className="text-[#f87b52] font-semibold">{demoWorkload}</span>. A calendar invitation with sandbox credentials has been dispatched.
                </p>
                <button
                  onClick={() => {
                    setDemoSuccess(false)
                    setDemoModalOpen(false)
                  }}
                  className="btn-purple px-6 py-2.5 rounded-xl font-semibold text-xs mt-4 cursor-pointer"
                >
                  Return to Interface
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  )
}
