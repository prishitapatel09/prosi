#!/usr/bin/env bash
set -euo pipefail

# ─────────────────────────────────────────────────
# Health check with retries
# Usage: health-check.sh <url> [max_attempts] [delay_seconds]
# ─────────────────────────────────────────────────

URL="${1:-http://localhost/api/v1/health}"
MAX_ATTEMPTS="${2:-10}"
DELAY="${3:-5}"

log() { echo "[$(date -u +%H:%M:%S)] $*"; }

log "Health check: $URL (max $MAX_ATTEMPTS attempts, ${DELAY}s delay)"

for i in $(seq 1 "$MAX_ATTEMPTS"); do
    STATUS=$(curl -sf -o /dev/null -w "%{http_code}" "$URL" 2>/dev/null || echo "000")

    if [ "$STATUS" = "200" ]; then
        BODY=$(curl -sf "$URL" 2>/dev/null || echo "{}")
        log "✓ Attempt $i/$MAX_ATTEMPTS: healthy (status: $STATUS)"

        # Also check readiness
        READY_URL="${URL}/ready"
        READY_STATUS=$(curl -sf -o /dev/null -w "%{http_code}" "$READY_URL" 2>/dev/null || echo "000")
        if [ "$READY_STATUS" = "200" ]; then
            log "✓ Readiness check passed"
        else
            log "⚠ Readiness check returned $READY_STATUS (DB may still be connecting)"
        fi
        exit 0
    fi

    log "✗ Attempt $i/$MAX_ATTEMPTS: status=$STATUS, retrying in ${DELAY}s..."
    sleep "$DELAY"
done

log "ERROR: Health check failed after $MAX_ATTEMPTS attempts"
exit 1
