import express, { Request, Response } from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { graphqlHTTP } from 'express-graphql';
import http from 'http';
import dotenv from 'dotenv';
import { schema } from './graphql/schema';
import { authenticateToken, optionalAuth, generateToken, AuthRequest } from './middleware/auth';
import { apiRateLimiter, authRateLimiter } from './middleware/rateLimit';
import { requestLogger, apiLogger } from './middleware/logger';
import { getServiceByPath } from './config/services';
import { WebSocketHandler } from './websocket/handler';

dotenv.config();

const app = express();
const PORT = process.env.GATEWAY_PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(requestLogger);
app.use(apiRateLimiter);

app.get('/health', apiLogger, (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
  });
});

app.post('/auth/login', apiLogger, authRateLimiter, (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (email && password) {
    const token = generateToken({
      id: '1',
      email: email,
      role: 'user',
    });

    return res.json({
      success: true,
      token,
      user: {
        id: '1',
        email: email,
        role: 'user',
      },
    });
  }

  res.status(401).json({ success: false, message: 'Invalid credentials' });
});

app.use(
  '/graphql',
  apiLogger,
  optionalAuth,
  graphqlHTTP({
    schema: schema,
    graphiql: true,
    context: (req: Request) => ({
      user: (req as AuthRequest).user,
    }),
  })
);

app.use('/api', apiLogger, (req: Request, res: Response, next: express.NextFunction) => {
  const fullPath = req.originalUrl || req.path;
  const service = getServiceByPath(fullPath);

  if (!service) {
    console.log(
      `  Service not found for path: ${fullPath} (originalUrl: ${req.originalUrl}, path: ${req.path})`
    );
    return res.status(404).json({
      success: false,
      message: 'Service not found',
    });
  }

  const targetPath = req.path;
  console.log(`  Routing to service: ${service.name} at ${service.baseUrl}`);
  console.log(`  Proxying path: ${targetPath}`);

  if (service.requiresAuth) {
    return authenticateToken(req as AuthRequest, res, () => {
      createProxyMiddleware({
        target: service.baseUrl,
        changeOrigin: true,
        pathRewrite: (_path: string) => {
          return targetPath;
        },
        onProxyReq: (proxyReq: http.ClientRequest, req: Request) => {
          if (req.headers['authorization']) {
            proxyReq.setHeader('authorization', req.headers['authorization']);
          }
        },
        onError: (err: Error, req: Request, res: Response) => {
          console.error('Proxy error:', err);
          res.status(500).json({
            success: false,
            message: 'Service unavailable',
          });
        },
      })(req, res, next);
    });
  } else {
    createProxyMiddleware({
      target: service.baseUrl,
      changeOrigin: true,
      pathRewrite: (_path: string) => {
        return targetPath;
      },
      onError: (err: Error, req: Request, res: Response) => {
        console.error('Proxy error:', err);
        res.status(500).json({
          success: false,
          message: 'Service unavailable',
        });
      },
    })(req, res, next);
  }
});

const server = http.createServer(app);

const wsHandler = new WebSocketHandler(server);

app.get('/ws/stats', apiLogger, (req: Request, res: Response) => {
  res.json({
    success: true,
    connectedClients: wsHandler.getClientCount(),
  });
});

server.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
  console.log(`HTTP endpoints: http://localhost:${PORT}/api/*`);
  console.log(`GraphQL endpoint: http://localhost:${PORT}/graphql`);
  console.log(`WebSocket endpoint: ws://localhost:${PORT}/ws`);
  console.log(`Auth endpoint: http://localhost:${PORT}/auth/login`);
  console.log(`\nSample token generation:`);
  console.log(`   POST http://localhost:${PORT}/auth/login`);
  console.log(`   Body: { "email": "user@example.com", "password": "password" }`);
});
