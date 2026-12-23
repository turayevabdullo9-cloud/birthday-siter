import { getHealthStatus } from '../server/backend.ts';
import { sendJson, type ServerlessRequest, type ServerlessResponse } from './_http.ts';

export default function handler(req: ServerlessRequest, res: ServerlessResponse): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const health = getHealthStatus();
  sendJson(res, health.status, health.body);
}
