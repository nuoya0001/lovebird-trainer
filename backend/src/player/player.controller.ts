/**
 * 播放器控制器
 * REST API: /api/player
 */

import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
} from '@nestjs/common';
import { PlayerService, PlayerStatus } from './player.service';
import { PlaylistGeneratorService, PlaylistWord, PlaylistOptions } from './playlist-generator.service';
import { IsInt, Min, Max, IsString, IsOptional, IsBoolean, IsArray, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';

/** 音量设置 DTO */
class VolumeDto {
  @IsInt()
  @Min(0)
  @Max(100)
  volume: number;
}

/** 播放列表生成请求 DTO */
class GeneratePlaylistDto {
  @IsArray()
  @ArrayMinSize(1)
  words: { text: string; category?: string; isNew?: boolean; userPriority?: number }[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  totalRounds?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  defaultRepeats?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  newWordRepeats?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  roundMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(30)
  intervalSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  maxNewPerRound?: number;
}

@Controller('player')
export class PlayerController {
  constructor(
    private readonly playerService: PlayerService,
    private readonly playlistGenerator: PlaylistGeneratorService,
  ) {}

  /** 获取播放器状态 */
  @Get('status')
  getStatus(): PlayerStatus {
    return this.playerService.getStatus();
  }

  /** 开始训练 */
  @Post('start')
  async start(): Promise<{ success: boolean }> {
    await this.playerService.start();
    return { success: true };
  }

  /** 停止训练 */
  @Post('stop')
  async stop(): Promise<{ success: boolean }> {
    await this.playerService.stop();
    return { success: true };
  }

  /** 暂停训练 */
  @Post('pause')
  async pause(): Promise<{ success: boolean }> {
    await this.playerService.pause();
    return { success: true };
  }

  /** 恢复训练 */
  @Post('resume')
  async resume(): Promise<{ success: boolean }> {
    await this.playerService.resume();
    return { success: true };
  }

  /** 一键开始/停止切换 */
  @Post('toggle')
  async toggle(): Promise<{ success: boolean }> {
    const status = this.playerService.getStatus();
    if (status.state === 'stopped') {
      await this.playerService.start();
    } else {
      await this.playerService.stop();
    }
    return { success: true };
  }

  /** 设置音量 */
  @Patch('volume')
  async setVolume(@Body() dto: VolumeDto): Promise<{ success: boolean }> {
    this.playerService.setVolume(dto.volume);
    return { success: true };
  }

  /** 生成科学播放列表 */
  @Post('playlist/generate')
  generatePlaylist(@Body() dto: GeneratePlaylistDto) {
    return this.playlistGenerator.generate(dto.words, {
      totalRounds: dto.totalRounds,
      defaultRepeats: dto.defaultRepeats,
      newWordRepeats: dto.newWordRepeats,
      roundMinutes: dto.roundMinutes,
      intervalSeconds: dto.intervalSeconds,
      maxNewPerRound: dto.maxNewPerRound,
    });
  }
}
