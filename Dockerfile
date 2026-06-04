# =============================================================================
# 牡丹鹦鹉自动语音训练系统 - Dockerfile
# 多阶段构建: backend (NestJS) + frontend (Next.js)
# 使用 npm（无需 yarn.lock 文件）
# =============================================================================

# ---- 基础镜像 ----
FROM node:20-alpine AS base
RUN apk add --no-cache tini python3 make g++
WORKDIR /app

# ---- 后端依赖安装 ----
FROM base AS backend-deps
COPY backend/package.json backend/package-lock.json* ./
RUN npm install --production=false 2>&1 || npm install --legacy-peer-deps --production=false

# ---- 后端构建 ----
FROM backend-deps AS backend-build
COPY backend/ .
RUN npm run build

# ---- 后端生产镜像 ----
FROM base AS backend
RUN apk add --no-cache curl python3 py3-pip
# 从构建阶段复制产物
COPY --from=backend-build /app/dist ./dist
COPY --from=backend-build /app/node_modules ./node_modules
COPY backend/package.json ./
# 安装 edge-tts
RUN pip3 install --break-system-packages edge-tts

EXPOSE 3000
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]

# ---- 前端依赖安装 ----
FROM base AS frontend-deps
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install --production=false 2>&1 || npm install --legacy-peer-deps --production=false

# ---- 前端构建 ----
FROM frontend-deps AS frontend-build
COPY frontend/ .
RUN npm run build

# ---- 前端生产镜像 ----
FROM node:20-alpine AS frontend
RUN apk add --no-cache tini
WORKDIR /app
COPY --from=frontend-build /app/.next ./.next
COPY --from=frontend-build /app/public ./public
COPY --from=frontend-build /app/node_modules ./node_modules
COPY frontend/package.json frontend/next.config.js ./

EXPOSE 3001
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["npm", "start"]
