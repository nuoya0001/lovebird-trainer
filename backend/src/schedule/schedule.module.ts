/**
 * 训练计划模块
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleController } from './schedule.controller';
import { ScheduleConfigService } from './schedule.service';
import { ScheduleConfig } from './schedule.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ScheduleConfig])],
  controllers: [ScheduleController],
  providers: [ScheduleConfigService],
  exports: [ScheduleConfigService],
})
export class ScheduleConfigModule {}
