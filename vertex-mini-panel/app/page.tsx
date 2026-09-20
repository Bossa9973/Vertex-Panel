'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Server,
  Power,
  RefreshCw,
  Square,
  Terminal,
  RotateCcw,
  Cpu,
  MemoryStick,
  HardDrive,
  Wifi,
  ExternalLink,
  AlertTriangle,
  CheckCircle,
  Loader2,
  ShieldCheck,
  Clock,
} from 'lucide-react'

// ─── Env / brand ─────────────────────────────────────────────────────────────
const BRAND_NAME    = process.env.NEXT_PUBLIC_BRAND_NAME   || 'VPS Panel'
const BRAND_COLOR   = process.env.NEXT_PUBLIC_BRAND_COLOR  || '#7c3aed'
const BRAND_LOGO    = process.env.NEXT_PUBLIC_BRAND_LOGO_URL || ''
const SUPPORT_LINK  = process.env.NEXT_PUBLIC_SUPPORT_LINK || ''
const PANEL_URL     = process.env.NEXT_PUBLIC_PANEL_URL    || ''

// ─── Types ────────────────────────────────────────────────────────────────────
interface ServerInfo {
  id: number
  name: string
  status: string | null
  expires_at: string | null
  cpu: number
  ram_mb: number
  disk_gb: number
}

interface TokenInfo {
  expires_at: string | null
  label: string | null
}

interface StateData {
  state: 'running' | 'stopped' | 'unknown'
  cpu_used: number
  uptime: number
  mem_used: number
  mem_total: number
}

interface ConsoleData {
  type: 'novnc' | 'coterm'
  ticket?: string
  node?: string
  vmid?: number
  fqdn?: string
  port?: number
  message?: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtUptime(seconds: number): string {
  if (!seconds) return '—'
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function fmtRam(mb: number): string {
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} GB` : `${mb} MB`
}

function buildNoVncUrl(c: ConsoleData): string {
  const proto = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss' : 'ws'
  const query = new URLSearchParams({
    host:     c.fqdn || '',
    port:     String(c.port || 8006),
    encrypt:  '1',
    password: c.ticket || '',
    path:     `api2/json/nodes/${c.node}/qemu/${c.vmid}/vncwebsocket?port=${c.port}&vncticket=${encodeURIComponent(c.ticket || '')}`,
    autoconnect: '1',
    resize: 'scale',
  })
  // Use Proxmox's built-in noVNC at the node's port
  return `https://${c.fqdn}:${c.port || 8006}/?${query.toString()}`
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function MiniPanel() {
  const [token, setToken]           = useState<string | null>(null)
  const [server, setServer]         = useState<ServerInfo | null>(null)
  const [tokenInfo, setTokenInfo]   = useState<TokenInfo | null>(null)
  const [state, setState]           = useState<StateData | null>(null)
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState<string | null>(null)
  const [powerLoading, setPowerLoading] = useState(false)
  const [powerMsg, setPowerMsg]     = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [consoleData, setConsoleData]   = useState<ConsoleData | null>(null)
  const [consoleLoading, setConsoleLoading] = useState(false)
  const [showConsole, setShowConsole]   = useState(false)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Extract token from URL ───────────────────────────────────────────────────
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const t = params.get('token')
    if (t) {
      setToken(t)
    } else {
      setError('No access token found in URL. Your link may be incomplete.')
      setLoading(false)
    }
  }, [])

  // ── Fetch server info ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!token) return
    fetch(`/api/server/${token}`)
      .then(r => r.json())
      .then(data => {
        if (data.server) {
          setServer(data.server)
          setTokenInfo(data.token)
        } else {
          setError(data.message || 'Invalid or expired token.')
        }
      })
      .catch(() => setError('Unable to connect to the control plane.'))
      .finally(() => setLoading(false))
  }, [token])

  // ── Fetch state (live polling) ───────────────────────────────────────────────
  const fetchState = useCallback(() => {
    if (!token) return
    fetch(`/api/server/${token}/state`)
      .then(r => r.json())
      .then(data => { if (data.state) setState(data) })
      .catch(() => {})
  }, [token])

  useEffect(() => {
    if (!token || !server) return
    fetchState()
    pollRef.current = setInterval(fetchState, 5000)
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [token, server, fetchState])

  // ── Power action ─────────────────────────────────────────────────────────────
  const sendPower = async (action: 'start' | 'stop' | 'restart' | 'reset') => {
    if (powerLoading) return
    setPowerLoading(true)
    setPowerMsg(null)
    try {
      const res = await fetch(`/api/server/${token}/power`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      const data = await res.json()
      if (res.ok) {
        setPowerMsg({ type: 'success', text: `${action.charAt(0).toUpperCase() + action.slice(1)} command sent.` })
        // Refetch state after 2s
        setTimeout(fetchState, 2000)
        setTimeout(fetchState, 5000)
      } else {
        setPowerMsg({ type: 'error', text: data.message || 'Power action failed.' })
      }
    } catch {
      setPowerMsg({ type: 'error', text: 'Network error — could not reach control plane.' })
    } finally {
      setPowerLoading(false)
      setTimeout(() => setPowerMsg(null), 5000)
    }
  }

  // ── Console ──────────────────────────────────────────────────────────────────
  const launchConsole = async () => {
    if (consoleLoading) return
    setConsoleLoading(true)
    try {
      const res = await fetch(`/api/server/${token}/console`, { method: 'POST' })
      const data: ConsoleData = await res.json()
      if (res.ok && data.type) {
        setConsoleData(data)
        if (data.type === 'novnc') {
          setShowConsole(true)
        } else {
          // Coterm or unsupported — open in new tab
          window.open(PANEL_URL || '#', '_blank')
        }
      } else {
        setPowerMsg({ type: 'error', text: (data as { message?: string }).message || 'Console unavailable.' })
        setTimeout(() => setPowerMsg(null), 5000)
      }
    } catch {
      setPowerMsg({ type: 'error', text: 'Failed to start console session.' })
      setTimeout(() => setPowerMsg(null), 5000)
    } finally {
      setConsoleLoading(false)
    }
  }

  // ─── Brand color injection ───────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.style.setProperty('--brand', BRAND_COLOR)
    // Compute glow from brand color
    const hex = BRAND_COLOR.replace('#', '')
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    document.documentElement.style.setProperty('--brand-glow', `rgba(${r},${g},${b},0.35)`)
  }, [])

  // ─── Render states ───────────────────────────────────────────────────────────

  if (loading) return <SkeletonScreen />

  if (error) return <GateScreen message={error} />

  const isRunning = state?.state === 'running'
  const isStopped = state?.state === 'stopped'
  const cpuPct    = state ? Math.round((state.cpu_used || 0) * 100) : 0
  const ramPct    = state?.mem_total ? Math.round((state.mem_used / state.mem_total) * 100) : 0

  return (
    <div className="panel-wrap">
      {/* ── Navbar ── */}
      <nav className="navbar">
        <div className="navbar-brand">
          {BRAND_LOGO
            ? <img src={BRAND_LOGO} alt={BRAND_NAME} style={{ height: 24, objectFit: 'contain' }} />
            : <><div className="brand-dot" />{BRAND_NAME}</>
          }
        </div>
        <div className="navbar-links">
          {SUPPORT_LINK && (
            <a href={SUPPORT_LINK} target="_blank" rel="noreferrer" className="btn-ghost">
              <Wifi size={13} /> Support
            </a>
          )}
          {PANEL_URL && (
            <a href={PANEL_URL} target="_blank" rel="noreferrer" className="btn-ghost">
              <ExternalLink size={13} /> Full Panel
            </a>
          )}
        </div>
      </nav>

      {/* ── Main ── */}
      <main className="main">

        {/* Server hero */}
        <div className="server-hero">
          <div className="server-name">{server!.name}</div>
          <div className="server-meta">
            <span className="meta-item">
              <Server size={13} />
              {server!.cpu} vCPU · {fmtRam(server!.ram_mb)} RAM · {server!.disk_gb} GB Disk
            </span>
            {server!.expires_at && (
              <span className="meta-item">
                <Clock size={13} />
                Expires {new Date(server!.expires_at).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>

        {/* Status + Resources */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Server Status</span>
            <StateIndicator state={state?.state} />
          </div>

          <div className="stat-grid">
            <div className="stat-box">
              <div className="stat-label">Uptime</div>
              <div className="stat-value" style={{ fontSize: 16 }}>
                {state ? fmtUptime(state.uptime) : '—'}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">CPU Usage</div>
              <div className="stat-value">{cpuPct}%</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">RAM Usage</div>
              <div className="stat-value">{ramPct}%</div>
            </div>
          </div>

          {state && (state.mem_total > 0 || state.cpu_used > 0) && (
            <div className="resource-row" style={{ marginTop: 16 }}>
              <ResourceBar label="CPU" pct={cpuPct} />
              <ResourceBar label="RAM" pct={ramPct} />
            </div>
          )}
        </div>

        {/* Power control */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Power Control</span>
            <ShieldCheck size={14} color="var(--text-muted)" />
          </div>

          {powerMsg && (
            <div className={`alert alert-${powerMsg.type === 'success' ? 'success' : 'error'}`} style={{ marginBottom: 14 }}>
              {powerMsg.type === 'success'
                ? <CheckCircle size={15} />
                : <AlertTriangle size={15} />}
              {powerMsg.text}
            </div>
          )}

          <div className="power-row">
            <button
              className="btn btn-green"
              onClick={() => sendPower('start')}
              disabled={powerLoading || isRunning}
              title="Boot the server"
            >
              {powerLoading ? <Loader2 size={14} className="spin" /> : <Power size={14} />}
              Start
            </button>

            <button
              className="btn btn-red"
              onClick={() => sendPower('stop')}
              disabled={powerLoading || isStopped}
              title="Graceful shutdown"
            >
              {powerLoading ? <Loader2 size={14} className="spin" /> : <Square size={14} />}
              Stop
            </button>

            <button
              className="btn btn-amber"
              onClick={() => sendPower('restart')}
              disabled={powerLoading || isStopped}
              title="Graceful reboot"
            >
              {powerLoading ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
              Restart
            </button>

            <button
              className="btn btn-amber"
              onClick={() => sendPower('reset')}
              disabled={powerLoading || isStopped}
              title="Hard reset (force)"
              style={{ opacity: 0.7 }}
            >
              {powerLoading ? <Loader2 size={14} className="spin" /> : <RotateCcw size={14} />}
              Force Reset
            </button>
          </div>
        </div>

        {/* Console */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Console Access</span>
          </div>

          {!showConsole ? (
            <div className="console-wrap">
              <div className="console-placeholder">
                <Terminal size={36} />
                <p>Browser-based console.<br />No SSH required.</p>
                <button
                  className="btn btn-brand"
                  onClick={launchConsole}
                  disabled={consoleLoading || isStopped}
                  style={{ background: BRAND_COLOR }}
                >
                  {consoleLoading
                    ? <><Loader2 size={14} className="spin" /> Connecting…</>
                    : <><Terminal size={14} /> Launch Console</>}
                </button>
                {isStopped && (
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    Start the server first to access the console.
                  </p>
                )}
              </div>
            </div>
          ) : consoleData?.type === 'novnc' ? (
            <div>
              <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  className="btn-ghost"
                  onClick={() => { setShowConsole(false); setConsoleData(null) }}
                  style={{ fontSize: 12 }}
                >
                  ✕ Close Console
                </button>
                <button
                  className="btn-ghost"
                  onClick={() => window.open(buildNoVncUrl(consoleData), '_blank')}
                  style={{ fontSize: 12 }}
                >
                  <ExternalLink size={11} /> Pop Out
                </button>
              </div>
              <div className="console-wrap">
                <iframe
                  className="novnc-frame"
                  src={buildNoVncUrl(consoleData)}
                  title="VPS Console"
                  allowFullScreen
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Token expiry notice */}
        {tokenInfo?.expires_at && (() => {
          const daysLeft = Math.ceil(
            (new Date(tokenInfo.expires_at).getTime() - Date.now()) / 86400000
          )
          if (daysLeft <= 7 && daysLeft > 0) {
            return (
              <div className="alert alert-warn">
                <AlertTriangle size={15} />
                Your panel access expires in {daysLeft} day{daysLeft !== 1 ? 's' : ''}.
                Contact your provider to renew.
              </div>
            )
          }
          if (daysLeft <= 0) {
            return (
              <div className="alert alert-error">
                <AlertTriangle size={15} />
                Your panel access link has expired. Contact your provider.
              </div>
            )
          }
          return null
        })()}

      </main>

      {/* ── Footer ── */}
      <footer className="footer">
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <ShieldCheck size={12} />
          Secured by {BRAND_NAME} · Powered by Vertex
        </span>
      </footer>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StateIndicator({ state }: { state?: string }) {
  if (!state || state === 'unknown') {
    return <div className="status-badge loading"><div className="dot" /> Loading…</div>
  }
  if (state === 'running') {
    return <div className="status-badge running"><div className="dot" /> Running</div>
  }
  return <div className="status-badge stopped"><div className="dot" /> Stopped</div>
}

function ResourceBar({ label, pct }: { label: string; pct: number }) {
  const color =
    pct > 90 ? 'var(--red)' :
    pct > 70 ? 'var(--amber)' :
    'var(--brand)'

  return (
    <div className="res-item">
      <div className="res-label-row">
        <span>{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="res-bar-track">
        <div className="res-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

function GateScreen({ message }: { message: string }) {
  return (
    <div className="gate-screen">
      <div className="gate-box">
        <AlertTriangle size={40} color="#ef4444" />
        <h2>Access Denied</h2>
        <p>{message}</p>
        {SUPPORT_LINK && (
          <a
            href={SUPPORT_LINK}
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost"
            style={{ marginTop: 20, display: 'inline-flex' }}
          >
            <Wifi size={13} /> Contact Support
          </a>
        )}
      </div>
    </div>
  )
}

function SkeletonScreen() {
  return (
    <div className="panel-wrap">
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="brand-dot" />
          <div className="skeleton" style={{ width: 80, height: 14, borderRadius: 4 }} />
        </div>
      </nav>
      <main className="main">
        <div style={{ marginBottom: 24 }}>
          <div className="skeleton" style={{ width: 220, height: 28, marginBottom: 10 }} />
          <div className="skeleton" style={{ width: 300, height: 14 }} />
        </div>
        <div className="card">
          <div className="skeleton" style={{ width: '100%', height: 100, borderRadius: 10 }} />
        </div>
        <div className="card">
          <div className="skeleton" style={{ width: '100%', height: 60, borderRadius: 10 }} />
        </div>
        <div className="card">
          <div className="skeleton" style={{ width: '100%', height: 200, borderRadius: 10 }} />
        </div>
      </main>
    </div>
  )
}
