'use client';

/**
 * 训练计划编辑弹窗
 * 支持创建和编辑时间计划
 */

import { useState, useEffect } from 'react';
import { PLAY_MODES, WEEK_DAYS } from '@/lib/types';

interface Schedule {
  id: number;
  name: string;
  enabled: boolean;
  playMode: string;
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
}

interface Props {
  schedule?: Schedule | null;
  onSave: (data: any) => Promise<void>;
  onClose: () => void;
}

export function ScheduleModal({ schedule, onSave, onClose }: Props) {
  const [form, setForm] = useState({
    name: '',
    enabled: true,
    playMode: 'single_repeat',
    startTime: '09:00',
    endTime: '17:00',
    weekDays: [1, 2, 3, 4, 5],
    repeatCount: 5,
    intervalSeconds: 8,
    workMinutes: 30,
    restMinutes: 30,
    volume: 70,
    autoRest: true,
    categories: [] as string[],
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (schedule) {
      let weekDays: number[] = [1, 2, 3, 4, 5];
      try { weekDays = JSON.parse(schedule.weekDays); } catch {}

      let categories: string[] = [];
      if (schedule.categories) {
        try { categories = JSON.parse(schedule.categories); } catch {}
      }

      setForm({
        name: schedule.name,
        enabled: schedule.enabled,
        playMode: schedule.playMode,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        weekDays,
        repeatCount: schedule.repeatCount,
        intervalSeconds: schedule.intervalSeconds,
        workMinutes: schedule.workMinutes,
        restMinutes: schedule.restMinutes,
        volume: schedule.volume,
        autoRest: schedule.autoRest,
        categories,
        notes: schedule.notes || '',
      });
    }
  }, [schedule]);

  const toggleWeekDay = (day: number) => {
    setForm((prev) => ({
      ...prev,
      weekDays: prev.weekDays.includes(day)
        ? prev.weekDays.filter((d) => d !== day)
        : [...prev.weekDays, day],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('请输入计划名称');
      return;
    }
    if (form.startTime >= form.endTime) {
      setError('开始时间必须早于结束时间');
      return;
    }
    if (form.weekDays.length === 0) {
      setError('请至少选择一天');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        ...form,
        weekDays: form.weekDays,
        categories: form.categories.length > 0 ? form.categories : undefined,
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
        className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            {schedule ? '编辑训练计划' : '添加训练计划'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 名称 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">计划名称 *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="例如：工作日训练"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none"
            />
          </div>

          {/* 播放模式 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">播放模式</label>
            <select
              value={form.playMode}
              onChange={(e) => setForm({ ...form, playMode: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none"
            >
              {PLAY_MODES.map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-1">
              {PLAY_MODES.find((m) => m.value === form.playMode)?.desc}
            </p>
          </div>

          {/* 时间段 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">开始时间</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">结束时间</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none"
              />
            </div>
          </div>

          {/* 星期选择 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">生效日</label>
            <div className="flex flex-wrap gap-2">
              {WEEK_DAYS.map((day) => (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleWeekDay(day.value)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    form.weekDays.includes(day.value)
                      ? 'bg-lovebird-100 text-lovebird-700 border border-lovebird-300'
                      : 'bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {day.label}
                </button>
              ))}
            </div>
          </div>

          {/* 播放参数 */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">重复次数</label>
              <input
                type="number"
                value={form.repeatCount}
                onChange={(e) => setForm({ ...form, repeatCount: Math.max(1, Number(e.target.value)) })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none"
                min={1} max={20}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">间隔（秒）</label>
              <input
                type="number"
                value={form.intervalSeconds}
                onChange={(e) => setForm({ ...form, intervalSeconds: Math.max(3, Number(e.target.value)) })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none"
                min={3} max={30}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">音量 %</label>
              <input
                type="number"
                value={form.volume}
                onChange={(e) => setForm({ ...form, volume: Math.min(100, Math.max(0, Number(e.target.value))) })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none"
                min={0} max={100}
              />
            </div>
          </div>

          {/* 工作休息周期 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">训练时长（分钟）</label>
              <input
                type="number"
                value={form.workMinutes}
                onChange={(e) => setForm({ ...form, workMinutes: Math.max(10, Number(e.target.value)) })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none"
                min={10} max={120}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">休息时长（分钟）</label>
              <input
                type="number"
                value={form.restMinutes}
                onChange={(e) => setForm({ ...form, restMinutes: Math.max(5, Number(e.target.value)) })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none"
                min={5} max={120}
              />
            </div>
          </div>

          {/* 备注 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">备注（可选）</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="备注信息"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-lovebird-300 outline-none resize-none"
              rows={2}
            />
          </div>

          {error && (
            <div className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</div>
          )}

          <div className="flex space-x-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50">
              取消
            </button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2 bg-lovebird-500 text-white rounded-lg hover:bg-lovebird-600 disabled:opacity-50 font-medium">
              {saving ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
