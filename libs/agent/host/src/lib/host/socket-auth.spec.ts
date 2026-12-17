import { hostSocketAuth, attachSocketAuthRecovery } from './socket-auth';

describe('hostSocketAuth', () => {
  async function flush() {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  }

  it('reads the access token at handshake time', () => {
    let token = 'first';
    const auth = hostSocketAuth('ark-3', () => token);
    const handshakes: object[] = [];

    auth((data) => handshakes.push(data));
    token = 'second';
    auth((data) => handshakes.push(data));

    expect(handshakes).toEqual([
      { token: 'first', agentId: 'ark-3' },
      { token: 'second', agentId: 'ark-3' },
    ]);
  });

  it('refreshes once per reconnect and waits for that refresh before the handshake', async () => {
    let token = 'stale';
    let release: () => void = () => undefined;
    const refresh = jest.fn().mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    const auth = hostSocketAuth('ark-3', () => token, refresh);
    const handshakes: object[] = [];

    auth((data) => handshakes.push(data));
    auth.onConnect();

    auth((data) => handshakes.push(data));
    auth((data) => handshakes.push(data));
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(handshakes).toEqual([{ token: 'stale', agentId: 'ark-3' }]);

    token = 'fresh';
    release();
    await flush();

    expect(handshakes).toEqual([
      { token: 'stale', agentId: 'ark-3' },
      { token: 'fresh', agentId: 'ark-3' },
      { token: 'fresh', agentId: 'ark-3' },
    ]);

    auth.onConnect();
    auth((data) => handshakes.push(data));
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(handshakes).toHaveLength(3);

    token = 'newer';
    release();
    await flush();

    expect(handshakes[3]).toEqual({ token: 'newer', agentId: 'ark-3' });
  });

  it('still handshakes when the reconnect refresh fails', async () => {
    const refresh = jest.fn().mockRejectedValue(new Error('network'));
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const auth = hostSocketAuth('ark-3', () => 'stale', refresh);
    const handshakes: object[] = [];

    auth.onConnect();
    auth((data) => handshakes.push(data));
    await flush();

    expect(handshakes).toEqual([{ token: 'stale', agentId: 'ark-3' }]);
    error.mockRestore();
  });
});

describe('attachSocketAuthRecovery', () => {
  function fakeSocket() {
    const listeners = new Map<string, (err?: Error) => void>();

    return {
      listeners,
      connect: jest.fn(),
      on: jest.fn((event: string, handler: (err?: Error) => void) => {
        listeners.set(event, handler);
      }),
    };
  }

  async function flush() {
    await Promise.resolve();
    await Promise.resolve();
  }

  it('refreshes and connects again after an auth rejection', async () => {
    const socket = fakeSocket();
    const refresh = jest.fn().mockResolvedValue(undefined);

    attachSocketAuthRecovery(socket as never, refresh, [0]);
    socket.listeners.get('connect_error')?.(new Error('invalid_token'));
    await flush();

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it('ignores connection errors that are not an auth rejection', async () => {
    const socket = fakeSocket();
    const refresh = jest.fn().mockResolvedValue(undefined);

    attachSocketAuthRecovery(socket as never, refresh, [0]);
    socket.listeners.get('connect_error')?.(new Error('xhr poll error'));
    await flush();

    expect(refresh).not.toHaveBeenCalled();
    expect(socket.connect).not.toHaveBeenCalled();
  });

  it('runs one refresh when auth is rejected again before recovery finishes', async () => {
    const socket = fakeSocket();
    let release: () => void = () => undefined;
    const refresh = jest.fn().mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );

    attachSocketAuthRecovery(socket as never, refresh, [0]);
    const onError = socket.listeners.get('connect_error');
    onError?.(new Error('invalid_token'));
    onError?.(new Error('invalid_token'));

    expect(refresh).toHaveBeenCalledTimes(1);

    release();
    await flush();

    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it('still connects when the refresh fails', async () => {
    const socket = fakeSocket();
    const refresh = jest.fn().mockRejectedValue(new Error('network'));
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    attachSocketAuthRecovery(socket as never, refresh, [0]);
    socket.listeners.get('connect_error')?.(new Error('invalid_token'));
    await flush();

    expect(socket.connect).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });
});
