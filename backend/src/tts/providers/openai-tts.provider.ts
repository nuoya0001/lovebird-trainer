/**
 * OpenAI TTS 提供者
 *
 * 使用 OpenAI 的 TTS API
 * 需要配置 OPENAI_API_KEY
 * 优点是音质出色、可选的多种音色
 */

import { Injectable } from '@nestjs/common';
import { TtsProvider, TtsOptions } from '../tts.interface';

@Injectable()
export class OpenAiTtsProvider implements TtsProvider {
  readonly name = 'openai-tts';

  private apiKey: string;
  private defaultVoice: string;
  private defaultModel: string;

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
    this.defaultVoice = process.env.OPENAI_TTS_VOICE || 'alloy';
    this.defaultModel = process.env.OPENAI_TTS_MODEL || 'tts-1';
  }

  /**
   * 将文本合成为 MP3 音频
   * 调用 OpenAI TTS API
   */
  async synthesize(text: string, options?: TtsOptions): Promise<Buffer> {
    if (!this.isAvailable()) {
      throw new Error('OpenAI API Key 未配置');
    }

    const voice = options?.voice || this.defaultVoice;
    const model = this.defaultModel;

    try {
      const response = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          input: text,
          voice,
          response_format: 'mp3',
          speed: this.parseRateToSpeed(options?.rate),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API 错误 (${response.status}): ${errorText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error: any) {
      throw new Error(`OpenAI TTS 合成失败: ${error.message}`);
    }
  }

  /** 检查是否配置了 API Key */
  isAvailable(): boolean {
    return !!this.apiKey && this.apiKey.startsWith('sk-');
  }

  /**
   * 将 edge-tts 格式的语速（如 +20%）转换为 OpenAI 的 speed 参数
   * OpenAI speed 范围: 0.25 ~ 4.0, 1.0 为正常速度
   */
  private parseRateToSpeed(rate?: string): number {
    if (!rate) return 1.05; // 默认略快

    const match = rate.match(/([+-]?)(\d+)/);
    if (!match) return 1.0;

    const sign = match[1] || '+';
    const value = parseInt(match[2], 10);
    // +20% -> 1.2, -20% -> 0.8
    const speed = sign === '+' ? 1 + value / 100 : 1 - value / 100;
    return Math.max(0.5, Math.min(2.0, speed));
  }
}
