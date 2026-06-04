/**
 * 播放器服务
 *
 * 核心训练引擎，管理：
 * - 播放队列
 * - 播放策略（单句循环/随机/分组/高频强化）
 * - 播放/暂停/停止控制
 * - 音量管理
 * - 工作/休息周期
 * - 跨句子间隔（5~10秒）
 *
 * 训练逻辑（针对牡丹鹦鹉优化）：
 * - 1~3字短词
 * - 单句重复多次
 * - 每句间隔 5~10 秒
 * - 每 30 分钟自动休息
 * - 高音调、温柔语气
 * - 避免连续轰炸播放
 */

import { Injectable, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { TtsService } from '../tts/tts.service';
import { WordsService } from '../words/words.service';
import { LogsService } from '../logs/logs.service';
import { Word, WordCategory } from '../words/word.entity';
import { PlayMode, ScheduleConfig } from '../schedule/schedule.entity';
import { PlayerGateway } from './player.gateway';
import { execSync, spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export enum PlayerState {
  STOPPED = 'stopped',
  PLAYING = 'playing',
  PAUSED = 'paused',
  RESTING = 'resting',
}

export interface PlayerStatus {
  state: PlayerState;
  currentWord: PlaybackItem | null;
  queueLength: number;
  playedToday: number;
  currentRound: number;
  roundProgress: number;      // 当前轮次进度 0~1
  volume: number;
  workTimeRemaining: number;  // 当前工作周期剩余秒数
  isResting: boolean;
  restTimeRemaining: number;  // 当前休息周期剩余秒数
  activeSchedule: ScheduleConfig | null;
}

export interface PlaybackItem {
  word: Word;
  repeatIndex: number;   // 当前重复次数（从0开始）
  totalRepeats: number;  // 总重复次数
}

interface PlaylistEntry {
  text: string;
  round: number;
  repeatIndex: number;
  totalRepeats: number;
  estimatedSeconds: number;
  isAnchorStart: boolean;
  isAnchorEnd: boolean;
  isNew: boolean;
}

@Injectable()
export class PlayerService implements OnModuleInit {
  private state: PlayerState = PlayerState.STOPPED;
  private queue: PlaybackItem[] = [];
  private currentWord: PlaybackItem | null = null;
  private volume: number = 70;
  private playedToday: number = 0;
  private activeSchedule: ScheduleConfig | null = null;

  // 工作/休息周期管理
  private cycleStartTime: number = 0;
  private workMinutes: number = 30;
  private restMinutes: number = 30;
  private isResting: boolean = false;
  private restTimer: ReturnType<typeof setTimeout> | null = null;
  private playTimer: ReturnType<typeof setTimeout> | null = null;

  // 当前播放的音频进程
  private currentAudioProcess: ChildProcess | null = null;

  // 训练轮次追踪
  private currentRound: number = 0;
  private totalRoundItems: number = 0;
  private roundItemsProcessed: number = 0;

  // PlayList 模式专用状态
  private playlistCurrentRound: number = 1;
  private playlistEntries: PlaylistEntry[] = [];

  constructor(
    private readonly ttsService: TtsService,
    private readonly wordsService: WordsService,
    private readonly logsService: LogsService,
    private readonly playerGateway: PlayerGateway,
  ) {}

  onModuleInit() {
    console.log('🎵 播放器服务初始化完成');
    this.resetDailyCount();
  }

  // ========================================================================
  //  核心控制 API
  // ========================================================================

  /** 开始训练 */
  async start(schedule?: ScheduleConfig): Promise<void> {
    if (this.state === PlayerState.PLAYING) return;

    this.activeSchedule = schedule ?? null;
    this.state = PlayerState.PLAYING;
    this.isResting = false;
    this.cycleStartTime = Date.now();
    this.currentRound = 0;
    this.roundItemsProcessed = 0;
    this.totalRoundItems = 0;

    await this.logsService.logSystem('训练开始', {
      schedule: schedule?.name || '手动模式',
    });
    this.broadcastStatus();

    // 开始播放队列
    await this.buildQueue();
    await this.processQueue();
  }

  /** 停止训练 */
  async stop(): Promise<void> {
    this.state = PlayerState.STOPPED;
    this.stopCurrentAudio();
    this.clearTimers();
    this.queue = [];
    this.currentWord = null;
    this.isResting = false;
    this.activeSchedule = null;

    await this.logsService.logSystem('训练停止');
    this.broadcastStatus();
  }

  /** 暂停训练 */
  async pause(): Promise<void> {
    if (this.state !== PlayerState.PLAYING) return;

    this.state = PlayerState.PAUSED;
    this.stopCurrentAudio();
    this.clearTimers();

    await this.logsService.logSystem('训练暂停');
    this.broadcastStatus();
  }

  /** 恢复训练 */
  async resume(): Promise<void> {
    if (this.state !== PlayerState.PAUSED) return;

    this.state = PlayerState.PLAYING;
    await this.logsService.logSystem('训练恢复');
    this.broadcastStatus();

    // 继续处理队列
    await this.processQueue();
  }

  /** 设置音量 (0-100) */
  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(100, volume));
    this.broadcastStatus();
  }

  /** 获取播放器状态 */
  getStatus(): PlayerStatus {
    const now = Date.now();
    const elapsedMinutes = (now - this.cycleStartTime) / 60000;

    return {
      state: this.state,
      currentWord: this.currentWord,
      queueLength: this.queue.length,
      playedToday: this.playedToday,
      currentRound: this.currentRound,
      roundProgress: this.totalRoundItems > 0
        ? this.roundItemsProcessed / this.totalRoundItems
        : 0,
      volume: this.volume,
      workTimeRemaining: this.isResting
        ? 0
        : Math.max(0, this.workMinutes * 60 - elapsedMinutes * 60),
      isResting: this.isResting,
      restTimeRemaining: this.isResting
        ? this.restTimer
          ? Math.max(0, this.restMinutes * 60 - (now - this.cycleStartTime) / 1000)
          : 0
        : 0,
      activeSchedule: this.activeSchedule,
    };
  }

  // ========================================================================
  //  队列管理
  // ========================================================================

  /**
   * 根据当前训练计划构建播放队列
   */
  private async buildQueue(): Promise<void> {
    const words = await this.wordsService.findEnabled();
    if (words.length === 0) {
      await this.logsService.logError('没有启用的训练词');
      return;
    }

    const playMode = this.activeSchedule?.playMode || PlayMode.SINGLE_REPEAT;
    const repeatCount = this.activeSchedule?.repeatCount || 5;

    // 如果设置了分类筛选
    let filteredWords = words;
    if (this.activeSchedule?.categories) {
      try {
        const cats: string[] = JSON.parse(this.activeSchedule.categories);
        if (cats.length > 0) {
          filteredWords = words.filter(w => cats.includes(w.category));
        }
      } catch { /* 忽略解析错误 */ }
    }

    this.queue = [];

    switch (playMode) {
      case PlayMode.SINGLE_REPEAT:
        // 每个词重复指定次数，然后播放下一个
        for (const word of filteredWords) {
          for (let i = 0; i < repeatCount; i++) {
            this.queue.push({ word, repeatIndex: i, totalRepeats: repeatCount });
          }
        }
        break;

      case PlayMode.RANDOM:
        // 随机打乱后播放
        this.shuffleArray(filteredWords);
        for (const word of filteredWords) {
          for (let i = 0; i < repeatCount; i++) {
            this.queue.push({ word, repeatIndex: i, totalRepeats: repeatCount });
          }
        }
        break;

      case PlayMode.GROUPED:
        // 按类别分组播放
        const groups = new Map<string, Word[]>();
        for (const word of filteredWords) {
          const cat = word.category || WordCategory.OTHER;
          if (!groups.has(cat)) groups.set(cat, []);
          groups.get(cat)!.push(word);
        }
        for (const [, groupWords] of groups) {
          for (const word of groupWords) {
            for (let i = 0; i < repeatCount; i++) {
              this.queue.push({ word, repeatIndex: i, totalRepeats: repeatCount });
            }
          }
        }
        break;

      case PlayMode.FREQUENCY_BOOST:
        // 优先播放播放次数少的词
        filteredWords.sort((a, b) => a.totalPlays - b.totalPlays);
        for (const word of filteredWords) {
          const boostRepeat = Math.min(repeatCount + 3, 10);
          for (let i = 0; i < boostRepeat; i++) {
            this.queue.push({ word, repeatIndex: i, totalRepeats: boostRepeat });
          }
        }
        break;

      case PlayMode.PLAYLIST:
        // 科学播放列表模式：按生成的播放列表精确执行
        await this.buildPlaylistQueue(words);
        break;
    }

    // 轮次追踪
    this.currentRound++;
    this.totalRoundItems = this.queue.length;
    this.roundItemsProcessed = 0;
  }

  /**
   * 从播放列表构建队列（PlayMode.PLAYLIST 专用）
   *
   * 读取 schedule.playlistData，按当前轮次精确构建队列：
   * - 短词优先排序 ✅
   * - 新词高重复 ✅
   * - 首尾锚定 ✅
   * - 轮次循环（最后一轮结束后回到第一轮）✅
   */
  private async buildPlaylistQueue(allWords: Word[]): Promise<void> {
    const schedule = this.activeSchedule;
    if (!schedule?.playlistData) {
      await this.logsService.logError('播放列表数据为空，回退到单句循环模式');
      // 回退到单句循环
      for (const word of allWords) {
        for (let i = 0; i < (schedule?.repeatCount || 5); i++) {
          this.queue.push({ word, repeatIndex: i, totalRepeats: schedule?.repeatCount || 5 });
        }
      }
      return;
    }

    // 解析播放列表
    let allEntries: PlaylistEntry[] = [];
    try {
      const parsed = JSON.parse(schedule.playlistData);
      // 兼容两种格式：直接数组 或 { entries: [...] }
      allEntries = Array.isArray(parsed) ? parsed : (parsed.entries || []);
    } catch {
      await this.logsService.logError('播放列表 JSON 解析失败');
      return;
    }

    this.playlistEntries = allEntries;

    const totalRounds = schedule.playlistTotalRounds || 4;

    // 取当前轮次的条目
    const roundEntries = allEntries.filter((e) => e.round === this.playlistCurrentRound);
    if (roundEntries.length === 0) {
      // 当前轮无数据，重置到第1轮
      this.playlistCurrentRound = 1;
      const firstRound = allEntries.filter((e) => e.round === 1);
      if (firstRound.length === 0) {
        await this.logsService.logError('播放列表中无有效条目');
        return;
      }
      this.queue = this.entriesToQueue(firstRound, allWords);
    } else {
      this.queue = this.entriesToQueue(roundEntries, allWords);
    }

    // 记录本轮信息
    await this.logsService.logSystem(
      `播放列表 · 第 ${this.playlistCurrentRound}/${totalRounds} 轮 · ${this.queue.length} 条`,
    );

    // 指向下一轮
    this.playlistCurrentRound++;
    if (this.playlistCurrentRound > totalRounds) {
      this.playlistCurrentRound = 1; // 循环
    }

    // 轮次追踪同步
    this.currentRound = this.playlistCurrentRound;
    this.totalRoundItems = this.queue.length;
    this.roundItemsProcessed = 0;
  }

  /** 将播放列表条目转为播放队列 */
  private entriesToQueue(
    entries: PlaylistEntry[],
    allWords: Word[],
  ): PlaybackItem[] {
    const result: PlaybackItem[] = [];
    for (const entry of entries) {
      const word = allWords.find((w) => w.text === entry.text);
      if (!word) {
        // 词库中不存在——静默跳过（前端导入时应确保词已入库）
        continue;
      }
      result.push({
        word,
        repeatIndex: entry.repeatIndex,
        totalRepeats: entry.totalRepeats,
      });
    }
    return result;
  }

  /**
   * 处理播放队列 - 核心播放循环
   *
   * 逻辑流程:
   * 1. 检查状态（暂停/停止则退出）
   * 2. 检查休息状态
   * 3. 取下一个待播项目
   * 4. 生成/获取缓存音频
   * 5. 播放音频
   * 6. 间隔 5~10 秒后播放下一个
   * 7. 检查 30 分钟工作周期
   */
  private async processQueue(): Promise<void> {
    // 安全检查
    if (this.state !== PlayerState.PLAYING) return;

    // 检查是否在休息中
    if (this.isResting) {
      return; // rest timer 会恢复播放
    }

    // 检查30分钟工作周期
    if (this.activeSchedule?.autoRest !== false) {
      const workDuration = this.activeSchedule?.workMinutes || 30;
      const elapsedMinutes = (Date.now() - this.cycleStartTime) / 60000;

      if (elapsedMinutes >= workDuration) {
        await this.startRestCycle();
        return;
      }
    }

    // 取下一个词
    if (this.queue.length === 0) {
      // 队列空则重建（重新循环）
      await this.buildQueue();
      if (this.queue.length === 0) {
        await this.logsService.logSystem('播放队列为空，停止训练');
        await this.stop();
        return;
      }
    }

    this.currentWord = this.queue.shift() || null;
    if (!this.currentWord) {
      await this.processQueue();
      return;
    }

    this.roundItemsProcessed++;

    // 广播当前播放
    this.broadcastStatus();

    try {
      // 生成语音（音调偏高且温柔）
      const audioBuffer = await this.ttsService.synthesize(
        this.currentWord.word.text,
        {
          rate: process.env.EDGE_TTS_RATE || '+20%',
          pitch: process.env.EDGE_TTS_PITCH || '+30Hz',
        },
      );

      // 播放音频
      await this.playAudioBuffer(audioBuffer);

      // 记录播放
      this.playedToday++;
      await this.wordsService.recordPlay(this.currentWord.word.id);
      await this.logsService.logPlay(
        this.currentWord.word.id,
        this.currentWord.word.text,
        audioBuffer.length,
      );
      this.broadcastStatus();

    } catch (error: any) {
      await this.logsService.logError(`播放失败: ${error.message}`, {
        wordId: this.currentWord.word.id,
        text: this.currentWord.word.text,
      });
    }

    // 间隔 5~10 秒后播放下一个（避免连续轰炸）
    const intervalMs = (this.activeSchedule?.intervalSeconds || 8) * 1000;
    const jitterMs = Math.floor(Math.random() * 5000); // 额外 0~5 秒随机间隔
    const totalDelay = intervalMs + jitterMs;

    this.playTimer = setTimeout(() => {
      this.processQueue();
    }, Math.max(3000, Math.min(totalDelay, 10000))); // 确保 3~10 秒之间
  }

  // ========================================================================
  //  工作/休息周期管理
  // ========================================================================

  /**
   * 开始休息周期
   * 每30分钟训练后自动休息
   */
  private async startRestCycle(): Promise<void> {
    this.isResting = true;
    this.stopCurrentAudio();
    this.cycleStartTime = Date.now();

    const restDuration = (this.activeSchedule?.restMinutes || 30) * 60 * 1000;
    this.state = PlayerState.RESTING;

    await this.logsService.logSchedule('开始休息');
    this.broadcastStatus();

    // 休息结束后恢复
    this.restTimer = setTimeout(() => {
      this.isResting = false;
      this.state = PlayerState.PLAYING;
      this.cycleStartTime = Date.now();

      this.logsService.logSchedule('休息结束，继续训练');
      this.broadcastStatus();

      // 继续播放
      this.processQueue();
    }, restDuration);
  }

  // ========================================================================
  //  音频播放
  // ========================================================================

  /**
   * 播放 MP3 音频 Buffer
   *
   * macOS 下使用 afplay
   * Linux 下使用 ffplay/aplay
   * Docker 中使用 ffplay
   */
  private async playAudioBuffer(buffer: Buffer): Promise<void> {
    return new Promise((resolve, reject) => {
      // 将 Buffer 写入临时文件
      const tmpFile = path.join(
        os.tmpdir(),
        `lovebird-play-${Date.now()}.mp3`,
      );

      try {
        fs.writeFileSync(tmpFile, buffer);

        // 选择播放命令
        const isMac = process.platform === 'darwin';
        const isDocker = fs.existsSync('/.dockerenv');

        let cmd: string;
        let args: string[];

        if (isDocker) {
          // Docker 环境中，可以安装 ffplay 或使用 Node.js 播放
          // 这里我们使用一个简单的策略：通过 ffplay 播放
          cmd = 'ffplay';
          args = [
            '-nodisp',
            '-autoexit',
            '-volume', String(this.volume),
            tmpFile,
          ];
        } else if (isMac) {
          // macOS 使用 afplay，音量用 0-255 范围
          const afplayVolume = Math.round((this.volume / 100) * 255);
          cmd = 'afplay';
          args = ['--volume', String(afplayVolume || 0.7), tmpFile];
        } else {
          // Linux 使用 aplay 或 ffplay
          cmd = 'aplay';
          args = [tmpFile];
        }

        const proc = spawn(cmd, args, { stdio: 'ignore' });
        this.currentAudioProcess = proc;

        proc.on('close', (code) => {
          this.currentAudioProcess = null;
          // 清理临时文件
          try { fs.unlinkSync(tmpFile); } catch { /* ignore */ }

          if (code === 0) {
            resolve();
          } else if (code === 255 || code === 127) {
            // 命令不存在 - fallback 到静默播放（记录日志但不阻塞）
            console.warn(`播放命令 ${cmd} 不可用，静默模式`);
            resolve();
          } else {
            reject(new Error(`播放进程退出码: ${code}`));
          }
        });

        proc.on('error', (err) => {
          this.currentAudioProcess = null;
          try { fs.unlinkSync(tmpFile); } catch { /* ignore */ }
          // 播放器不可用时，静默通过
          console.warn(`音频播放失败: ${err.message}`);
          resolve();
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  /** 停止当前音频播放 */
  private stopCurrentAudio(): void {
    if (this.currentAudioProcess) {
      try {
        this.currentAudioProcess.kill('SIGTERM');
      } catch { /* ignore */ }
      this.currentAudioProcess = null;
    }
  }

  /** 清除所有定时器 */
  private clearTimers(): void {
    if (this.playTimer) {
      clearTimeout(this.playTimer);
      this.playTimer = null;
    }
    if (this.restTimer) {
      clearTimeout(this.restTimer);
      this.restTimer = null;
    }
  }

  // ========================================================================
  //  每日/定时管理
  // ========================================================================

  /** 每天零点重置计数 */
  @Cron('0 0 * * *')
  private resetDailyCount() {
    this.playedToday = 0;
    this.logsService.logSystem('每日播放计数已重置');
    this.broadcastStatus();
  }

  // ========================================================================
  //  工具方法
  // ========================================================================

  /** Fisher-Yates 洗牌算法 */
  private shuffleArray<T>(array: T[]): void {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  /** 通过 WebSocket 广播状态 */
  private broadcastStatus(): void {
    try {
      this.playerGateway.broadcast('playerStatus', this.getStatus());
    } catch { /* WebSocket 未连接时忽略 */ }
  }
}
