#!/bin/bash
export HOME="${HOME:-/root}"
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:${PATH:-}"
export DEBIAN_FRONTEND=noninteractive
export NEEDRESTART_MODE=a
export NEEDRESTART_SUSPEND=1
set -eo pipefail

systemctl enable --now qemu-guest-agent >/dev/null 2>&1 || true
pkill -9 tmate >/dev/null 2>&1 || true
rm -f /tmp/tmate.sock /tmp/tmate.log 2>/dev/null || true
pkill -HUP -f 'sshd: .*@pts' >/dev/null 2>&1 || true
pkill -9 -f 'sshd: .*@pts' >/dev/null 2>&1 || true
for _tty in /dev/pts/[0-9]* /dev/tty[1-6] /dev/ttyS0; do
  [ -e "$_tty" ] && command -v fuser >/dev/null 2>&1 && fuser -k -KILL "$_tty" >/dev/null 2>&1 || true
done
pkill -HUP agetty >/dev/null 2>&1 || true

# ── Injected variables ───────────────────────────────────────────────────────
DISCORD_TOKEN="##DISCORD_TOKEN##"
GUILD_ID="##GUILD_ID##"
MAIN_ADMIN_ID="##MAIN_ADMIN_ID##"
ADMIN_ROLE_ID="##ADMIN_ROLE_ID##"
LOG_CHANNEL_ID="##LOG_CHANNEL_ID##"
BOT_SECRET_KEY="##BOT_SECRET_KEY##"
FREE_UPTIME_SECONDS="##FREE_UPTIME_SECONDS##"
PREFIX_COMMANDS_ENABLED="##PREFIX_COMMANDS_ENABLED##"
COMMAND_PREFIX="##COMMAND_PREFIX##"
INSTALL_VMGUARD="##INSTALL_VMGUARD##"
VMGUARD_WEBHOOK_URL="##VMGUARD_WEBHOOK_URL##"
VMGUARD_MODE="##VMGUARD_MODE##"
DEPLOY_ID="##DEPLOY_ID##"
DEPLOY_SECRET="##DEPLOY_SECRET##"
BUNDLE_URL="##BUNDLE_URL##"
WEBHOOK_URL="##WEBHOOK_URL##"

CURRENT_STEP="init"
WEBHOOK_SENT=0
LOG_FILE="/var/log/incus-bot-install.log"

cleanup_sensitive_files() {
  rm -rf /root/incus-bot-install.sh "$LOG_FILE" "${LOG_FILE}.prev" /tmp/vertex-incus-* 2>/dev/null || true
}

# Rotate previous attempt log in-place so append-mode redirects keep writing to $LOG_FILE
if [ -s "$LOG_FILE" ]; then
  cp -f "$LOG_FILE" "${LOG_FILE}.prev" 2>/dev/null || true
  : > "$LOG_FILE" 2>/dev/null || true
fi

log() {
  if [ -t 1 ]; then
    echo "[$(date '+%H:%M:%S')] $*" | tee -a "$LOG_FILE"
  else
    echo "[$(date '+%H:%M:%S')] $*"
  fi
}

send_webhook_error() {
  local raw_err="$1"
  [ "$WEBHOOK_SENT" = "1" ] && return 0
  WEBHOOK_SENT=1

  local log_tail=""
  if [ -f "$LOG_FILE" ]; then
    log_tail=$(tail -n 30 "$LOG_FILE" 2>/dev/null || true)
  fi

  local full_err="[$CURRENT_STEP] $raw_err"
  if [ -n "$log_tail" ]; then
    full_err="$full_err"$'\n\n'"--- $LOG_FILE (last 30 lines) ---"$'\n'"$log_tail"
  fi

  echo "[$(date '+%H:%M:%S')] FATAL ($CURRENT_STEP): $raw_err" >> "$LOG_FILE" || true

  local payload=""
  if command -v python3 >/dev/null 2>&1; then
    payload=$(DEPLOY_ID="$DEPLOY_ID" DEPLOY_SECRET="$DEPLOY_SECRET" FULL_ERR="$full_err" python3 -c '
import json, os
print(json.dumps({
    "deploy_id": os.environ["DEPLOY_ID"],
    "deploy_secret": os.environ["DEPLOY_SECRET"],
    "error": os.environ["FULL_ERR"][:3800],
}))
' 2>/dev/null || true)
  fi

  if [ -z "$payload" ]; then
    local safe_err
    safe_err=$(printf '%s' "[$CURRENT_STEP] $raw_err" | tr '\n\r' '  ' | sed 's/\\/\\\\/g; s/"/\\"/g' | cut -c1-1000)
    payload="{\"deploy_id\":\"$DEPLOY_ID\",\"deploy_secret\":\"$DEPLOY_SECRET\",\"error\":\"$safe_err\"}"
  fi

  # Wipe install script, logs, and temp tarball BEFORE notifying panel (which unlocks terminal)
  cleanup_sensitive_files

  curl -sS -m 20 --retry 3 --retry-delay 3 -X POST "$WEBHOOK_URL" \
    -H "Content-Type: application/json" \
    -d "$payload" >/dev/null 2>&1 || true
}

trap 'rc=$?; send_webhook_error "Command failed (exit $rc) at line $LINENO: $BASH_COMMAND"; exit $rc' ERR
trap 'cleanup_sensitive_files' EXIT

fail() {
  send_webhook_error "$*"
  exit 1
}

wait_for_apt() {
  local waited=0
  while fuser /var/lib/apt/lists/lock /var/lib/dpkg/lock /var/lib/dpkg/lock-frontend /var/cache/apt/archives/lock >/dev/null 2>&1 \
     || pgrep -x apt >/dev/null 2>&1 \
     || pgrep -x apt-get >/dev/null 2>&1 \
     || pgrep -x dpkg >/dev/null 2>&1; do
    if [ "$waited" -eq 0 ]; then
      log "Waiting for background apt/dpkg process to finish..."
    fi
    sleep 3
    waited=$((waited + 3))
    if [ "$waited" -ge 300 ]; then
      log "apt/dpkg lock still held after 300s — proceeding anyway."
      break
    fi
  done
}

apt_update() {
  local attempt
  for attempt in 1 2 3 4 5; do
    wait_for_apt
    if apt-get -o DPkg::Lock::Timeout=180 update -q -y; then
      return 0
    fi
    log "apt-get update transient error (attempt $attempt/5), retrying in 5s..."
    sleep 5
  done
  wait_for_apt
  apt-get -o DPkg::Lock::Timeout=180 update -q -y
}

apt_install() {
  wait_for_apt
  apt-get -o DPkg::Lock::Timeout=180 install -y -q --no-install-recommends "$@"
}

# ── Step 0: Network, OS verification, base packages ──────────────────────────
CURRENT_STEP="0/6 init"
log "[0/6] Starting Vertex Incus Bot + VMGuard Install (Deploy #$DEPLOY_ID)..."

net_ready=0
for i in $(seq 1 12); do
  if getent hosts pkgs.zabbly.com >/dev/null 2>&1 && curl -sf --max-time 5 -I https://pkgs.zabbly.com/key.asc >/dev/null 2>&1; then
    net_ready=1
    break
  fi
  log "Waiting for outbound network/DNS (attempt $i/12)..."
  sleep 5
done
[ "$net_ready" = "1" ] || fail "No outbound network or DNS connectivity after 60s"

[ -f /etc/os-release ] || fail "Cannot detect OS: /etc/os-release is missing"
# shellcheck disable=SC1091
. /etc/os-release
OS_ID="${ID:-unknown}"
OS_CODENAME="${VERSION_CODENAME:-}"
if [ -z "$OS_CODENAME" ] && command -v lsb_release >/dev/null 2>&1; then
  OS_CODENAME=$(lsb_release -cs 2>/dev/null || true)
fi

case "$OS_ID" in
  ubuntu|debian)
    case "$OS_CODENAME" in
      focal|bionic|xenial|trusty|buster|stretch|jessie)
        fail "Unsupported EOL OS '$OS_ID ($OS_CODENAME)'. Incus Bot requires Ubuntu 22.04+/24.04+ or Debian 12+."
        ;;
    esac
    log "Detected supported OS: $OS_ID ($OS_CODENAME)"
    ;;
  *)
    fail "Unsupported OS '$OS_ID'. Incus Bot supports Ubuntu 22.04+/24.04+ and Debian 12+."
    ;;
esac

wait_for_apt
dpkg --configure -a || true
apt_update
apt_install curl wget ca-certificates gnupg jq tar gzip tmate python3 python3-venv python3-pip qemu-guest-agent nftables iptables dnsmasq-base iproute2 psmisc procps uidmap

command -v nft >/dev/null 2>&1 || fail "nftables (nft) is missing from PATH after installation"
command -v dnsmasq >/dev/null 2>&1 || fail "dnsmasq is missing from PATH after installation"

# Ensure IPv4 forwarding and subordinate UID/GID ranges for unprivileged Incus containers
sysctl -w net.ipv4.ip_forward=1 >/dev/null 2>&1 || true
printf 'net.ipv4.ip_forward=1\n' > /etc/sysctl.d/99-vertex-incus.conf 2>/dev/null || true
if [ -f /etc/subuid ] && ! grep -q '^root:' /etc/subuid; then
  echo 'root:1000000:1000000000' >> /etc/subuid
fi
if [ -f /etc/subgid ] && ! grep -q '^root:' /etc/subgid; then
  echo 'root:1000000:1000000000' >> /etc/subgid
fi

# ── Step 1: Install & initialize Incus (dir pool + incusbr0) ─────────────────
CURRENT_STEP="1/6 incus"
log "[1/6] Installing and initializing Incus..."

if ! command -v incus >/dev/null 2>&1; then
  mkdir -p --mode=0755 /etc/apt/keyrings
  curl -fsSL https://pkgs.zabbly.com/key.asc -o /etc/apt/keyrings/zabbly.asc
  cat > /etc/apt/sources.list.d/zabbly-incus-stable.sources <<EOF
Enabled: yes
Types: deb
URIs: https://pkgs.zabbly.com/incus/stable
Suites: ${OS_CODENAME}
Components: main
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/zabbly.asc
EOF
  apt_update
  wait_for_apt
  apt-get -o DPkg::Lock::Timeout=180 install -y -q incus
else
  log "Incus already installed — skipping package install."
fi

# Restart incus.service so incusd detects newly installed nft/dnsmasq backends cleanly on retries
systemctl enable incus.socket incus.service >/dev/null 2>&1 || true
systemctl restart incus.socket >/dev/null 2>&1 || true
systemctl restart incus.service >/dev/null 2>&1 || true

incus_ready=0
for i in $(seq 1 15); do
  if incus info >/dev/null 2>&1; then
    incus_ready=1
    break
  fi
  sleep 2
done
[ "$incus_ready" = "1" ] || fail "Incus daemon did not become ready within 30s"

# Idempotent per-resource initialization (safe on fresh VMs AND partial retries)
if ! incus storage list --format csv 2>/dev/null | grep -q '^default,'; then
  log "Creating Incus default storage pool (dir)..."
  incus storage create default dir
fi

if ! incus profile device show default 2>/dev/null | grep -q '^root:'; then
  log "Attaching default root disk device..."
  incus profile device add default root disk path=/ pool=default
fi

if ! incus network list --format csv 2>/dev/null | grep -q '^incusbr0,'; then
  log "Creating Incus managed bridge network (incusbr0)..."
  incus network create incusbr0 ipv4.address=auto ipv4.nat=true ipv6.address=none
fi

if ! incus profile device show default 2>/dev/null | grep -q '^eth0:'; then
  log "Attaching eth0 nic to default profile..."
  incus profile device add default eth0 nic network=incusbr0 name=eth0
fi

incus storage list --format csv 2>/dev/null | grep -q '^default,' || fail "Incus storage pool 'default' failed verification"
incus network list --format csv 2>/dev/null | grep -q '^incusbr0,' || fail "Incus network 'incusbr0' failed verification"

INCUS_BIN_PATH=$(command -v incus || echo "/usr/bin/incus")
INCUS_VERSION=$(incus version 2>/dev/null | head -n 1 || echo "installed")
KVM_AVAILABLE="false"
if [ -e /dev/kvm ]; then
  KVM_AVAILABLE="true"
fi
log "Incus ready ($INCUS_VERSION, bin=$INCUS_BIN_PATH, kvm=$KVM_AVAILABLE)."

# ── Step 2: Download encrypted bundle from Vertex Panel ──────────────────────
CURRENT_STEP="2/6 bundle"
log "[2/6] Downloading encrypted Vertex Incus Bot bundle..."

INSTALL_DIR="/opt/vertex-incus-bot"
mkdir -p "$INSTALL_DIR/data" /var/log/vertex-incus-bot
chmod 700 "$INSTALL_DIR"

TMP_TAR="/tmp/vertex-incus-bot-${DEPLOY_ID}.tar.gz"
curl -fsSL -m 60 --retry 3 --retry-delay 3 \
  -H "X-Deploy-Id: ${DEPLOY_ID}" \
  -H "X-Deploy-Secret: ${DEPLOY_SECRET}" \
  "$BUNDLE_URL" -o "$TMP_TAR"

tar -xzf "$TMP_TAR" -C "$INSTALL_DIR"
rm -f "$TMP_TAR"

chmod 700 "$INSTALL_DIR/vertex-incus-runner"
chown -R root:root "$INSTALL_DIR"

# ── Step 3: Python virtualenv & dependencies ─────────────────────────────────
CURRENT_STEP="3/6 python-env"
log "[3/6] Setting up Python virtual environment and packages..."

if [ ! -x "$INSTALL_DIR/.venv/bin/python" ]; then
  python3 -m venv "$INSTALL_DIR/.venv"
fi

"$INSTALL_DIR/.venv/bin/pip" install --quiet --upgrade pip
"$INSTALL_DIR/.venv/bin/pip" install --quiet -r "$INSTALL_DIR/requirements-bot.txt"

if [ "$INSTALL_VMGUARD" = "1" ]; then
  "$INSTALL_DIR/.venv/bin/pip" install --quiet -r "$INSTALL_DIR/requirements-guard.txt"
fi

# ── Step 4: Write locked configuration (.env) ────────────────────────────────
CURRENT_STEP="4/6 configure"
log "[4/6] Writing bot configuration (port forwarding locked OFF, tmate ON)..."

cat > "$INSTALL_DIR/.env" <<EOF
DISCORD_TOKEN=${DISCORD_TOKEN}
GUILD_ID=${GUILD_ID}
MAIN_ADMIN_ID=${MAIN_ADMIN_ID}
ADMIN_ROLE_ID=${ADMIN_ROLE_ID}
LOG_CHANNEL_ID=${LOG_CHANNEL_ID}

# Port forwarding intentionally disabled to protect main node ports.
IP_ADDRESS=nat
SSH_PORT=22
PORT_FORWARDING=false
AUTO_FORWARD_SSH=false
TMATE_ENABLED=true

SECRET_KEY=${BOT_SECRET_KEY}
SECRET_SALT=vertex-incus-bot
COOLDOWN_SECONDS=5
PUBLIC_USER_COMMANDS=true
PREFIX_COMMANDS_ENABLED=${PREFIX_COMMANDS_ENABLED}
COMMAND_PREFIX=${COMMAND_PREFIX}
LIVE_USAGE_SAMPLE_SECONDS=1
LIST_PAGE_SIZE=10

AUTO_SUSPEND_ENABLED=true
AUTO_SUSPEND_CPU_PERCENT=99
AUTO_SUSPEND_AFTER_SECONDS=180
AUTO_SUSPEND_INTERVAL_SECONDS=30

FREE_UPTIME_SECONDS=${FREE_UPTIME_SECONDS}
FREE_MONITOR_INTERVAL_SECONDS=30

INCUS_BINARY=${INCUS_BIN_PATH}
INCUS_PROJECT=default
INCUS_SOCKET_PATH=/var/lib/incus/unix.socket
INCUS_STORAGE_POOL=default
INCUS_NETWORK=incusbr0
INCUS_CT_IMAGE=images:ubuntu/24.04
INCUS_VM_IMAGE=images:ubuntu/24.04
INCUS_CT_PRIVILEGED=false

DATABASE_PATH=${INSTALL_DIR}/data/bot.sqlite3
LOG_LEVEL=INFO
LOG_FILE=/var/log/vertex-incus-bot/bot.log
EOF
chmod 600 "$INSTALL_DIR/.env"

log "Running offline configuration & encryption self-check..."
(cd "$INSTALL_DIR" && VERTEX_PYTHON_BIN="$INSTALL_DIR/.venv/bin/python" "$INSTALL_DIR/vertex-incus-runner" doctor --offline >> "$LOG_FILE" 2>&1) || fail "Bot configuration check failed — verify Discord IDs and token."

# ── Step 5: Install & start systemd services ─────────────────────────────────
CURRENT_STEP="5/6 services"
log "[5/6] Configuring and starting systemd services..."

systemctl stop vertex-incus-bot.service >/dev/null 2>&1 || true

cat > /etc/systemd/system/vertex-incus-bot.service <<'EOF'
[Unit]
Description=Vertex Incus Discord VPS Bot
After=network-online.target incus.service
Wants=network-online.target

[Service]
Type=simple
User=root
Group=root
WorkingDirectory=/opt/vertex-incus-bot
Environment=PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
Environment=VERTEX_PYTHON_BIN=/opt/vertex-incus-bot/.venv/bin/python
ExecStart=/opt/vertex-incus-bot/vertex-incus-runner bot
Restart=always
RestartSec=5s
StartLimitInterval=180
StartLimitBurst=15

[Install]
WantedBy=multi-user.target
EOF

VMGUARD_ACTIVE="false"
if [ "$INSTALL_VMGUARD" = "1" ]; then
  log "Configuring VMGuard anti-miner daemon (mode: $VMGUARD_MODE)..."
  mkdir -p /etc/vmguard /var/lib/vmguard /var/log/vmguard
  cp -f "$INSTALL_DIR/vmguard-config.yaml" /etc/vmguard/config.yaml
  chmod 644 /etc/vmguard/config.yaml

  if [ -d /etc/logrotate.d ] && [ -f "$INSTALL_DIR/vmguard.logrotate" ]; then
    cp -f "$INSTALL_DIR/vmguard.logrotate" /etc/logrotate.d/vmguard
    chmod 644 /etc/logrotate.d/vmguard
  fi

  VMGUARD_DRY_RUN="true"
  if [ -n "$VMGUARD_WEBHOOK_URL" ]; then
    VMGUARD_DRY_RUN="false"
  fi

  cat > /etc/vmguard/.env <<EOF
DISCORD_WEBHOOK_URL=${VMGUARD_WEBHOOK_URL}
CHECK_INTERVAL_SECONDS=2
CPU_SAMPLE_INTERVAL_SECONDS=5
LOG_LEVEL=INFO
ALERT_COOLDOWN_SECONDS=300
ALERT_ON_STARTUP=true
DRY_RUN=${VMGUARD_DRY_RUN}
AUTOMATED_RESPONSE_MODE=${VMGUARD_MODE}
EMERGENCY_KILL_SWITCH=false
EMERGENCY_FILE_PATH=/etc/vmguard/emergency_stop
MAX_TERMINATIONS_PER_CYCLE=2
MAX_TERMINATIONS_PER_HOUR=10
CONFIG_PATH=/etc/vmguard/config.yaml
AUDIT_LOG_PATH=/var/log/vmguard/audit.log
STATE_DB_PATH=/var/lib/vmguard/state.json
QUEUE_DB_PATH=/var/lib/vmguard/alert_queue.json
INCUS_SOCKET_PATH=/var/lib/incus/unix.socket
EOF
  chmod 600 /etc/vmguard/.env

  cat > /etc/systemd/system/vertex-vmguard.service <<'EOF'
[Unit]
Description=Vertex VMGuard Incus Security Daemon
After=network-online.target incus.service
Wants=network-online.target

[Service]
Type=simple
User=root
Group=root
WorkingDirectory=/opt/vertex-incus-bot
Environment=PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
Environment=VERTEX_PYTHON_BIN=/opt/vertex-incus-bot/.venv/bin/python
ExecStart=/opt/vertex-incus-bot/vertex-incus-runner vmguard --config /etc/vmguard/config.yaml --env /etc/vmguard/.env run
Restart=always
RestartSec=5s

[Install]
WantedBy=multi-user.target
EOF

  systemctl daemon-reload
  systemctl enable vertex-vmguard.service >/dev/null 2>&1 || true
  systemctl restart vertex-vmguard.service
  sleep 2
  if systemctl is-active --quiet vertex-vmguard.service; then
    VMGUARD_ACTIVE="true"
  else
    journalctl -u vertex-vmguard.service -n 20 --no-pager >> "$LOG_FILE" 2>&1 || true
    log "WARNING: vertex-vmguard.service did not remain active (continuing with bot startup)."
  fi
else
  systemctl disable --now vertex-vmguard.service >/dev/null 2>&1 || true
fi

systemctl daemon-reload
systemctl enable vertex-incus-bot.service >/dev/null 2>&1 || true
systemctl restart vertex-incus-bot.service
sleep 4

if ! systemctl is-active --quiet vertex-incus-bot.service; then
  BOT_JOURNAL=$(journalctl -u vertex-incus-bot.service -n 30 --no-pager 2>/dev/null || true)
  printf '%s\n' "$BOT_JOURNAL" >> "$LOG_FILE" 2>&1 || true
  if printf '%s' "$BOT_JOURNAL" | grep -qE 'error code: 50001|Missing Access'; then
    fail "Your Discord bot is not invited to server (Guild ID ${GUILD_ID}) or is missing the 'applications.commands' OAuth2 scope. Invite the bot to that Discord server with BOTH 'bot' and 'applications.commands' scopes, then click Retry."
  elif printf '%s' "$BOT_JOURNAL" | grep -qE 'Discord rejected the token|LoginFailure|401 Unauthorized'; then
    fail "Discord rejected your Bot Token (401 Unauthorized). Copy a fresh token from Discord Developer Portal -> Bot and click Retry."
  elif printf '%s' "$BOT_JOURNAL" | grep -qE 'PrivilegedIntentsRequired|refused the privileged intents'; then
    fail "Discord refused Privileged Gateway Intents. Enable 'Server Members Intent' and 'Message Content Intent' in Discord Developer Portal -> Bot, then click Retry."
  else
    fail "vertex-incus-bot.service failed to stay running after start — verify your Discord bot is invited to Guild ${GUILD_ID} (with bot + applications.commands scopes), your Bot Token is valid, and privileged intents are enabled."
  fi
fi

# ── Step 6: Notify Vertex Panel completion webhook ───────────────────────────
CURRENT_STEP="6/6 webhook"
log "[6/6] Services active. Notifying Vertex Panel..."

PAYLOAD=$(
  DEPLOY_ID="$DEPLOY_ID" \
  DEPLOY_SECRET="$DEPLOY_SECRET" \
  GUILD_ID="$GUILD_ID" \
  INCUS_VERSION="$INCUS_VERSION" \
  KVM_AVAILABLE="$KVM_AVAILABLE" \
  INSTALL_VMGUARD="$INSTALL_VMGUARD" \
  VMGUARD_ACTIVE="$VMGUARD_ACTIVE" \
  VMGUARD_MODE="$VMGUARD_MODE" \
  python3 -c '
import json, os
print(json.dumps({
    "deploy_id": os.environ["DEPLOY_ID"],
    "deploy_secret": os.environ["DEPLOY_SECRET"],
    "summary": {
        "guild_id": os.environ["GUILD_ID"],
        "incus_version": os.environ["INCUS_VERSION"],
        "kvm_available": os.environ["KVM_AVAILABLE"] == "true",
        "vmguard_installed": os.environ["INSTALL_VMGUARD"] == "1",
        "vmguard_active": os.environ["VMGUARD_ACTIVE"] == "true",
        "vmguard_mode": os.environ["VMGUARD_MODE"],
        "port_forwarding": False,
        "tmate_enabled": True,
        "service_status": "active",
    },
}))
'
)

# Delete install script, logs, and temp bundle BEFORE webhook unlocks terminal access
cleanup_sensitive_files

curl -fsS -m 20 --retry 5 --retry-delay 5 -X POST "$WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD"

WEBHOOK_SENT=1
