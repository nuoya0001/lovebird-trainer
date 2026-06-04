/**
 * Swagger API 文档配置
 * 仅开发环境启用
 */

import { INestApplication } from '@nestjs/common';
import { Router } from 'express';

export function setupSwagger(app: INestApplication) {
  // 简单起见，直接返回 API 端点信息
  // 生产环境可引入 @nestjs/swagger 包完善文档
  const router = Router();

  router.get('/api/docs', (_req: any, res: any) => {
    res.json({
      name: '牡丹鹦鹉自动语音训练系统 API',
      version: '1.0.0',
      description: '用于管理训练词、训练计划、播放控制和日志查询',
      endpoints: {
        words: {
          list: 'GET /api/words',
          create: 'POST /api/words',
          update: 'PATCH /api/words/:id',
          delete: 'DELETE /api/words/:id',
        },
        schedules: {
          list: 'GET /api/schedules',
          create: 'POST /api/schedules',
          update: 'PATCH /api/schedules/:id',
          delete: 'DELETE /api/schedules/:id',
        },
        player: {
          status: 'GET /api/player/status',
          start: 'POST /api/player/start',
          stop: 'POST /api/player/stop',
          pause: 'POST /api/player/pause',
          resume: 'POST /api/player/resume',
          volume: 'PATCH /api/player/volume',
          current: 'GET /api/player/current',
        },
        stats: {
          today: 'GET /api/stats/today',
          history: 'GET /api/stats/history',
        },
        logs: {
          list: 'GET /api/logs',
          errors: 'GET /api/logs/errors',
        },
      },
    });
  });

  app.use(router);
}
