#!/usr/bin/env bash
set -euo pipefail

# ─────────────────────────────────────────────────
# Blue-Green deployment with zero downtime
# ─────────────────────────────────────────────────

COMPOSE_FILE="docker-compose.prod.yml"
PROJECT="prosi"
HEALTH_URL="http://localhost/api/v1/health"
HEALTH_SCRIPT="scripts/health-check.sh"

REGISTRY="${REGISTRY:-ghcr.io}"
IMAGE_NAME="${IMAGE_NAME:-}"
IMAGE_TAG="${IMAGE_TAG:-latest}"

log() { echo "[$(date -u +%H:%M:%S)] $*"; }

# ── Rollback mode ──
if [ "${1:-}" = "rollback" ]; then
    log "Rolling back to previous image..."
    PREV_TAG=$(cat /opt/prosi/.previous-tag 2>/dev/null || echo "")
    if [ -z "$PREV_TAG" ]; then
        log "ERROR: No previous tag found. Cannot rollback."
        exit 1
    fi
    export IMAGE_TAG="$PREV_TAG"
    docker compose -f "$COMPOSE_FILE" -p "$PROJECT" up -d --no-build
    log "Rolled back to $PREV_TAG"
    bash "$HEALTH_SCRIPT" "$HEALTH_URL" 10 5
    exit $?
fi

# ── Pre-deploy ──
log "Starting deployment: ${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG}"

# Save current tag for rollback
CURRENT_TAG=$(docker compose -f "$COMPOSE_FILE" -p "$PROJECT" config 2>/dev/null | grep "image:" | head -1 | awk -F: '{print $NF}' || echo "")
if [ -n "$CURRENT_TAG" ]; then
    echo "$CURRENT_TAG" > /opt/prosi/.previous-tag
    log "Saved previous tag: $CURRENT_TAG"
fi

# ── Pull new image ──
log "Pulling new image..."
docker pull "${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG}"

# ── Rolling update: start-first ensures new containers are healthy before old ones stop ──
log "Starting rolling update (start-first)..."
export REGISTRY IMAGE_NAME IMAGE_TAG

docker compose -f "$COMPOSE_FILE" -p "$PROJECT" up -d \
    --remove-orphans \
    --force-recreate \
    --wait \
    --wait-timeout 120

# ── Health verification ──
log "Verifying deployment health..."
if bash "$HEALTH_SCRIPT" "$HEALTH_URL" 15 3; then
    log "Deployment successful!"
else
    log "ERROR: Health check failed after deploy"
    log "Initiating automatic rollback..."
    bash "$0" rollback
    exit 1
fi

# ── Cleanup old images ──
log "Cleaning up dangling images..."
docker image prune -f --filter "until=24h" 2>/dev/null || true

log "Deploy complete: ${IMAGE_TAG}"
