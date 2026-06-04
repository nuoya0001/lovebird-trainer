/**
 * 牡丹鹦鹉训练系统 - 前端类型定义
 */

// ========================================================================
//  训练词
// ========================================================================
export interface Word {
  id: number;
  text: string;
  pinyin?: string;
  category: string;
  repeatCount: number;
  priority: number;
  enabled: boolean;
  customVoice?: string;
  notes?: string;
  totalPlays: number;
  lastPlayedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWordDto {
  text: string;
  pinyin?: string;
  category?: string;
  repeatCount?: number;
  priority?: number;
  enabled?: boolean;
  customVoice?: string;
  notes?: string;
}

export interface WordCategory {
  value: string;
  label: string;
  emoji: string;
}

export const WORD_CATEGORIES: WordCategory[] = [
  { value: 'greeting', label: '问候语', emoji: '👋' },
  { value: 'name', label: '名字', emoji: '🏷️' },
  { value: 'action', label: '动作', emoji: '🏃' },
  { value: 'food', label: '食物', emoji: '🍎' },
  { value: 'other', label: '其他', emoji: '📦' },
];

// ========================================================================
//  训练计划
// ========================================================================
export interface Schedule {
  id: number;
  name: string;
  enabled: boolean;
  playMode: PlayMode;
  startTime: string;
  endTime: string;
  weekDays: string;
  repeatCount: number;
  intervalSeconds: number;
  workMinutes: number;
  restMinutes: number;
  volume: number;
  autoRest: boolean;
  categories?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type PlayMode = 'single_repeat' | 'random' | 'grouped' | 'frequency_boost' | 'playlist';

export const PLAY_MODES: { value: PlayMode; label: string; desc: string }[] = [
  { value: 'single_repeat', label: '单句循环', desc: '当前词反复播放指定次数后再播放下一个' },
  { value: 'random', label: '随机模式', desc: '从所有启用词中随机选择播放' },
  { value: 'grouped', label: '分组模式', desc: '按类别分组，每组内顺序播放' },
  { value: 'frequency_boost', label: '高频强化', desc: '优先播放播放次数少的词' },
  { value: 'playlist', label: '科学播放列表', desc: '按生成的播放列表精确执行（短词优先+间隔重复+首尾锚定）' },
];

export const WEEK_DAYS = [
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
  { value: 0, label: '周日' },
];

// ========================================================================
//  播放器
// ========================================================================
export type PlayerState = 'stopped' | 'playing' | 'paused' | 'resting';

export interface PlaybackItem {
  word: Word;
  repeatIndex: number;
  totalRepeats: number;
}

export interface PlayerStatus {
  state: PlayerState;
  currentWord: PlaybackItem | null;
  queueLength: number;
  playedToday: number;
  currentRound: number;
  roundProgress: number;
  volume: number;
  workTimeRemaining: number;
  isResting: boolean;
  restTimeRemaining: number;
  activeSchedule: Schedule | null;
}

// ========================================================================
//  日志
// ========================================================================
export interface LogEntry {
  id: number;
  type: 'play' | 'error' | 'system' | 'schedule';
  wordId?: number;
  wordText?: string;
  message: string;
  metadata?: string;
  duration?: number;
  createdAt: string;
}

export interface LogPage {
  items: LogEntry[];
  total: number;
  page: number;
  totalPages: number;
}

// ========================================================================
//  统计
// ========================================================================
export interface TodayStats {
  totalPlays: number;
  totalErrors: number;
  uniqueWords: number;
  playDuration: number;
}

export interface HistoryStat {
  date: string;
  plays: number;
}

// ========================================================================
//  API 响应
// ========================================================================
export interface ApiResponse<T = any> {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
  errors?: any;
  timestamp: string;
}
