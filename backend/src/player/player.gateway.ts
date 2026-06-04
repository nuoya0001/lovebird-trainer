/**
 * 播放器 WebSocket 网关
 *
 * 提供实时状态推送：
 * - 当前播放内容
 * - 播放/暂停状态
 * - 今日播放次数
 * - 音量变化
 * - 工作/休息状态
 *
 * 前端通过 Socket.IO 客户端连接 ws://host:3000
 */

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  namespace: '/ws/player',
})
export class PlayerGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  /** 已连接客户端数 */
  private clientCount: number = 0;

  handleConnection(client: Socket) {
    this.clientCount++;
    console.log(`🔌 WebSocket 客户端已连接: ${client.id} (共 ${this.clientCount} 个)`);
  }

  handleDisconnect(client: Socket) {
    this.clientCount--;
    console.log(`🔌 WebSocket 客户端已断开: ${client.id} (剩余 ${this.clientCount} 个)`);
  }

  /**
   * 客户端订阅状态更新
   */
  @SubscribeMessage('subscribe')
  handleSubscribe(client: Socket): void {
    client.join('player-room');
  }

  /**
   * 客户端退订状态更新
   */
  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(client: Socket): void {
    client.leave('player-room');
  }

  /**
   * 广播消息给所有订阅客户端
   */
  broadcast(event: string, data: any): void {
    if (this.server) {
      this.server.to('player-room').emit(event, data);
    }
  }

  /** 获取连接数 */
  getConnectionCount(): number {
    return this.clientCount;
  }
}
