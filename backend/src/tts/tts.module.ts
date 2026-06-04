/**
 * TTS 模块
 * 封装多种 TTS 引擎，提供统一的语音生成接口
 * 支持缓存生成的 MP3 文件
 */

import { Module } from '@nestjs/common';
import { TtsService } from './tts.service';
import { EdgeTtsProvider } from './providers/edge-tts.provider';
import { OpenAiTtsProvider } from './providers/openai-tts.provider';

@Module({
  providers: [
    TtsService,
    EdgeTtsProvider,
    OpenAiTtsProvider,
  ],
  exports: [TtsService],
})
export class TtsModule {}
