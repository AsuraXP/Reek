#!/usr/bin/env bash
# Render all 1189 frames in resumable batches (each under the 1800 s tool cap). Usage: bash render_all.sh
cd "$(dirname "$0")"
export PATH=/tmp/envtest/bin:$PATH
for b in "0-329" "330-659" "660-989" "990-1188"; do
  echo "=== batch $b $(date +%T) ==="
  RESUME=1 python3 render_kaleido.py frames "$b" || exit 1
done
echo "=== ALL DONE $(date +%T) ==="; ls frames | wc -l
