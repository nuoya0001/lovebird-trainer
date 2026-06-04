'use client';

/**
 * 播放器状态面板
 * 实时显示当前播放状态、播放内容、音量控制等
 */

import { useState, useEffect, useCallback } from 'react';
import { useSocket } from '@/lib/useSocket';
import { playerApi, statsApi } from '@/lib/api';
import type { PlayerStatus as PlayerStatusType, TodayStats } from '@/lib/types';
import clsx from 'clsx';

export function PlayerStatusPanel() {
  const { connected, playerStatus: wsStatus } = useSocket();
  const [status, setStatus] = useState<PlayerStatusType | null>(null);
  const [todayStats, setTodayStats] = useState<TodayStats | null>(null);
  const [volume, setVolume] = useState(70);
  const [loading, setLoading] = useState(true);

  // 使用 WebSocket 推送或轮询获取状态
  useEffect(() => {
    if (wsStatus) {
      setStatus(wsStatus);
      setVolume(wsStatus.volume);
    }
  }, [wsStatus]);

  // 初始加载
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statusData, statsData] = await Promise.all([
          playerApi.status(),
          statsApi.today(),
        ]);
        setStatus(statusData);
        setVolume(statusData.volume);
        setTodayStats(statsData);
      } catch (err) {
        console.error('获取状态失败:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    // 轮询兜底
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  // 切换启停
  const handleToggle = useCallback(async () => {
    try {
      await playerApi.toggle();
    } catch (err) {
      console.error('切换失败:', err);
    }
  }, []);

  // 设置音量
  const handleVolumeChange = useCallback(async (newVolume: number) => {
    setVolume(newVolume);
    try {
      await playerApi.setVolume(newVolume);
    } catch (err) {
      console.error('音量设置失败:', err);
    }
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 animate-pulse">
        <div className="h-8 bg-gray-100 rounded w-1/3 mb-4" />
        <div className="h-16 bg-gray-100 rounded mb-4" />
        <div className="h-4 bg-gray-100 rounded w-2/3" />
      </div>
    );
  }

  const isActive = status?.state === 'playing';
  const isPaused = status?.state === 'paused';
  const isResting = status?.state === 'resting';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 card-hover">
      {/* 标题行 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={clsx(
            'w-3 h-3 rounded-full',
            isActive ? 'bg-green-500 status-live' : isPaused ? 'bg-yellow-400' : isResting ? 'bg-blue-400' : 'bg-gray-300',
          )} />
          <span className="text-lg font-semibold text-gray-800">
            播放器
          </span>
          <span className={clsx(
            'text-sm px-2 py-0.5 rounded-full',
            isActive ? 'bg-green-50 text-green-700' : isPaused ? 'bg-yellow-50 text-yellow-700' : isResting ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-500',
          )}>
            {isActive ? '播放中' : isPaused ? '已暂停' : isResting ? '休息中' : '已停止'}
          </span>
        </div>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <span className={clsx(
            'w-2 h-2 rounded-full',
            connected ? 'bg-green-400' : 'bg-red-400',
          )} />
          {connected ? '实时' : '离线'}
        </div>
      </div>

      {/* 当前播放内容 */}
      <div className="bg-lovebird-50 rounded-xl p-4 mb-4 text-center">
        {status?.currentWord ? (
          <>
            <div className="text-4xl font-bold text-lovebird-600 mb-1">
              {status.currentWord.word.text}
            </div>
            <div className="text-sm text-lovebird-500">
              重复 {status.currentWord.repeatIndex + 1}/{status.currentWord.totalRepeats}
              {' · '}
              第 {status.currentRound} 轮 {Math.round(status.roundProgress * 100)}%
            </div>
          </>
        ) : (
          <div className="text-gray-400 py-4">
            {isActive ? '准备中...' : '点击下方按钮开始训练'}
          </div>
        )}
      </div>

      {/* 控制按钮 */}
      <div className="flex items-center justify-center space-x-4 mb-4">
        <button
          onClick={handleToggle}
          className={clsx(
            'px-8 py-3 rounded-xl text-white font-medium text-lg transition-all shadow-sm hover:shadow-md active:scale-95',
            isActive || isPaused || isResting
              ? 'bg-red-500 hover:bg-red-600'
              : 'bg-lovebird-500 hover:bg-lovebird-600',
          )}
        >
          {isActive ? '⏹ 停止' : isPaused || isResting ? '⏹ 停止' : '▶ 开始'}
        </button>
        {isActive && (
          <button
            onClick={async () => {
              try {
                if (isPaused) {
                  await playerApi.resume();
                } else {
                  await playerApi.pause();
                }
              } catch (err) {
                console.error('操作失败:', err);
              }
            }}
            className="px-6 py-3 rounded-xl bg-yellow-100 text-yellow-700 font-medium hover:bg-yellow-200 transition-all"
          >
            {isPaused ? '▶ 恢复' : '⏸ 暂停'}
          </button>
        )}
      </div>

      {/* 音量控制 */}
      <div className="flex items-center space-x-3 mb-4">
        <span className="text-sm text-gray-500 w-8">🔊</span>
        <input
          type="range"
          min="0"
          max="100"
          value={volume}
          onChange={(e) => handleVolumeChange(Number(e.target.value))}
          className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-lovebird-500"
        />
        <span className="text-sm text-gray-500 w-8 text-right">{volume}%</span>
      </div>

      {/* 今日统计 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="text-2xl font-bold text-gray-800">{todayStats?.totalPlays || 0}</div>
          <div className="text-xs text-gray-500">今日播放</div>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="text-2xl font-bold text-gray-800">{todayStats?.uniqueWords || 0}</div>
          <div className="text-xs text-gray-500">不同词汇</div>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="text-2xl font-bold text-gray-800">{todayStats?.totalErrors || 0}</div>
          <div className="text-xs text-gray-500">错误数</div>
        </div>
      </div>

      {/* 工作/休息状态 */}
      {status?.isResting && (
        <div className="mt-3 text-sm text-center text-blue-600 bg-blue-50 rounded-lg py-2">
          😴 休息中 · 剩余 {Math.ceil(status.restTimeRemaining / 60)} 分钟
        </div>
      )}
      {status?.activeSchedule && isActive && !isResting && (
        <div className="mt-3 text-xs text-center text-gray-400">
          当前计划: {status.activeSchedule.name}
        </div>
      )}
    </div>
  );
}
