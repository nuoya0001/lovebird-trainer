/**
 * 训练计划控制器
 * REST API: /api/schedules
 */

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { ScheduleConfigService } from './schedule.service';
import { CreateScheduleDto, UpdateScheduleDto } from './schedule.dto';
import { ScheduleConfig } from './schedule.entity';

@Controller('schedules')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleConfigService) {}

  /** 获取所有训练计划 */
  @Get()
  findAll(): Promise<ScheduleConfig[]> {
    return this.scheduleService.findAll();
  }

  /** 获取单个训练计划 */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ScheduleConfig> {
    return this.scheduleService.findOne(id);
  }

  /** 获取当前生效的训练计划 */
  @Get('active/now')
  findActive(): Promise<ScheduleConfig | null> {
    return this.scheduleService.findActive();
  }

  /** 检查是否在训练时间 */
  @Get('active/check')
  async checkActive() {
    const active = await this.scheduleService.isInTrainingTime();
    const schedule = await this.scheduleService.findActive();
    return { inTraining: active, activeSchedule: schedule };
  }

  /** 创建训练计划 */
  @Post()
  create(@Body() dto: CreateScheduleDto): Promise<ScheduleConfig> {
    return this.scheduleService.create(dto);
  }

  /** 更新训练计划 */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateScheduleDto,
  ): Promise<ScheduleConfig> {
    return this.scheduleService.update(id, dto);
  }

  /** 启用/禁用切换 */
  @Post(':id/toggle')
  toggleEnabled(@Param('id', ParseIntPipe) id: number): Promise<ScheduleConfig> {
    return this.scheduleService.toggleEnabled(id);
  }

  /** 删除训练计划 */
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.scheduleService.remove(id);
  }
}
