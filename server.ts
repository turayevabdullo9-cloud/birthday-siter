import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  ensureDataFiles,
  extractBearerTokenFromHeader,
  extractClientIp,
  getActiveStorageBackend,
  getAuthConfigStatus,
  getHealthStatus,
  handleCreateGiftRequest,
  handleCreateSignedUploadRequest,
  handleCreateWishRequest,
  handleGetSignedPhotoUrlRequest,
  handleListGiftsRequest,
  handleListWishesRequest,
  handleLoginRequest,
  handleMeRequest,
  isAuthConfigured,
  isProductionRuntime,
  isSessionSecretConfigured,
  resolveDataPaths,
  verifyToken,
} from './server/backend.ts';

dotenv.config({ path: '.env.local' });
dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const MAX_SSE_CLIENTS = 100;
const SSE_HEARTBEAT_MS = 25_000;

async function startServer() {
  if (isProductionRuntime() && !isSessionSecretConfigured()) {
    throw new Error(
      'SESSION_SECRET is required in production (minimum 16 characters). Set it in your environment variables before starting the server.',
    );
  }
  if (isProductionRuntime() && !isAuthConfigured()) {
    const authStatus = getAuthConfigStatus();
    if (authStatus.duplicateUsername) {
      throw new Error(
        'Auth configuration error: AUTH_FRIEND_USERNAME, AUTH_RELATIVE_USERNAME, and AUTH_OWNER_USERNAME must be unique.',
      );
    }
    throw new Error(
      'Authentication password hashes are required in production: set AUTH_FRIEND_PASSWORD_HASH, AUTH_RELATIVE_PASSWORD_HASH, and AUTH_OWNER_PASSWORD_HASH (format: scrypt:<saltHex>:<hashHex>). Run `npm run hash-password` to generate them.',
    );
  }
  if (!isProductionRuntime()) {
    ensureDataFiles(resolveDataPaths(ROOT_DIR));
    if (!isAuthConfigured()) {
      console.warn(
        'NOTICE: One or more AUTH_*_PASSWORD_HASH env vars are missing in local dev. Run `npm run hash-password` and add them to .env.local to enable login.',
      );
    }
  } else if (getActiveStorageBackend() !== 'supabase') {
    console.warn(
      'WARNING: Supabase is not configured in production (SUPABASE_URL and SUPABASE_SECRET_KEY required). Data endpoints will return 503 until configured.',
    );
  }

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  const ownerEventClients = new Set<express.Response>();
  const allEventClients = new Set<express.Response>();

  const removeSseClient = (res: express.Response) => {
    ownerEventClients.delete(res);
    allEventClients.delete(res);
  };

  const broadcastToOwners = (payload: Record<string, unknown>) => {
    const serialized = `data: ${JSON.stringify(payload)}\n\n`;
    for (const client of Array.from(ownerEventClients)) {
      if (client.writableEnded || client.destroyed) {
        removeSseClient(client);
        continue;
      }
      try {
        client.write(serialized);
      } catch {
        removeSseClient(client);
      }
    }
  };

  const heartbeatInterval = setInterval(() => {
    for (const client of Array.from(allEventClients)) {
      if (client.writableEnded || client.destroyed) {
        removeSseClient(client);
        continue;
      }
      try {
        client.write(': keepalive\n\n');
      } catch {
        removeSseClient(client);
      }
    }
  }, SSE_HEARTBEAT_MS);
  heartbeatInterval.unref();

  app.get('/api/health', (_req, res) => {
    const health = getHealthStatus();
    res.status(health.status).json(health.body);
  });

  app.get('/api/events', (req, res) => {
    const token = extractBearerTokenFromHeader(req.headers.authorization);
    const payload = token ? verifyToken(token) : null;
    if (!payload) {
      res.status(401).json({ error: 'Kirish talab etiladi.' });
      return;
    }

    if (allEventClients.size >= MAX_SSE_CLIENTS) {
      res.status(503).json({ error: 'Ulanishlar limiti vaqtincha to‘lgan.' });
      return;
    }

    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    allEventClients.add(res);
    if (payload.role === 'owner') {
      ownerEventClients.add(res);
    }

    try {
      res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
    } catch {
      removeSseClient(res);
      return;
    }

    const cleanup = () => removeSseClient(res);
    req.on('close', cleanup);
    res.on('close', cleanup);
    res.on('error', cleanup);
  });

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err && typeof err === 'object' && 'type' in err) {
        const errType = (err as { type?: string }).type;
        if (errType === 'entity.parse.failed') {
          res.status(400).json({ error: 'So‘rov JSON formati noto‘g‘ri.' });
          return;
        }
        if (errType === 'entity.too.large') {
          res.status(413).json({ error: 'So‘rov hajmi ruxsat etilgan chegaradan katta.' });
          return;
        }
      }
      next(err);
    },
  );

  app.post('/api/auth/login', (req, res) => {
    const clientIp = extractClientIp(
      req.headers,
      req.ip || req.socket?.remoteAddress,
    );
    const result = handleLoginRequest(req.body, clientIp);
    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }
    res.status(result.status).json(result.body);
  });

  app.get('/api/auth/me', (req, res) => {
    const result = handleMeRequest(req.headers.authorization);
    res.status(result.status).json(result.body);
  });

  app.post('/api/wishes', async (req, res) => {
    const { result, createdWish } = await handleCreateWishRequest(
      req.headers.authorization,
      req.body,
      ROOT_DIR,
    );
    if (createdWish) {
      broadcastToOwners({ type: 'wish:created', wish: createdWish });
    }
    res.status(result.status).json(result.body);
  });

  app.get('/api/wishes', async (req, res) => {
    const result = await handleListWishesRequest(
      req.headers.authorization,
      {
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
      },
      ROOT_DIR,
    );
    res.status(result.status).json(result.body);
  });

  app.post('/api/gifts', async (req, res) => {
    const { result, createdGift } = await handleCreateGiftRequest(
      req.headers.authorization,
      req.body,
      ROOT_DIR,
    );
    if (createdGift) {
      broadcastToOwners({ type: 'gift:created', gift: createdGift });
    }
    res.status(result.status).json(result.body);
  });

  app.get('/api/gifts', async (req, res) => {
    const result = await handleListGiftsRequest(
      req.headers.authorization,
      {
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
      },
      ROOT_DIR,
    );
    res.status(result.status).json(result.body);
  });

  app.post('/api/storage/signed-upload', async (req, res) => {
    const result = await handleCreateSignedUploadRequest(
      req.headers.authorization,
      req.body,
    );
    res.status(result.status).json(result.body);
  });

  app.get('/api/storage/signed-url', async (req, res) => {
    const result = await handleGetSignedPhotoUrlRequest(
      req.headers.authorization,
      typeof req.query.path === 'string' ? req.query.path : undefined,
    );
    res.status(result.status).json(result.body);
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API manzili topilmadi.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).json({ error: 'Frontend build topilmadi. Avval npm run build ishga tushiring.' });
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    clearInterval(heartbeatInterval);
    for (const client of Array.from(allEventClients)) {
      try {
        client.end();
      } catch {
        // Ignore socket close failure during shutdown
      }
    }
    allEventClients.clear();
    ownerEventClients.clear();
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
