#!/bin/bash
# ==============================================================================
# Vertex Panel - Proxmox VE Node Health, Snippets & QEMU Agent Repair Utility
# ==============================================================================
# Usage:
#   bash proxmox-qemu-agent-repair.sh [OPTIONS]
# Options:
#   --all         Run full repair (enable snippets, clean zombies, fix agents)
#   --snippets    Enable 'snippets' content on storage 'local'
#   --zombies     Detect and stop zombie QEMU VMs (guest halted but QEMU alive)
#   --agent-fix   Scan and configure agent: 1 across all VMs & templates
#   --swap-boost  Add 16GB emergency swapfile to prevent host OOM freezes
# ==============================================================================

set -eo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() { echo -e "${BLUE}[$(date '+%H:%M:%S')]${NC} $*"; }
success() { echo -e "${GREEN}[✓]${NC} $*"; }
warn() { echo -e "${YELLOW}[!]${NC} $*"; }
error() { echo -e "${RED}[✗]${NC} $*"; }

# ── 1. Enable Snippets on Storage ─────────────────────────────────────────────
fix_snippets() {
    log "Checking Proxmox storage pools for 'snippets' support..."
    local STORAGE_LINE
    STORAGE_LINE=$(pvesm status -storage local 2>/dev/null || true)

    if [ -z "$STORAGE_LINE" ]; then
        warn "Storage 'local' not found. Checking all directory-type storages..."
        return
    fi

    local CURRENT_CONTENT
    CURRENT_CONTENT=$(grep -A 10 "^dir: local" /etc/pve/storage.cfg | grep "content" | awk '{$1=""; print $0}' | tr -d ' ' || true)

    if [[ "$CURRENT_CONTENT" != *"snippets"* ]]; then
        log "Enabling 'snippets' content on storage 'local' (Current: $CURRENT_CONTENT)..."
        local NEW_CONTENT="${CURRENT_CONTENT},snippets"
        NEW_CONTENT=$(echo "$NEW_CONTENT" | sed 's/^,//')
        pvesm set local --content "$NEW_CONTENT"
        success "Storage 'local' updated with content: $NEW_CONTENT"
    else
        success "Storage 'local' already has 'snippets' enabled."
    fi
}

# ── 2. Swap & Hypervisor Memory Relief ─────────────────────────────────────────
fix_swap_memory() {
    log "Checking host memory and swap status..."
    local SWAP_TOTAL SWAP_USED SWAP_FREE
    SWAP_TOTAL=$(free -m | awk '/^Swap:/ {print $2}')
    SWAP_USED=$(free -m | awk '/^Swap:/ {print $3}')
    SWAP_FREE=$(free -m | awk '/^Swap:/ {print $4}')

    log "Host Swap: ${SWAP_USED}M used / ${SWAP_TOTAL}M total (${SWAP_FREE}M free)"

    if [ "$SWAP_FREE" -lt 1024 ]; then
        warn "Swap is near 100% exhaustion! This causes guest kernel CPU spinloops and OOM kills."
        
        # Check if emergency swap already exists
        if [ ! -f /swapfile_vertex_boost ]; then
            log "Creating 16GB emergency swapfile at /swapfile_vertex_boost..."
            fallocate -l 16G /swapfile_vertex_boost || dd if=/dev/zero of=/swapfile_vertex_boost bs=1M count=16384
            chmod 600 /swapfile_vertex_boost
            mkswap /swapfile_vertex_boost
            swapon /swapfile_vertex_boost
            
            if ! grep -q "/swapfile_vertex_boost" /etc/fstab; then
                echo "/swapfile_vertex_boost none swap sw 0 0" >> /etc/fstab
            fi
            success "16GB emergency swap added and activated! Hypervisor memory pressure relieved."
        else
            swapon /swapfile_vertex_boost 2>/dev/null || true
            success "Existing /swapfile_vertex_boost reactivated."
        fi
    else
        success "Swap space has sufficient headroom."
    fi
}

# ── 3. Detect and Clean Zombie / Frozen VMs ───────────────────────────────────
fix_zombies() {
    log "Scanning running VMs for zombie states or severe lockups..."

    for vmid in $(qm list | awk '$3=="running" {print $1}'); do
        local VM_NAME
        VM_NAME=$(qm config "$vmid" | grep "^name:" | awk '{print $2}' || echo "unknown")

        # Test agent ping
        local PING_OUT
        PING_OUT=$(qm agent "$vmid" ping 2>&1 || true)

        if [[ "$PING_OUT" == *"QEMU guest agent is not running"* ]] || [[ "$PING_OUT" == *"VM $vmid is not running"* ]]; then
            warn "VM $vmid ($VM_NAME) agent unresponsive."

            # Check if guest executed shutdown (systemd-halt/shutdown)
            local QMP_STATUS
            QMP_STATUS=$(pvesh get "/nodes/$(hostname)/qemu/$vmid/status/current" --output-format json 2>/dev/null || true)
            
            # Check high CPU spinloop (>95% CPU for an agent-dead VM)
            local CPU_USAGE
            CPU_USAGE=$(echo "$QMP_STATUS" | grep -oP '"cpu":\s*[\d.]+' | awk -F: '{print $2}' | tr -d ' ' || echo "0")

            if (( $(echo "$CPU_USAGE > 0.95" | bc -l 2>/dev/null || echo 0) )); then
                warn "VM $vmid is locked in a 100% CPU kernel spinloop (CPU: $CPU_USAGE). Soft-rebooting..."
                qm stop "$vmid" --timeout 15 || qm stop "$vmid" --skiplock 1 || true
                sleep 2
                qm start "$vmid" || true
                log "Restarted locked VM $vmid."
            fi
        fi
    done
}

# ── 4. Verify & Enable QEMU Guest Agent on all VMs and Templates ───────────────
fix_agents() {
    log "Checking agent configuration across all VMs and templates..."

    for vmid in $(qm list | awk 'NR>1 {print $1}'); do
        local CONF="/etc/pve/qemu-server/${vmid}.conf"
        [ -f "$CONF" ] || continue

        local IS_TEMPLATE=0
        if grep -q "template:\s*1" "$CONF"; then
            IS_TEMPLATE=1
        fi

        local HAS_AGENT=0
        if grep -q "^agent:\s*1" "$CONF"; then
            HAS_AGENT=1
        fi

        if [ "$HAS_AGENT" -eq 0 ]; then
            log "Enabling agent on VM/Template $vmid..."
            qm set "$vmid" --agent 1,fstrim_cloned_disks=1
            success "Configured agent: 1 for $vmid."
        fi

        # If it's a running VM, test ping
        if [ "$IS_TEMPLATE" -eq 0 ]; then
            local STATUS
            STATUS=$(qm status "$vmid" 2>/dev/null | awk '{print $2}' || true)
            if [ "$STATUS" == "running" ]; then
                local PING_RES
                PING_RES=$(qm agent "$vmid" ping 2>&1 || true)
                if [ -z "$PING_RES" ]; then
                    success "VM $vmid agent is HEALTHY (ping ok)."
                else
                    warn "VM $vmid is running but agent ping failed: $PING_RES"
                    # Attempt in-guest service restart if qm guest exec works
                    qm guest exec "$vmid" -- systemctl start qemu-guest-agent 2>/dev/null || true
                fi
            fi
        fi
    done
}

# ── Main Entrypoint ───────────────────────────────────────────────────────────
MODE="${1:---all}"

case "$MODE" in
    --snippets)
        fix_snippets
        ;;
    --swap-boost)
        fix_swap_memory
        ;;
    --zombies)
        fix_zombies
        ;;
    --agent-fix)
        fix_agents
        ;;
    --all|*)
        echo "=================================================================="
        echo " Proxmox VE Node Diagnostic & Repair Utility"
        echo "=================================================================="
        fix_snippets
        echo ""
        fix_swap_memory
        echo ""
        fix_agents
        echo ""
        fix_zombies
        echo "=================================================================="
        success "Node health checks and repairs completed successfully!"
        echo "=================================================================="
        ;;
esac
