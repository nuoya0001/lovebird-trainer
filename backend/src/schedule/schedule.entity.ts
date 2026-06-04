/**
 * 训练计划实体
 *
 * 定义自动训练的时间规则
 * 支持多个时间段的灵活配置
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsBoolean,
  IsEnum,
} from 'class-validator';

export enum PlayMode {
  /** 单句循环：当前词反复播放指定次数后再播放下一个 */
  SINGLE_REPEAT = 'single_repeat',

  /** 随机模式：从所有启用词中随机选择 */
  RANDOM = 'random',

  /** 分组模式：按类别分组播放 */
  GROUPED = 'grouped',

  /** 高频强化：优先播放播放次数少/优先级高的词 */
  FREQUENCY_BOOST = 'frequency_boost',

  /** 科学播放列表：按生成的播放列表精确执行（短词优先+间隔重复+首尾锚定） */
  PLAYLIST = 'playlist',
}

export enum WeekDay {
  MONDAY = 1,
  TUESDAY = 2,
  WEDNESDAY = 3,
  THURSDAY = 4,
  FRIDAY = 5,
  SATURDAY = 6,
  SUNDAY = 0,
}

@Entity('schedules')
export class ScheduleConfig {
  @PrimaryGeneratedColumn()
  id: number;

  /** 计划名称 */
  @Column({ length: 100 })
  @IsString()
  @IsNotEmpty()
  name: string;

  /** 是否启用 */
  @Column({ default: true })
  @IsBoolean()
  enabled: boolean;

  /** 播放模式 */
  @Column({
    type: 'varchar',
    length: 30,
    default: PlayMode.SINGLE_REPEAT,
  })
  @IsEnum(PlayMode)
  playMode: PlayMode;

  /** 开始时间（HH:mm 格式） */
  @Column({ length: 5 })
  @IsString()
  @IsNotEmpty()
  startTime: string;

  /** 结束时间（HH:mm 格式） */
  @Column({ length: 5 })
  @IsString()
  @IsNotEmpty()
  endTime: string;

  /** 生效的星期几（JSON 数组，如 [1,2,3,4,5] 表示周一至周五） */
  @Column({ type: 'text', default: '[1,2,3,4,5]' })
  weekDays: string;

  /** 每条重复次数 */
  @Column({ default: 5 })
  @IsInt()
  @Min(1)
  @Max(20)
  repeatCount: number;

  /** 句子间隔秒数 */
  @Column({ default: 8 })
  @IsInt()
  @Min(3)
  @Max(30)
  intervalSeconds: number;

  /** 训练多少分钟后休息 */
  @Column({ default: 30 })
  @IsInt()
  @Min(10)
  @Max(120)
  workMinutes: number;

  /** 休息分钟数 */
  @Column({ default: 30 })
  @IsInt()
  @Min(5)
  @Max(120)
  restMinutes: number;

  /** 音量 0~100 */
  @Column({ default: 70 })
  @IsInt()
  @Min(0)
  @Max(100)
  volume: number;

  /** 是否启用自动休息 */
  @Column({ default: true })
  @IsBoolean()
  autoRest: boolean;

  /** 仅播放选择的分组（JSON 数组，如 ["greeting","name"]，为空则播放全部） */
  @Column({ type: 'text', nullable: true })
  categories?: string;

  /** 科学播放列表 JSON（PlayMode=playlist 时使用，存储完整的 GeneratedPlaylist） */
  @Column({ type: 'text', nullable: true })
  playlistData?: string;

  /** 播放列表总轮数（用于循环执行） */
  @Column({ default: 4 })
  @IsInt()
  @Min(1)
  @Max(20)
  playlistTotalRounds: number;

  /** 备注 */
  @Column({ type: 'text', nullable: true })
  @IsOptional()
  @IsString()
  notes?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
