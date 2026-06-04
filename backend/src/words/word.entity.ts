/**
 * 训练词实体
 *
 * 存储所有训练词汇及其播放配置
 * 牡丹鹦鹉适合 1~3 字短词
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { IsNotEmpty, IsString, MaxLength, MinLength, IsOptional, IsInt, Min, IsBoolean } from 'class-validator';

export enum WordCategory {
  GREETING = 'greeting',   // 问候语
  NAME = 'name',           // 名字
  ACTION = 'action',       // 动作
  FOOD = 'food',           // 食物
  OTHER = 'other',         // 其他
}

@Entity('words')
export class Word {
  @PrimaryGeneratedColumn()
  id: number;

  /** 训练词内容（1~3字中文短词） */
  @Column({ length: 10 })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(10)
  text: string;

  /** 拼音注音（可选，帮助识别） */
  @Column({ length: 50, nullable: true })
  @IsOptional()
  @IsString()
  pinyin?: string;

  /** 词语类别 */
  @Column({
    type: 'varchar',
    length: 20,
    default: WordCategory.OTHER,
  })
  category: WordCategory;

  /** 每条朗读重复次数 */
  @Column({ default: 5 })
  @IsInt()
  @Min(1)
  repeatCount: number;

  /** 播放优先级（数字越大优先级越高） */
  @Column({ default: 0 })
  @IsInt()
  priority: number;

  /** 是否启用 */
  @Column({ default: true })
  @IsBoolean()
  enabled: boolean;

  /** 自定义 TTS 音色（可选，覆盖默认设置） */
  @Column({ length: 50, nullable: true })
  @IsOptional()
  @IsString()
  customVoice?: string;

  /** 备注 */
  @Column({ type: 'text', nullable: true })
  @IsOptional()
  @IsString()
  notes?: string;

  /** 累计播放次数 */
  @Column({ default: 0 })
  totalPlays: number;

  /** 最后播放时间 */
  @Column({ nullable: true })
  lastPlayedAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
