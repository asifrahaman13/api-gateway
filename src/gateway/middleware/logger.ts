import { Request, Response, NextFunction } from 'express';

interface LogRequest extends Request {
  startTime?: number;
}

export const requestLogger = (req: LogRequest, res: Response, next: NextFunction) => {
  req.startTime = Date.now();

  const originalSend = res.send;
  res.send = function (body: Parameters<typeof res.send>[0]) {
    const duration = Date.now() - (req.startTime || 0);
    const timestamp = new Date().toISOString();
    const method = req.method;
    const path = req.path;
    const statusCode = res.statusCode;
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    console.log(`[${timestamp}] ${method} ${path} - ${statusCode} - ${duration}ms - IP: ${ip}`);
    console.log(`  User-Agent: ${userAgent}`);

    if (req.headers['authorization']) {
      const authHeader = req.headers['authorization'];
      const token = authHeader.split(' ')[1];
      const tokenPreview = token ? `${token.substring(0, 20)}...` : 'none';
      console.log(`  Auth: ${tokenPreview}`);
    }

    return originalSend.call(this, body);
  };

  next();
};

export const apiLogger = (req: Request, res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const path = req.path;
  const fullUrl = req.protocol + '://' + req.get('host') + req.originalUrl;
  const ip = req.ip || req.socket.remoteAddress || 'unknown';

  console.log(`\n[API HIT] ${timestamp}`);
  console.log(`  Method: ${method}`);
  console.log(`  Path: ${path}`);
  console.log(`  Full URL: ${fullUrl}`);
  console.log(`  IP: ${ip}`);
  console.log(`  Query:`, req.query);
  console.log(`  Body:`, req.body);

  next();
};
