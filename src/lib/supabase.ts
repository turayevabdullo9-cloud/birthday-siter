import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const CELEBRATION_BROADCAST_CHANNEL = 'celebration-updates';
export const CELEBRATION_BROADCAST_EVENT = 'new_entry';

let browserClient: SupabaseClient | null | undefined;

function getPublicSupabaseEnv(): { url: string; publishableKey: string } | null {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const publishableKey = (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
  )?.trim();

  if (!url || !publishableKey) {
    return null;
  }

  try {
    const parsed = new URL(url);
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol !== 'https:' && !isLocalHttp) {
      return null;
    }
    return { url: parsed.origin + parsed.pathname.replace(/\/+$/, ''), publishableKey };
  } catch {
    return null;
  }
}

export function isSupabaseBrowserConfigured(): boolean {
  return getPublicSupabaseEnv() !== null;
}

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (browserClient !== undefined) {
    return browserClient;
  }
  const env = getPublicSupabaseEnv();
  if (!env) {
    browserClient = null;
    return null;
  }
  browserClient = createClient(env.url, env.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return browserClient;
}

/**
 * Subscribes to zero-PII broadcast pings emitted by the server whenever a new
 * wish or gift is stored in Supabase. No private message content is sent over
 * Realtime — the dashboard reacts by refetching authenticated owner endpoints.
 */
export function subscribeToCelebrationBroadcast(
  onNewEntry: (kind: 'wish' | 'gift') => void,
): () => void {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return () => {};
  }

  const channel = client
    .channel(CELEBRATION_BROADCAST_CHANNEL, {
      config: { broadcast: { self: false } },
    })
    .on('broadcast', { event: CELEBRATION_BROADCAST_EVENT }, (msg) => {
      const payload = msg?.payload as { kind?: unknown } | undefined;
      if (payload?.kind === 'wish' || payload?.kind === 'gift') {
        onNewEntry(payload.kind);
      }
    })
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

/**
 * Uploads an image file directly to a private Supabase Storage bucket using a
 * short-lived signed upload URL minted by the authenticated server API.
 */
export async function uploadPhotoWithSignedUrl(
  file: File,
  signedUrl: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!allowedTypes.has(file.type)) {
    return { ok: false, error: 'Only JPEG, PNG, or WebP images are allowed.' };
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'Image size must be between 1 byte and 5 MB.' };
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(signedUrl);
  } catch {
    return { ok: false, error: 'Invalid upload URL.' };
  }
  if (parsedUrl.protocol !== 'https:' && parsedUrl.hostname !== 'localhost') {
    return { ok: false, error: 'Insecure upload URL rejected.' };
  }

  const response = await fetch(parsedUrl.toString(), {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });

  if (!response.ok) {
    return { ok: false, error: 'Photo upload failed.' };
  }
  return { ok: true };
}
