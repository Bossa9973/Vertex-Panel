#!/bin/bash
export HOME="${HOME:-/root}"
export COMPOSER_HOME="${COMPOSER_HOME:-/root/.composer}"
export COMPOSER_ALLOW_SUPERUSER=1
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:${PATH:-}"
export DEBIAN_FRONTEND=noninteractive
export NEEDRESTART_MODE=a
export NEEDRESTART_SUSPEND=1
set -eo pipefail

# ── Ensure QEMU Guest Agent is up immediately & kill any active shells ──────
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
PANEL_FQDN="##PANEL_FQDN##"
WINGS_FQDN="##WINGS_FQDN##"
CF_TUNNEL_TOKEN="##CF_TUNNEL_TOKEN##"
ADMIN_EMAIL="##ADMIN_EMAIL##"
ADMIN_USERNAME="##ADMIN_USERNAME##"
ADMIN_FIRSTNAME="##ADMIN_FIRSTNAME##"
ADMIN_LASTNAME="##ADMIN_LASTNAME##"
ADMIN_PASSWORD="##ADMIN_PASSWORD##"
DB_PASSWORD="##DB_PASSWORD##"
DB_ROOT_PASSWORD="##DB_ROOT_PASSWORD##"
TIMEZONE="##TIMEZONE##"
NODE_NAME="##NODE_NAME##"
NODE_MEMORY="##NODE_MEMORY##"
NODE_DISK="##NODE_DISK##"
LOCATION_SHORT="##LOCATION_SHORT##"
DEPLOY_ID="##DEPLOY_ID##"
DEPLOY_SECRET="##DEPLOY_SECRET##"
WEBHOOK_URL="##WEBHOOK_URL##"
FORCE_OVERWRITE="##FORCE_OVERWRITE##"
RESUME_MODE="##RESUME_MODE##"

CURRENT_STEP="init"
WEBHOOK_SENT=0
INSTALL_SUCCEEDED=0
STATE_FILE="/var/lib/vertex-ptero-install.state"

cleanup_sensitive_files() {
  rm -f /root/ptero-install.sh /var/log/ptero-install.log /var/log/ptero-install.prev.log /root/.ptero_credentials /tmp/wings_linux_amd64 2>/dev/null || true
  if [ "${INSTALL_SUCCEEDED:-0}" = "1" ]; then
    rm -f "$STATE_FILE" 2>/dev/null || true
  fi
}

# Rotate previous attempt log in-place so append-mode redirects keep writing to /var/log/ptero-install.log
if [ -s /var/log/ptero-install.log ]; then
  cp -f /var/log/ptero-install.log /var/log/ptero-install.prev.log 2>/dev/null || true
  : > /var/log/ptero-install.log 2>/dev/null || true
fi

log() {
  if [ -t 1 ]; then
    echo "[$(date '+%H:%M:%S')] $*" | tee -a /var/log/ptero-install.log
  else
    echo "[$(date '+%H:%M:%S')] $*"
  fi
}

step_done() {
  local key="$1"
  [ "$RESUME_MODE" = "1" ] && [ -f "$STATE_FILE" ] && grep -qx "${key}=1" "$STATE_FILE" 2>/dev/null
}

mark_step_done() {
  local key="$1"
  mkdir -p "$(dirname "$STATE_FILE")"
  if [ -f "$STATE_FILE" ] && grep -qx "${key}=1" "$STATE_FILE" 2>/dev/null; then
    return 0
  fi
  echo "${key}=1" >> "$STATE_FILE"
}

if [ "$RESUME_MODE" != "1" ]; then
  rm -f "$STATE_FILE" 2>/dev/null || true
fi

log "============================================================"
log "Starting Vertex Pterodactyl Install (Deploy #$DEPLOY_ID, Force Overwrite: $FORCE_OVERWRITE, Resume: $RESUME_MODE)"
log "============================================================"

send_webhook_error() {
  local raw_err="$1"
  [ "$WEBHOOK_SENT" = "1" ] && return 0
  WEBHOOK_SENT=1

  local log_tail=""
  if [ -f /var/log/ptero-install.log ]; then
    log_tail=$(tail -n 25 /var/log/ptero-install.log 2>/dev/null || true)
  fi

  local full_err="[$CURRENT_STEP] $raw_err"
  if [ -n "$log_tail" ]; then
    full_err="$full_err"$'\n\n'"--- /var/log/ptero-install.log (last 25 lines) ---"$'\n'"$log_tail"
  fi

  echo "[$(date '+%H:%M:%S')] FATAL ($CURRENT_STEP): $raw_err" >> /var/log/ptero-install.log || true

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

  # Wipe install script, logs, and sensitive artifacts BEFORE notifying panel (which unlocks terminal)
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
  # Note: do NOT pgrep unattended-upgr — Ubuntu's permanent daemon
  # 'unattended-upgrade-shutdown --wait-for-signal' truncates to 15 chars ('unattended-upgr')
  # in /proc/*/comm and would match forever. Checking the actual lock files via fuser
  # plus active apt/apt-get/dpkg processes catches real unattended-upgrade runs cleanly.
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
    log "apt-get update hit lock/transient error (attempt $attempt/5), retrying in 5s..."
    sleep 5
  done
  wait_for_apt
  apt-get -o DPkg::Lock::Timeout=180 update -q -y
}

apt_install() {
  wait_for_apt
  apt-get -o DPkg::Lock::Timeout=180 install -y -q --no-install-recommends "$@"
}

set_env() {
  local key="$1"
  local val="$2"
  local file="/var/www/pterodactyl/.env"
  ENV_KEY="$key" ENV_VAL="$val" ENV_FILE="$file" python3 -c '
import os, pathlib
key = os.environ["ENV_KEY"]
val = os.environ["ENV_VAL"]
path = pathlib.Path(os.environ["ENV_FILE"])
lines = path.read_text(encoding="utf-8").splitlines() if path.exists() else []
if any(c in val for c in (" ", "#", "\"", "$", "\\", "!", "*", "?")):
    escaped = val.replace("\\", "\\\\").replace("\"", "\\\"")
    line_out = f"{key}=\"{escaped}\""
else:
    line_out = f"{key}={val}"
found = False
new_lines = []
prefix = key + "="
for line in lines:
    if line.startswith(prefix):
        new_lines.append(line_out)
        found = True
    else:
        new_lines.append(line)
if not found:
    new_lines.append(line_out)
path.write_text("\n".join(new_lines) + "\n", encoding="utf-8")
'
}

resolve_safe_timezone() {
  local raw_tz="$1"
  local resolved=""
  resolved=$(RAW_TZ="$raw_tz" /usr/bin/php -r '
$raw = trim((string) getenv("RAW_TZ"));
$aliases = [
    "africa/asmera" => "Africa/Asmara",
    "america/buenos_aires" => "America/Argentina/Buenos_Aires",
    "america/godthab" => "America/Nuuk",
    "america/indianapolis" => "America/Indiana/Indianapolis",
    "america/louisville" => "America/Kentucky/Louisville",
    "america/montreal" => "America/Toronto",
    "asia/ashkhabad" => "Asia/Ashgabat",
    "asia/calcutta" => "Asia/Kolkata",
    "asia/chongqing" => "Asia/Shanghai",
    "asia/chungking" => "Asia/Shanghai",
    "asia/dacca" => "Asia/Dhaka",
    "asia/harbin" => "Asia/Shanghai",
    "asia/istanbul" => "Europe/Istanbul",
    "asia/kashgar" => "Asia/Urumqi",
    "asia/katmandu" => "Asia/Kathmandu",
    "asia/macao" => "Asia/Macau",
    "asia/rangoon" => "Asia/Yangon",
    "asia/saigon" => "Asia/Ho_Chi_Minh",
    "asia/tel_aviv" => "Asia/Jerusalem",
    "asia/thimbu" => "Asia/Thimphu",
    "asia/ujung_pandang" => "Asia/Makassar",
    "asia/ulan_bator" => "Asia/Ulaanbaatar",
    "europe/kiev" => "Europe/Kyiv",
    "europe/uzhgorod" => "Europe/Kyiv",
    "europe/zaporozhye" => "Europe/Kyiv",
    "pacific/ponape" => "Pacific/Pohnpei",
    "pacific/truk" => "Pacific/Chuuk",
    "us/alaska" => "America/Anchorage",
    "us/central" => "America/Chicago",
    "us/eastern" => "America/New_York",
    "us/hawaii" => "Pacific/Honolulu",
    "us/mountain" => "America/Denver",
    "us/pacific" => "America/Los_Angeles",
    "etc/utc" => "UTC",
    "etc/gmt" => "UTC",
    "gmt" => "UTC",
];
$candidate = $raw !== "" ? $raw : "UTC";
$lower = strtolower($candidate);
if (isset($aliases[$lower])) {
    $candidate = $aliases[$lower];
}
try {
    $tz = new DateTimeZone($candidate);
    echo $tz->getName();
} catch (Throwable $e) {
    echo "UTC";
}
' 2>/dev/null || echo "UTC")
  [ -n "$resolved" ] || resolved="UTC"
  printf '%s' "$resolved"
}

# ── Step 0: Wait for network/DNS, verify OS, update apt ──────────────────────
CURRENT_STEP="0/7 init"
log "[0/7] Initializing system, waiting for network, and verifying OS..."

net_ready=0
for i in $(seq 1 12); do
  if getent hosts github.com >/dev/null 2>&1 && curl -sf --max-time 5 -I https://github.com >/dev/null 2>&1; then
    net_ready=1
    break
  fi
  log "Waiting for outbound network/DNS (attempt $i/12)..."
  sleep 5
done
[ "$net_ready" = "1" ] || fail "No outbound network or DNS connectivity after 60s"

if [ ! -f /etc/os-release ]; then
  fail "Cannot detect OS: /etc/os-release is missing"
fi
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
        fail "Unsupported EOL OS '$OS_ID ($OS_CODENAME)'. Pterodactyl requires PHP 8.3 (Ubuntu 22.04+/24.04+ or Debian 11/12+)."
        ;;
    esac
    log "Detected supported OS: $OS_ID ($OS_CODENAME)"
    ;;
  *)
    fail "Unsupported OS '$OS_ID'. Pterodactyl auto-installer supports Ubuntu 22.04+/24.04+ and Debian 11/12+."
    ;;
esac

if [ "$RESUME_MODE" = "1" ] \
   && command -v curl >/dev/null 2>&1 \
   && command -v jq >/dev/null 2>&1 \
   && command -v python3 >/dev/null 2>&1 \
   && command -v cron >/dev/null 2>&1 \
   && dpkg -s tzdata >/dev/null 2>&1; then
  log "[0/7] Base packages & tzdata already installed (resume mode) — skipping apt bootstrap."
else
  wait_for_apt
  dpkg --configure -a || true
  apt_update
  apt_install curl wget git jq gnupg ca-certificates apt-transport-https lsb-release tar unzip cron python3 qemu-guest-agent tzdata
fi
mark_step_done "step0_init"

# ── Step 1: Install & configure Cloudflare Tunnel (idempotent) ───────────────
CURRENT_STEP="1/7 cloudflared"
log "[1/7] Installing and configuring Cloudflare Tunnel..."

if ! command -v cloudflared >/dev/null 2>&1; then
  mkdir -p --mode=0755 /usr/share/keyrings
  if curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | gpg --dearmor --yes -o /usr/share/keyrings/cloudflare-main.gpg; then
    echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main" > /etc/apt/sources.list.d/cloudflared.list
    if ! (apt_update && apt_install cloudflared); then
      rm -f /etc/apt/sources.list.d/cloudflared.list
      curl -fsSL https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o /usr/local/bin/cloudflared
      chmod +x /usr/local/bin/cloudflared
    fi
  else
    curl -fsSL https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o /usr/local/bin/cloudflared
    chmod +x /usr/local/bin/cloudflared
  fi
else
  log "cloudflared already installed — skipping binary install."
fi

if [ -n "$CF_TUNNEL_TOKEN" ]; then
  EXISTING_CF_TOKEN=""
  [ -f /etc/cloudflared/token ] && EXISTING_CF_TOKEN=$(cat /etc/cloudflared/token 2>/dev/null || true)
  if [ "$RESUME_MODE" = "1" ] && systemctl is-active --quiet cloudflared 2>/dev/null && [ "$EXISTING_CF_TOKEN" = "$CF_TUNNEL_TOKEN" ]; then
    log "[1/7] cloudflared service already active with matching token (resume mode) — skipping."
  else
    log "Configuring cloudflared service (HTTP/2 over IPv4)..."
    systemctl stop cloudflared >/dev/null 2>&1 || true
    rm -f /etc/systemd/system/cloudflared.service /etc/systemd/system/cloudflared-update.service || true
    mkdir -p /etc/cloudflared
    printf '%s' "$CF_TUNNEL_TOKEN" > /etc/cloudflared/token
    chmod 600 /etc/cloudflared/token

    CLOUDFLARED_BIN=$(command -v cloudflared || echo /usr/bin/cloudflared)
    cat > /etc/systemd/system/cloudflared.service <<CFEOF
[Unit]
Description=Cloudflare Tunnel client
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
ExecStart=${CLOUDFLARED_BIN} --no-autoupdate tunnel --edge-ip-version 4 --protocol http2 run --token-file /etc/cloudflared/token
Restart=always
RestartSec=5s

[Install]
WantedBy=multi-user.target
CFEOF

    systemctl daemon-reload
    systemctl enable --now cloudflared
    sleep 3
  fi
fi
mark_step_done "step1_cloudflared"

# ── Step 2: Install PHP 8.3, Nginx, MariaDB, Redis, Docker (idempotent) ──────
CURRENT_STEP="2/7 stack"
log "[2/7] Installing Pterodactyl software stack (Nginx, MariaDB, PHP 8.3, Redis, Docker)..."

if [ "$FORCE_OVERWRITE" = "1" ]; then
  log "Force overwrite enabled — stopping conflicting services and backing up non-Pterodactyl Nginx sites..."
  for svc in apache2 httpd caddy lighttpd; do
    if systemctl is-active --quiet "$svc" 2>/dev/null || systemctl is-enabled --quiet "$svc" 2>/dev/null; then
      systemctl stop "$svc" >/dev/null 2>&1 || true
      systemctl disable "$svc" >/dev/null 2>&1 || true
      log "Stopped and disabled conflicting web service: $svc"
    fi
  done

  systemctl stop wings >/dev/null 2>&1 || true
  systemctl stop pteroq >/dev/null 2>&1 || true

  if [ -d /etc/nginx/sites-enabled ]; then
    mkdir -p /etc/nginx/sites-disabled-by-vertex
    for site in /etc/nginx/sites-enabled/*; do
      [ -e "$site" ] || [ -L "$site" ] || continue
      base_site=$(basename "$site")
      if [ "$base_site" != "pterodactyl.conf" ]; then
        mv -f "$site" "/etc/nginx/sites-disabled-by-vertex/${base_site}" 2>/dev/null || true
        log "Moved conflicting Nginx site '$base_site' to /etc/nginx/sites-disabled-by-vertex/"
      fi
    done
  fi
fi

# Pre-download Panel & Wings in background while apt installs the stack
PANEL_DL_PID=""
WINGS_DL_PID=""
if [ ! -f /var/www/pterodactyl/artisan ] || [ ! -f /var/www/pterodactyl/bootstrap/app.php ]; then
  curl -fsSL -o /tmp/panel.tar.gz "https://github.com/pterodactyl/panel/releases/latest/download/panel.tar.gz" &
  PANEL_DL_PID=$!
fi
if [ ! -x /usr/local/bin/wings ]; then
  curl -fsSL -o /tmp/wings_linux_amd64 "https://github.com/pterodactyl/wings/releases/latest/download/wings_linux_amd64" &
  WINGS_DL_PID=$!
fi

STACK_READY=0
if [ "$RESUME_MODE" = "1" ] \
   && command -v php8.3 >/dev/null 2>&1 \
   && command -v docker >/dev/null 2>&1 \
   && dpkg -s nginx mariadb-server redis-server php8.3 php8.3-common php8.3-cli php8.3-gd php8.3-mysql php8.3-mbstring php8.3-bcmath php8.3-xml php8.3-fpm php8.3-curl php8.3-zip php8.3-intl >/dev/null 2>&1; then
  STACK_READY=1
  log "[2/7] Software stack already installed (resume mode) — skipping apt package installation."
fi

if [ "$STACK_READY" != "1" ]; then
  if ! (command -v php8.3 >/dev/null 2>&1 && dpkg -s php8.3-fpm >/dev/null 2>&1); then
    if ! apt-cache show php8.3-fpm >/dev/null 2>&1; then
      if [ "$OS_ID" = "ubuntu" ]; then
        apt_install software-properties-common
        wait_for_apt
        LC_ALL=C.UTF-8 add-apt-repository -y ppa:ondrej/php
        apt_update
      elif [ "$OS_ID" = "debian" ]; then
        [ -n "$OS_CODENAME" ] || fail "Could not determine Debian codename for Sury PHP 8.3 repository"
        mkdir -p --mode=0755 /usr/share/keyrings
        curl -fsSL https://packages.sury.org/php/apt.gpg -o /usr/share/keyrings/deb.sury.org-php.gpg
        echo "deb [signed-by=/usr/share/keyrings/deb.sury.org-php.gpg] https://packages.sury.org/php/ $OS_CODENAME main" > /etc/apt/sources.list.d/php.list
        apt_update
      fi
    fi
  else
    log "PHP 8.3 already installed — fast-pathing PHP repository setup."
  fi

  apt_install \
    nginx \
    mariadb-server \
    redis-server \
    php8.3 \
    php8.3-common \
    php8.3-cli \
    php8.3-gd \
    php8.3-mysql \
    php8.3-mbstring \
    php8.3-bcmath \
    php8.3-xml \
    php8.3-fpm \
    php8.3-curl \
    php8.3-zip \
    php8.3-intl

  if ! command -v docker >/dev/null 2>&1; then
    apt_install docker.io || {
      curl -fsSL https://get.docker.com/ | CHANNEL=stable bash
    }
  else
    log "Docker already installed — skipping."
  fi
fi

update-alternatives --set php /usr/bin/php8.3 >/dev/null 2>&1 || true

systemctl enable --now mariadb redis-server docker php8.3-fpm nginx cron

MYSQL_BIN=$(command -v mariadb || command -v mysql || true)
[ -n "$MYSQL_BIN" ] || fail "MariaDB client binary not found after installation"

MYSQL_ROOT_ARGS=()
db_ready=0
for i in $(seq 1 15); do
  if "$MYSQL_BIN" -u root -e "SELECT 1;" >/dev/null 2>&1; then
    MYSQL_ROOT_ARGS=(-u root)
    db_ready=1
    break
  elif [ -f /etc/mysql/debian.cnf ] && "$MYSQL_BIN" --defaults-file=/etc/mysql/debian.cnf -e "SELECT 1;" >/dev/null 2>&1; then
    MYSQL_ROOT_ARGS=(--defaults-file=/etc/mysql/debian.cnf)
    db_ready=1
    break
  fi
  sleep 2
done
[ "$db_ready" = "1" ] || fail "MariaDB did not accept root unix_socket or /etc/mysql/debian.cnf authentication within 30s. If MariaDB root has a custom password on this VPS, restore unix_socket auth for root@localhost and retry."

PHP_FPM_SOCK="/run/php/php8.3-fpm.sock"
if [ ! -S "$PHP_FPM_SOCK" ]; then
  FOUND_SOCK=$(find /run/php/ -name "php*-fpm.sock" 2>/dev/null | head -n 1 || true)
  [ -n "$FOUND_SOCK" ] && PHP_FPM_SOCK="$FOUND_SOCK"
fi
mark_step_done "step2_stack"

# ── Step 3: Configure MariaDB Database (idempotent, preserves unix_socket) ───
CURRENT_STEP="3/7 database"
log "[3/7] Configuring MariaDB database and pterodactyl user..."

"$MYSQL_BIN" "${MYSQL_ROOT_ARGS[@]}" <<MYSQL_SCRIPT
CREATE DATABASE IF NOT EXISTS panel;
CREATE USER IF NOT EXISTS 'pterodactyl'@'127.0.0.1' IDENTIFIED BY '$DB_PASSWORD';
ALTER USER 'pterodactyl'@'127.0.0.1' IDENTIFIED BY '$DB_PASSWORD';
CREATE USER IF NOT EXISTS 'pterodactyl'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
ALTER USER 'pterodactyl'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
GRANT ALL PRIVILEGES ON panel.* TO 'pterodactyl'@'127.0.0.1' WITH GRANT OPTION;
GRANT ALL PRIVILEGES ON panel.* TO 'pterodactyl'@'localhost' WITH GRANT OPTION;
FLUSH PRIVILEGES;
MYSQL_SCRIPT
mark_step_done "step3_database"

# ── Step 4: Install & Configure Pterodactyl Panel (idempotent) ───────────────
CURRENT_STEP="4/7 panel"
log "[4/7] Installing and configuring Pterodactyl Panel..."

if step_done "step4_panel" \
   && [ -f /var/www/pterodactyl/artisan ] \
   && [ -f /var/www/pterodactyl/.env ] \
   && [ -f /etc/nginx/sites-enabled/pterodactyl.conf ] \
   && systemctl is-active --quiet pteroq 2>/dev/null; then
  log "[4/7] Pterodactyl Panel already configured (checkpoint verified) — skipping to next step."
else
  mkdir -p /var/www/pterodactyl
  cd /var/www/pterodactyl

  if [ ! -f /var/www/pterodactyl/artisan ] || [ ! -f /var/www/pterodactyl/bootstrap/app.php ] || [ ! -f /var/www/pterodactyl/vendor/autoload.php ]; then
    if [ ! -f /var/www/pterodactyl/artisan ] || [ ! -f /var/www/pterodactyl/bootstrap/app.php ]; then
      if [ -n "$PANEL_DL_PID" ] && wait "$PANEL_DL_PID" && [ -s /tmp/panel.tar.gz ]; then
        log "Using pre-downloaded Pterodactyl Panel release..."
        mv /tmp/panel.tar.gz panel.tar.gz
      else
        log "Downloading latest Pterodactyl Panel release..."
        curl -fsSL -o panel.tar.gz https://github.com/pterodactyl/panel/releases/latest/download/panel.tar.gz
      fi
      tar -xzf panel.tar.gz
      rm -f panel.tar.gz
    fi
    chmod -R 755 storage/* bootstrap/cache/

    if [ ! -f /var/www/pterodactyl/vendor/autoload.php ]; then
      if ! command -v composer >/dev/null 2>&1; then
        curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer
      fi
      export COMPOSER_ALLOW_SUPERUSER=1
      composer install --no-dev --optimize-autoloader --no-interaction
    else
      log "Panel vendor/ already bundled — skipping composer install."
    fi
  else
    log "Pterodactyl Panel files & vendor already present — fast-pathing download."
    chmod -R 755 storage/* bootstrap/cache/ || true
  fi

  if [ ! -f .env ]; then
    if [ -f .env.example ]; then
      cp .env.example .env
    else
      touch .env
    fi
  fi

  SAFE_TIMEZONE=$(resolve_safe_timezone "$TIMEZONE")
  if [ "$SAFE_TIMEZONE" != "$TIMEZONE" ]; then
    log "Normalized timezone '$TIMEZONE' -> '$SAFE_TIMEZONE' for PHP compatibility."
    TIMEZONE="$SAFE_TIMEZONE"
  fi

  set_env "APP_ENV" "production"
  set_env "APP_DEBUG" "false"
  set_env "APP_URL" "https://$PANEL_FQDN"
  set_env "APP_TIMEZONE" "$TIMEZONE"
  set_env "APP_ENVIRONMENT_ONLY" "false"
  set_env "TRUSTED_PROXIES" "*"
  set_env "DB_HOST" "127.0.0.1"
  set_env "DB_PORT" "3306"
  set_env "DB_DATABASE" "panel"
  set_env "DB_USERNAME" "pterodactyl"
  set_env "DB_PASSWORD" "$DB_PASSWORD"
  set_env "CACHE_DRIVER" "redis"
  set_env "SESSION_DRIVER" "redis"
  set_env "QUEUE_CONNECTION" "redis"
  set_env "REDIS_HOST" "127.0.0.1"
  set_env "REDIS_PASSWORD" "null"
  set_env "REDIS_PORT" "6379"

  if ! grep -q '^APP_KEY=base64:' .env 2>/dev/null; then
    # Generate a 32-byte AES-256-CBC key directly instead of calling artisan key:generate,
    # because Pterodactyl's SettingsServiceProvider resolves the Encrypter during console
    # boot when APP_ENVIRONMENT_ONLY=false and crashes if APP_KEY is still empty.
    GENERATED_APP_KEY="base64:$(/usr/bin/php -r 'echo base64_encode(random_bytes(32));')"
    set_env "APP_KEY" "$GENERATED_APP_KEY"
    log "Generated Pterodactyl APP_KEY."
  fi

  # Clear any stale cached Laravel config/routes from a previous partial install so updated .env values take effect
  rm -f /var/www/pterodactyl/bootstrap/cache/config.php /var/www/pterodactyl/bootstrap/cache/routes-*.php /var/www/pterodactyl/bootstrap/cache/events.php 2>/dev/null || true

  /usr/bin/php artisan migrate --seed --force --no-interaction

  SQL_EMAIL=$(printf '%s' "$ADMIN_EMAIL" | sed "s/'/''/g")
  SQL_USERNAME=$(printf '%s' "$ADMIN_USERNAME" | sed "s/'/''/g")
  if ! "$MYSQL_BIN" -u pterodactyl -p"$DB_PASSWORD" -N -B -e "SELECT 1 FROM panel.users WHERE email='${SQL_EMAIL}' OR username='${SQL_USERNAME}' LIMIT 1;" 2>/dev/null | grep -q '^1$'; then
    /usr/bin/php artisan p:user:make \
      --email="$ADMIN_EMAIL" \
      --username="$ADMIN_USERNAME" \
      --name-first="$ADMIN_FIRSTNAME" \
      --name-last="$ADMIN_LASTNAME" \
      --password="$ADMIN_PASSWORD" \
      --admin=1 \
      --no-interaction
  else
    log "Admin user ($ADMIN_EMAIL / $ADMIN_USERNAME) already exists — updating credentials and ensuring root_admin=1..."
    ADMIN_EMAIL="$ADMIN_EMAIL" ADMIN_USERNAME="$ADMIN_USERNAME" ADMIN_PASSWORD="$ADMIN_PASSWORD" /usr/bin/php -r '
require "/var/www/pterodactyl/vendor/autoload.php";
$app = require "/var/www/pterodactyl/bootstrap/app.php";
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$email = getenv("ADMIN_EMAIL");
$username = getenv("ADMIN_USERNAME");
$user = Pterodactyl\Models\User::where("email", $email)->first()
    ?? Pterodactyl\Models\User::where("username", $username)->first();
if (! $user) {
    fwrite(STDERR, "Admin user not found for password update.\n");
    exit(1);
}
if ($email && ! Pterodactyl\Models\User::where("email", $email)->where("id", "!=", $user->id)->exists()) {
    $user->email = $email;
}
$user->password = Illuminate\Support\Facades\Hash::make(getenv("ADMIN_PASSWORD"));
$user->root_admin = true;
$user->save();
'
  fi

  chown -R www-data:www-data /var/www/pterodactyl

  cat <<'EOF' > /etc/systemd/system/pteroq.service
[Unit]
Description=Pterodactyl Queue Worker
After=redis-server.service

[Service]
User=www-data
Group=www-data
Restart=always
ExecStart=/usr/bin/php /var/www/pterodactyl/artisan queue:work --queue=high,standard,low --sleep=3 --tries=3
StartLimitInterval=180
StartLimitBurst=30
RestartSec=5s

[Install]
WantedBy=multi-user.target
EOF

  systemctl daemon-reload
  systemctl enable pteroq.service
  systemctl restart pteroq.service

  (crontab -l 2>/dev/null || true; echo "* * * * * /usr/bin/php /var/www/pterodactyl/artisan schedule:run >> /dev/null 2>&1") | sort -u | crontab -

  cat <<EOF > /etc/nginx/sites-available/pterodactyl.conf
server {
    listen 80 default_server;
    server_name $PANEL_FQDN _;

    root /var/www/pterodactyl/public;
    index index.html index.htm index.php;
    charset utf-8;

    location / {
        try_files \$uri \$uri/ /index.php?\$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    access_log off;
    error_log  /var/log/nginx/pterodactyl.app-error.log error;

    client_max_body_size 100m;
    client_body_timeout 120s;

    sendfile off;

    location ~ \.php\$ {
        fastcgi_split_path_info ^(.+\.php)(/.+)\$;
        fastcgi_pass unix:$PHP_FPM_SOCK;
        fastcgi_index index.php;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME \$document_root\$fastcgi_script_name;
        fastcgi_param HTTP_PROXY "";
        fastcgi_intercept_errors off;
        fastcgi_buffer_size 16k;
        fastcgi_buffers 4 16k;
        fastcgi_connect_timeout 300;
        fastcgi_send_timeout 300;
        fastcgi_read_timeout 300;
    }

    location ~ /\.ht {
        deny all;
    }
}
EOF

  rm -f /etc/nginx/sites-enabled/default
  ln -sf /etc/nginx/sites-available/pterodactyl.conf /etc/nginx/sites-enabled/pterodactyl.conf
  nginx -t
  systemctl restart nginx
  mark_step_done "step4_panel"
fi

# ── Step 5: Create Location, Node & Wings config.yml via Laravel ─────────────
CURRENT_STEP="5/7 node-bootstrap"
log "[5/7] Creating Pterodactyl Location ($LOCATION_SHORT) and Node ($NODE_NAME)..."

mkdir -p /etc/pterodactyl /var/log/pterodactyl /var/lib/pterodactyl/volumes /var/run/wings

NODE_ID=$(
  LOCATION_SHORT="$LOCATION_SHORT" \
  NODE_NAME="$NODE_NAME" \
  WINGS_FQDN="$WINGS_FQDN" \
  NODE_MEMORY="$NODE_MEMORY" \
  NODE_DISK="$NODE_DISK" \
  /usr/bin/php -r '
require "/var/www/pterodactyl/vendor/autoload.php";
$app = require "/var/www/pterodactyl/bootstrap/app.php";
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$short = strtoupper(preg_replace("/[^a-zA-Z0-9]/", "", getenv("LOCATION_SHORT") ?: "AUTO")) ?: "AUTO";
$location = Pterodactyl\Models\Location::firstOrCreate(
    ["short" => $short],
    ["long" => "Auto-deployed Node"]
);

$nodeName = getenv("NODE_NAME") ?: "vertex-node-1";
$wingsFqdn = getenv("WINGS_FQDN");
$nodeMemory = (int) (getenv("NODE_MEMORY") ?: 4096);
$nodeDisk = (int) (getenv("NODE_DISK") ?: 51200);
$node = Pterodactyl\Models\Node::where("fqdn", $wingsFqdn)->first()
    ?? Pterodactyl\Models\Node::where("name", $nodeName)->first();
if (! $node) {
    $node = $app->make(Pterodactyl\Services\Nodes\NodeCreationService::class)->handle([
        "name" => $nodeName,
        "location_id" => $location->id,
        "fqdn" => $wingsFqdn,
        "scheme" => "https",
        "behind_proxy" => true,
        "public" => true,
        "maintenance_mode" => false,
        "memory" => $nodeMemory,
        "memory_overallocate" => 0,
        "disk" => $nodeDisk,
        "disk_overallocate" => 0,
        "upload_size" => 100,
        "daemonSFTP" => 2022,
        "daemonListen" => 443,
        "daemonBase" => "/var/lib/pterodactyl/volumes",
    ]);
} else {
    $dirty = false;
    if ($node->fqdn !== $wingsFqdn && $wingsFqdn) {
        $node->fqdn = $wingsFqdn;
        $dirty = true;
    }
    if ((int) $node->location_id !== (int) $location->id) {
        $node->location_id = $location->id;
        $dirty = true;
    }
    if ($dirty) {
        $node->save();
    }
}

$rawYaml = $node->getYamlConfiguration();
$cfg = Symfony\Component\Yaml\Yaml::parse($rawYaml);
$cfg["api"]["port"] = 8080;
$cfg["api"]["ssl"]["enabled"] = false;
if (! isset($cfg["allowed_mounts"]) || ! is_array($cfg["allowed_mounts"])) {
    $cfg["allowed_mounts"] = [];
}
$yamlOut = Symfony\Component\Yaml\Yaml::dump(
    $cfg,
    4,
    2,
    Symfony\Component\Yaml\Yaml::DUMP_EMPTY_ARRAY_AS_SEQUENCE
);
file_put_contents("/etc/pterodactyl/config.yml", $yamlOut);
chmod("/etc/pterodactyl/config.yml", 0600);
echo $node->id;
'
)

[ -n "$NODE_ID" ] || fail "Failed to bootstrap Location/Node or generate /etc/pterodactyl/config.yml"
log "Configured Pterodactyl Node ID: $NODE_ID"
mark_step_done "step5_node"

# ── Step 6: Install & Start Wings Daemon (idempotent) ────────────────────────
CURRENT_STEP="6/7 wings"
log "[6/7] Installing and starting Wings daemon..."

if [ ! -x /usr/local/bin/wings ]; then
  if [ -n "$WINGS_DL_PID" ] && wait "$WINGS_DL_PID" && [ -s /tmp/wings_linux_amd64 ]; then
    mv /tmp/wings_linux_amd64 /usr/local/bin/wings
  else
    curl -fsSL -o /usr/local/bin/wings "https://github.com/pterodactyl/wings/releases/latest/download/wings_linux_amd64"
  fi
  chmod u+x /usr/local/bin/wings
else
  log "Wings binary already present — skipping download."
fi

cat <<'EOF' > /etc/systemd/system/wings.service
[Unit]
Description=Pterodactyl Wings Daemon
After=docker.service
Requires=docker.service
PartOf=docker.service

[Service]
User=root
WorkingDirectory=/etc/pterodactyl
LimitNOFILE=4096
PIDFile=/var/run/wings/daemon.pid
ExecStart=/usr/local/bin/wings
Restart=on-failure
StartLimitInterval=180
StartLimitBurst=30
RestartSec=5s

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable wings
systemctl restart wings
mark_step_done "step6_wings"

# ── Step 7: Wipe Install Artifacts & Post Completion Webhook ─────────────────
CURRENT_STEP="7/7 webhook"
log "[7/7] Installation complete. Removing setup script/logs and notifying Vertex Panel..."

PAYLOAD=$(
  DEPLOY_ID="$DEPLOY_ID" \
  DEPLOY_SECRET="$DEPLOY_SECRET" \
  PANEL_FQDN="$PANEL_FQDN" \
  ADMIN_EMAIL="$ADMIN_EMAIL" \
  ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  NODE_ID="$NODE_ID" \
  python3 -c '
import json, os
print(json.dumps({
    "deploy_id": os.environ["DEPLOY_ID"],
    "deploy_secret": os.environ["DEPLOY_SECRET"],
    "panel_url": "https://" + os.environ["PANEL_FQDN"],
    "admin_email": os.environ["ADMIN_EMAIL"],
    "admin_password": os.environ["ADMIN_PASSWORD"],
    "node_id": int(os.environ["NODE_ID"]),
    "node_status": "ready",
}))
'
)

# Delete install script, logs, credentials file, and state BEFORE webhook unlocks terminal access
INSTALL_SUCCEEDED=1
cleanup_sensitive_files

curl -fsS -m 20 --retry 5 --retry-delay 5 -X POST "$WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD"

WEBHOOK_SENT=1
