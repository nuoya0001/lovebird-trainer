/**
 * 训练计划服务
 * 管理训练时间计划的 CRUD 和状态判断
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ScheduleConfig, PlayMode } from './schedule.entity';
import { CreateScheduleDto, UpdateScheduleDto } from './schedule.dto';

@Injectable()
export class ScheduleConfigService {
  constructor(
    @InjectRepository(ScheduleConfig)
    private readonly scheduleRepository: Repository<ScheduleConfig>,
  ) {}

  /** 获取所有训练计划 */
  async findAll(): Promise<ScheduleConfig[]> {
    return this.scheduleRepository.find({
      order: { startTime: 'ASC' },
    });
  }

  /** 获取单个训练计划 */
  async findOne(id: number): Promise<ScheduleConfig> {
    const schedule = await this.scheduleRepository.findOne({ where: { id } });
    if (!schedule) {
      throw new NotFoundException(`训练计划 #${id} 不存在`);
    }
    return schedule;
  }

  /** 获取当前应该生效的训练计划 */
  async findActive(): Promise<ScheduleConfig | null> {
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const currentWeekDay = now.getDay(); // 0=Sunday, 1=Monday...

    const schedules = await this.scheduleRepository.find({
      where: { enabled: true },
    });

    for (const schedule of schedules) {
      const weekDays: number[] = JSON.parse(schedule.weekDays);
      if (!weekDays.includes(currentWeekDay)) {
        continue;
      }
      if (currentTime >= schedule.startTime && currentTime <= schedule.endTime) {
        return schedule;
      }
    }

    return null;
  }

  /** 检查当前是否在训练时间内 */
  async isInTrainingTime(): Promise<boolean> {
    const active = await this.findActive();
    return active !== null;
  }

  /** 创建训练计划 */
  async create(dto: CreateScheduleDto): Promise<ScheduleConfig> {
    const schedule = this.scheduleRepository.create({
      ...dto,
      weekDays: dto.weekDays ? JSON.stringify(dto.weekDays) : '[1,2,3,4,5]',
      categories: dto.categories ? JSON.stringify(dto.categories) : undefined,
    });
    return this.scheduleRepository.save(schedule);
  }

  /** 更新训练计划 */
  async update(id: number, dto: UpdateScheduleDto): Promise<ScheduleConfig> {
    const schedule = await this.findOne(id);
    const updateData: any = { ...dto };
    if (dto.weekDays) {
      updateData.weekDays = JSON.stringify(dto.weekDays);
    }
    if (dto.categories) {
      updateData.categories = JSON.stringify(dto.categories);
    }
    Object.assign(schedule, updateData);
    return this.scheduleRepository.save(schedule);
  }

  /** 启用/禁用切换 */
  async toggleEnabled(id: number): Promise<ScheduleConfig> {
    const schedule = await this.findOne(id);
    schedule.enabled = !schedule.enabled;
    return this.scheduleRepository.save(schedule);
  }

  /** 删除训练计划 */
  async remove(id: number): Promise<void> {
    const result = await this.scheduleRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`训练计划 #${id} 不存在`);
    }
  }
}
