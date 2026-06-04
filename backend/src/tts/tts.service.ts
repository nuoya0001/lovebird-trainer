/**
 * TTS 服务
 *
 * 统一语音合成接口
 * - 自动选择 TTS 引擎
 * - 缓存生成的 MP3 文件
 * - 支持预生成（预热缓存）
 * - 针对牡丹鹦鹉优化：高音调、温柔语气
 */

import { Injectable, OnModuleInit } from '@nestjs/common';
import { TtsProvider, TtsOptions } from './tts.interface';
import { EdgeTtsProvider } from './providers/edge-tts.provider';
import { OpenAiTtsProvider } from './providers/openai-tts.provider';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

@Injectable()
export class TtsService implements OnModuleInit {
  private provider: TtsProvider;
  private cacheDir: string;

  constructor(
    private readonly edgeTtsProvider: EdgeTtsProvider,
    private readonly openAiTtsProvider: OpenAiTtsProvider,
  ) {
    this.cacheDir = process.env.AUDIO_CACHE_DIR || './audio-cache';
    this.ensureCacheDir();
    this.selectProvider();
  }

  onModuleInit() {
    console.log(`🔊 TTS 引擎: ${this.provider.name}`);
    console.log(`💾 音频缓存: ${this.cacheDir}`);
  }

  /**
   * 根据配置选择 TTS 引擎
   * 优先级: OpenAI > Edge TTS
   */
  private selectProvider(): void {
    if (this.openAiTtsProvider.isAvailable()) {
      this.provider = this.openAiTtsProvider;
      console.log('✅ 使用 OpenAI TTS');
    } else if (this.edgeTtsProvider.isAvailable()) {
      this.provider = this.edgeTtsProvider;
      console.log('✅ 使用 Edge TTS');
    } else {
      // 默认使用 Edge TTS（可能运行时不可用，会报错）
      this.provider = this.edgeTtsProvider;
      console.warn('⚠️  未检测到可用的 TTS 引擎，请确保 edge-tts 已安装');
    }
  }

  /**
   * 确保缓存目录存在
   */
  private ensureCacheDir(): void {
    if (!fs.existsSync(this.cacheDir)) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }
  }

  /**
   * 根据文本生成缓存文件名
   * 相同文本、音色、语速、音调 -> 同一缓存文件
   */
  private getCacheKey(text: string, options?: TtsOptions): string {
    const hashInput = JSON.stringify({
      text,
      voice: options?.voice,
      rate: options?.rate,
      pitch: options?.pitch,
      provider: this.provider.name,
    });
    return crypto.createHash('md5').update(hashInput).digest('hex') + '.mp3';
  }

  /**
   * 获取缓存文件路径
   */
  private getCachePath(cacheKey: string): string {
    return path.join(this.cacheDir, cacheKey);
  }

  /**
   * 将文本合成为语音
   *
   * 流程:
   * 1. 检查缓存是否存在 -> 直接返回缓存
   * 2. 调用 TTS 引擎合成
   * 3. 保存到缓存
   * 4. 返回音频数据
   *
   * @param text 要合成语音的文本
   * @param options TTS 选项
   * @returns MP3 音频 Buffer
   */
  async synthesize(text: string, options?: TtsOptions): Promise<Buffer> {
    const cacheKey = this.getCacheKey(text, options);
    const cachePath = this.getCachePath(cacheKey);

    // 1. 检查缓存
    if (fs.existsSync(cachePath)) {
      return fs.readFileSync(cachePath);
    }

    // 2. 合成语音
    const audioBuffer = await this.provider.synthesize(text, options);

    // 3. 保存缓存
    try {
      fs.writeFileSync(cachePath, audioBuffer);
    } catch (error) {
      console.warn(`缓存写入失败: ${cachePath}`, error);
    }

    return audioBuffer;
  }

  /**
   * 为训练词预生成音频（预热缓存）
   * 通常在系统空闲时调用
   */
  async preGenerate(texts: string[], options?: TtsOptions): Promise<void> {
    console.log(`🔮 预生成 ${texts.length} 个音频...`);
    for (const text of texts) {
      try {
        await this.synthesize(text, options);
      } catch (error) {
        console.error(`预生成失败: ${text}`, error);
      }
    }
    console.log('✅ 预生成完成');
  }

  /**
   * 获取缓存统计
   */
  getCacheStats(): { fileCount: number; sizeBytes: number } {
    if (!fs.existsSync(this.cacheDir)) {
      return { fileCount: 0, sizeBytes: 0 };
    }
    const files = fs.readdirSync(this.cacheDir).filter(f => f.endsWith('.mp3'));
    let sizeBytes = 0;
    for (const file of files) {
      try {
        sizeBytes += fs.statSync(path.join(this.cacheDir, file)).size;
      } catch { /* ignore */ }
    }
    return { fileCount: files.length, sizeBytes };
  }

  /** 获取当前使用的提供者名称 */
  getProviderName(): string {
    return this.provider.name;
  }
}
