#!/bin/sh
# =============================================================================
# Docker 入口脚本
# 确保数据目录和音频缓存目录存在
# =============================================================================

set -e

mkdir -p /app/data /app/audio-cache /app/logs

echo "🦜 牡丹鹦鹉训练系统 - Docker 容器启动"
echo "🔊 TTS 引擎: ${TTS_PROVIDER:-edge}"
echo "📂 数据目录: /app/data"
echo "💾 缓存目录: /app/audio-cache"

# 启动后端服务
exec node dist/main.js
