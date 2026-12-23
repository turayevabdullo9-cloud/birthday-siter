import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ServerlessRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => ServerlessResponse;
  json?: (payload: unknown) => void;
}

const MAX_BODY_BYTES = 32 * 1024;

export function sendJson(
  res: ServerlessResponse,
  statusCode: number,
  payload: Record<string, unknown>,
  extraHeaders?: Record<string, string>,
): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      res.setHeader(key, value);
    }
  }
  res.end(JSON.stringify(payload));
}

export async function parseJsonBody(
  req: ServerlessRequest,
): Promise<{ ok: true; body: unknown } | { ok: false; status: number; error: string }> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        return {
          ok: false,
          status: 413,
          error: 'So‘rov hajmi ruxsat etilgan chegaradan katta.',
        };
      }
      try {
        return { ok: true, body: JSON.parse(req.body) };
      } catch {
        return {
          ok: false,
          status: 400,
          error: 'So‘rov JSON formati noto‘g‘ri.',
        };
      }
    }
    return { ok: true, body: req.body };
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const finish = (
      result: { ok: true; body: unknown } | { ok: false; status: number; error: string },
    ) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        finish({
          ok: false,
          status: 413,
          error: 'So‘rov hajmi ruxsat etilgan chegaradan katta.',
        });
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        finish({ ok: true, body: {} });
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        finish({ ok: true, body: parsed });
      } catch {
        finish({
          ok: false,
          status: 400,
          error: 'So‘rov JSON formati noto‘g‘ri.',
        });
      }
    });

    req.on('error', () => {
      finish({ ok: false, status: 400, error: 'So‘rovni o‘qishda xatolik yuz berdi.' });
    });
  });
}

export function getQueryParam(
  req: ServerlessRequest,
  key: string,
): string | undefined {
  if (req.query && req.query[key] !== undefined) {
    const value = req.query[key];
    return Array.isArray(value) ? value[0] : value;
  }
  if (!req.url) return undefined;
  try {
    const url = new URL(req.url, 'http://localhost');
    const value = url.searchParams.get(key);
    return value ?? undefined;
  } catch {
    return undefined;
  }
}
