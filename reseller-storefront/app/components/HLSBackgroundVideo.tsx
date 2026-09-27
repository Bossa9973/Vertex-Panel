'use client'

import React, { useEffect, useRef, useState, useCallback } from 'react'
import Hls from 'hls.js'
import { Play, Pause, Radio, Volume2, VolumeX, ShieldCheck } from 'lucide-react'

interface HLSBackgroundVideoProps {
  streamUrl?: string
  fallbackVideoUrl?: string
}

interface Node3D {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  radius: number
  color: string
  baseAlpha: number
}

interface Packet {
  fromIndex: number
  toIndex: number
  progress: number
  speed: number
  color: string
}

export default function HLSBackgroundVideo({
  streamUrl = '',
  fallbackVideoUrl = ''
}: HLSBackgroundVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mousePosRef = useRef({ x: -1000, y: -1000 })
  const [isPlaying, setIsPlaying] = useState(true)
  const [isMuted, setIsMuted] = useState(true)
  const [isLiveStream, setIsLiveStream] = useState(false)
  const [videoLoaded, setVideoLoaded] = useState(false)

  // Initialize HLS video if streamUrl is valid
  useEffect(() => {
    const video = videoRef.current
    if (!video || !streamUrl) return

    let hls: Hls | null = null

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
      })

      hls.loadSource(streamUrl)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLiveStream(true)
        setVideoLoaded(true)
        video.play().catch(() => {})
      })

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls?.startLoad()
              break
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls?.recoverMediaError()
              break
            default:
              hls?.destroy()
              if (fallbackVideoUrl) {
                video.src = fallbackVideoUrl
                video.play().catch(() => {})
              }
              break
          }
        }
      })
    } else if (video.canPlayType('application/x-mpegURL')) {
      video.src = streamUrl
      video.addEventListener('loadedmetadata', () => {
        setIsLiveStream(true)
        setVideoLoaded(true)
        video.play().catch(() => {})
      })
    } else if (fallbackVideoUrl) {
      video.src = fallbackVideoUrl
      video.play().catch(() => {})
    }

    return () => {
      if (hls) hls.destroy()
    }
  }, [streamUrl, fallbackVideoUrl])

  // Mouse interaction listener
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mousePosRef.current = { x: e.clientX, y: e.clientY }
    }
    const handleMouseLeave = () => {
      mousePosRef.current = { x: -1000, y: -1000 }
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseleave', handleMouseLeave)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [])

  // 3D Telemetry & Anycast Constellation Canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number
    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const handleResize = () => {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', handleResize)

    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mediaQuery.matches) {
      return () => window.removeEventListener('resize', handleResize)
    }

    // Initialize 3D Network Nodes
    const numNodes = Math.min(65, Math.floor(width / 24))
    const nodes: Node3D[] = Array.from({ length: numNodes }, () => {
      const isOrange = Math.random() < 0.28
      return {
        x: (Math.random() - 0.5) * width * 1.2,
        y: (Math.random() - 0.5) * height * 1.2,
        z: Math.random() * 800 + 200,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        vz: (Math.random() - 0.5) * 0.3,
        radius: Math.random() * 2 + 1.2,
        color: isOrange ? '#f87b52' : '#8c4eff',
        baseAlpha: Math.random() * 0.4 + 0.3,
      }
    })

    // Active Data Packets traveling along lines
    const packets: Packet[] = []
    const spawnPacket = () => {
      if (nodes.length < 2 || packets.length > 18) return
      const fromIndex = Math.floor(Math.random() * nodes.length)
      let toIndex = Math.floor(Math.random() * nodes.length)
      if (fromIndex === toIndex) toIndex = (toIndex + 1) % nodes.length

      packets.push({
        fromIndex,
        toIndex,
        progress: 0,
        speed: 0.008 + Math.random() * 0.015,
        color: Math.random() > 0.4 ? '#8c4eff' : '#f87b52',
      })
    }

    let frameCount = 0

    const render = () => {
      ctx.clearRect(0, 0, width, height)
      frameCount++

      if (frameCount % 45 === 0) {
        spawnPacket()
      }

      const fov = 450
      const centerX = width / 2
      const centerY = height / 2
      const mouse = mousePosRef.current

      // Project nodes to 2D
      const projected = nodes.map((node) => {
        // Move nodes
        node.x += node.vx
        node.y += node.vy
        node.z += node.vz

        // Mouse subtle repulsion
        const screenX = centerX + (node.x * fov) / node.z
        const screenY = centerY + (node.y * fov) / node.z
        const dx = screenX - mouse.x
        const dy = screenY - mouse.y
        const distToMouse = Math.sqrt(dx * dx + dy * dy)

        if (distToMouse < 180 && distToMouse > 0) {
          const force = (1 - distToMouse / 180) * 1.5
          node.x += (dx / distToMouse) * force * 1.2
          node.y += (dy / distToMouse) * force * 1.2
        }

        // Boundary wrap in 3D
        const maxExtentX = (width / 2) * 1.4
        const maxExtentY = (height / 2) * 1.4
        if (node.x < -maxExtentX) node.x = maxExtentX
        if (node.x > maxExtentX) node.x = -maxExtentX
        if (node.y < -maxExtentY) node.y = maxExtentY
        if (node.y > maxExtentY) node.y = -maxExtentY
        if (node.z < 150) node.z = 1000
        if (node.z > 1000) node.z = 150

        const scale = fov / node.z
        return {
          sx: centerX + node.x * scale,
          sy: centerY + node.y * scale,
          scale,
          alpha: Math.min(1, Math.max(0.05, node.baseAlpha * (1 - node.z / 1100))),
          node,
        }
      })

      // Draw Connections between close nodes
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const p1 = projected[i]
          const p2 = projected[j]

          const dx = p1.sx - p2.sx
          const dy = p1.sy - p2.sy
          const dist = Math.sqrt(dx * dx + dy * dy)

          if (dist < 140) {
            const lineAlpha = (1 - dist / 140) * Math.min(p1.alpha, p2.alpha) * 0.35
            ctx.beginPath()
            ctx.strokeStyle =
              p1.node.color === '#f87b52' || p2.node.color === '#f87b52'
                ? `rgba(248, 123, 82, ${lineAlpha})`
                : `rgba(140, 78, 255, ${lineAlpha})`
            ctx.lineWidth = 0.75 * Math.min(p1.scale, p2.scale)
            ctx.moveTo(p1.sx, p1.sy)
            ctx.lineTo(p2.sx, p2.sy)
            ctx.stroke()
          }
        }
      }

      // Update and Draw Packets
      for (let k = packets.length - 1; k >= 0; k--) {
        const p = packets[k]
        p.progress += p.speed
        if (p.progress >= 1) {
          packets.splice(k, 1)
          continue
        }

        const p1 = projected[p.fromIndex]
        const p2 = projected[p.toIndex]
        if (!p1 || !p2) continue

        const px = p1.sx + (p2.sx - p1.sx) * p.progress
        const py = p1.sy + (p2.sy - p1.sy) * p.progress
        const packetAlpha = Math.sin(p.progress * Math.PI) * 0.8

        ctx.beginPath()
        ctx.arc(px, py, 2.2, 0, Math.PI * 2)
        ctx.fillStyle = p.color === '#f87b52'
          ? `rgba(248, 123, 82, ${packetAlpha})`
          : `rgba(168, 85, 247, ${packetAlpha})`
        ctx.shadowColor = p.color
        ctx.shadowBlur = 8
        ctx.fill()
        ctx.shadowBlur = 0
      }

      // Draw Nodes
      projected.forEach(({ sx, sy, scale, alpha, node }) => {
        const r = Math.max(1, node.radius * scale)
        ctx.beginPath()
        ctx.arc(sx, sy, r, 0, Math.PI * 2)
        ctx.fillStyle = node.color
        ctx.globalAlpha = alpha
        ctx.shadowColor = node.color
        ctx.shadowBlur = r * 3
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.globalAlpha = 1
      })

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      video.play()
      setIsPlaying(true)
    } else {
      video.pause()
      setIsPlaying(false)
    }
  }, [])

  const toggleMute = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setIsMuted(video.muted)
  }, [])

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
      {/* Background Video Element (if stream available) */}
      {streamUrl && (
        <video
          ref={videoRef}
          className={`absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-screen transition-opacity duration-1000 ${
            videoLoaded ? 'opacity-20' : 'opacity-0'
          }`}
          playsInline
          autoPlay
          muted
          loop
        />
      )}

      {/* 3D Telemetry Constellation & Anycast Packet Mesh Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full opacity-70 mix-blend-screen pointer-events-none"
      />

      {/* Modern High-Precision Cyber Grid */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 mix-blend-overlay pointer-events-none" />

      {/* Focused Engineering Glow Beams */}
      <div className="absolute -top-[15%] left-1/2 -translate-x-1/2 w-[1100px] h-[650px] linear-glow-beam pointer-events-none blur-3xl opacity-80" />
      <div className="absolute top-[25%] right-[5%] w-[450px] h-[450px] linear-accent-glow pointer-events-none blur-3xl opacity-40" />

      {/* Smooth Vignette Gradients for Text Legibility */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#040508]/85 via-transparent to-[#040508] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(4,5,8,0.85)_100%)] pointer-events-none" />

      {/* Live Node Telemetry Status Pill */}
      <div className="absolute bottom-5 right-5 pointer-events-auto flex items-center gap-2 z-20">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-pill text-[11px] text-slate-300 font-mono tracking-wide shadow-lg">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="font-semibold text-slate-200">
            {isLiveStream ? 'Anycast HLS Feed: Active' : 'Anycast Mesh: 38 Nodes Synced'}
          </span>

          {videoLoaded && (
            <>
              <div className="h-3 w-[1px] bg-white/20 mx-1" />
              <button
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause background stream' : 'Play background stream'}
                className="text-slate-400 hover:text-white transition-colors p-0.5 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
              <button
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute stream' : 'Mute stream'}
                className="text-slate-400 hover:text-white transition-colors p-0.5 cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
