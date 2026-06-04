'use client';

/**
 * 训练计划管理页面
 * 创建和管理训练时间计划
 */

import { useEffect, useState, useCallback } from 'react';
import { schedulesApi } from '@/lib/api';
import { ScheduleModal } from '@/components/ScheduleModal';
import { PLAY_MODES, WEEK_DAYS } from '@/lib/types';
import clsx from 'clsx';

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
  notes?: string;
}

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editSchedule, setEditSchedule] = useState<Schedule | null>(null);

  const fetchSchedules = useCallback(async () => {
    try {
      const data = await schedulesApi.list();
      setSchedules(data);
    } catch (err) {
      console.error('获取训练计划失败:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const handleSave = async (data: any) => {
    if (editSchedule) {
      await schedulesApi.update(editSchedule.id, data);
    } else {
      await schedulesApi.create(data);
    }
    setShowModal(false);
    setEditSchedule(null);
    fetchSchedules();
  };

  const handleToggle = async (id: number) => {
    await schedulesApi.toggle(id);
    fetchSchedules();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除这个训练计划吗？')) return;
    await schedulesApi.delete(id);
    fetchSchedules();
  };

  const getPlayModeLabel = (mode: string) => {
    return PLAY_MODES.find((m) => m.value === mode)?.label || mode;
  };

  const getWeekDayLabels = (daysStr: string) => {
    try {
      const days: number[] = JSON.parse(daysStr);
      return days
        .map((d) => WEEK_DAYS.find((wd) => wd.value === d)?.label || '')
        .join('、');
    } catch {
      return daysStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">时间计划</h1>
          <p className="text-sm text-gray-500 mt-1">设置自动训练的时间规则和播放策略</p>
        </div>
        <button
          onClick={() => {
            setEditSchedule(null);
            setShowModal(true);
          }}
          className="px-4 py-2 bg-lovebird-500 text-white rounded-xl hover:bg-lovebird-600 font-medium shadow-sm"
        >
          ＋ 添加计划
        </button>
      </div>

      {/* 计划列表 */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-gray-400">
            加载中...
          </div>
        ) : schedules.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-gray-400">
            <div className="text-3xl mb-2">⏰</div>
            <p>暂无训练计划，点击上方按钮添加</p>
            <p className="text-xs mt-1">添加后系统会在指定时间自动开始训练</p>
          </div>
        ) : (
          schedules.map((schedule) => (
            <div
              key={schedule.id}
              className={clsx(
                'bg-white rounded-2xl shadow-sm border border-gray-100 p-5 card-hover',
                !schedule.enabled && 'opacity-60',
              )}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-3 flex-1">
                  {/* 标题和状态 */}
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => handleToggle(schedule.id)}
                      className={clsx(
                        'w-8 h-8 rounded-full flex items-center justify-center text-sm',
                        schedule.enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400',
                      )}
                    >
                      {schedule.enabled ? '✓' : '✕'}
                    </button>
                    <h3 className="font-semibold text-gray-800">{schedule.name}</h3>
                    <span className="text-xs px-2 py-0.5 bg-lovebird-50 text-lovebird-600 rounded-full">
                      {getPlayModeLabel(schedule.playMode)}
                    </span>
                  </div>

                  {/* 时间信息 */}
                  <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                    <span>
                      🕐 {schedule.startTime} ~ {schedule.endTime}
                    </span>
                    <span>📅 {getWeekDayLabels(schedule.weekDays)}</span>
                    <span>🔊 {schedule.volume}%</span>
                  </div>

                  {/* 详细参数 */}
                  <div className="flex flex-wrap gap-3 text-xs text-gray-400">
                    <span>重复 {schedule.repeatCount} 次</span>
                    <span>间隔 {schedule.intervalSeconds} 秒</span>
                    <span>训练 {schedule.workMinutes} 分钟</span>
                    <span>休息 {schedule.restMinutes} 分钟</span>
                    {schedule.autoRest ? <span className="text-green-500">✓ 自动休息</span> : null}
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => {
                      setEditSchedule(schedule);
                      setShowModal(true);
                    }}
                    className="px-3 py-1 text-xs text-gray-500 hover:text-lovebird-600 hover:bg-lovebird-50 rounded-lg transition-colors"
                  >
                    编辑
                  </button>
                  <button
                    onClick={() => handleDelete(schedule.id)}
                    className="px-3 py-1 text-xs text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 编辑弹窗 */}
      {showModal && (
        <ScheduleModal
          schedule={editSchedule}
          onSave={handleSave}
          onClose={() => {
            setShowModal(false);
            setEditSchedule(null);
          }}
        />
      )}
    </div>
  );
}
