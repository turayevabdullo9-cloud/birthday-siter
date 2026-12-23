import { extractBearerTokenFromHeader, verifyToken } from '../server/backend.ts';
import { sendJson, type ServerlessRequest, type ServerlessResponse } from './_http.ts';

/**
 * On Vercel serverless, persistent open SSE connections aren't ideal.
 * Return a clean 200 JSON signal so the client automatically switches
 * to lightweight visible-tab polling with zero console errors or 404s.
 */
export default function handler(req: ServerlessRequest, res: ServerlessResponse): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const token = extractBearerTokenFromHeader(req.headers.authorization);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    sendJson(res, 401, { error: 'Kirish talab etiladi.' });
    return;
  }
  sendJson(res, 200, { mode: 'polling', intervalMs: 12000 });
}
