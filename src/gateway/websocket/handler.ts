import WebSocket from 'ws';
import http from 'http';
import { checkWebSocketRateLimit } from '../middleware/rateLimit';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

interface WebSocketClient extends WebSocket {
  isAlive?: boolean;
  userId?: string;
  ip?: string;
}

interface WebSocketMessage {
  type: string;
  channel?: string;
  message?: string;
}

interface BroadcastMessage {
  type: string;
  from?: string;
  message?: string;
  timestamp?: string;
  [key: string]: unknown;
}

enum Connection {
  SUBSCRIBED = 'subscribed',
  BROADCAST = 'broadcast',
}

export class WebSocketHandler {
  private wss: WebSocket.Server;
  private clients: Set<WebSocketClient> = new Set();

  constructor(server: http.Server) {
    this.wss = new WebSocket.Server({
      server,
      path: '/ws',
    });

    this.setupWebSocket();
  }

  private setupWebSocket() {
    this.wss.on('connection', (ws: WebSocketClient, req) => {
      const ip = req.socket.remoteAddress || 'unknown';
      ws.ip = ip;

      if (!checkWebSocketRateLimit(ip)) {
        ws.send(
          JSON.stringify({
            type: 'error',
            message: 'Too many connections from this IP. Please try again later.',
          })
        );
        ws.close();
        return;
      }

      const token = new URL(req.url || '', 'http://localhost').searchParams.get('token');

      if (token) {
        try {
          const decoded = jwt.verify(token, JWT_SECRET) as {
            id: string;
            email: string;
            role: string;
          };
          ws.userId = decoded.id;
        } catch (error) {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Invalid authentication token',
            })
          );
          ws.close();
          return;
        }
      }

      this.clients.add(ws);
      ws.isAlive = true;

      ws.send(
        JSON.stringify({
          type: 'connected',
          message: 'Connected to API Gateway WebSocket',
          timestamp: new Date().toISOString(),
        })
      );

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('message', (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleMessage(ws, data);
        } catch (error) {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Invalid JSON format',
            })
          );
        }
      });

      ws.on('close', () => {
        this.clients.delete(ws);
      });

      ws.on('error', error => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });
    });

    const interval = setInterval(() => {
      this.wss.clients.forEach((ws: WebSocketClient) => {
        if (!ws.isAlive) {
          ws.terminate();
          this.clients.delete(ws);
          return;
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    this.wss.on('close', () => {
      clearInterval(interval);
    });
  }

  private handleMessage(ws: WebSocketClient, data: WebSocketMessage) {
    switch (data.type) {
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
        break;

      case Connection.SUBSCRIBED:
        ws.send(
          JSON.stringify({
            type: 'subscribed',
            channel: data.channel,
            message: `Subscribed to ${data.channel}`,
          })
        );
        break;

      case Connection.BROADCAST:
        this.broadcast({
          type: 'broadcast',
          from: ws.userId || 'anonymous',
          message: data.message,
          timestamp: new Date().toISOString(),
        });
        break;

      default:
        ws.send(
          JSON.stringify({
            type: 'error',
            message: `Unknown message type: ${data.type}`,
          })
        );
    }
  }

  public broadcast(data: BroadcastMessage) {
    const message = JSON.stringify(data);
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  public getClientCount(): number {
    return this.clients.size;
  }
}
