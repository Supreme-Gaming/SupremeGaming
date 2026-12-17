import { Socket } from 'socket.io-client';

const RETRY_DELAYS_MS = [1000, 2000, 5000, 10000, 30000];

export type HostSocketAuth = ((cb: (data: object) => void) => void) & {
  onConnect: () => void;
};

/**
 * Handshake auth read on every connect attempt.
 * The first connection uses the access token already in memory.
 * Each later reconnect rotates the refresh token once before the handshake.
 * Retries in the same reconnect cycle reuse that refresh.
 */
export function hostSocketAuth(
  agentId: string,
  getAccessToken: () => string,
  refreshOnReconnect?: () => Promise<void>
): HostSocketAuth {
  let opened = false;
  let refreshCycle: Promise<void> | null = null;

  const auth = ((cb: (data: object) => void) => {
    const send = () => {
      cb({
        token: getAccessToken(),
        agentId,
      });
    };

    if (!opened || !refreshOnReconnect) {
      send();
      return;
    }

    if (!refreshCycle) {
      refreshCycle = refreshOnReconnect().catch((err) => {
        console.error('[agent] Token refresh on reconnect failed:', err);
      });
    }

    void refreshCycle.finally(send);
  }) as HostSocketAuth;

  auth.onConnect = () => {
    opened = true;
    refreshCycle = null;
  };

  return auth;
}

/**
 * A namespace auth error destroys the client socket and cancels automatic
 * reconnect. Refresh, then connect again with the current access token.
 */
export function attachSocketAuthRecovery(
  socket: Socket,
  refreshAccessToken: () => Promise<void>,
  retryDelaysMs: readonly number[] = RETRY_DELAYS_MS
): void {
  let attempt = 0;
  let recovery: Promise<void> | null = null;

  socket.on('connect', () => {
    attempt = 0;
  });

  socket.on('connect_error', (err: Error) => {
    if (err.message !== 'invalid_token' || recovery) {
      return;
    }

    const delay = retryDelaysMs[Math.min(attempt, Math.max(retryDelaysMs.length - 1, 0))] ?? 0;
    attempt += 1;

    recovery = (async () => {
      try {
        console.log('[agent] Refreshing access token...');
        await refreshAccessToken();
      } catch (refreshErr) {
        console.error('[agent] Token refresh failed:', refreshErr);
      }

      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      socket.connect();
    })().finally(() => {
      recovery = null;
    });
  });
}
