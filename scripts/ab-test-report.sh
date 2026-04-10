#!/usr/bin/env bash
set -euo pipefail

# ─────────────────────────────────────────────────
# Generate A/B test report from the running API
# Usage: ab-test-report.sh <api_url> <admin_token>
# ─────────────────────────────────────────────────

API_URL="${1:-http://localhost:3000}"
TOKEN="${2:-}"

if [ -z "$TOKEN" ]; then
    echo "Usage: $0 <api_url> <admin_token>"
    exit 1
fi

AUTH="Authorization: Bearer $TOKEN"
TESTS=$(curl -sf -H "$AUTH" "$API_URL/api/v1/ab-tests" 2>/dev/null)

TOTAL=$(echo "$TESTS" | jq '.data | length')
RUNNING=$(echo "$TESTS" | jq '[.data[] | select(.status == "running")] | length')
COMPLETED=$(echo "$TESTS" | jq '[.data[] | select(.status == "completed")] | length')

echo "========================================"
echo "  A/B Test Report — $(date -u +%Y-%m-%d)"
echo "========================================"
echo ""
echo "Total: $TOTAL | Running: $RUNNING | Completed: $COMPLETED"
echo ""

RUNNING_IDS=$(echo "$TESTS" | jq -r '.data[] | select(.status == "running") | ._id')

if [ -z "$RUNNING_IDS" ]; then
    echo "No running tests."
    exit 0
fi

for ID in $RUNNING_IDS; do
    RESULT=$(curl -sf -H "$AUTH" "$API_URL/api/v1/ab-tests/$ID/results" 2>/dev/null)
    NAME=$(echo "$RESULT" | jq -r '.data.test.name')
    EVENT=$(echo "$RESULT" | jq -r '.data.test.targetEvent')
    ASSIGNS=$(echo "$RESULT" | jq -r '.data.totalAssignments')

    echo "────────────────────────────────────────"
    echo "Test: $NAME"
    echo "Event: $EVENT"
    echo "Assignments: $ASSIGNS"
    echo ""

    echo "$RESULT" | jq -r '.data.results[] |
        "  Variant \(.variantId): sent=\(.metrics.sent) opened=\(.metrics.opened) converted=\(.metrics.converted) | open=\(.openRate)% conv=\(.conversionRate)%"'
    echo ""

    # Highlight leading variant
    LEADER=$(echo "$RESULT" | jq -r '[.data.results[] | {id: .variantId, rate: (.conversionRate | tonumber)}] | sort_by(-.rate) | .[0].id')
    LEADER_RATE=$(echo "$RESULT" | jq -r "[.data.results[] | select(.variantId == \"$LEADER\")] | .[0].conversionRate")
    echo "  → Leading: Variant $LEADER ($LEADER_RATE% conversion)"
    echo ""
done
