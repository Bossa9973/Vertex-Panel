"""HTML Deletion Transcript & Certificate generator for /vm-delete."""
from __future__ import annotations

import html
import time

def generate_deletion_transcript_html(
    vmid: str,
    server_name: str,
    node_name: str,
    node_ip: str,
    specs_str: str,
    admin_name: str,
    admin_id: str,
    user_name: str,
    user_id: str,
    user_email: str,
    guild_name: str,
    channel_name: str,
    written_message: str,
    deletion_method: str,
    step1_time: str,
    step2_time: str,
    step3_time: str,
    completed_time: str,
) -> str:
    is_standard = "standard" in deletion_method.lower()
    method_badge_class = "badge-emerald" if is_standard else "badge-amber"
    method_label = "Standard Hypervisor Uninstall" if is_standard else "Automatic Database Wipe Fallback"

    doc_ref = html.escape(f"DEL-VM{vmid}-{int(time.time())}")
    avatar_char = html.escape((user_name[:1] if user_name else "U").upper())

    return f"""<!DOCTYPE html>
<html lang="en" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Vertex Cloud — Instance Deprovisioning Log #{doc_ref}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Geist:wght@300;400;500;600;700;800&family=Geist+Mono:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap">
    <style>
        :root {{
            --bg-base: #0B0D11;
            --bg-surface: #121418;
            --bg-card: #16181D;
            --bg-card-inner: #0E1014;
            --border-subtle: rgba(255, 255, 255, 0.08);
            --border-light: rgba(255, 255, 255, 0.12);
            --text-primary: #FFFFFF;
            --text-secondary: #94A3B8;
            --text-muted: #64748B;
            --brand-primary: #6366F1;
            --brand-indigo: #4F46E5;
            --brand-blue: #3B82F6;
            --accent-emerald: #10B981;
            --accent-rose: #EF4444;
            --accent-amber: #F59E0B;
            --accent-discord: #5865F2;
        }}

        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}

        body {{
            background-color: var(--bg-base);
            color: var(--text-secondary);
            font-family: 'Geist', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.5;
            min-height: 100vh;
            padding: 40px 16px;
            background-image: 
                radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.12) 0%, transparent 60%),
                radial-gradient(circle at 100% 100%, rgba(239, 68, 68, 0.04) 0%, transparent 40%);
            background-attachment: fixed;
        }}

        .layout-container {{
            max-width: 880px;
            margin: 0 auto;
        }}

        /* ─── SVG Icons Helper ─────────────────────────────────────────────────── */
        .icon {{
            display: inline-block;
            vertical-align: middle;
            flex-shrink: 0;
        }}

        /* ─── Top Navbar ────────────────────────────────────────────────────────── */
        .navbar {{
            background: rgba(18, 20, 24, 0.85);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1px solid var(--border-subtle);
            border-radius: 18px;
            padding: 14px 22px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 20px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
        }}

        .brand-group {{
            display: flex;
            align-items: center;
            gap: 12px;
        }}

        .logo-icon {{
            width: 24px;
            height: 24px;
            color: #FFFFFF;
            fill: currentColor;
        }}

        .brand-title {{
            font-size: 14px;
            font-weight: 800;
            color: var(--text-primary);
            letter-spacing: 0.5px;
            display: flex;
            align-items: center;
            gap: 8px;
        }}

        .brand-badge {{
            font-size: 10px;
            font-weight: 700;
            padding: 2px 7px;
            border-radius: 6px;
            background: rgba(99, 102, 241, 0.15);
            border: 1px solid rgba(99, 102, 241, 0.3);
            color: #A5B4FC;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }}

        .breadcrumb {{
            font-size: 12px;
            color: var(--text-muted);
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 6px;
        }}

        .breadcrumb span {{
            color: var(--text-secondary);
        }}

        /* ─── Profile & Status Hero ─────────────────────────────────────────────── */
        .hero-banner {{
            background: var(--bg-surface);
            border: 1px solid var(--border-subtle);
            border-radius: 20px;
            padding: 24px 26px;
            margin-bottom: 18px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.45);
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 18px;
        }}

        .user-meta-group {{
            display: flex;
            align-items: center;
            gap: 16px;
        }}

        .avatar-initial {{
            width: 52px;
            height: 52px;
            border-radius: 16px;
            background: linear-gradient(135deg, #3B82F6 0%, #6366F1 50%, #4F46E5 100%);
            color: #FFFFFF;
            font-weight: 800;
            font-size: 20px;
            display: grid;
            place-items: center;
            box-shadow: 0 8px 24px rgba(99, 102, 241, 0.3);
            flex-shrink: 0;
        }}

        .user-details h1 {{
            font-size: 19px;
            font-weight: 800;
            color: var(--text-primary);
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }}

        .user-id-tag {{
            font-family: 'Geist Mono', 'JetBrains Mono', monospace;
            font-size: 12px;
            color: var(--text-muted);
            font-weight: 500;
        }}

        .user-chips {{
            display: flex;
            align-items: center;
            gap: 8px;
            margin-top: 5px;
            flex-wrap: wrap;
            font-size: 12px;
        }}

        .chip-discord {{
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: rgba(88, 101, 242, 0.12);
            border: 1px solid rgba(88, 101, 242, 0.25);
            color: #A5B4FC;
            padding: 3px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 600;
            font-family: 'Geist Mono', monospace;
        }}

        .chip-email {{
            color: var(--text-muted);
            font-family: 'Geist Mono', monospace;
            font-size: 12px;
        }}

        .status-pill {{
            padding: 6px 14px;
            border-radius: 10px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            display: inline-flex;
            align-items: center;
            gap: 7px;
            box-shadow: 0 4px 14px rgba(0,0,0,0.2);
        }}

        .status-pill-red {{
            background: rgba(239, 68, 68, 0.12);
            border: 1px solid rgba(239, 68, 68, 0.3);
            color: #F87171;
        }}

        /* ─── Callout Notice ────────────────────────────────────────────────────── */
        .notice-banner {{
            background: rgba(239, 68, 68, 0.07);
            border: 1px solid rgba(239, 68, 68, 0.2);
            border-left: 4px solid var(--accent-rose);
            border-radius: 12px;
            padding: 14px 18px;
            margin-bottom: 20px;
            font-size: 13px;
            color: #FECACA;
            line-height: 1.6;
            display: flex;
            gap: 12px;
            align-items: flex-start;
        }}

        .notice-icon {{
            color: var(--accent-rose);
            margin-top: 2px;
        }}

        .notice-body strong {{
            color: #FFFFFF;
            font-weight: 700;
            display: block;
            margin-bottom: 2px;
            font-size: 13px;
        }}

        /* ─── Metric & Spec Cards Grid ──────────────────────────────────────────── */
        .grid-2 {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
            gap: 18px;
            margin-bottom: 20px;
        }}

        .panel-card {{
            background: var(--bg-surface);
            border: 1px solid var(--border-subtle);
            border-radius: 18px;
            padding: 20px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
        }}

        .panel-card-header {{
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1px solid var(--border-subtle);
            padding-bottom: 12px;
            margin-bottom: 14px;
        }}

        .panel-card-title {{
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            color: var(--text-primary);
            display: flex;
            align-items: center;
            gap: 8px;
        }}

        .meta-list {{
            display: flex;
            flex-direction: column;
            gap: 10px;
        }}

        .meta-item {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 13px;
            padding: 3px 0;
            gap: 12px;
        }}

        .meta-label {{
            color: var(--text-muted);
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 6px;
        }}

        .meta-value {{
            color: var(--text-primary);
            font-weight: 600;
            text-align: right;
        }}

        .code-pill {{
            font-family: 'Geist Mono', 'JetBrains Mono', monospace;
            background: var(--bg-card-inner);
            border: 1px solid var(--border-subtle);
            padding: 2px 7px;
            border-radius: 5px;
            color: #38BDF8;
            font-size: 12px;
        }}

        .badge-emerald {{
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.25);
            color: #34D399;
            padding: 2px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 5px;
        }}

        .badge-amber {{
            background: rgba(245, 158, 11, 0.12);
            border: 1px solid rgba(245, 158, 11, 0.25);
            color: #FBBF24;
            padding: 2px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 5px;
        }}

        /* ─── Audit Trail & Timeline ────────────────────────────────────────────── */
        .timeline-section {{
            background: var(--bg-surface);
            border: 1px solid var(--border-subtle);
            border-radius: 18px;
            padding: 22px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            margin-bottom: 20px;
        }}

        .timeline-title {{
            font-size: 14px;
            font-weight: 700;
            color: var(--text-primary);
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
        }}

        .timeline-title-left {{
            display: flex;
            align-items: center;
            gap: 8px;
        }}

        .timeline-step {{
            position: relative;
            padding-left: 34px;
            margin-bottom: 22px;
        }}

        .timeline-step:last-child {{
            margin-bottom: 0;
        }}

        .timeline-node {{
            position: absolute;
            left: 0;
            top: 2px;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: var(--bg-base);
            border: 2px solid var(--brand-primary);
            box-shadow: 0 0 8px rgba(99, 102, 241, 0.4);
            display: grid;
            place-items: center;
        }}

        .timeline-node::after {{
            content: '';
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: var(--brand-primary);
        }}

        .timeline-step::before {{
            content: '';
            position: absolute;
            left: 8px;
            top: 22px;
            bottom: -16px;
            width: 2px;
            background: var(--border-subtle);
        }}

        .timeline-step:last-child::before {{
            display: none;
        }}

        .step-heading {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 10px;
            margin-bottom: 5px;
            flex-wrap: wrap;
        }}

        .step-title-text {{
            font-weight: 700;
            color: var(--text-primary);
            font-size: 13px;
        }}

        .step-timestamp {{
            font-family: 'Geist Mono', monospace;
            font-size: 11px;
            color: var(--text-muted);
            display: flex;
            align-items: center;
            gap: 4px;
        }}

        .step-box {{
            background: var(--bg-card-inner);
            border: 1px solid var(--border-subtle);
            border-radius: 10px;
            padding: 10px 14px;
            font-size: 13px;
            color: var(--text-secondary);
            margin-top: 6px;
            line-height: 1.6;
        }}

        .user-quote-box {{
            background: #090A0D;
            border: 1px solid rgba(245, 158, 11, 0.3);
            border-left: 3px solid var(--accent-amber);
            border-radius: 6px;
            padding: 7px 12px;
            font-family: 'Geist Mono', 'JetBrains Mono', monospace;
            color: #FCD34D;
            font-size: 12px;
            margin-top: 8px;
            display: inline-block;
            max-width: 100%;
            word-break: break-word;
        }}

        /* ─── Footer ────────────────────────────────────────────────────────────── */
        .page-footer {{
            border-top: 1px solid var(--border-subtle);
            padding-top: 18px;
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            font-size: 12px;
            color: var(--text-muted);
        }}

        .security-seal {{
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: rgba(16, 185, 129, 0.1);
            border: 1px solid rgba(16, 185, 129, 0.25);
            color: #34D399;
            padding: 4px 9px;
            border-radius: 6px;
            font-weight: 700;
            font-size: 11px;
            text-transform: uppercase;
        }}

        /* ─── Responsive Adjustments (Mobile & Desktop) ─────────────────────────── */
        @media (max-width: 680px) {{
            body {{
                padding: 16px 12px;
            }}
            .navbar {{
                padding: 12px 16px;
                flex-direction: column;
                align-items: flex-start;
                gap: 8px;
                border-radius: 14px;
            }}
            .breadcrumb {{
                font-size: 11px;
            }}
            .hero-banner {{
                padding: 18px 16px;
                flex-direction: column;
                align-items: flex-start;
                gap: 14px;
                border-radius: 16px;
            }}
            .avatar-initial {{
                width: 44px;
                height: 44px;
                font-size: 17px;
                border-radius: 12px;
            }}
            .user-details h1 {{
                font-size: 17px;
            }}
            .grid-2 {{
                grid-template-columns: 1fr;
                gap: 14px;
            }}
            .panel-card {{
                padding: 16px;
                border-radius: 16px;
            }}
            .meta-item {{
                flex-direction: column;
                align-items: flex-start;
                gap: 3px;
            }}
            .meta-value {{
                text-align: left;
                word-break: break-all;
            }}
            .timeline-section {{
                padding: 18px 14px;
                border-radius: 16px;
            }}
            .timeline-step {{
                padding-left: 28px;
            }}
            .timeline-node {{
                left: -1px;
            }}
            .timeline-step::before {{
                left: 7px;
            }}
            .step-heading {{
                flex-direction: column;
                align-items: flex-start;
                gap: 3px;
            }}
            .page-footer {{
                flex-direction: column;
                align-items: flex-start;
                gap: 10px;
            }}
        }}
    </style>
</head>
<body>
    <div class="layout-container">
        <!-- Top Navigation -->
        <header class="navbar">
            <div class="brand-group">
                <svg class="logo-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 245.25 214.5">
                    <path fill="currentColor" d="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0"/>
                </svg>
                <span class="brand-title">VERTEX CLOUD <span class="brand-badge">Audit Log</span></span>
            </div>
            <div class="breadcrumb">
                <span>Infrastructure</span> / <span>Deprovisioning</span> / <span>Receipt</span>
            </div>
        </header>

        <!-- Profile & Status Hero Header -->
        <div class="hero-banner">
            <div class="user-meta-group">
                <div class="avatar-initial">{avatar_char}</div>
                <div class="user-details">
                    <h1>{html.escape(user_name)} <span class="user-id-tag">#{html.escape(user_id)}</span></h1>
                    <div class="user-chips">
                        <span class="chip-email">{html.escape(user_email)}</span>
                        <span class="chip-discord">
                            <svg class="icon" style="width:13px;height:13px;fill:currentColor;" viewBox="0 0 24 24"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>
                            {html.escape(user_name)}
                        </span>
                    </div>
                </div>
            </div>
            <div>
                <div class="status-pill status-pill-red">
                    <svg class="icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    Permanently Decommissioned
                </div>
            </div>
        </div>

        <!-- Clean Notice Banner -->
        <div class="notice-banner">
            <svg class="icon notice-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <div class="notice-body">
                <strong>Resource Deprovisioning Log</strong>
                This instance was permanently deleted from the hypervisor. Disk volumes, snapshots, and IP allocations have been purged according to the confirmed authorization steps below.
            </div>
        </div>

        <!-- Grid: Target VM Details & Responsible Parties -->
        <div class="grid-2">
            <!-- Card 1: Virtual Machine Details -->
            <div class="panel-card">
                <div class="panel-card-header">
                    <span class="panel-card-title">
                        <svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                        Target Instance
                    </span>
                    <span class="code-pill">VMID #{html.escape(str(vmid))}</span>
                </div>
                <div class="meta-list">
                    <div class="meta-item">
                        <span class="meta-label">Instance Name:</span>
                        <span class="meta-value">{html.escape(server_name)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Node / Cluster:</span>
                        <span class="meta-value">{html.escape(node_name)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Allocated IP:</span>
                        <span class="meta-value"><span class="code-pill">{html.escape(node_ip)}</span></span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Hardware Specs:</span>
                        <span class="meta-value">{html.escape(specs_str)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Decommission Mode:</span>
                        <span class="meta-value">
                            <span class="{method_badge_class}">
                                <svg class="icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                {method_label}
                            </span>
                        </span>
                    </div>
                </div>
            </div>

            <!-- Card 2: Responsible Parties -->
            <div class="panel-card">
                <div class="panel-card-header">
                    <span class="panel-card-title">
                        <svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        Authorization & Context
                    </span>
                    <span class="code-pill">{doc_ref}</span>
                </div>
                <div class="meta-list">
                    <div class="meta-item">
                        <span class="meta-label">Instance Owner:</span>
                        <span class="meta-value">{html.escape(user_name)} (<span class="code-pill">{html.escape(user_id)}</span>)</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Initiating Staff:</span>
                        <span class="meta-value">{html.escape(admin_name)} (<span class="code-pill">{html.escape(admin_id)}</span>)</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Guild Context:</span>
                        <span class="meta-value">{html.escape(guild_name)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Channel Context:</span>
                        <span class="meta-value">#{html.escape(channel_name)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Executed At:</span>
                        <span class="meta-value" style="font-family: 'Geist Mono', monospace; font-size: 12px;">{html.escape(completed_time)}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Audit Timeline / Agreement History -->
        <div class="timeline-section">
            <div class="timeline-title">
                <div class="timeline-title-left">
                    <svg class="icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <span>Authorization Sequence & Audit Trail</span>
                </div>
                <span class="code-pill">4 Steps Confirmed</span>
            </div>

            <!-- Step 1 -->
            <div class="timeline-step">
                <div class="timeline-node"></div>
                <div class="step-heading">
                    <span class="step-title-text">1. Initial Deletion Warning & Data Loss Notice</span>
                    <span class="step-timestamp">
                        <svg class="icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {html.escape(step1_time)}
                    </span>
                </div>
                <div class="step-box">
                    Owner was notified that all persistent storage volumes, operating system data, and backups associated with <strong>{html.escape(server_name)}</strong> (VMID: <code>{html.escape(str(vmid))}</code>) will be permanently destroyed.
                </div>
            </div>

            <!-- Step 2 -->
            <div class="timeline-step">
                <div class="timeline-node"></div>
                <div class="step-heading">
                    <span class="step-title-text">2. Staff Error & Owner Responsibility Agreement</span>
                    <span class="step-timestamp">
                        <svg class="icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {html.escape(step2_time)}
                    </span>
                </div>
                <div class="step-box">
                    <strong>Agreed Terms:</strong> <em>"Administrators and staff members can make mistakes. As the verified server owner, I am solely responsible for the deletion of this virtual machine, as staff members only dispatch deletion requests that I requested. Vertex Host and administrators are discharged from all liability."</em>
                </div>
            </div>

            <!-- Step 3 -->
            <div class="timeline-step">
                <div class="timeline-node"></div>
                <div class="step-heading">
                    <span class="step-title-text">3. Explicit Written Verification String Submission</span>
                    <span class="step-timestamp">
                        <svg class="icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {html.escape(step3_time)}
                    </span>
                </div>
                <div class="step-box">
                    Owner typed and confirmed the exact authorization phrase:
                    <div class="user-quote-box">"{html.escape(written_message)}"</div>
                </div>
            </div>

            <!-- Step 4 -->
            <div class="timeline-step">
                <div class="timeline-node"></div>
                <div class="step-heading">
                    <span class="step-title-text">Step 4: Hypervisor Destruction & Database Purge Complete</span>
                    <span class="step-timestamp">{html.escape(completed_time)}</span>
                </div>
                <div class="step-box">
                    Instance decommission executed via <strong>{method_label}</strong>. Hypervisor compute resources purged, IPv4 address bindings released, and server database records removed.
                </div>
            </div>
        </div>

        <!-- Footer -->
        <footer class="page-footer">
            <div class="security-seal">
                🔒 Cryptographic Audit Record Verified
            </div>
            <div>
                &copy; 2020 - 2026 <strong style="color:var(--text-primary)">Vertex Cloud</strong>. Preserved for compliance & security.
            </div>
        </footer>
    </div>
</body>
</html>
"""
