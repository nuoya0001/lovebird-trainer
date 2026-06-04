/**
 * TTS 引擎统一接口
 * 所有 TTS 提供者需实现此接口
 */

export interface TtsProvider {
  /** 提供者名称 */
  readonly name: string;

  /**
   * 将文本转换为语音 MP3 音频数据
   * @param text 要转换的文本
   * @param options 可选参数（音色、语速、音调等）
   * @returns MP3 音频 Buffer
   */
  synthesize(text: string, options?: TtsOptions): Promise<Buffer>;

  /** 检查提供者是否可用 */
  isAvailable(): boolean;
}

/** TTS 合成选项 */
export interface TtsOptions {
  /** 音色 */
  voice?: string;
  /** 语速（如 +20% 或 -10%） */
  rate?: string;
  /** 音调（如 +30Hz 或 +5%） */
  pitch?: string;
  /** 音量 */
  volume?: string;
}
