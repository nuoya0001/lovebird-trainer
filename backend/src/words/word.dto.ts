/**
 * 训练词 DTO - 请求验证
 */

import {
  IsString,
  IsNotEmpty,
  MaxLength,
  MinLength,
  IsOptional,
  IsInt,
  Min,
  IsBoolean,
  IsEnum,
} from 'class-validator';
import { WordCategory } from './word.entity';

/** 创建训练词 */
export class CreateWordDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(10)
  text: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  pinyin?: string;

  @IsOptional()
  @IsEnum(WordCategory)
  category?: WordCategory;

  @IsOptional()
  @IsInt()
  @Min(1)
  repeatCount?: number;

  @IsOptional()
  @IsInt()
  priority?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  customVoice?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

/** 更新训练词 */
export class UpdateWordDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(10)
  text?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  pinyin?: string;

  @IsOptional()
  @IsEnum(WordCategory)
  category?: WordCategory;

  @IsOptional()
  @IsInt()
  @Min(1)
  repeatCount?: number;

  @IsOptional()
  @IsInt()
  priority?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  customVoice?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

/** 训练词列表查询参数 */
export class QueryWordDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsEnum(WordCategory)
  category?: WordCategory;

  @IsOptional()
  @IsString()
  search?: string;
}
