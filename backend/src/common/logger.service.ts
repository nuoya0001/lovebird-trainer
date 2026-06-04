/**
 * 牡丹鹦鹉自动语音训练系统 - 日志服务
 *
 * 基于 Winston 的统一日志系统
 * - 控制台输出（开发环境彩色）
 * - 文件日志（生产环境持久化）
 * - 日志轮转（按天）
 */

import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class LoggerService implements NestLoggerService {
  private logger: winston.Logger;

  constructor() {
    const logDir = process.env.LOG_DIR || './logs';
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    const logLevel = process.env.LOG_LEVEL || 'info';
    const retentionDays = parseInt(process.env.LOG_RETENTION_DAYS || '30', 10);

    this.logger = winston.createLogger({
      level: logLevel,
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      transports: [
        // 控制台输出（带颜色）
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message, context, ...meta }) => {
              const ctx = context ? `[${context}]` : '';
              const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
              return `${timestamp} ${level} ${ctx} ${message}${metaStr}`;
            }),
          ),
        }),
        // 信息日志文件
        new winston.transports.File({
          filename: path.join(logDir, 'lovebird-info.log'),
          level: 'info',
          maxFiles: retentionDays as any,
        }),
        // 错误日志文件
        new winston.transports.File({
          filename: path.join(logDir, 'lovebird-error.log'),
          level: 'error',
          maxFiles: retentionDays as any,
        }),
      ],
    });
  }

  log(message: string, context?: string) {
    this.logger.info(message, { context });
  }

  error(message: string, trace?: string, context?: string) {
    this.logger.error(message, { trace, context });
  }

  warn(message: string, context?: string) {
    this.logger.warn(message, { context });
  }

  debug(message: string, context?: string) {
    this.logger.debug(message, { context });
  }

  verbose(message: string, context?: string) {
    this.logger.verbose(message, { context });
  }

  /**
   * 获取底层 winston 实例，供其他服务使用
   */
  getWinston(): winston.Logger {
    return this.logger;
  }
}
