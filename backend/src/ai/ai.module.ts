/**
 * AI 增强模块（预留接口）
 *
 * 未来功能：
 * - 麦克风录音
 * - Whisper 语音识别
 * - 鹦鹉模仿评分
 * - 鸟叫检测与触发
 *
 * 当前版本：结构预留，不启用
 */

import { Module } from '@nestjs/common';
import { AiService } from './ai.service';

@Module({
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
