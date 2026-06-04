# 🦜 牡丹鹦鹉自动语音训练系统

> 在主人上班时，自动循环播放训练语音，帮助牡丹鹦鹉学习说话。

## 目录

- [系统概述](#系统概述)
- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [系统架构](#系统架构)
- [快速开始](#快速开始)
  - [前置要求](#前置要求)
  - [一键部署（macOS）](#一键部署macos)
  - [Docker 部署](#docker-部署)
- [Web 控制台](#web-控制台)
- [训练策略说明](#训练策略说明)
- [API 文档](#api-文档)
- [模块说明](#模块说明)
- [生产运维](#生产运维)
- [常见问题](#常见问题)
- [开发指南](#开发指南)

---

## 系统概述

牡丹鹦鹉（桃面爱情鸟）是非常聪明的小型鹦鹉，有模仿人类语言的能力。
本系统旨在利用主人白天上班的时间，通过定时自动播放精心设计的训练语音，
帮助牡丹鹦鹉在轻松愉快的氛围中学习说话。

### 训练原则

- 🎯 **短词优先**：1~3 字短词，如"你好"、"宝宝"、"乖"
- 🔁 **重复强化**：每个词重复 5~8 次，加深印象
- ⏸ **适度间隔**：每句间隔 5~10 秒，避免连续轰炸
- 😴 **劳逸结合**：每 30 分钟自动休息，防止疲劳
- 🎵 **音调优化**：高音调、温柔语气，更适合鹦鹉模仿

---

## 功能特性

### ✅ 核心功能

| 功能 | 说明 |
|------|------|
| 训练词管理 | 添加/编辑/删除训练词，设置优先级和重复次数 |
| 时间计划 | 自定义训练时间段、工作日、休息周期 |
| 播放策略 | 单句循环、随机、分组、高频强化四种模式 |
| Web 控制台 | 实时监控播放状态、今日统计、音量控制 |
| 一键控制 | 开始/暂停/停止训练 |
| 日志系统 | 播放记录、错误日志、系统事件 |

### 🎙️ TTS 语音引擎

| 引擎 | 特点 | 费用 |
|------|------|------|
| Edge TTS（默认） | 免费、中文发音自然、高音调可调 | 免费 |
| OpenAI TTS（可选） | 音质最佳、多种高品质音色 | 按量付费 |

### 🔮 预留 AI 功能（开发中）

- 麦克风录音
- Whisper 语音识别
- 鹦鹉模仿评分
- 鸟叫检测与触发

---

## 技术栈

### 后端

| 技术 | 用途 |
|------|------|
| **Node.js 20** | 运行时 |
| **NestJS** | 后端框架，模块化架构 |
| **TypeORM** | ORM 数据库操作 |
| **SQLite (better-sqlite3)** | 嵌入式数据库，无需额外部署 |
| **Socket.IO** | WebSocket 实时推送 |
| **Winston** | 日志系统 |
| **@nestjs/schedule** | 定时任务调度 |

### 前端

| 技术 | 用途 |
|------|------|
| **Next.js 14** | React 框架，App Router |
| **TailwindCSS** | 样式系统 |
| **SWR** | 数据请求 |
| **Socket.IO Client** | 实时状态推送 |

### 部署

| 技术 | 用途 |
|------|------|
| **Docker Compose** | 容器化部署 |
| **PM2** | 进程管理、崩溃自动重启 |
| **launchd** | macOS 开机自启 |
| **edge-tts** | Microsoft Edge TTS 引擎 |

---

## 系统架构

```
┌─────────────────────────────────────────────────────────┐
│                   局域网 Web 控制台                        │
│   http://localhost:3100                                  │
│                                                          │
│   ┌─────────────────┐   ┌─────────────────┐              │
│   │  Next.js 前端   │   │  WebSocket 实时  │              │
│   │  (TailwindCSS)  │◄──│  状态推送         │              │
│   └────────┬────────┘   └────────▲────────┘              │
│            │ REST API            │                        │
│            ▼                     │                        │
│   ┌─────────────────────────────────────┐                 │
│   │         NestJS 后端                 │                 │
│   │                                     │                 │
│   │  ┌──────┐ ┌──────┐ ┌──────┐ ┌────┐│                 │
│   │  │ Words │ │Schedule│ │Player│ │Logs││                 │
│   │  └──┬───┘ └──┬───┘ └──┬───┘ └──┬──┘│                 │
│   │     │         │         │         │    │                 │
│   │  ┌──▼─────────▼─────────▼─────────▼┐ │                 │
│   │  │         SQLite Database         │ │                 │
│   │  └────────────────────────────────┘ │                 │
│   │                                     │                 │
│   │  ┌──────────┐  ┌─────────────────┐  │                 │
│   │  │ TTS Engine│  │ Training Scheduler│                 │
│   │  │(Edge/OpenAI)│  │ (Cron: 每分钟检查)│                 │
│   │  └─────┬────┘  └─────────────────┘  │                 │
│   └────────┼────────────────────────────┘                 │
│            │                                               │
│            ▼                                               │
│   ┌─────────────────┐                                     │
│   │   音频播放器      │                                     │
│   │  (afplay/ffplay)  │                                     │
│   └─────────────────┘                                     │
└─────────────────────────────────────────────────────────┘
```

### 数据流

```
用户添加训练词 ──► Words Service ──► SQLite 存储
                                        │
时间计划触发 ──► Training Scheduler ──► Player Service
                                        │
                              TTS Service ──► 生成 MP3 音频
                                        │
                              音频播放器 ──► 扬声器输出
                                        │
                               Logs Service ──► 记录播放日志
                                        │
                              WebSocket ──► 前端实时显示
```

---

## 快速开始

### 前置要求

- **macOS** 或 **Linux**
- **Node.js 20+**
- **Python 3.8+**（Edge TTS 需要）
- **Docker**（可选，容器化部署）
- **扬声器**（用于播放训练语音）

### 一键部署（macOS）

```bash
# 1. 克隆项目
cd ~/lovebird-trainer

# 2. 安装 edge-tts（推荐）
pip3 install edge-tts

# 3. 运行部署脚本
chmod +x scripts/deploy-mac.sh
./scripts/deploy-mac.sh install
```

部署脚本会自动完成：
- 安装 Node.js 依赖
- 安装 edge-tts
- 构建前后端
- 使用 PM2 启动服务
- 配置 macOS 开机自启

部署完成后访问：
- **前端控制台**: http://localhost:3100
- **后端 API**: http://localhost:3000/api
- **API 文档**: http://localhost:3000/api/docs

### Docker 部署

```bash
# 1. 克隆项目
cd ~/lovebird-trainer

# 2. 复制环境配置
cp .env.example .env

# 3. 使用 Docker Compose 启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止
docker-compose down
```

> **注意**: Docker 部署需要配置音频输出，可能需要额外的 ALSA 或 PulseAudio 配置。

---

## Web 控制台

### 控制台首页 `/`

实时显示：
- 播放器当前状态（播放中/暂停/休息/停止）
- 当前正在播放的训练词
- 今日播放统计
- 近 7 天播放趋势
- 一键开始/停止按钮
- 音量滑块
- WebSocket 连接状态

### 训练词管理 `/words`

- 添加/编辑/删除训练词
- 设置词语分类（问候语/名字/动作/食物/其他）
- 设置重复次数和优先级
- 启用/禁用单个词语
- 按分类筛选和关键词搜索

### 时间计划 `/schedules`

- 创建多个训练时间段
- 设置生效日（周一至周日选择）
- 选择播放模式
- 配置工作/休息周期
- 调整播放参数（重复次数、间隔时间）

### 日志查看 `/logs`

- 按类型筛选（全部/播放/错误/系统）
- 分页查看历史记录
- 实时查看新事件

---

## 训练策略说明

### 四种播放模式

| 模式 | 说明 | 适用场景 |
|------|------|----------|
| **单句循环** | 当前词重复 N 次后播放下一个 | 基础学习，适合新词 |
| **随机模式** | 随机打乱所有词后再顺序播放 | 复习巩固 |
| **分组模式** | 按类别（问候语/名字等）分组播放 | 分类教学 |
| **高频强化** | 优先播放播放次数少的词 | 缺啥补啥 |

### 针对牡丹鹦鹉的参数建议

| 参数 | 推荐值 | 说明 |
|------|--------|------|
| 词长度 | 1~3 字 | 短词更容易模仿 |
| 每条重复 | 5~8 次 | 充分强化但不过度 |
| 句间隔 | 5~10 秒 | 给鹦鹉反应时间 |
| 训练时段 | 30 分钟 | 注意力集中时长 |
| 休息时段 | 30 分钟 | 防止疲劳 |
| 音调 | +30Hz | 偏高音，鹦鹉更喜欢 |
| 语速 | +20% | 略快但清晰 |

---

## API 文档

### 训练词 API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/words` | 获取所有训练词 |
| GET | `/api/words/:id` | 获取单个训练词 |
| POST | `/api/words` | 创建训练词 |
| PATCH | `/api/words/:id` | 更新训练词 |
| DELETE | `/api/words/:id` | 删除训练词 |
| POST | `/api/words/:id/toggle` | 启用/禁用切换 |
| GET | `/api/words/stats/count` | 统计总数 |

### 训练计划 API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/schedules` | 获取所有计划 |
| GET | `/api/schedules/:id` | 获取单个计划 |
| GET | `/api/schedules/active/now` | 获取当前生效计划 |
| GET | `/api/schedules/active/check` | 检查是否在训练时间 |
| POST | `/api/schedules` | 创建计划 |
| PATCH | `/api/schedules/:id` | 更新计划 |
| DELETE | `/api/schedules/:id` | 删除计划 |

### 播放器 API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/player/status` | 获取播放器状态 |
| POST | `/api/player/start` | 开始训练 |
| POST | `/api/player/stop` | 停止训练 |
| POST | `/api/player/pause` | 暂停训练 |
| POST | `/api/player/resume` | 恢复训练 |
| POST | `/api/player/toggle` | 一键启停切换 |
| PATCH | `/api/player/volume` | 设置音量 |

### 日志 & 统计 API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/logs` | 获取日志（分页） |
| GET | `/api/logs/plays` | 播放日志 |
| GET | `/api/logs/errors` | 错误日志 |
| GET | `/api/stats/today` | 今日统计 |
| GET | `/api/stats/history` | 历史统计 |

---

## 模块说明

### 项目目录结构

```
lovebird-trainer/
├── docker-compose.yml          # Docker Compose 编排
├── Dockerfile                  # 多阶段 Docker 构建
├── pm2.config.cjs              # PM2 进程管理配置
├── com.lovebird.trainer.plist  # macOS 开机自启
├── .env.example                # 环境变量模板
├── scripts/
│   └── deploy-mac.sh           # macOS 一键部署脚本
│
├── backend/                    # NestJS 后端
│   ├── src/
│   │   ├── main.ts             # 应用入口
│   │   ├── app.module.ts       # 根模块
│   │   ├── common/             # 公共模块
│   │   ├── database/           # 数据库服务
│   │   ├── words/              # 训练词模块
│   │   ├── schedule/           # 训练计划模块
│   │   ├── player/             # 播放器模块
│   │   ├── tts/                # TTS 语音模块
│   │   ├── logs/               # 日志模块
│   │   └── ai/                 # AI 预留模块
│   └── package.json
│
├── frontend/                   # Next.js 前端
│   ├── src/
│   │   ├── app/                # App Router 页面
│   │   │   ├── page.tsx        # 控制台首页
│   │   │   ├── words/          # 训练词管理
│   │   │   ├── schedules/      # 时间计划
│   │   │   └── logs/           # 日志查看
│   │   ├── components/         # 公共组件
│   │   └── lib/                # 工具库
│   └── package.json
│
├── audio-cache/                # 音频缓存目录
└── data/                       # SQLite 数据库目录
```

---

## 生产运维

### PM2 常用命令

```bash
# 查看进程状态
pm2 status

# 查看日志
pm2 logs lovebird-backend
pm2 logs lovebird-frontend

# 重启服务
pm2 restart lovebird-backend
pm2 restart lovebird-frontend

# 监控资源
pm2 monit
```

### macOS launchd

```bash
# 加载开机自启
launchctl load ~/Library/LaunchAgents/com.lovebird.trainer.plist

# 卸载
launchctl unload ~/Library/LaunchAgents/com.lovebird.trainer.plist

# 查看状态
launchctl list | grep lovebird
```

### 日志管理

```bash
# 查看错误日志
tail -f logs/lovebird-error.log

# 查看系统日志
tail -f logs/lovebird-info.log

# 日志按天轮转，默认保留 30 天
```

### 数据库管理

数据库文件位于 `data/lovebird.db`，采用 SQLite WAL 模式。

```bash
# 备份数据库
cp data/lovebird.db data/lovebird-backup.db

# 查看数据库大小
ls -lh data/lovebird.db
```

---

## 常见问题

### Q: 没有声音怎么办？

1. 确保系统音量已开启
2. 检查 Docker/PM2 进程是否正常运行
3. 查看错误日志：`pm2 logs lovebird-backend`
4. 验证 edge-tts 是否安装：`edge-tts --help`
5. 手动测试 TTS：`edge-tts --voice zh-CN-XiaoxiaoNeural --text "你好" --write-media test.mp3`

### Q: 如何更换 TTS 引擎？

编辑 `.env` 文件：
```env
TTS_PROVIDER=openai
OPENAI_API_KEY=sk-your-key
```

### Q: 如何在 Docker 中播放声音？

Docker 容器内播放音频需要额外的配置。推荐方案：

1. 使用 macOS 本地部署（不用 Docker）以获得最佳音频支持
2. 如果使用 Docker，需挂载主机的音频设备

### Q: 如何修改训练语音的音色？

Edge TTS 支持多种中文音色：
```env
EDGE_TTS_VOICE=zh-CN-XiaoxiaoNeural  # 晓晓（女声，推荐）
EDGE_TTS_VOICE=zh-CN-YunxiNeural     # 云希（男声）
EDGE_TTS_VOICE=zh-CN-XiaoyiNeural    # 晓伊（女声，适合儿童）
```

### Q: 如何备份数据？

```bash
# 备份数据库
cp data/lovebird.db data/backup-$(date +%Y%m%d).db

# 备份音频缓存（可选）
tar -czf audio-cache-$(date +%Y%m%d).tar.gz audio-cache/
```

---

## 开发指南

### 启动开发环境

```bash
# 终端1: 启动后端（开发模式，自动热重载）
cd backend
yarn install
yarn start:dev

# 终端2: 启动前端（开发模式）
cd frontend
yarn install
yarn dev

# 访问
# 后端: http://localhost:3000
# 前端: http://localhost:3100
```

### 添加新的 TTS 引擎

1. 在 `backend/src/tts/providers/` 下创建新的 provider
2. 实现 `TtsProvider` 接口
3. 在 `TtsService` 中注册
4. 在 `.env` 中配置 `TTS_PROVIDER`

### 代码约定

- 使用 TypeScript 严格模式
- NestJS 模块化架构（Module -> Controller -> Service -> Entity）
- 所有 API 返回 JSON 格式 `{ success, data, message }`
- 异常使用全局过滤器统一处理

---

## License

MIT License

---

**🦜 祝你的牡丹鹦鹉早日开口说话！**
