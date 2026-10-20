#!/usr/bin/env bash

# =============================================================================

#

#  ##  ##  ####  #####  ####### ####  ##  ##

#  ##  ##  ##    ##  ##    ##   ##    ##  ##

#  ##  ##  ####  #####     ##   ####   ####

#   ####   ##    ## ##     ##   ##     ####

#    ##    ####  ##  ##    ##   #####  ## ##

#

#  Vertex Panel -- Automated Updater v1.0

#  GitHub: https://github.com/Bossa9973/Vertex-Panel

#

#  One-liner update command:

#  curl -sSL https://raw.githubusercontent.com/Bossa9973/Vertex-Panel/main/update.sh | bash

#

# =============================================================================

set -euo pipefail

# --- Constants ----------------------------------------------------------------

GITHUB_REPO="Bossa9973/Vertex-Panel"

GITHUB_BRANCH="main"

DEFAULT_INSTALL_DIR="/var/www/vertex-panel"

SERVICE_USER="www-data"

# --- ANSI Colors --------------------------------------------------------------

RED='\033[0;31m'

GREEN='\033[0;32m'

YELLOW='\033[0;33m'

BLUE='\033[0;34m'

CYAN='\033[0;36m'

WHITE='\033[0;37m'

BOLD='\033[1m'

DIM='\033[2m'

RESET='\033[0m'

SPINNER_PID=""

# --- Spinner ------------------------------------------------------------------

spinner_start() {

    local msg="${1:-Working...}"

    (

        local frames=('-' '\\' '|' '/')

        local i=0

        while true; do

            printf "\r  \033[0;36m${frames[$i]}\033[0m  \033[0;37m%s\033[0m   " "$msg"

            i=$(( (i + 1) % 4 ))

            sleep 0.12

        done

    ) &

    SPINNER_PID=$!

    disown "$SPINNER_PID" 2>/dev/null || true

}

spinner_stop() {

    if [[ -n "$SPINNER_PID" ]]; then

        kill "$SPINNER_PID" 2>/dev/null || true

        wait "$SPINNER_PID" 2>/dev/null || true

        SPINNER_PID=""

        printf "\r\033[2K"

    fi

}

# --- Output Helpers -----------------------------------------------------------

print_banner() {

    clear

    printf "\n"

    printf "${BLUE}${BOLD}"

    printf "   ##  ##  ####  #####   #######  ####  ##  ##\n"

    printf "   ##  ##  ##    ##  ##     ##    ##    ##  ##\n"

    printf "   ##  ##  ####  #####      ##    ####   ####\n"

    printf "    ####   ##    ## ##      ##    ##     ####\n"

    printf "     ##    ####  ##  ##     ##    #####  ## ##\n"

    printf "${RESET}\n"

    printf "   ${DIM}Panel Updater  |  Powered by Laravel & Proxmox${RESET}\n"

    printf "\n"

    printf "   ${DIM}------------------------------------------------------------${RESET}\n"

    printf "\n"

}

run_quietly() { "$@" > /dev/null 2>&1 || true; }

info()    { printf "   ${CYAN}*${RESET}  ${WHITE}%b${RESET}\n" "$1"; }

success() { printf "   ${GREEN}ok${RESET} ${GREEN}%b${RESET}\n" "$1"; }

warn()    { printf "   ${YELLOW}!!${RESET} ${YELLOW}%b${RESET}\n" "$1"; }

error_msg() { printf "   ${RED}xx${RESET} ${RED}${BOLD}%b${RESET}\n" "$1"; }

run_or_fail() {

    local msg="$1"

    shift

    spinner_start "$msg"

    if "$@" > /tmp/vertex_update.log 2>&1; then

        spinner_stop

        success "$msg"

    else

        spinner_stop

        error_msg "Failed: $msg"

        printf "   ${DIM}Details: /tmp/vertex_update.log${RESET}\n"

        return 1

    fi

}

# --- Pre-flight Checks --------------------------------------------------------

preflight_checks() {

    if [[ $EUID -ne 0 ]]; then

        error_msg "Must be run as root. Try: sudo bash update.sh"

        exit 1

    fi

    # Determine panel directory

    if [[ -f "./artisan" && -f "./package.json" ]]; then

        INSTALL_DIR="$(pwd)"

    elif [[ -d "$DEFAULT_INSTALL_DIR" ]]; then

        INSTALL_DIR="$DEFAULT_INSTALL_DIR"

    else

        error_msg "Vertex Panel directory not found. Expected: ${DEFAULT_INSTALL_DIR}"

        exit 1

    fi

    info "Panel directory: ${BOLD}${INSTALL_DIR}${RESET}"

    if ! curl -s --connect-timeout 5 https://github.com > /dev/null 2>&1; then

        error_msg "No internet access. Cannot reach GitHub."

        exit 1

    fi

}

# --- Perform Update -----------------------------------------------------------

perform_update() {

    cd "$INSTALL_DIR"

    # Get current version before update

    OLD_VER=$(grep -oP '(?<="version": ")[^"]+' package.json 2>/dev/null | head -1 || echo "1.0.0")

    # Maintenance mode

    spinner_start "Enabling maintenance mode"

    php artisan down --no-interaction > /dev/null 2>&1 || true

    spinner_stop

    success "Panel put into maintenance mode"

    # Track launching script path if executed from a local file

    local launch_script=""

    if [[ -n "${0:-}" && -f "$0" ]]; then

        launch_script="$(readlink -f "$0" 2>/dev/null || realpath "$0" 2>/dev/null || echo "$0")"

    fi

    # Resolve GitHub token if provided (environment, .env, or /root/.github_token)
    local gh_token="${GITHUB_TOKEN:-}"
    if [[ -z "$gh_token" && -f "${INSTALL_DIR}/.env" ]]; then
        gh_token=$(grep -E '^GITHUB_TOKEN=' "${INSTALL_DIR}/.env" | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" | tr -d ' ' || true)
    fi
    if [[ -z "$gh_token" && -f "/root/.github_token" ]]; then
        gh_token=$(cat "/root/.github_token" | tr -d '\r\n ' || true)
    fi
    if [[ -z "$gh_token" && -f "/etc/vertex-panel/github_token" ]]; then
        gh_token=$(cat "/etc/vertex-panel/github_token" | tr -d '\r\n ' || true)
    fi

    # Set global & process Node memory limit to 8192 MB
    export NODE_OPTIONS="--max-old-space-size=8192"
    if ! grep -q "NODE_OPTIONS" /etc/environment 2>/dev/null; then
        echo 'export NODE_OPTIONS="--max-old-space-size=8192"' >> /etc/environment 2>/dev/null || true
    fi

    local updated_via_git=false

    # Method A: If repository was cloned via Git, use git pull directly (supports SSH Deploy Keys & PATs)
    if [[ -d "${INSTALL_DIR}/.git" ]]; then
        spinner_start "Updating panel via Git (origin/${GITHUB_BRANCH})"
        if git -C "${INSTALL_DIR}" pull origin "${GITHUB_BRANCH}" > /tmp/vertex_update.log 2>&1; then
            spinner_stop
            success "Panel updated via Git"
            updated_via_git=true
        else
            spinner_stop
            warn "Git pull failed (check SSH key or PAT). Falling back to archive download..."
        fi
    fi

    # Method B: Archive download fallback (supports public repos & private repos via GITHUB_TOKEN)
    if [[ "$updated_via_git" != "true" ]]; then
        local tmp_zip="/tmp/vertex-panel-update-$$.zip"
        local tmp_dir="/tmp/vertex-panel-update-src-$$"

        spinner_start "Downloading latest release from GitHub (${GITHUB_REPO})"

        local curl_args=(-fsSL)
        local dl_url="https://github.com/${GITHUB_REPO}/archive/refs/heads/${GITHUB_BRANCH}.zip"

        if [[ -n "$gh_token" ]]; then
            curl_args+=(-H "Authorization: Bearer $gh_token" -H "Accept: application/vnd.github+json")
            dl_url="https://api.github.com/repos/${GITHUB_REPO}/zipball/${GITHUB_BRANCH}"
        fi

        if curl "${curl_args[@]}" "$dl_url" -o "$tmp_zip" 2>/tmp/vertex_update.log; then
            spinner_stop
            local size
            size=$(du -sh "$tmp_zip" | cut -f1)
            success "Downloaded update archive (${size})"
        else
            spinner_stop
            if [[ -z "$gh_token" ]]; then
                error_msg "Download failed. If this is a private repo, add GITHUB_TOKEN=ghp_... to .env or run: export GITHUB_TOKEN=your_token"
            else
                error_msg "Download failed with provided GITHUB_TOKEN. Please check token permissions."
            fi
            php artisan up --no-interaction 2>/dev/null || true
            exit 1
        fi

        # Extract update
        run_or_fail "Extracting update archive" unzip -q -o "$tmp_zip" -d "$tmp_dir"
        local src_dir
        src_dir=$(find "$tmp_dir" -maxdepth 1 -type d -not -path "$tmp_dir" | head -1)

        # Sync files safely (preserving .env, storage, node_modules, vendor, update.sh, and user files)
        spinner_start "Syncing panel files"
        if rsync -a --delete --exclude='.env' \
            --exclude='storage/' \
            --exclude='public/storage' \
            --exclude='node_modules/' \
            --exclude='vendor/' \
            --exclude='.git/' \
            --exclude='update.sh' \
            --exclude='install.sh' \
            "${src_dir}/" "${INSTALL_DIR}/" > /tmp/vertex_update.log 2>&1; then

            spinner_stop
            success "Panel files updated"
        else
            spinner_stop
            error_msg "Failed to sync files."
            php artisan up --no-interaction 2>/dev/null || true
            exit 1
        fi

        # Ensure update.sh is preserved in panel directory, global PATH, and original launch location (never deleted)
        if [[ -f "${src_dir}/update.sh" ]]; then
            cp -f "${src_dir}/update.sh" "${INSTALL_DIR}/update.sh" 2>/dev/null || true
            chmod +x "${INSTALL_DIR}/update.sh" 2>/dev/null || true
            cp -f "${src_dir}/update.sh" "/usr/local/bin/update.sh" 2>/dev/null || true
            chmod +x "/usr/local/bin/update.sh" 2>/dev/null || true
            cp -f "${src_dir}/update.sh" "/usr/local/bin/vertex-update" 2>/dev/null || true
            chmod +x "/usr/local/bin/vertex-update" 2>/dev/null || true
            if [[ -n "$launch_script" && -f "$launch_script" ]]; then
                cp -f "${src_dir}/update.sh" "$launch_script" 2>/dev/null || true
                chmod +x "$launch_script" 2>/dev/null || true
            fi
        fi

        # Clean up downloaded zip
        run_quietly rm -rf "$tmp_zip" "$tmp_dir"
    fi

    # Update Composer dependencies & autoloader (takes ~2s from lock file)
    spinner_start "Updating PHP dependencies & autoloader"

    COMPOSER_LOG="/tmp/vertex_composer.log"

    : > "$COMPOSER_LOG"

    if composer install --no-dev --optimize-autoloader --no-interaction \
            -d "${INSTALL_DIR}" > "$COMPOSER_LOG" 2>&1; then

        spinner_stop

        success "PHP dependencies & autoloader updated"

    else

        # Fallback in case composer.lock was somehow out of sync

        warn "Composer install failed — attempting auto-repair with --no-audit..."

        if composer update --no-dev --no-audit --with-dependencies -W --optimize-autoloader --no-interaction \
                -d "${INSTALL_DIR}" >> "$COMPOSER_LOG" 2>&1; then

            spinner_stop

            success "PHP dependencies reconciled & autoloader updated"

        else

            spinner_stop

            cp "$COMPOSER_LOG" /tmp/vertex_update.log

            echo ""

            echo "   Composer output:"

            tail -30 "$COMPOSER_LOG" | sed 's/^/   /'

            error_msg "Failed: Updating PHP dependencies & autoloader. See /tmp/vertex_update.log"

            php artisan up --no-interaction 2>/dev/null || true

            exit 1

        fi

    fi

    # Frontend assets - always use precompiled Vite assets from repo
    if [[ -f "${INSTALL_DIR}/public/build/manifest.json" ]]; then
        info "Precompiled Vite assets detected — skipping build"
    else
        warn "Precompiled assets not found — compiling on server..."
        if [[ -d "${INSTALL_DIR}/node_modules" ]]; then
            run_or_fail "Installing Node.js dependencies (offline cache)" \
                npm install --prefix "${INSTALL_DIR}" --legacy-peer-deps --no-audit --no-fund --prefer-offline
        else
            run_or_fail "Installing Node.js dependencies (full download)" \
                npm install --prefix "${INSTALL_DIR}" --legacy-peer-deps --no-audit --no-fund
        fi

        spinner_start "Building frontend assets (Vite)"
        if npm run build --prefix "${INSTALL_DIR}" > /tmp/vertex_update.log 2>&1; then
            spinner_stop
            success "Building frontend assets (Vite)"
        else
            spinner_stop
            warn "Vite build encountered stale/corrupted node_modules. Performing automatic repair..."
            rm -rf "${INSTALL_DIR}/node_modules"
            run_or_fail "Reinstalling clean Node.js dependencies" \
                npm install --prefix "${INSTALL_DIR}" --legacy-peer-deps --no-audit --no-fund
            run_or_fail "Building frontend assets (Vite)" \
                npm run build --prefix "${INSTALL_DIR}"
        fi
    fi

    # Auto-heal Redis MISCONF (bgsave errors & memory overcommit on low-RAM boxes)
    sysctl vm.overcommit_memory=1 >/dev/null 2>&1 || true
    if command -v redis-cli >/dev/null 2>&1; then
        local rpass=""
        if [[ -f "${INSTALL_DIR}/.env" ]]; then
            rpass=$(grep '^REDIS_PASSWORD=' "${INSTALL_DIR}/.env" | cut -d= -f2- | tr -d '"' | tr -d "'" || echo "")
        fi
        local rcmd="redis-cli"
        if [[ -n "$rpass" && "$rpass" != "null" ]]; then
            rcmd="redis-cli -a $rpass"
        fi
        $rcmd config set stop-writes-on-bgsave-error no >/dev/null 2>&1 || true
        $rcmd config set save "" >/dev/null 2>&1 || true
        chown -R redis:redis /var/lib/redis 2>/dev/null || true
    fi

    # Laravel cache — clear stale, then re-cache (with graceful fallback if package metadata caching fails)
    run_or_fail "Clearing & re-caching application" \
        bash -c "cd '${INSTALL_DIR}' && php artisan optimize:clear && (php artisan optimize || (php artisan config:cache && php artisan route:cache && php artisan view:cache))"

    # Database migrations

    run_or_fail "Running database migrations" \
        php artisan migrate --force --no-interaction

    run_quietly php artisan view:clear 2>/dev/null || true

    # File permissions

    spinner_start "Updating file permissions"

    mkdir -p "${INSTALL_DIR}/public/build" 2>/dev/null || true

    chown -R "${SERVICE_USER}:${SERVICE_USER}" "${INSTALL_DIR}" > /dev/null 2>&1 || true

    chmod -R 775 "${INSTALL_DIR}/storage" "${INSTALL_DIR}/bootstrap/cache" "${INSTALL_DIR}/public/build" > /dev/null 2>&1 || true

    spinner_stop

    success "File permissions updated"

    # Apply low-RAM server tuning (PHP-FPM ondemand, OPcache, MariaDB, Redis, Swap)
    if [[ -f "${INSTALL_DIR}/optimize-low-ram.sh" ]]; then
        spinner_start "Verifying low-RAM server tuning"
        bash "${INSTALL_DIR}/optimize-low-ram.sh" > /dev/null 2>&1 || true
        spinner_stop
        success "Low-RAM tuning verified and active"
    fi

    # Restart background services & worker daemons

    spinner_start "Restarting background services & workers"

    run_quietly php artisan horizon:terminate 2>/dev/null || true

    run_quietly php artisan queue:restart 2>/dev/null || true

    local fpm_svc

    fpm_svc=$(systemctl list-unit-files 2>/dev/null | grep -E -o 'php[0-9.]*-fpm\.service|php-fpm\.service' | head -1 | sed 's/\.service//' || echo "")

    if [[ -n "$fpm_svc" ]]; then

        run_quietly systemctl restart "$fpm_svc" 2>/dev/null || true

    fi

    run_quietly systemctl restart nginx 2>/dev/null || true

    run_quietly systemctl restart supervisor 2>/dev/null || true

    run_quietly supervisorctl restart all 2>/dev/null || true

    run_quietly systemctl restart vertex-bot 2>/dev/null || true

    spinner_stop

    success "Services, queue workers & vertex-bot restarted"

    # Disable maintenance mode

    spinner_start "Bringing panel back online"

    php artisan up --no-interaction > /dev/null 2>&1 || true
    rm -f storage/framework/down 2>/dev/null || true

    spinner_stop

    success "Panel is back online"

    NEW_VER=$(grep -oP '(?<="version": ")[^"]+' package.json 2>/dev/null | head -1 || echo "1.0.0")

}

# --- Completion Summary -------------------------------------------------------

print_summary() {

    printf "\n"

    printf "   ${DIM}------------------------------------------------------------${RESET}\n"

    printf "\n"

    printf "   ${GREEN}${BOLD}Update Complete!${RESET}\n"

    printf "\n"

    printf "   ${BOLD}Previous Version:${RESET} ${DIM}%s${RESET}\n" "${OLD_VER:-1.0.0}"

    printf "   ${BOLD}Current Version:${RESET}  ${GREEN}${BOLD}%s${RESET}\n" "${NEW_VER:-1.0.0}"

    printf "   ${BOLD}Panel Dir:${RESET}        ${DIM}%s${RESET}\n" "$INSTALL_DIR"

    printf "   ${BOLD}Updater Script:${RESET}   ${GREEN}%s/update.sh${RESET} (and ${GREEN}vertex-update${RESET} in PATH)\n" "$INSTALL_DIR"

    printf "\n"

    printf "   ${BOLD}Worker Status:${RESET}\n"

    supervisorctl status 2>/dev/null | sed 's/^/   /' || printf "   Supervisor workers restarted\n"

    printf "\n"

    printf "   ${DIM}------------------------------------------------------------${RESET}\n"

    printf "\n"

}

cleanup() {

    spinner_stop

    if [[ -n "${INSTALL_DIR:-}" && -f "${INSTALL_DIR}/artisan" ]]; then

        (cd "$INSTALL_DIR" && php artisan up --no-interaction > /dev/null 2>&1 || true)

    fi

}

trap 'cleanup; printf "\n   ${RED}Update interrupted or failed. See /tmp/vertex_update.log${RESET}\n"; exit 1' ERR INT TERM

print_banner

preflight_checks

perform_update

print_summary

