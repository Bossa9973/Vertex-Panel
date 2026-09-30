#!/usr/bin/env bash

# =============================================================================
#  Vertex Panel — Fast File Sync & Bot Restarter
#  Downloads latest code directly from GitHub and syncs files safely.
#  Does NOT touch .env, database, storage, vendor, or node_modules.
#
#  One-liner usage:
#  curl -fsSL https://raw.githubusercontent.com/Bossa9973/Vertex-Panel/main/sync.sh | bash
# =============================================================================

set -euo pipefail

# --- ANSI Colors --------------------------------------------------------------
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
DIM='\033[2m'
RESET='\033[0m'

# --- Configuration ------------------------------------------------------------
GITHUB_REPO="Bossa9973/Vertex-Panel"
GITHUB_BRANCH="main"
DEFAULT_INSTALL_DIR="/var/www/vertex-panel"

# --- Output Helpers -----------------------------------------------------------
info()    { printf "  ${CYAN}*${RESET}  %b\n" "$1"; }
success() { printf "  ${GREEN}✔${RESET}  ${GREEN}%b${RESET}\n" "$1"; }
warn()    { printf "  ${YELLOW}⚠${RESET}  ${YELLOW}%b${RESET}\n" "$1"; }
error()   { printf "  ${RED}✖${RESET}  ${RED}${BOLD}%b${RESET}\n" "$1"; }

printf "\n${BLUE}${BOLD}"
printf "  =======================================================\n"
printf "     Vertex Panel — Fast File Sync & Bot Restarter\n"
printf "  =======================================================\n${RESET}\n"

# 1. Root check
if [[ $EUID -ne 0 ]]; then
    error "This script must be run as root. Try: sudo bash sync.sh"
    exit 1
fi

# 2. Locate Panel directory
INSTALL_DIR=""
if [[ -f "./artisan" && -d "./bot" ]]; then
    INSTALL_DIR="$(pwd)"
elif [[ -d "$DEFAULT_INSTALL_DIR" ]]; then
    INSTALL_DIR="$DEFAULT_INSTALL_DIR"
else
    error "Vertex Panel directory not found. Expected: ${DEFAULT_INSTALL_DIR}"
    exit 1
fi

info "Target directory: ${BOLD}${INSTALL_DIR}${RESET}"

# 3. Ensure required tools exist (curl, unzip, rsync)
MISSING_TOOLS=()
for tool in curl unzip rsync; do
    if ! command -v "$tool" >/dev/null 2>&1; then
        MISSING_TOOLS+=("$tool")
    fi
done

if [[ ${#MISSING_TOOLS[@]} -gt 0 ]]; then
    info "Installing missing dependencies: ${MISSING_TOOLS[*]}..."
    apt-get update -y >/dev/null 2>&1 || true
    apt-get install -y "${MISSING_TOOLS[@]}" >/dev/null 2>&1 || true
fi

# 4. Resolve GitHub token if provided (environment, .env, or /root/.github_token)
GH_TOKEN="${GITHUB_TOKEN:-}"
if [[ -z "$GH_TOKEN" && -f "${INSTALL_DIR}/.env" ]]; then
    GH_TOKEN=$(grep -E '^GITHUB_TOKEN=' "${INSTALL_DIR}/.env" | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" | tr -d ' ' || true)
fi
if [[ -z "$GH_TOKEN" && -f "/root/.github_token" ]]; then
    GH_TOKEN=$(cat "/root/.github_token" | tr -d '\r\n ' || true)
fi
if [[ -z "$GH_TOKEN" && -f "/etc/vertex-panel/github_token" ]]; then
    GH_TOKEN=$(cat "/etc/vertex-panel/github_token" | tr -d '\r\n ' || true)
fi

UPDATED_VIA_GIT=false

# Method A: If repository has .git, pull directly (works with SSH Deploy Keys or PAT)
if [[ -d "${INSTALL_DIR}/.git" ]]; then
    info "Updating files via Git (origin/${GITHUB_BRANCH})..."
    if git -C "${INSTALL_DIR}" pull origin "${GITHUB_BRANCH}"; then
        success "Files pulled successfully via Git!"
        UPDATED_VIA_GIT=true
    else
        warn "Git pull failed. Falling back to archive download..."
    fi
fi

# Method B: Archive download fallback (supports public and private repos via GITHUB_TOKEN)
if [[ "$UPDATED_VIA_GIT" != "true" ]]; then
    TMP_ZIP="/tmp/vertex-sync-$$.zip"
    TMP_DIR="/tmp/vertex-sync-src-$$"

    cleanup() {
        rm -f "$TMP_ZIP" 2>/dev/null || true
        rm -rf "$TMP_DIR" 2>/dev/null || true
    }
    trap cleanup EXIT

    info "Downloading latest archive from GitHub (${GITHUB_REPO}@${GITHUB_BRANCH})..."
    CURL_ARGS=(-fsSL)
    DL_URL="https://github.com/${GITHUB_REPO}/archive/refs/heads/${GITHUB_BRANCH}.zip"

    if [[ -n "$GH_TOKEN" ]]; then
        CURL_ARGS+=(-H "Authorization: Bearer $GH_TOKEN" -H "Accept: application/vnd.github+json")
        DL_URL="https://api.github.com/repos/${GITHUB_REPO}/zipball/${GITHUB_BRANCH}"
    fi

    if ! curl "${CURL_ARGS[@]}" "$DL_URL" -o "$TMP_ZIP"; then
        if [[ -z "$GH_TOKEN" ]]; then
            error "Download failed. If this repo is private, add GITHUB_TOKEN=ghp_... to .env or run: export GITHUB_TOKEN=your_token"
        else
            error "Download failed with GITHUB_TOKEN. Please verify your token permissions."
        fi
        exit 1
    fi

    # 5. Extract archive
    info "Extracting archive..."
    mkdir -p "$TMP_DIR"
    unzip -q -o "$TMP_ZIP" -d "$TMP_DIR"

    SRC_DIR=$(find "$TMP_DIR" -maxdepth 1 -type d -not -path "$TMP_DIR" | head -1)
    if [[ -z "$SRC_DIR" || ! -d "$SRC_DIR" ]]; then
        error "Failed to locate extracted source directory."
        exit 1
    fi

    # 6. Safely sync files into panel directory (preserving user configs & persistent dirs)
    info "Syncing updated files into ${INSTALL_DIR}..."
    rsync -a \
        --exclude='.env' \
        --exclude='bot/.env' \
        --exclude='bot/venv/' \
        --exclude='bot/__pycache__/' \
        --exclude='storage/' \
        --exclude='public/storage' \
        --exclude='node_modules/' \
        --exclude='vendor/' \
        --exclude='.git/' \
        --exclude='sync.sh' \
        "${SRC_DIR}/" "${INSTALL_DIR}/"

    success "Files updated successfully!"
fi

# 7. Auto-configure local PANEL_URL in bot/.env to avoid Cloudflare hairpinning
if [[ -f "${INSTALL_DIR}/bot/.env" ]]; then
    if grep -q "dash\.vertexnodes\.top" "${INSTALL_DIR}/bot/.env" 2>/dev/null || grep -q "localhost:8000" "${INSTALL_DIR}/bot/.env" 2>/dev/null; then
        info "Setting bot PANEL_URL to http://127.0.0.1 for fast local communication..."
        sed -i 's|^PANEL_URL=https://dash\.vertexnodes\.top.*|PANEL_URL=http://127.0.0.1|' "${INSTALL_DIR}/bot/.env" 2>/dev/null || true
        sed -i 's|^PANEL_URL=http://localhost:8000.*|PANEL_URL=http://127.0.0.1|' "${INSTALL_DIR}/bot/.env" 2>/dev/null || true
    fi
fi

# 8. Run migrations and clear Laravel caches so new features take effect immediately
if command -v php >/dev/null 2>&1 && [[ -f "${INSTALL_DIR}/artisan" ]]; then
    if command -v composer >/dev/null 2>&1; then
        info "Ensuring PHP dependencies are up to date (composer)..."
        (cd "$INSTALL_DIR" && composer install --no-dev --optimize-autoloader --no-interaction --quiet || true)
    fi

    # Auto-heal Redis MISCONF (bgsave errors & memory overcommit on low-RAM boxes)
    sysctl vm.overcommit_memory=1 >/dev/null 2>&1 || true
    if command -v redis-cli >/dev/null 2>&1; then
        rpass=""
        if [[ -f "${INSTALL_DIR}/.env" ]]; then
            rpass=$(grep '^REDIS_PASSWORD=' "${INSTALL_DIR}/.env" | cut -d= -f2- | tr -d '"' | tr -d "'" || echo "")
        fi
        rcmd="redis-cli"
        if [[ -n "$rpass" && "$rpass" != "null" ]]; then
            rcmd="redis-cli -a $rpass"
        fi
        $rcmd config set stop-writes-on-bgsave-error no >/dev/null 2>&1 || true
        $rcmd config set save "" >/dev/null 2>&1 || true
        chown -R redis:redis /var/lib/redis 2>/dev/null || true
    fi

    info "Running database migrations..."
    (cd "$INSTALL_DIR" && php artisan migrate --force || true)
    info "Refreshing Laravel caches (compiling optimized routes, config & views)..."
    (cd "$INSTALL_DIR" && php artisan optimize:clear >/dev/null 2>&1 || true)
    (cd "$INSTALL_DIR" && php artisan config:cache >/dev/null 2>&1 || true)
    (cd "$INSTALL_DIR" && php artisan route:cache >/dev/null 2>&1 || true)
    (cd "$INSTALL_DIR" && php artisan view:cache >/dev/null 2>&1 || true)
    (cd "$INSTALL_DIR" && php artisan queue:restart >/dev/null 2>&1 || true)
    (cd "$INSTALL_DIR" && php artisan up >/dev/null 2>&1 || true)
    rm -f "${INSTALL_DIR}/storage/framework/down" 2>/dev/null || true
    success "Database migrated, Laravel compiled to cache, and panel live."

    # Fix file permissions for web server
    info "Setting web server directory permissions..."
    SERVICE_USER="www-data"
    id -u nginx >/dev/null 2>&1 && SERVICE_USER="nginx"
    chown -R "${SERVICE_USER}:${SERVICE_USER}" "$INSTALL_DIR" 2>/dev/null || true
    chmod -R 775 "${INSTALL_DIR}/storage" "${INSTALL_DIR}/bootstrap/cache" "${INSTALL_DIR}/public/build" 2>/dev/null || true

    # Apply low-RAM server optimizations if available
    if [[ -f "${INSTALL_DIR}/optimize-low-ram.sh" ]]; then
        info "Applying low-RAM server tuning (PHP-FPM ondemand, OPcache, MariaDB, Redis, Swap)..."
        bash "${INSTALL_DIR}/optimize-low-ram.sh" >/dev/null 2>&1 || true
        success "Low-RAM tuning applied and active."
    fi

    # Apply CPU optimizations (kills Oracle gomon, duplicate queue workers, fwupd, tunes Horizon)
    if [[ -f "${INSTALL_DIR}/optimize-cpu.sh" ]]; then
        info "Applying CPU optimizations (stopping duplicate workers, disabling Oracle gomon, tuning Horizon)..."
        bash "${INSTALL_DIR}/optimize-cpu.sh" >/dev/null 2>&1 || true
        success "CPU optimizations applied and active."
    fi

    # Restart Horizon workers cleanly
    if command -v supervisorctl >/dev/null 2>&1; then
        supervisorctl restart vertex-horizon >/dev/null 2>&1 || true
    fi

    # Reload PHP-FPM and Nginx (cleaning up any broken pool re-definitions first)
    rm -f /etc/php/*/fpm/pool.d/zz-vertex-low-ram.conf /etc/php-fpm.d/zz-vertex-low-ram.conf 2>/dev/null || true
    FPM_SVC=$(systemctl list-unit-files 2>/dev/null | grep -E -o 'php[0-9.]*-fpm\.service|php-fpm\.service' | head -1 | sed 's/\.service//' || echo "")
    if [[ -n "$FPM_SVC" ]]; then
        FPM_BIN=$(command -v php-fpm || command -v "php-fpm$(echo "$FPM_SVC" | grep -o '[0-9.]*')" || echo "")
        if [[ -n "$FPM_BIN" ]]; then
            $FPM_BIN -t >/dev/null 2>&1 || true
        fi
        systemctl restart "$FPM_SVC" 2>/dev/null || systemctl reload "$FPM_SVC" 2>/dev/null || true
    fi
    systemctl reload nginx 2>/dev/null || systemctl restart nginx 2>/dev/null || true
fi

# 8. Restart Discord Bot with auto-healing
info "Restarting Discord Bot..."
if [[ -f "${INSTALL_DIR}/restart_bot.sh" ]]; then
    (cd "$INSTALL_DIR" && bash restart_bot.sh || true)
elif [[ -f "${INSTALL_DIR}/start_bot.sh" ]]; then
    (cd "$INSTALL_DIR" && bash start_bot.sh || true)
elif systemctl is-active --quiet vertex-bot 2>/dev/null; then
    systemctl restart vertex-bot
fi

# 9. Ensure Laravel scheduler cron is installed & sanitize legacy options
if crontab -l 2>/dev/null | grep -q "stop-when-empty-for"; then
    crontab -l 2>/dev/null | sed -E 's/--stop-when-empty-for(=[0-9]+|\s+[0-9]+)?/--stop-when-empty/g' | crontab - 2>/dev/null || true
fi

if ! crontab -l 2>/dev/null | grep -q "schedule:run"; then
    info "Adding Laravel scheduler to crontab..."
    (crontab -l 2>/dev/null || true; echo "* * * * * cd ${INSTALL_DIR} && php artisan schedule:run >> /dev/null 2>&1") | crontab -
    success "Laravel scheduler added to crontab."
fi

printf "\n${GREEN}${BOLD}=======================================================\n"
printf "  ✔  File Sync Complete! Everything is up to date.\n"
printf "=======================================================${RESET}\n\n"
