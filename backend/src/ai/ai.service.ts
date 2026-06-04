/**
 * AI 增强服务（预留接口）
 *
 * 提供未来 AI 功能的接口定义和骨架
 * 当前不实际启用功能
 */

import { Injectable } from '@nestjs/common';

export interface RecordingResult {
  /** 录音文件路径 */
  filePath: string;
  /** 录音时长（秒） */
  duration: number;
  /** 录音时间 */
  timestamp: Date;
}

export interface TranscriptionResult {
  /** 识别文本 */
  text: string;
  /** 置信度 0~1 */
  confidence: number;
}

export interface ImitationScore {
  /** 总体得分 0~100 */
  totalScore: number;
  /** 清晰度得分 */
  clarity: number;
  /** 准确度得分 */
  accuracy: number;
  /** 节奏得分 */
  rhythm: number;
}

export interface BirdCallEvent {
  /** 检测到鸟叫的时间 */
  timestamp: Date;
  /** 音频特征 */
  features: any;
}

@Injectable()
export class AiService {
  private enabled: boolean;

  constructor() {
    this.enabled = process.env.AI_ENABLED === 'true';
    if (this.enabled) {
      console.log('🤖 AI 增强模块已启用（需安装 Whisper 等依赖）');
    }
  }

  /** AI 模块是否启用 */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * 录音接口（预留）
   * 需要麦克风硬件支持
   */
  async startRecording(): Promise<void> {
    if (!this.enabled) return;
    throw new Error('录音功能尚未实现');
  }

  async stopRecording(): Promise<RecordingResult> {
    throw new Error('录音功能尚未实现');
  }

  /**
   * Whisper 语音识别（预留）
   */
  async transcribe(audioPath: string): Promise<TranscriptionResult> {
    throw new Error('语音识别功能尚未实现');
  }

  /**
   * 模仿评分（预留）
   * 比较鹦鹉发音和目标词的相似度
   */
  async scoreImitation(
    recording: string,
    targetWord: string,
  ): Promise<ImitationScore> {
    throw new Error('模仿评分功能尚未实现');
  }

  /**
   * 鸟叫检测（预留）
   * 通过麦克风实时监测鸟叫
   */
  async detectBirdCall(audioBuffer: Buffer): Promise<BirdCallEvent | null> {
    throw new Error('鸟叫检测功能尚未实现');
  }
}
