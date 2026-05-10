#!/bin/bash
# AEGIS Demo Recording Script (macOS)
# Records screen for 3 minutes, opens the demo page.
# Usage: ./scripts/record.sh

set -e

OUTPUT_DIR="./docs"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
OUTPUT_FILE="${OUTPUT_DIR}/aegis-demo-${TIMESTAMP}.mov"
DEMO_URL="http://localhost:3000/demo"
DURATION=190  # 3min 10sec with buffer

echo "=== AEGIS Demo Recorder ==="
echo ""

# Check if dev server is running
if ! curl -s -o /dev/null http://localhost:3000; then
  echo "Terminal UI is not running. Start it first with: pnpm demo"
  exit 1
fi

echo "Output: ${OUTPUT_FILE}"
echo "Duration: ${DURATION}s"
echo ""
echo "Opening demo page..."
open "${DEMO_URL}"

sleep 2

echo "Starting screen recording in 3 seconds..."
echo "3..."
sleep 1
echo "2..."
sleep 1
echo "1..."
sleep 1
echo "Recording!"

# macOS screen recording using screencapture
# -v = video mode, -T = duration, -x = no sound effects
screencapture -v -T ${DURATION} -x "${OUTPUT_FILE}" &
RECORD_PID=$!

echo "Recording PID: ${RECORD_PID}"
echo "Press Ctrl+C to stop early, or wait ${DURATION}s."
echo ""

# Wait for recording to finish
wait ${RECORD_PID} 2>/dev/null || true

echo ""
echo "=== Recording complete! ==="
echo "File: ${OUTPUT_FILE}"
echo "Size: $(du -h "${OUTPUT_FILE}" | cut -f1)"
echo ""
echo "To add voiceover, use QuickTime Player or iMovie."
