'use client';

/**
 * 训练词管理页面
 * 添加、编辑、删除训练词
 * 支持筛选和搜索
 */

import { useEffect, useState, useCallback } from 'react';
import { wordsApi, statsApi } from '@/lib/api';
import { WordModal } from '@/components/WordModal';
import { WORD_CATEGORIES } from '@/lib/types';
import clsx from 'clsx';

interface Word {
  id: number;
  text: string;
  pinyin?: string;
  category: string;
  repeatCount: number;
  priority: number;
  enabled: boolean;
  totalPlays: number;
  lastPlayedAt?: string;
}

export default function WordsPage() {
  const [words, setWords] = useState<Word[]>([]);
  const [todayPlaysMap, setTodayPlaysMap] = useState<Map<number, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editWord, setEditWord] = useState<Word | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchText, setSearchText] = useState('');

  const fetchWords = useCallback(async () => {
    try {
      const [data, wordFreqData] = await Promise.all([
        wordsApi.list({
          category: categoryFilter || undefined,
          search: searchText || undefined,
        }),
        statsApi.todayWords(),
      ]);
      setWords(data);
      const freqMap = new Map<number, number>();
      for (const item of wordFreqData.perWordCount || []) {
        freqMap.set(item.wordId, item.count);
      }
      setTodayPlaysMap(freqMap);
    } catch (err) {
      console.error('获取训练词失败:', err);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, searchText]);

  useEffect(() => {
    fetchWords();
  }, [fetchWords]);

  const handleSave = async (data: any) => {
    if (editWord) {
      await wordsApi.update(editWord.id, data);
    } else {
      await wordsApi.create(data);
    }
    setShowModal(false);
    setEditWord(null);
    fetchWords();
  };

  const handleToggle = async (id: number) => {
    await wordsApi.toggle(id);
    fetchWords();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除这个训练词吗？')) return;
    await wordsApi.delete(id);
    fetchWords();
  };

  const getCategoryInfo = (cat: string) => {
    return WORD_CATEGORIES.find((c) => c.value === cat) || WORD_CATEGORIES[4];
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">训练词管理</h1>
          <p className="text-sm text-gray-500 mt-1">添加和管理牡丹鹦鹉的训练词汇</p>
        </div>
        <button
          onClick={() => {
            setEditWord(null);
            setShowModal(true);
          }}
          className="px-4 py-2 bg-lovebird-500 text-white rounded-xl hover:bg-lovebird-600 font-medium shadow-sm"
        >
          ＋ 添加训练词
        </button>
      </div>

      {/* 筛选栏 */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="搜索训练词..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-lovebird-300 outline-none flex-1 min-w-[200px]"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-lovebird-300 outline-none"
        >
          <option value="">全部分类</option>
          {WORD_CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.emoji} {cat.label}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            setCategoryFilter('');
            setSearchText('');
          }}
          className="px-3 py-2 text-gray-500 hover:text-gray-700 text-sm"
        >
          清除
        </button>
      </div>

      {/* 训练词列表 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">加载中...</div>
        ) : words.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <div className="text-3xl mb-2">📝</div>
            <p>暂无训练词，点击上方按钮添加</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {words.map((word) => (
              <div
                key={word.id}
                className={clsx(
                  'flex items-center justify-between p-4 hover:bg-gray-50 transition-colors',
                  !word.enabled && 'opacity-50',
                )}
              >
                <div className="flex items-center space-x-4">
                  {/* 状态指示 */}
                  <button
                    onClick={() => handleToggle(word.id)}
                    className={clsx(
                      'w-8 h-8 rounded-full flex items-center justify-center text-sm',
                      word.enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400',
                    )}
                    title={word.enabled ? '点击禁用' : '点击启用'}
                  >
                    {word.enabled ? '✓' : '✕'}
                  </button>

                  {/* 词汇信息 */}
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-lg font-bold text-gray-800">{word.text}</span>
                      {word.pinyin && (
                        <span className="text-xs text-gray-400">{word.pinyin}</span>
                      )}
                      <span className="text-xs px-1.5 py-0.5 bg-gray-100 rounded text-gray-500">
                        {getCategoryInfo(word.category).emoji}
                      </span>
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      重复 {word.repeatCount}次 · 优先级 {word.priority}
                      {' · '}累计 {word.totalPlays}次
                      {' · '}今日 {todayPlaysMap.get(word.id) || 0}次
                      {word.lastPlayedAt && ` · 最后 ${new Date(word.lastPlayedAt).toLocaleDateString()}`}
                    </div>
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setEditWord(word);
                      setShowModal(true);
                    }}
                    className="px-3 py-1 text-xs text-gray-500 hover:text-lovebird-600 hover:bg-lovebird-50 rounded-lg transition-colors"
                  >
                    编辑
                  </button>
                  <button
                    onClick={() => handleDelete(word.id)}
                    className="px-3 py-1 text-xs text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 编辑弹窗 */}
      {showModal && (
        <WordModal
          word={editWord}
          onSave={handleSave}
          onClose={() => {
            setShowModal(false);
            setEditWord(null);
          }}
        />
      )}
    </div>
  );
}
