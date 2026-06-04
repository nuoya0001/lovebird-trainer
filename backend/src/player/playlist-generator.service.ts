/**
 * 科学播放列表生成器
 *
 * 基于牡丹鹦鹉学习科学原则:
 * - 短词优先（1-2字 → 3字+）
 * - 间隔重复（新词高频，旧词降频）
 * - 渐进式引入（每轮2-3个新词）
 * - 首尾锚定（重要词放每轮开头和结尾）
 * - 每条重复5-8次
 * - 训练30分钟 + 休息30分钟循环
 */

import { Injectable } from '@nestjs/common';

export interface PlaylistWord {
  text: string;
  category?: string;
  /** 新词标记（优先级更高） */
  isNew?: boolean;
  /** 用户设定的优先级 1-5 */
  userPriority?: number;
}

export interface PlaylistEntry {
  text: string;
  round: number;
  repeatIndex: number;
  totalRepeats: number;
  estimatedSeconds: number;
  isAnchorStart: boolean;
  isAnchorEnd: boolean;
  isNew: boolean;
}

export interface GeneratedPlaylist {
  rounds: number;
  totalEntries: number;
  uniqueWords: number;
  estimatedTotalMinutes: number;
  entries: PlaylistEntry[];
  summary: {
    byWord: { text: string; totalPlays: number; rounds: string }[];
    byRound: { round: number; words: string[]; entries: number; minutes: number }[];
  };
}

export interface PlaylistOptions {
  /** 每轮训练分钟内播放 (默认30) */
  roundMinutes?: number;
  /** 每条重复次数 (默认6) */
  defaultRepeats?: number;
  /** 新词重复次数 (默认8) */
  newWordRepeats?: number;
  /** 每句间隔秒数 (默认7) */
  intervalSeconds?: number;
  /** 每轮最多引入新词数 (默认3) */
  maxNewPerRound?: number;
  /** 总轮数 (默认4) */
  totalRounds?: number;
}

@Injectable()
export class PlaylistGeneratorService {
  /**
   * 生成科学训练播放列表
   *
   * @param words 用户输入的目标训练词
   * @param options 播放参数
   */
  generate(words: PlaylistWord[], options: PlaylistOptions = {}): GeneratedPlaylist {
    const {
      roundMinutes = 30,
      defaultRepeats = 6,
      newWordRepeats = 8,
      intervalSeconds = 7,
      maxNewPerRound = 3,
      totalRounds = 4,
    } = options;

    if (!words || words.length === 0) {
      throw new Error('请至少提供1个训练词');
    }

    // ---- 第1步: 按短词优先排序 ----
    const sorted = [...words].sort((a, b) => {
      const lenA = a.text.length;
      const lenB = b.text.length;
      if (lenA !== lenB) return lenA - lenB; // 短词在前
      return (b.userPriority || 0) - (a.userPriority || 0); // 同长度按优先级
    });

    // 区分新词和旧词
    const newWords = sorted.filter((w) => w.isNew);
    const oldWords = sorted.filter((w) => !w.isNew);

    // ---- 第2步: 渐进式分配新词到各轮 ----
    // 新词放入前几轮，每轮最多 maxNewPerRound 个
    const roundNewWords: PlaylistWord[][] = [];
    for (let r = 0; r < totalRounds; r++) {
      roundNewWords.push([]);
    }

    let newWordIdx = 0;
    for (let r = 0; r < totalRounds && newWordIdx < newWords.length; r++) {
      const count = Math.min(maxNewPerRound, newWords.length - newWordIdx);
      roundNewWords[r] = newWords.slice(newWordIdx, newWordIdx + count);
      newWordIdx += count;
    }

    // ---- 第3步: 构建每轮播放列表 ----
    const entries: PlaylistEntry[] = [];
    const estPerUtterance = 3; // 每条语音约3秒
    // 每轮可用时间(秒)
    const roundCapacity = roundMinutes * 60;

    for (let r = 0; r < totalRounds; r++) {
      const roundWords: PlaylistWord[] = [];
      const seen = new Set<string>();

      // 新词插在前面（锚定效应 - 开头位置）
      for (const nw of roundNewWords[r]) {
        roundWords.push(nw);
        seen.add(nw.text);
      }

      // 旧词填充
      for (const w of oldWords) {
        if (!seen.has(w.text)) {
          roundWords.push(w);
          seen.add(w.text);
        }
      }

      // 如果本轮词太少，补充一些新词和旧词
      if (roundWords.length < 3 && r < totalRounds - 1) {
        // 从后几轮借新词
        for (let rr = r + 1; rr < totalRounds; rr++) {
          while (roundNewWords[rr].length > 0 && roundWords.length < 4) {
            const borrowed = roundNewWords[rr].shift()!;
            if (!seen.has(borrowed.text)) {
              roundWords.push(borrowed);
              seen.add(borrowed.text);
            }
          }
        }
      }

      if (roundWords.length === 0) continue;

      // 计算每词重复次数（新词更多重复）
      let timeBudget = roundCapacity;
      const wordRepeats: Map<string, number> = new Map();
      for (const w of roundWords) {
        const repeats = w.isNew ? newWordRepeats : defaultRepeats;
        wordRepeats.set(w.text, repeats);
        const wordTime = repeats * (estPerUtterance + intervalSeconds);
        timeBudget -= wordTime;
      }

      // 如果时间不够，按比例缩减
      if (timeBudget < 0) {
        for (const w of roundWords) {
          const current = wordRepeats.get(w.text) || defaultRepeats;
          const reduced = Math.max(3, current - 1);
          wordRepeats.set(w.text, reduced);
        }
      }

      // 生成条目（首尾锚定：重要词放开头和结尾）
      for (let i = 0; i < roundWords.length; i++) {
        const w = roundWords[i];
        const repeats = wordRepeats.get(w.text) || defaultRepeats;
        const isAnchorStart = i === 0;
        const isAnchorEnd = i === roundWords.length - 1;

        for (let rep = 0; rep < repeats; rep++) {
          entries.push({
            text: w.text,
            round: r + 1,
            repeatIndex: rep,
            totalRepeats: repeats,
            estimatedSeconds: estPerUtterance + intervalSeconds,
            isAnchorStart: isAnchorStart && rep === 0,
            isAnchorEnd: isAnchorEnd && rep === repeats - 1,
            isNew: w.isNew || false,
          });
        }
      }
    }

    // ---- 第4步: 生成摘要 ----
    const totalEntries = entries.length;
    const estimatedTotalMinutes = Math.ceil(
      (totalEntries * (estPerUtterance + intervalSeconds)) / 60,
    );
    const uniqueWords = new Set(entries.map((e) => e.text)).size;

    // 每词统计
    const wordStats = new Map<string, { totalPlays: number; rounds: Set<number> }>();
    for (const e of entries) {
      if (!wordStats.has(e.text)) {
        wordStats.set(e.text, { totalPlays: 0, rounds: new Set() });
      }
      const ws = wordStats.get(e.text)!;
      ws.totalPlays++;
      ws.rounds.add(e.round);
    }

    const byWord = Array.from(wordStats.entries())
      .sort((a, b) => b[1].totalPlays - a[1].totalPlays)
      .map(([text, stats]) => ({
        text,
        totalPlays: stats.totalPlays,
        rounds: Array.from(stats.rounds).sort().join(','),
      }));

    // 每轮统计
    const byRound: { round: number; words: string[]; entries: number; minutes: number }[] = [];
    for (let r = 0; r < totalRounds; r++) {
      const roundEntries = entries.filter((e) => e.round === r + 1);
      if (roundEntries.length === 0) continue;
      const roundWords = [...new Set(roundEntries.map((e) => e.text))];
      byRound.push({
        round: r + 1,
        words: roundWords,
        entries: roundEntries.length,
        minutes: Math.ceil(
          (roundEntries.length * (estPerUtterance + intervalSeconds)) / 60,
        ),
      });
    }

    return {
      rounds: totalRounds,
      totalEntries,
      uniqueWords,
      estimatedTotalMinutes,
      entries,
      summary: { byWord, byRound },
    };
  }
}
