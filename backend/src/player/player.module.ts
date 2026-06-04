/**
 * 播放器模块
 * 音频播放引擎、队列管理、WebSocket 实时通信和时间调度
 */

import { Module } from '@nestjs/common';
import { PlayerService } from './player.service';
import { PlayerController } from './player.controller';
import { PlayerGateway } from './player.gateway';
import { TrainingScheduler } from './training-scheduler.service';
import { PlaylistGeneratorService } from './playlist-generator.service';
import { TtsModule } from '../tts/tts.module';
import { WordsModule } from '../words/words.module';
import { LogsModule } from '../logs/logs.module';
import { ScheduleConfigModule } from '../schedule/schedule.module';

@Module({
  imports: [TtsModule, WordsModule, LogsModule, ScheduleConfigModule],
  controllers: [PlayerController],
  providers: [PlayerGateway, PlayerService, TrainingScheduler, PlaylistGeneratorService],
  exports: [PlayerService],
})
export class PlayerModule {}
