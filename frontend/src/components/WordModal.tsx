'use client';

/**
 * 训练词编辑弹窗
 * 支持创建和编辑训练词
 */

import { useState, useEffect } from 'react';
import { WORD_CATEGORIES } from '@/lib/types';

interface Word {
  id: number;
  text: string;
  pinyin?: string;
  category: string;
  repeatCount: number;
  priority: number;
  enabled: boolean;
  notes?: string;
  customVoice?: string;
}

interface Props {
  word?: Word | null;
  onSave: (data: any) => Promise<void>;
  onClose: () => void;
}

export function WordModal({ word, onSave, onClose }: Props) {
  const [form, setForm] = useState({
    text: '',
    pinyin: '',
    category: 'greeting',
    repeatCount: 5,
    priority: 0,
    enabled: true,
    notes: '',
    customVoice: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (word) {
      setForm({
        text: word.text,
        pinyin: word.pinyin || '',
        category: word.category,
        repeatCount: word.repeatCount,
        priority: word.priority,
        enabled: word.enabled,
        notes: word.notes || '',
        customVoice: word.customVoice || '',
      });
    }
  }, [word]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.text.trim()) {
      setError('请输入训练词');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        text: form.text.trim(),
        pinyin: form.pinyin.trim() || undefined,
        category: form.category,
        repeatCount: form.repeatCount,
        priority: form.priority,
        enabled: form.enabled,
        notes: form.notes.trim() || undefined,
        customVoice: form.customVoice.trim() || undefined,
      });
    } catch (err: any) {
      setError(err.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            {word ? '编辑训练词' : '添加训练词'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 训练词 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">训练词 *</label>
            <input
              type="text"
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value.slice(0, 10) })}
              placeholder="1~3字短词，如：你好"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 focus:border-lovebird-500 outline-none"
              maxLength={10}
            />
            <p className="text-xs text-gray-400 mt-1">牡丹鹦鹉适合1~3字短词</p>
          </div>

          {/* 拼音 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">拼音（可选）</label>
            <input
              type="text"
              value={form.pinyin}
              onChange={(e) => setForm({ ...form, pinyin: e.target.value })}
              placeholder="nǐ hǎo"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 focus:border-lovebird-500 outline-none"
            />
          </div>

          {/* 分类 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">分类</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 focus:border-lovebird-500 outline-none"
            >
              {WORD_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.emoji} {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* 重复次数和优先级 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">重复次数</label>
              <input
                type="number"
                value={form.repeatCount}
                onChange={(e) => setForm({ ...form, repeatCount: Math.max(1, Number(e.target.value)) })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 focus:border-lovebird-500 outline-none"
                min={1}
                max={20}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">优先级</label>
              <input
                type="number"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 focus:border-lovebird-500 outline-none"
              />
            </div>
          </div>

          {/* 备注 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">备注（可选）</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="例如：这个音容易发"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 focus:border-lovebird-500 outline-none resize-none"
              rows={2}
            />
          </div>

          {/* 启用开关 */}
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">启用</label>
            <button
              type="button"
              onClick={() => setForm({ ...form, enabled: !form.enabled })}
              className={`relative w-10 h-6 rounded-full transition-colors ${
                form.enabled ? 'bg-lovebird-500' : 'bg-gray-300'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                  form.enabled ? 'translate-x-4' : ''
                }`}
              />
            </button>
          </div>

          {error && (
            <div className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</div>
          )}

          <div className="flex space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2 bg-lovebird-500 text-white rounded-lg hover:bg-lovebird-600 disabled:opacity-50 font-medium"
            >
              {saving ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
