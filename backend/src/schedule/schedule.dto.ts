/**
 * 训练计划 DTO - 请求验证
 */

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsBoolean,
  IsEnum,
  IsArray,
} from 'class-validator';
import { PlayMode } from './schedule.entity';

/** 创建训练计划 */
export class CreateScheduleDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsEnum(PlayMode)
  playMode?: PlayMode;

  @IsString()
  @IsNotEmpty()
  startTime: string;

  @IsString()
  @IsNotEmpty()
  endTime: string;

  @IsOptional()
  @IsArray()
  weekDays?: number[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  repeatCount?: number;

  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(30)
  intervalSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(120)
  workMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(120)
  restMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  volume?: number;

  @IsOptional()
  @IsBoolean()
  autoRest?: boolean;

  @IsOptional()
  @IsArray()
  categories?: string[];

  @IsOptional()
  @IsString()
  playlistData?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  playlistTotalRounds?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

/** 更新训练计划 */
export class UpdateScheduleDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsEnum(PlayMode)
  playMode?: PlayMode;

  @IsOptional()
  @IsString()
  startTime?: string;

  @IsOptional()
  @IsString()
  endTime?: string;

  @IsOptional()
  @IsArray()
  weekDays?: number[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  repeatCount?: number;

  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(30)
  intervalSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(120)
  workMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(120)
  restMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  volume?: number;

  @IsOptional()
  @IsBoolean()
  autoRest?: boolean;

  @IsOptional()
  @IsArray()
  categories?: string[];

  @IsOptional()
  @IsString()
  playlistData?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  playlistTotalRounds?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
