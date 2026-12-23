import { extractClientIp, handleLoginRequest } from '../../server/backend.ts';
import {
  parseJsonBody,
  sendJson,
  type ServerlessRequest,
  type ServerlessResponse,
} from '../_http.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }
  const clientIp = extractClientIp(req.headers, req.socket?.remoteAddress);
  const result = handleLoginRequest(parsed.body, clientIp);
  sendJson(res, result.status, result.body, result.headers);
}
