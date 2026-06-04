#!/bin/bash
# =============================================================================
# 牡丹鹦鹉自动语音训练系统 - macOS 部署脚本
# =============================================================================
# 用法:
#   chmod +x scripts/deploy-mac.sh
#   ./scripts/deploy-mac.sh [install|start|stop|restart|uninstall|status]
# =============================================================================

set -e

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PROJECT_NAME="lovebird-trainer"
PLIST_NAME="com.lovebird.trainer.plist"
PLIST_PATH="$HOME/Library/LaunchAgents/$PLIST_NAME"
LOG_DIR="$PROJECT_DIR/logs"
DATA_DIR="$PROJECT_DIR/data"
AUDIO_CACHE_DIR="$PROJECT_DIR/audio-cache"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

info()  { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
error(){ echo -e "${RED}[ERROR]${NC} $1"; }

# 检查依赖
check_dependencies() {
    info "检查系统依赖..."

    # Node.js
    if ! command -v node &> /dev/null; then
        error "Node.js 未安装，请先安装 Node.js 20+"
        exit 1
    fi
    info "Node.js: $(node --version)"

    # npm/yarn
    if command -v yarn &> /dev/null; then
        PKG_MGR="yarn"
        info "包管理器: yarn"
    elif command -v npm &> /dev/null; then
        PKG_MGR="npm"
        info "包管理器: npm"
    else
        error "npm 或 yarn 未安装"
        exit 1
    fi

    # Python3 + edge-tts
    if command -v python3 &> /dev/null; then
        if python3 -c "import edge_tts" 2>/dev/null; then
            info "edge-tts: 已安装"
        else
            warn "edge-tts 未安装，尝试安装..."
            pip3 install edge-tts --break-system-packages
        fi
    else
        warn "Python3 未安装，Edge TTS 将不可用"
    fi

    # PM2
    if command -v pm2 &> /dev/null; then
        info "PM2: $(pm2 --version)"
    else
        warn "PM2 未安装，尝试安装..."
        npm install -g pm2
    fi
}

# 创建目录结构
create_dirs() {
    info "创建项目目录..."
    mkdir -p "$LOG_DIR" "$DATA_DIR" "$AUDIO_CACHE_DIR"
}

# 安装依赖
install_deps() {
    info "安装后端依赖..."
    cd "$PROJECT_DIR/backend"
    $PKG_MGR install

    info "安装前端依赖..."
    cd "$PROJECT_DIR/frontend"
    $PKG_MGR install

    cd "$PROJECT_DIR"
}

# 构建项目
build_project() {
    info "构建后端..."
    cd "$PROJECT_DIR/backend"
    $PKG_MGR run build

    info "构建前端..."
    cd "$PROJECT_DIR/frontend"
    $PKG_MGR run build

    cd "$PROJECT_DIR"
    info "✅ 构建完成"
}

# 安装 launchd 服务
install_launchd() {
    info "安装 launchd 开机自启服务..."

    # 生成 plist 文件（替换用户名变量）
    sed "s/{{USER}}/$USER/g" "$PROJECT_DIR/$PLIST_NAME" > "$PLIST_PATH"

    # 加载服务
    launchctl load "$PLIST_PATH"
    info "✅ launchd 服务已安装并加载"
}

# 使用 PM2 启动
start_pm2() {
    info "使用 PM2 启动服务..."
    cd "$PROJECT_DIR"
    pm2 start pm2.config.cjs
    pm2 save
    info "✅ 服务已启动"
    pm2 status
}

# 停止 PM2 服务
stop_pm2() {
    info "停止 PM2 服务..."
    pm2 stop lovebird-backend lovebird-frontend 2>/dev/null || true
    pm2 delete lovebird-backend lovebird-frontend 2>/dev/null || true
    info "✅ 服务已停止"
}

# 检查状态
check_status() {
    echo ""
    info "================== 系统状态 =================="

    # PM2 状态
    if command -v pm2 &> /dev/null; then
        echo "--- PM2 进程 ---"
        pm2 status 2>/dev/null | grep lovebird || echo "  未运行"
    fi

    # launchd 状态
    echo ""
    echo "--- launchd 服务 ---"
    launchctl list | grep lovebird || echo "  未加载"

    # 端口状态
    echo ""
    echo "--- 端口监听 ---"
    lsof -i :3000 -P -n 2>/dev/null | grep LISTEN || echo "  端口 3000 (后端): 未监听"
    lsof -i :3100 -P -n 2>/dev/null | grep LISTEN || echo "  端口 3100 (前端): 未监听"

    echo ""
    echo "--- 数据目录 ---"
    du -sh "$DATA_DIR" 2>/dev/null || echo "  (空)"
    echo "音频缓存: $(du -sh "$AUDIO_CACHE_DIR" 2>/dev/null | cut -f1 || echo '0B')"

    echo ""
    echo "--- 日志 ---"
    echo "最近错误:"
    tail -3 "$LOG_DIR/lovebird-error.log" 2>/dev/null || echo "  (无)"
}

# 主流程
case "${1:-install}" in
    install)
        info "🦜 开始安装牡丹鹦鹉训练系统..."
        check_dependencies
        create_dirs
        install_deps
        build_project
        start_pm2
        install_launchd
        info "✅ 安装完成!"
        echo ""
        echo "  后端服务: http://localhost:3000"
        echo "  前端控制台: http://localhost:3100"
        echo "  API 文档: http://localhost:3000/api/docs"
        echo ""
        echo "  查看日志: pm2 logs lovebird-backend"
        ;;
    start)
        start_pm2
        ;;
    stop)
        stop_pm2
        ;;
    restart)
        stop_pm2
        start_pm2
        ;;
    uninstall)
        warn "卸载服务..."
        launchctl unload "$PLIST_PATH" 2>/dev/null || true
        rm -f "$PLIST_PATH"
        stop_pm2
        info "✅ 已卸载"
        ;;
    status)
        check_status
        ;;
    *)
        echo "用法: $0 [install|start|stop|restart|uninstall|status]"
        exit 1
        ;;
esac
