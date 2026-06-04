/**
 * 训练调度器
 *
 * 核心调度引擎，负责：
 * 1. 每分钟检查时间计划
 * 2. 到达训练时间自动开始播放
 * 3. 离开训练时间自动停止
 * 4. 根据当前生效的计划切换播放策略
 *
 * 与 @nestjs/schedule 的 Cron 集成
 * 与 ScheduleConfigService 配合判断时间段
 * 与 PlayerService 配合控制播放
 */

import { Injectable, OnModuleInit } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PlayerService } from './player.service';
import { LogsService } from '../logs/logs.service';
import { ScheduleConfigService } from '../schedule/schedule.service';

@Injectable()
export class TrainingScheduler implements OnModuleInit {
  private wasInTrainingTime: boolean = false;

  constructor(
    private readonly playerService: PlayerService,
    private readonly scheduleService: ScheduleConfigService,
    private readonly logsService: LogsService,
  ) {}

  onModuleInit() {
    console.log('⏰ 训练调度器已启动');
  }

  /**
   * 每分钟检查是否需要开始/停止训练
   *
   * 逻辑:
   * - 如果当前在训练时间且播放器停止 -> 自动开始
   * - 如果当前不在训练时间且播放器在播放 -> 自动停止
   * - 状态不变则不操作
   */
  @Cron('0 * * * * *')  // 每分钟的第0秒执行
  async checkAndControl(): Promise<void> {
    try {
      const nowInTraining = await this.scheduleService.isInTrainingTime();
      const status = this.playerService.getStatus();

      if (nowInTraining && status.state === 'stopped') {
        // 到达训练时间，自动开始
        const activeSchedule = await this.scheduleService.findActive();
        if (activeSchedule) {
          console.log(`⏰ 自动开始训练: ${activeSchedule.name}`);
          await this.playerService.start(activeSchedule);
          await this.logsService.logSchedule(
            `自动开始训练: ${activeSchedule.name}`,
            { scheduleId: activeSchedule.id },
          );
        }
      } else if (!nowInTraining && status.state !== 'stopped') {
        // 离开训练时间，自动停止
        console.log('⏰ 训练时间结束，自动停止');
        await this.playerService.stop();
        await this.logsService.logSchedule('训练时间结束，自动停止');
      }

      // 如果训练时间变化，记录状态变化
      if (nowInTraining !== this.wasInTrainingTime) {
        this.wasInTrainingTime = nowInTraining;
        if (nowInTraining) {
          await this.logsService.logSchedule('进入训练时间窗口');
        } else {
          await this.logsService.logSchedule('离开训练时间窗口');
        }
      }

    } catch (error: any) {
      await this.logsService.logError(`调度器检查失败: ${error.message}`);
    }
  }
}
