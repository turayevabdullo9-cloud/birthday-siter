import { handleGetSignedPhotoUrlRequest } from '../../server/backend.ts';
import {
  getQueryParam,
  sendJson,
  type ServerlessRequest,
  type ServerlessResponse,
} from '../_http.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse,
): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const result = await handleGetSignedPhotoUrlRequest(
    req.headers.authorization,
    getQueryParam(req, 'path'),
  );
  sendJson(res, result.status, result.body);
}
