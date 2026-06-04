/**
 * 牡丹鹦鹉自动语音训练系统 - 根模块
 *
 * 导入所有功能模块，配置 TypeORM 数据库连接，
 * 以及全局 Schedule 模块用于定时任务。
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { WordsModule } from './words/words.module';
import { ScheduleConfigModule } from './schedule/schedule.module';
import { PlayerModule } from './player/player.module';
import { TtsModule } from './tts/tts.module';
import { LogsModule } from './logs/logs.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    // ---- TypeORM 数据库（SQLite，纯 JS 实现，无需原生编译） ----
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'sqljs',
        // sql.js 使用 location 指定数据库文件保存位置
        // autoSave 确保每次写操作后自动保存到磁盘
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: true,
        logging: process.env.NODE_ENV !== 'production',
        extra: {
          location: process.env.DB_PATH || './data/lovebird.db',
          autoSave: true,
          useLocalForage: false,
        },
      }),
    }),

    // ---- NestJS 定时任务 ----
    ScheduleModule.forRoot(),

    // ---- 业务模块 ----
    WordsModule,
    ScheduleConfigModule,
    PlayerModule,
    TtsModule,
    LogsModule,
    AiModule,
  ],
})
export class AppModule {}
