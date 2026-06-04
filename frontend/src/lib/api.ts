/**
 * API 客户端
 * 封装所有后端 REST API 调用
 *
 * 使用相对路径 /api/*，通过 Next.js Rewrites 代理到后端
 * 这样在浏览器中和 Docker 内部都能正常工作
 */

// 使用相对路径 - 浏览器请求会发送到同源前端，
// Next.js rewrites 会自动代理到后端服务
const API_BASE = '/api';

/** 通用请求函数 */
async function request<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.message || `请求失败: ${res.status}`);
  }

  // 有的接口可能返回空
  const text = await res.text();
  if (!text) return {} as T;
  return JSON.parse(text);
}

// ========================================================================
//  训练词 API
// ========================================================================
export const wordsApi = {
  /** 获取所有训练词 */
  list: (params?: { enabled?: boolean; category?: string; search?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.enabled !== undefined) searchParams.set('enabled', String(params.enabled));
    if (params?.category) searchParams.set('category', params.category);
    if (params?.search) searchParams.set('search', params.search);
    const qs = searchParams.toString();
    return request<any[]>(`/words${qs ? `?${qs}` : ''}`);
  },

  /** 获取单个训练词 */
  get: (id: number) => request<any>(`/words/${id}`),

  /** 创建训练词 */
  create: (data: any) =>
    request<any>('/words', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /** 更新训练词 */
  update: (id: number, data: any) =>
    request<any>(`/words/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  /** 启用/禁用切换 */
  toggle: (id: number) =>
    request<any>(`/words/${id}/toggle`, { method: 'POST' }),

  /** 删除训练词 */
  delete: (id: number) =>
    request<void>(`/words/${id}`, { method: 'DELETE' }),

  /** 统计 */
  count: () => request<{ total: number; enabled: number }>('/words/stats/count'),
};

// ========================================================================
//  训练计划 API
// ========================================================================
export const schedulesApi = {
  /** 获取所有训练计划 */
  list: () => request<any[]>('/schedules'),

  /** 获取单个训练计划 */
  get: (id: number) => request<any>(`/schedules/${id}`),

  /** 获取当前生效计划 */
  getActive: () => request<any | null>('/schedules/active/now'),

  /** 检查是否在训练时间 */
  checkActive: () => request<{ inTraining: boolean; activeSchedule: any | null }>('/schedules/active/check'),

  /** 创建训练计划 */
  create: (data: any) =>
    request<any>('/schedules', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /** 更新训练计划 */
  update: (id: number, data: any) =>
    request<any>(`/schedules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  /** 启用/禁用切换 */
  toggle: (id: number) =>
    request<any>(`/schedules/${id}/toggle`, { method: 'POST' }),

  /** 删除训练计划 */
  delete: (id: number) =>
    request<void>(`/schedules/${id}`, { method: 'DELETE' }),

  /** 从播放列表创建/更新训练计划 */
  createFromPlaylist: (data: {
    name: string;
    startTime: string;
    endTime: string;
    weekDays: number[];
    playlistData: string;
    playlistTotalRounds: number;
    workMinutes?: number;
    restMinutes?: number;
    intervalSeconds?: number;
    volume?: number;
  }) =>
    request<any>('/schedules', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        playMode: 'playlist',
        enabled: true,
        autoRest: true,
      }),
    }),
};

// ========================================================================
//  播放器 API
// ========================================================================
export const playerApi = {
  /** 获取播放器状态 */
  status: () => request<any>('/player/status'),

  /** 开始训练 */
  start: () => request<{ success: boolean }>('/player/start', { method: 'POST' }),

  /** 停止训练 */
  stop: () => request<{ success: boolean }>('/player/stop', { method: 'POST' }),

  /** 暂停训练 */
  pause: () => request<{ success: boolean }>('/player/pause', { method: 'POST' }),

  /** 恢复训练 */
  resume: () => request<{ success: boolean }>('/player/resume', { method: 'POST' }),

  /** 切换启停 */
  toggle: () => request<{ success: boolean }>('/player/toggle', { method: 'POST' }),

  /** 设置音量 */
  setVolume: (volume: number) =>
    request<{ success: boolean }>('/player/volume', {
      method: 'PATCH',
      body: JSON.stringify({ volume }),
    }),

  /** 生成科学播放列表 */
  generatePlaylist: (data: {
    words: { text: string; category?: string; isNew?: boolean; userPriority?: number }[];
    totalRounds?: number;
    defaultRepeats?: number;
    newWordRepeats?: number;
    roundMinutes?: number;
    intervalSeconds?: number;
    maxNewPerRound?: number;
  }) =>
    request<any>('/player/playlist/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ========================================================================
//  日志 & 统计 API
// ========================================================================
export const logsApi = {
  list: (page?: number, limit?: number) => {
    const params = new URLSearchParams();
    if (page) params.set('page', String(page));
    if (limit) params.set('limit', String(limit));
    return request<any>(`/logs?${params.toString()}`);
  },

  plays: (page?: number, limit?: number) => {
    const params = new URLSearchParams();
    if (page) params.set('page', String(page));
    if (limit) params.set('limit', String(limit));
    return request<any>(`/logs/plays?${params.toString()}`);
  },

  errors: (page?: number, limit?: number) => {
    const params = new URLSearchParams();
    if (page) params.set('page', String(page));
    if (limit) params.set('limit', String(limit));
    return request<any>(`/logs/errors?${params.toString()}`);
  },
};

export const statsApi = {
  today: () => request<any>('/stats/today'),
  todayWords: () => request<{
    perWordCount: { wordId: number; wordText: string; count: number; lastPlayedAt: string }[];
    totalPlays: number;
    uniqueWords: number;
  }>('/stats/today/words'),
  dateSummary: (date?: string) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    return request<any>(`/stats/date?${params.toString()}`);
  },
  history: (days?: number) => request<any[]>(`/stats/history${days ? `?days=${days}` : ''}`),
};
