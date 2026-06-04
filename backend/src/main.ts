/**
 * 牡丹鹦鹉自动语音训练系统 - 主入口
 *
 * 启动 NestJS 应用，配置：
 * - CORS（允许局域网前端跨域访问）
 * - 全局前缀 /api
 * - 全局验证管道
 * - 优雅关闭
 */

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { setupSwagger } from './common/swagger';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import * as fs from 'fs';
import * as path from 'path';

async function bootstrap() {
  // 确保数据目录存在（防止 sql.js 持久化失败导致重启丢数据）
  const dbPath = process.env.DB_PATH || path.resolve(__dirname, '../../data/lovebird.db');
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
    console.log(`📁 已创建数据目录: ${dbDir}`);
  }
  process.env.DB_PATH = dbPath; // 强制使用绝对路径
  console.log(`💾 数据库路径: ${dbPath}`);
  console.log(`📊 数据库文件存在: ${fs.existsSync(dbPath) ? '✅ 是' : '🆕 首次创建'}`);

  const app = await NestFactory.create(AppModule);

  // ---- 全局配置 ----

  // 允许局域网跨域访问
  app.enableCors({
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  });

  // 全局 API 前缀
  app.setGlobalPrefix('api');

  // 全局参数验证
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,        // 剔除未标记的属性
      forbidNonWhitelisted: true, // 禁止未标记的属性
      transform: true,         // 自动类型转换
    }),
  );

  // 全局异常过滤器
  app.useGlobalFilters(new AllExceptionsFilter());

  // Swagger API 文档（开发环境）
  if (process.env.NODE_ENV !== 'production') {
    setupSwagger(app);
  }

  const port = process.env.SERVER_PORT || 3000;
  await app.listen(port);
  console.log(`🦜 牡丹鹦鹉训练系统已启动: http://0.0.0.0:${port}`);
  console.log(`📚 API 文档: http://localhost:${port}/api/docs`);
}

bootstrap();
