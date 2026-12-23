import type { GiftRecord, WishRecord } from './celebration';
import { subscribeToCelebrationBroadcast } from '../lib/supabase';

export type RealtimeServerEvent =
  | { type: 'connected' }
  | { type: 'wish:created'; wish: WishRecord }
  | { type: 'gift:created'; gift: GiftRecord };

interface RealtimeSubscriptionOptions {
  token: string;
  onEvent: (event: RealtimeServerEvent) => void;
  onReconnect: () => void;
  onUnauthorized: () => void;
}

const RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000, 10000];

/**
 * Connects to the authenticated Server-Sent Events endpoint (`/api/events`) using
 * `fetch` so the Bearer token stays strictly in request headers (never in URLs).
 * Automatically reconnects with bounded backoff and resyncs state on reconnect,
 * tab visibility return, or browser coming back online.
 */
export function subscribeToRealtimeEvents(
  options: RealtimeSubscriptionOptions,
): () => void {
  const { token, onEvent, onReconnect, onUnauthorized } = options;

  let disposed = false;
  let attempt = 0;
  let hasConnectedOnce = false;
  let activeController: AbortController | null = null;
  let reconnectTimer: number | null = null;
  let pollingTimer: number | null = null;
  let usingPollingFallback = false;

  const clearReconnectTimer = () => {
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const clearPollingTimer = () => {
    if (pollingTimer !== null) {
      window.clearInterval(pollingTimer);
      pollingTimer = null;
    }
  };

  const startPollingFallback = (intervalMs = 12_000) => {
    if (disposed || usingPollingFallback) return;
    usingPollingFallback = true;
    clearReconnectTimer();
    clearPollingTimer();
    const safeInterval = Math.max(5000, Math.min(intervalMs, 60_000));
    pollingTimer = window.setInterval(() => {
      if (!disposed && document.visibilityState === 'visible') {
        onReconnect();
      }
    }, safeInterval);
  };

  const scheduleReconnect = () => {
    if (disposed || usingPollingFallback) return;
    clearReconnectTimer();
    const delay =
      RECONNECT_DELAYS_MS[Math.min(attempt, RECONNECT_DELAYS_MS.length - 1)] ?? 10000;
    attempt += 1;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      void connect();
    }, delay);
  };

  const parseAndDispatchBlock = (rawBlock: string) => {
    const lines = rawBlock.split(/\r?\n/);
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length === 0) return;
    const payloadStr = dataLines.join('\n');
    try {
      const parsed = JSON.parse(payloadStr) as RealtimeServerEvent;
      if (parsed && typeof parsed.type === 'string') {
        onEvent(parsed);
      }
    } catch {
      // Ignore malformed event payloads safely
    }
  };

  const connect = async () => {
    if (disposed || usingPollingFallback) return;
    clearReconnectTimer();
    if (activeController) {
      activeController.abort();
      activeController = null;
    }

    const controller = new AbortController();
    activeController = controller;

    try {
      const res = await fetch('/api/events', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        signal: controller.signal,
      });

      if (disposed) return;

      if (res.status === 401) {
        disposed = true;
        clearPollingTimer();
        onUnauthorized();
        return;
      }

      if (res.status === 404 || res.status === 501) {
        startPollingFallback(12_000);
        return;
      }

      if (!res.ok) {
        scheduleReconnect();
        return;
      }

      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('text/event-stream')) {
        let intervalMs = 12_000;
        try {
          const signal = (await res.json()) as { intervalMs?: unknown };
          if (typeof signal.intervalMs === 'number' && Number.isFinite(signal.intervalMs)) {
            intervalMs = signal.intervalMs;
          }
        } catch {
          // Use default interval
        }
        startPollingFallback(intervalMs);
        return;
      }

      if (!res.body) {
        startPollingFallback(12_000);
        return;
      }

      attempt = 0;
      if (hasConnectedOnce) {
        onReconnect();
      }
      hasConnectedOnce = true;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!disposed) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let boundaryMatch = /\r?\n\r?\n/.exec(buffer);
        while (boundaryMatch) {
          const splitIndex = boundaryMatch.index;
          const block = buffer.slice(0, splitIndex);
          buffer = buffer.slice(splitIndex + boundaryMatch[0].length);
          parseAndDispatchBlock(block);
          boundaryMatch = /\r?\n\r?\n/.exec(buffer);
        }
      }

      if (!disposed) {
        scheduleReconnect();
      }
    } catch {
      if (!disposed && !controller.signal.aborted) {
        scheduleReconnect();
      }
    }
  };

  const handleWake = () => {
    if (disposed) return;
    if (document.visibilityState === 'visible') {
      attempt = 0;
      onReconnect();
      if (!usingPollingFallback && (!activeController || activeController.signal.aborted)) {
        void connect();
      }
    }
  };

  const handleOnline = () => {
    if (disposed) return;
    attempt = 0;
    onReconnect();
    if (!usingPollingFallback) {
      void connect();
    }
  };

  window.addEventListener('online', handleOnline);
  document.addEventListener('visibilitychange', handleWake);
  const stopBroadcast = subscribeToCelebrationBroadcast(() => {
    if (!disposed) {
      onReconnect();
    }
  });
  void connect();

  return () => {
    disposed = true;
    clearReconnectTimer();
    clearPollingTimer();
    stopBroadcast();
    window.removeEventListener('online', handleOnline);
    document.removeEventListener('visibilitychange', handleWake);
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
  };
}
