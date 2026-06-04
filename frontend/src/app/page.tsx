'use client';

/**
 * 控制台首页
 * 显示播放器状态、今日统计、快速操作
 */

import { useEffect, useState } from 'react';
import { PlayerStatusPanel } from '@/components/PlayerStatus';
import { statsApi, wordsApi, schedulesApi } from '@/lib/api';
import type { HistoryStat, Word, Schedule } from '@/lib/types';

interface WordFreqStat {
  wordId: number;
  wordText: string;
  count: number;
  lastPlayedAt: string;
}

export default function DashboardPage() {
  const [history, setHistory] = useState<HistoryStat[]>([]);
  const [wordCount, setWordCount] = useState(0);
  const [enabledCount, setEnabledCount] = useState(0);
  const [scheduleCount, setScheduleCount] = useState(0);
  const [activeSchedule, setActiveSchedule] = useState<Schedule | null>(null);
  const [wordFreq, setWordFreq] = useState<WordFreqStat[]>([]);
  const [totalPlaysToday, setTotalPlaysToday] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [historyData, wordStats, schedules, active, wordFreqData] = await Promise.all([
          statsApi.history(7),
          wordsApi.count(),
          schedulesApi.list(),
          schedulesApi.checkActive(),
          statsApi.todayWords(),
        ]);
        setHistory(historyData || []);
        setWordCount(wordStats.total);
        setEnabledCount(wordStats.enabled);
        setScheduleCount(schedules.length);
        setActiveSchedule(active.activeSchedule);
        setWordFreq(wordFreqData.perWordCount || []);
        setTotalPlaysToday(wordFreqData.totalPlays || 0);
      } catch (err) {
        console.error('加载数据失败:', err);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">控制台</h1>
        <p className="text-sm text-gray-500 mt-1">牡丹鹦鹉自动语音训练系统实时监控</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 播放器面板 */}
        <div className="lg:col-span-2">
          <PlayerStatusPanel />
        </div>

        {/* 快速概览 */}
        <div className="space-y-4">
          {/* 数据概览卡片 */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 card-hover">
            <h3 className="text-sm font-medium text-gray-500 mb-3">📊 数据概览</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">总词汇</span>
                <span className="font-bold text-gray-800">{wordCount}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">已启用</span>
                <span className="font-bold text-green-600">{enabledCount}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">训练计划</span>
                <span className="font-bold text-gray-800">{scheduleCount}</span>
              </div>
              <div className="pt-2 border-t border-gray-100">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">当前状态</span>
                  <span className={activeSchedule ? 'text-green-600 font-medium' : 'text-gray-400'}>
                    {activeSchedule ? `${activeSchedule.name}` : '空闲中'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 播放历史图 */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 card-hover">
            <h3 className="text-sm font-medium text-gray-500 mb-3">📈 近7天播放</h3>
            {history.length > 0 ? (
              <div className="flex items-end justify-between h-20 gap-1">
                {history.map((day) => {
                  const maxPlays = Math.max(...history.map((h) => h.plays), 1);
                  const height = Math.max((day.plays / maxPlays) * 100, 5);
                  return (
                    <div
                      key={day.date}
                      className="flex-1 flex flex-col items-center"
                    >
                      <span className="text-[10px] text-gray-400 mb-1">{day.plays}</span>
                      <div
                        className="w-full bg-lovebird-200 rounded-t"
                        style={{ height: `${height}%`, minHeight: '4px' }}
                      />
                      <span className="text-[10px] text-gray-400 mt-1">
                        {new Date(day.date).getDate()}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-20 flex items-center justify-center text-gray-400 text-sm">
                暂无数据
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 今日词频面板 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 card-hover">
        <h3 className="text-sm font-medium text-gray-500 mb-3">
          🔥 今日词频排行
          <span className="ml-2 text-xs text-gray-400">共 {totalPlaysToday} 次播放</span>
        </h3>
        {wordFreq.length > 0 ? (
          <div className="space-y-2">
            {wordFreq.map((item, idx) => {
              const maxCount = wordFreq[0]?.count || 1;
              const barWidth = Math.max((item.count / maxCount) * 100, 5);
              return (
                <div key={item.wordId} className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-5 text-right">{idx + 1}</span>
                  <span className="text-sm font-medium text-gray-700 w-16 text-right">{item.wordText}</span>
                  <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-lovebird-400 to-lovebird-500 rounded-full transition-all"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-gray-600 w-8">{item.count}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-20 flex items-center justify-center text-gray-400 text-sm">
            今日暂无播放记录
          </div>
        )}
      </div>
    </div>
  );
}
