/**
 * Edge TTS 提供者
 *
 * 使用微软 Edge 浏览器的免费 TTS 引擎
 * 通过 edge-tts Python 库调用
 * 优点是免费、音质好、中文发音自然
 *
 * 前置要求: pip install edge-tts
 */

import { Injectable } from '@nestjs/common';
import { TtsProvider, TtsOptions } from '../tts.interface';
import { execSync, execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

@Injectable()
export class EdgeTtsProvider implements TtsProvider {
  readonly name = 'edge-tts';

  /** 默认中文女声音色 */
  private defaultVoice: string;
  private defaultRate: string;
  private defaultPitch: string;

  /** edge-tts 可执行文件路径（自动探测） */
  private edgeTtsBin: string = 'edge-tts';

  constructor() {
    this.defaultVoice = process.env.EDGE_TTS_VOICE || 'zh-CN-XiaoxiaoNeural';
    this.defaultRate = process.env.EDGE_TTS_RATE || '+20%';
    this.defaultPitch = process.env.EDGE_TTS_PITCH || '+30Hz';

    // 自动探测 edge-tts 命令位置
    this.edgeTtsBin = this.findEdgeTts();
  }

  /**
   * 自动查找 edge-tts 可执行文件
   * 优先用 python3 -m edge_tts（不依赖 PATH）
   * 回退到直接命令、常见用户安装路径
   */
  private findEdgeTts(): string {
    // 1. 环境变量显式指定
    if (process.env.EDGE_TTS_BIN) {
      const custom = process.env.EDGE_TTS_BIN;
      try {
        execFileSync(custom, ['--help'], { timeout: 5000, stdio: 'pipe' });
        return custom;
      } catch {
        // 无效则继续探测
      }
    }

    // 2. python3 -m edge_tts（最可靠，不依赖 PATH）
    try {
      execSync('python3 -m edge_tts --help', { timeout: 5000, stdio: 'pipe' });
      return 'python3 -m edge_tts';
    } catch {
      // 回退
    }

    // 3. python3 -m edge_tts（用 python 替代 python3）
    try {
      execSync('python -m edge_tts --help', { timeout: 5000, stdio: 'pipe' });
      return 'python -m edge_tts';
    } catch {
      // 回退
    }

    // 4. 直接在 PATH 中找 edge-tts
    try {
      execSync('edge-tts --help', { timeout: 5000, stdio: 'pipe' });
      return 'edge-tts';
    } catch {
      // 回退
    }

    // 5. 常见 macOS Python 用户安装路径
    const homeDir = os.homedir();
    const candidatePaths = [
      `${homeDir}/Library/Python/3.9/bin/edge-tts`,
      `${homeDir}/Library/Python/3.10/bin/edge-tts`,
      `${homeDir}/Library/Python/3.11/bin/edge-tts`,
      `${homeDir}/Library/Python/3.12/bin/edge-tts`,
      `${homeDir}/Library/Python/3.13/bin/edge-tts`,
      `${homeDir}/.local/bin/edge-tts`,
    ];

    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        try {
          execFileSync(p, ['--help'], { timeout: 5000, stdio: 'pipe' });
          return p;
        } catch {
          continue;
        }
      }
    }

    // 全部失败，返回默认（让外层调用报友好错误）
    return 'edge-tts';
  }

  /**
   * 将文本合成为 MP3 音频
   * 使用 edge-tts 命令行工具
   */
  async synthesize(text: string, options?: TtsOptions): Promise<Buffer> {
    const voice = options?.voice || this.defaultVoice;
    const rate = options?.rate || this.defaultRate;
    const pitch = options?.pitch || this.defaultPitch;

    // 临时输出文件
    const tmpFile = path.join(os.tmpdir(), `lovebird-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`);

    try {
      const escapedText = this.escapeText(text);

      // 根据探测到的命令类型选择执行方式
      const isModuleCmd = this.edgeTtsBin.includes(' -m ');
      let exitCode: number;

      if (isModuleCmd) {
        // python3 -m edge_tts ...（用 execSync 处理带空格的命令）
        const cmd = [
          this.edgeTtsBin,
          `--voice "${voice}"`,
          `--text "${escapedText}"`,
          `--rate=${rate}`,
          `--pitch=${pitch}`,
          `--write-media "${tmpFile}"`,
        ].join(' ');

        execSync(cmd, {
          timeout: 30000,
          stdio: 'pipe',
          shell: '/bin/bash',
        });
      } else {
        // 直接可执行文件路径
        execFileSync(this.edgeTtsBin, [
          '--voice', voice,
          '--text', text,
          `--rate=${rate}`,
          `--pitch=${pitch}`,
          '--write-media', tmpFile,
        ], {
          timeout: 30000,
          stdio: 'pipe',
        });
      }

      // 读取生成的音频文件
      const audioBuffer = fs.readFileSync(tmpFile);
      return audioBuffer;
    } catch (error: any) {
      throw new Error(`Edge TTS 合成失败: ${error.message}`);
    } finally {
      // 清理临时文件
      try {
        if (fs.existsSync(tmpFile)) {
          fs.unlinkSync(tmpFile);
        }
      } catch {
        // 忽略清理错误
      }
    }
  }

  /** 检查 edge-tts 是否可用 */
  isAvailable(): boolean {
    try {
      if (this.edgeTtsBin.includes(' -m ')) {
        execSync(`${this.edgeTtsBin} --help`, { timeout: 5000, stdio: 'pipe', shell: '/bin/bash' });
      } else {
        execFileSync(this.edgeTtsBin, ['--help'], { timeout: 5000, stdio: 'pipe' });
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 转义文本中的特殊字符
   * 避免 shell 注入
   */
  private escapeText(text: string): string {
    return text
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/`/g, '\\`')
      .replace(/\$/g, '\\$')
      .replace(/\n/g, ' ')
      .replace(/\r/g, '');
  }
}
