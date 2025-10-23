#!/usr/bin/env bash
set -euo pipefail
LOG_DIR="$(dirname "$0")/../waf-logs"
mkdir -p "$LOG_DIR"
# ภาพ CRS (nginx) ใช้ uid/gid 101
sudo chown -R 101:101 "$LOG_DIR"
chmod 775 "$LOG_DIR"
echo "Log directory ready: $LOG_DIR (owner 101:101, mode 775)"
