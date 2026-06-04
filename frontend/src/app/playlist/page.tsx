'use client';

/**
 * 科学播放列表生成器
 *
 * 基于鹦鹉学习科学原则生成优化的训练播放列表:
 * - 短词优先（牡丹鹦鹉更适合1-2字短词）
 * - 间隔重复（新词高频，旧词降频）
 * - 渐进式引入（每轮最多引入3个新词）
 * - 首尾锚定（重要词放在每轮开头和结尾）
 */

import { useState } from 'react';
import { playerApi, wordsApi, schedulesApi } from '@/lib/api';
import { WORD_CATEGORIES, WEEK_DAYS } from '@/lib/types';
import clsx from 'clsx';

interface PlaylistWordInput {
  text: string;
  category?: string;
  isNew?: boolean;
  userPriority?: number;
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

interface GeneratedPlaylist {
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

export default function PlaylistPage() {
  const [inputText, setInputText] = useState('');
  const [parsedWords, setParsedWords] = useState<PlaylistWordInput[]>([]);
  const [newWordMarkers, setNewWordMarkers] = useState<Set<string>>(new Set());
  const [playlist, setPlaylist] = useState<GeneratedPlaylist | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeRound, setActiveRound] = useState(1);

  // 播放参数
  const [totalRounds, setTotalRounds] = useState(4);
  const [defaultRepeats, setDefaultRepeats] = useState(6);
  const [newWordRepeats, setNewWordRepeats] = useState(8);
  const [roundMinutes, setRoundMinutes] = useState(30);
  const [intervalSeconds, setIntervalSeconds] = useState(7);
  const [maxNewPerRound, setMaxNewPerRound] = useState(3);

  // 训练计划表单
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [scheduleName, setScheduleName] = useState('');
  const [scheduleStartTime, setScheduleStartTime] = useState('09:00');
  const [scheduleEndTime, setScheduleEndTime] = useState('17:00');
  const [scheduleWeekDays, setScheduleWeekDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [savingSchedule, setSavingSchedule] = useState(false);

  const handleParseWords = () => {
    if (!inputText.trim()) {
      setError('请输入训练词');
      return;
    }
    setError('');

    // 支持换行、逗号、空格、顿号分隔
    const rawWords = inputText
      .split(/[\n,，、\s]+/)
      .map((w) => w.trim())
      .filter((w) => w.length > 0);

    const words: PlaylistWordInput[] = rawWords.map((text) => ({
      text,
      category: 'other',
      isNew: false,
      userPriority: text.length <= 2 ? 5 : 3,
    }));

    setParsedWords(words);
    setNewWordMarkers(new Set());
  };

  const toggleNewWord = (word: string) => {
    setNewWordMarkers((prev) => {
      const next = new Set(prev);
      if (next.has(word)) {
        next.delete(word);
      } else {
        next.add(word);
      }
      return next;
    });
  };

  const handleGenerate = async () => {
    if (parsedWords.length === 0) {
      setError('请先解析训练词');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const wordsWithMeta = parsedWords.map((w) => ({
        ...w,
        isNew: newWordMarkers.has(w.text),
      }));

      const result = await playerApi.generatePlaylist({
        words: wordsWithMeta,
        totalRounds,
        defaultRepeats,
        newWordRepeats,
        roundMinutes,
        intervalSeconds,
        maxNewPerRound,
      });

      setPlaylist(result);
      setActiveRound(1);
    } catch (err: any) {
      setError(err.message || '生成失败，请检查后端服务');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!parsedWords.length) return;

    let imported = 0;
    let skipped = 0;

    for (const w of parsedWords) {
      try {
        await wordsApi.create({
          text: w.text,
          category: w.category || 'other',
          priority: w.userPriority || 0,
          repeatCount: newWordMarkers.has(w.text) ? 8 : 6,
        });
        imported++;
      } catch {
        skipped++; // 可能已存在
      }
    }

    alert(`导入完成: ${imported} 个新词, ${skipped} 个跳过`);
  };

  const handleCreateSchedule = async () => {
    if (!playlist || !scheduleName.trim()) {
      setError('请输入训练计划名称');
      return;
    }

    setSavingSchedule(true);
    setError('');

    try {
      // 1. 先导入所有词到词库
      for (const w of parsedWords) {
        try {
          await wordsApi.create({
            text: w.text,
            category: w.category || 'other',
            priority: w.userPriority || 0,
            repeatCount: newWordMarkers.has(w.text) ? newWordRepeats : defaultRepeats,
          });
        } catch { /* 已存在则跳过 */ }
      }

      // 2. 创建训练计划（含完整播放列表JSON）
      await schedulesApi.createFromPlaylist({
        name: scheduleName,
        startTime: scheduleStartTime,
        endTime: scheduleEndTime,
        weekDays: scheduleWeekDays,
        playlistData: JSON.stringify(playlist),
        playlistTotalRounds: playlist.rounds,
        workMinutes: roundMinutes,
        restMinutes: 30,
        intervalSeconds: intervalSeconds,
      });

      setShowScheduleForm(false);
      alert(`✅ 训练计划「${scheduleName}」已创建！\n\n播放模式：科学播放列表\n总轮数：${playlist.rounds}\n总时长：约 ${playlist.estimatedTotalMinutes} 分钟\n时间段：${scheduleStartTime}-${scheduleEndTime}\n\n播放器启动后将按此计划精确执行。`);
    } catch (err: any) {
      setError(err.message || '创建训练计划失败');
    } finally {
      setSavingSchedule(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">科学播放列表</h1>
        <p className="text-sm text-gray-500 mt-1">
          基于鹦鹉学习科学原则，生成优化训练计划
        </p>
      </div>

      {/* 输入区域 + 参数配置 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 左侧：输入训练词 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="text-sm font-medium text-gray-500 mb-3">📝 输入目标训练词</h3>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={"每行一个词，或用逗号/顿号/空格分隔\n\n例如:\n你好, 宝宝, 乖乖, 吃饭, 喝水, 亲亲, 晚安, 早上好"}
            className="w-full h-40 px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-lovebird-300 outline-none resize-none"
          />
          <button
            onClick={handleParseWords}
            className="mt-3 px-4 py-2 bg-lovebird-500 text-white rounded-xl hover:bg-lovebird-600 font-medium text-sm"
          >
            解析词列表
          </button>

          {parsedWords.length > 0 && (
            <div className="mt-4">
              <div className="text-xs text-gray-400 mb-2">
                已解析 {parsedWords.length} 个词 · 点击标记为新词（更多重复）
              </div>
              <div className="flex flex-wrap gap-2">
                {parsedWords.map((w, i) => {
                  const isNew = newWordMarkers.has(w.text);
                  return (
                    <button
                      key={i}
                      onClick={() => toggleNewWord(w.text)}
                      className={clsx(
                        'px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                        isNew
                          ? 'bg-amber-100 text-amber-700 ring-2 ring-amber-300'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                      )}
                    >
                      {w.text}
                      {isNew && ' 🆕'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 右侧：播放参数 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="text-sm font-medium text-gray-500 mb-3">⚙️ 训练参数</h3>
          <div className="space-y-3">
            <ParamRow label="总轮数" value={totalRounds} min={1} max={12} onChange={setTotalRounds} hint="完整循环次数" />
            <ParamRow label="每词重复(旧词)" value={defaultRepeats} min={1} max={20} onChange={setDefaultRepeats} hint="已学词每轮重复" />
            <ParamRow label="每词重复(新词)" value={newWordRepeats} min={1} max={20} onChange={setNewWordRepeats} hint="新词更多重复强化" />
            <ParamRow label="每轮时长(分钟)" value={roundMinutes} min={5} max={60} onChange={setRoundMinutes} hint="训练30分钟后自动休息" />
            <ParamRow label="句间隔(秒)" value={intervalSeconds} min={3} max={30} onChange={setIntervalSeconds} hint="给鹦鹉反应时间" />
            <ParamRow label="每轮新词上限" value={maxNewPerRound} min={1} max={10} onChange={setMaxNewPerRound} hint="渐进式引入新词" />
          </div>
        </div>
      </div>

      {/* 生成按钮 */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={handleGenerate}
          disabled={loading || parsedWords.length === 0}
          className="px-6 py-3 bg-lovebird-500 text-white rounded-xl hover:bg-lovebird-600 font-medium disabled:opacity-50"
        >
          {loading ? '生成中...' : '🔮 生成科学播放列表'}
        </button>
        {parsedWords.length > 0 && (
          <button
            onClick={handleImport}
            className="px-6 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 font-medium"
          >
            📥 一键导入训练词库
          </button>
        )}
        {playlist && (
          <button
            onClick={() => {
              setScheduleName(`科学训练 · ${new Date().toLocaleDateString('zh-CN')}`);
              setShowScheduleForm(true);
            }}
            className="px-6 py-3 bg-purple-500 text-white rounded-xl hover:bg-purple-600 font-medium"
          >
            💾 保存为训练计划
          </button>
        )}
      </div>

      {/* 训练计划创建表单 */}
      {showScheduleForm && playlist && (
        <div className="bg-white rounded-2xl shadow-sm border border-purple-200 p-5">
          <h3 className="text-sm font-medium text-purple-600 mb-4">📋 创建训练计划</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-xs text-gray-500 block mb-1">计划名称</label>
              <input
                type="text"
                value={scheduleName}
                onChange={(e) => setScheduleName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-300 outline-none"
              />
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-xs text-gray-500 block mb-1">开始时间</label>
                <input
                  type="time"
                  value={scheduleStartTime}
                  onChange={(e) => setScheduleStartTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-300 outline-none"
                />
              </div>
              <div className="flex-1">
                <label className="text-xs text-gray-500 block mb-1">结束时间</label>
                <input
                  type="time"
                  value={scheduleEndTime}
                  onChange={(e) => setScheduleEndTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-300 outline-none"
                />
              </div>
            </div>
          </div>
          <div className="mb-4">
            <label className="text-xs text-gray-500 block mb-1">生效日</label>
            <div className="flex gap-2 flex-wrap">
              {WEEK_DAYS.map((d) => (
                <button
                  key={d.value}
                  onClick={() => {
                    setScheduleWeekDays((prev) =>
                      prev.includes(d.value)
                        ? prev.filter((v) => v !== d.value)
                        : [...prev, d.value].sort(),
                    );
                  }}
                  className={clsx(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                    scheduleWeekDays.includes(d.value)
                      ? 'bg-purple-100 text-purple-700 ring-1 ring-purple-300'
                      : 'bg-gray-100 text-gray-500',
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs text-gray-400 mb-3">
            将创建为「科学播放列表」模式 · {playlist.rounds}轮 · 约{playlist.estimatedTotalMinutes}分钟 · {playlist.uniqueWords}个词
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleCreateSchedule}
              disabled={savingSchedule}
              className="px-6 py-2 bg-purple-500 text-white rounded-xl hover:bg-purple-600 font-medium text-sm disabled:opacity-50"
            >
              {savingSchedule ? '创建中...' : '✅ 确认创建'}
            </button>
            <button
              onClick={() => setShowScheduleForm(false)}
              className="px-4 py-2 text-gray-500 hover:text-gray-700 text-sm"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm">{error}</div>
      )}

      {/* 生成的播放列表 */}
      {playlist && (
        <div className="space-y-6">
          {/* 概览 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="总轮数" value={playlist.rounds} unit="轮" />
            <StatCard label="总条目" value={playlist.totalEntries} unit="条" />
            <StatCard label="不同词汇" value={playlist.uniqueWords} unit="个" />
            <StatCard label="预估总时长" value={playlist.estimatedTotalMinutes} unit="分钟" />
          </div>

          {/* 词频摘要 */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="text-sm font-medium text-gray-500 mb-3">📊 每词训练计划</h3>
            <div className="space-y-2">
              {playlist.summary.byWord.map((item) => (
                <div key={item.text} className="flex items-center gap-3">
                  <span className="text-sm font-bold text-gray-700 w-20">{item.text}</span>
                  <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-400 to-lovebird-500 rounded-full flex items-center justify-end pr-2"
                      style={{ width: `${Math.max((item.totalPlays / playlist.summary.byWord[0].totalPlays) * 100, 8)}%` }}
                    >
                      <span className="text-xs text-white font-medium">{item.totalPlays}次</span>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400 w-16">第{item.rounds}轮</span>
                </div>
              ))}
            </div>
          </div>

          {/* 分轮查看 */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="text-sm font-medium text-gray-500 mb-3">📋 分轮查看</h3>
            <div className="flex gap-2 mb-4">
              {playlist.summary.byRound.map((r) => (
                <button
                  key={r.round}
                  onClick={() => setActiveRound(r.round)}
                  className={clsx(
                    'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                    activeRound === r.round
                      ? 'bg-lovebird-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                  )}
                >
                  第{r.round}轮 ({r.minutes}分钟)
                </button>
              ))}
            </div>

            {playlist.summary.byRound
              .filter((r) => r.round === activeRound)
              .map((r) => (
                <div key={r.round} className="space-y-2">
                  <div className="text-sm text-gray-500">
                    本组词汇: {r.words.join(' → ')}
                  </div>
                  <div className="grid grid-cols-5 md:grid-cols-10 gap-1">
                    {playlist.entries
                      .filter((e) => e.round === activeRound)
                      .map((entry, idx) => (
                        <div
                          key={idx}
                          title={`${entry.text} (#${entry.repeatIndex + 1}/${entry.totalRepeats})${entry.isAnchorStart ? ' [开头]' : ''}${entry.isAnchorEnd ? ' [结尾]' : ''}`}
                          className={clsx(
                            'px-2 py-1.5 rounded text-xs text-center font-medium transition-colors',
                            entry.isAnchorStart
                              ? 'bg-yellow-100 text-yellow-700 ring-1 ring-yellow-300'
                              : entry.isAnchorEnd
                                ? 'bg-pink-100 text-pink-700 ring-1 ring-pink-300'
                                : entry.isNew
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-lovebird-50 text-lovebird-700',
                          )}
                        >
                          {entry.text}
                          <span className="block text-[10px] opacity-60">
                            {entry.repeatIndex + 1}/{entry.totalRepeats}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
          </div>

          {/* 图例 */}
          <div className="flex gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 bg-yellow-100 border border-yellow-300 rounded" /> 首锚
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 bg-pink-100 border border-pink-300 rounded" /> 尾锚
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 bg-amber-50 rounded" /> 新词
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 bg-lovebird-50 rounded" /> 复习
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/** 参数行组件 */
function ParamRow({
  label,
  value,
  min,
  max,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  hint: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex-1">
        <span className="text-sm text-gray-700">{label}</span>
        <span className="text-xs text-gray-400 ml-1">- {hint}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 text-sm"
        >
          -
        </button>
        <span className="w-8 text-center font-bold text-gray-800">{value}</span>
        <button
          onClick={() => onChange(Math.min(max, value + 1))}
          className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 text-sm"
        >
          +
        </button>
      </div>
    </div>
  );
}

/** 统计卡片 */
function StatCard({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 text-center">
      <div className="text-2xl font-bold text-gray-800">
        {value}
        <span className="text-sm text-gray-400 ml-1">{unit}</span>
      </div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}
