/**
 * WebSocket Hook
 *
 * 通过 Socket.IO 实时接收播放器状态推送
 * 自动连接、重连、自动订阅播放器房间
 *
 * 使用相对路径 /ws/player 连接到 NestJS 的 WebSocket namespace。
 * 浏览器自动使用当前页面的源（origin），
 * 在 Docker 和本地开发环境都能正常工作。
 */

import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [playerStatus, setPlayerStatus] = useState<any>(null);

  useEffect(() => {
    // 连接到 /ws/player namespace
    // 使用相对 URL，浏览器自动补全当前源
    // 例如：访问 localhost:3001 时，连接到 localhost:3001/ws/player
    // 但 NestJS 运行在 3000 端口，所以这样做会失败！
    // 需要通过 Next.js rewrites 代理 WebSocket 请求
    //
    // 正确做法: 直接连接 NestJS 端口
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000';

    const socket = io(`${wsUrl}/ws/player`, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 3000,
      reconnectionDelayMax: 10000,
      timeout: 10000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🟢 WebSocket 已连接');
      setConnected(true);
      // 订阅播放器房间
      socket.emit('subscribe');
    });

    socket.on('disconnect', (reason) => {
      console.log('🔴 WebSocket 已断开:', reason);
      setConnected(false);
    });

    // 接收播放器状态推送
    socket.on('playerStatus', (status: any) => {
      setPlayerStatus(status);
    });

    // 连接错误处理
    socket.on('connect_error', (err) => {
      console.warn('WebSocket 连接错误:', err.message);
      setConnected(false);
    });

    return () => {
      socket.emit('unsubscribe');
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  return { socket: socketRef, connected, playerStatus };
}
