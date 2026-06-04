/**
 * 牡丹鹦鹉自动语音训练系统 - PM2 配置
 * 用于生产环境进程管理
 *
 * 启动: pm2 start pm2.config.cjs
 * 停止: pm2 stop pm2.config.cjs
 * 重启: pm2 restart pm2.config.cjs
 * 状态: pm2 status
 * 日志: pm2 logs lovebird-backend
 */

module.exports = {
  apps: [
    {
      // ---- 后端服务 (NestJS) ----
      name: 'lovebird-backend',
      cwd: './backend',
      script: 'dist/main.js',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        SERVER_PORT: '3000',
        DB_PATH: './data/lovebird.db',
        TTS_PROVIDER: 'edge',
        AUDIO_CACHE_DIR: '../audio-cache',
        LOG_LEVEL: 'info',
        LOG_RETENTION_DAYS: '30',
        DEFAULT_REPEAT_COUNT: '5',
        DEFAULT_INTERVAL_SECONDS: '8',
        DEFAULT_REST_MINUTES: '30',
        DEFAULT_TRAINING_DURATION_MINUTES: '180',
        AI_ENABLED: 'false',
      },
      // 错误日志
      error_file: './logs/pm2-backend-error.log',
      // 正常日志
      out_file: './logs/pm2-backend-out.log',
      // 日志时间格式
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      // 崩溃后重启延迟(ms)
      restart_delay: 3000,
      // 最大重启次数(防止无限重启)
      max_restarts: 10,
      // 健康检查间隔(ms)
      heartbeat_interval: 5000,
    },
    {
      // ---- 前端服务 (Next.js) ----
      name: 'lovebird-frontend',
      cwd: './frontend',
      script: 'node_modules/.bin/next',
      args: 'start -p 3100',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
      },
      error_file: './logs/pm2-frontend-error.log',
      out_file: './logs/pm2-frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      restart_delay: 3000,
      max_restarts: 10,
    },
  ],
};
