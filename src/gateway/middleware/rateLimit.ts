import rateLimit from 'express-rate-limit';

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many requests from this IP, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many authentication attempts, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const wsConnections = new Map<string, { count: number; resetTime: number }>();

export const checkWebSocketRateLimit = (ip: string): boolean => {
  const now = Date.now();
  const limit = 10;
  const windowMs = 60 * 1000;

  const record = wsConnections.get(ip);

  if (!record || now > record.resetTime) {
    wsConnections.set(ip, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count++;
  return true;
};
