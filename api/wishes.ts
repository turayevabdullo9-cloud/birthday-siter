import {
  handleCreateWishRequest,
  handleListWishesRequest,
} from '../server/backend.ts';
import {
  getQueryParam,
  parseJsonBody,
  sendJson,
  type ServerlessRequest,
  type ServerlessResponse,
} from './_http.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse,
): Promise<void> {
  if (req.method === 'GET') {
    const result = await handleListWishesRequest(req.headers.authorization, {
      category: getQueryParam(req, 'category'),
      search: getQueryParam(req, 'search'),
    });
    sendJson(res, result.status, result.body);
    return;
  }

  if (req.method === 'POST') {
    const parsed = await parseJsonBody(req);
    if (!parsed.ok) {
      sendJson(res, parsed.status, { error: parsed.error });
      return;
    }
    const { result } = await handleCreateWishRequest(req.headers.authorization, parsed.body);
    sendJson(res, result.status, result.body);
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}
