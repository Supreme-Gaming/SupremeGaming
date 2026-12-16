import { Socket } from 'socket.io-client';

const RETRY_DELAYS_MS = [1000, 2000, 5000, 10000, 30000];

/**
 * Handshake auth read on every connect. The access token in memory is rotated
 * every 12 minutes; a snapshot taken when the socket was created expires after 15 minutes.
 */
export function hostSocketAuth(agentId: string, getAccessToken: () => string) {
  return (cb: (data: object) => void) => {
    cb({
      token: getAccessToken(),
      agentId,
    });
  };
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
