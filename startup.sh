#!/bin/bash
# =============================================================================
# 牡丹鹦鹉自动语音训练系统 - 开机启动脚本
#
# 由 macOS launchd 在开机时调用，确保：
# - 北京时间 (UTC+8)
# - 前后端同时启动
# - 崩溃自动恢复 (launchd KeepAlive)
# - 无需打开终端
#
# 手动使用: bash ~/littlebird/lovebird-trainer/startup.sh
# =============================================================================

export TZ='Asia/Shanghai'
export NODE_ENV='production'

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$HOME/Library/Logs"
mkdir -p "$LOG_DIR"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🦜 牡丹鹦鹉训练系统启动中..." >> "$LOG_DIR/lovebird-startup.log"

# ---- 确保必要目录存在 ----
mkdir -p "$PROJECT_DIR/backend/data"
mkdir -p "$PROJECT_DIR/audio-cache"
mkdir -p "$PROJECT_DIR/logs"

# ---- 启动后端 (NestJS) ----
echo "[$(date '+%Y-%m-%d %H:%M:%S')] 启动后端..." >> "$LOG_DIR/lovebird-startup.log"

cd "$PROJECT_DIR/backend"
node dist/main.js \
  >> "$LOG_DIR/lovebird-backend.log" 2>&1 &
BACKEND_PID=$!
echo "  后端 PID: $BACKEND_PID" >> "$LOG_DIR/lovebird-startup.log"

# 等后端启动
sleep 2

# ---- 启动前端 (Next.js) ----
echo "[$(date '+%Y-%m-%d %H:%M:%S')] 启动前端..." >> "$LOG_DIR/lovebird-startup.log"

cd "$PROJECT_DIR/frontend"
npx next start -p 3100 \
  >> "$LOG_DIR/lovebird-frontend.log" 2>&1 &
FRONTEND_PID=$!
echo "  前端 PID: $FRONTEND_PID" >> "$LOG_DIR/lovebird-startup.log"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] ✅ 启动完成" >> "$LOG_DIR/lovebird-startup.log"

# 保持脚本运行（launchd 通过 KeepAlive 监控）
wait $BACKEND_PID $FRONTEND_PID
