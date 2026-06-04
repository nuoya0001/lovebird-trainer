#!/bin/bash
# =============================================================================
# 牡丹鹦鹉自动语音训练系统 - 一键安装脚本
# =============================================================================
# 用法: cd ~/littlebird/lovebird-trainer && bash setup.sh
# =============================================================================
set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
error(){ echo -e "${RED}[ERROR]${NC} $1"; }

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Step 1: 安装 edge-tts
info "安装 edge-tts..."
pip3 install edge-tts --break-system-packages 2>/dev/null || pip3 install edge-tts 2>/dev/null || warn "edge-tts 安装失败，稍后可手动安装"

# Step 2: 清理并安装后端依赖
info "清理旧的后端依赖..."
rm -rf "$PROJECT_DIR/backend/node_modules"
rm -f "$PROJECT_DIR/backend/package-lock.json"

info "安装后端依赖..."
cd "$PROJECT_DIR/backend"
npm install
info "✅ 后端依赖安装完成"

# Step 3: 构建后端
info "构建后端..."
npm run build
info "✅ 后端构建完成"

# Step 4: 清理并安装前端依赖
info "清理旧的前端依赖..."
rm -rf "$PROJECT_DIR/frontend/node_modules"
rm -f "$PROJECT_DIR/frontend/package-lock.json"

info "安装前端依赖..."
cd "$PROJECT_DIR/frontend"
npm install
info "✅ 前端依赖安装完成"

# Step 5: 构建前端
info "构建前端..."
npm run build
info "✅ 前端构建完成"

# Step 6: 创建必要目录
info "创建数据目录..."
mkdir -p "$PROJECT_DIR/data" "$PROJECT_DIR/logs" "$PROJECT_DIR/audio-cache"

# Step 7: 启动服务
info "启动后端服务..."
cd "$PROJECT_DIR/backend"
npx nest start &
BACKEND_PID=$!

echo "等待后端启动..."
sleep 3

# 检查后端是否启动成功
if kill -0 $BACKEND_PID 2>/dev/null; then
    info "✅ 后端服务已启动 (PID: $BACKEND_PID)"
else
    error "后端启动失败，请检查日志"
    exit 1
fi

info "启动前端服务..."
cd "$PROJECT_DIR/frontend"
npx next start -p 3100 &
FRONTEND_PID=$!

sleep 2
info "✅ 前端服务已启动 (PID: $FRONTEND_PID)"

echo ""
echo "=============================================="
echo "🦜 牡丹鹦鹉训练系统安装完成！"
echo "=============================================="
echo ""
echo "  前端控制台: http://localhost:3100"
echo "  后端 API:   http://localhost:3000/api"
echo "  API 文档:   http://localhost:3000/api/docs"
echo ""
echo "  停止服务: kill $BACKEND_PID $FRONTEND_PID"
echo "=============================================="
