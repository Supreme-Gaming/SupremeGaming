import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import { SessionLifecycle } from './session-lifecycle.service';
import { SessionService } from './session.service';

class TestBroadcastChannel {
  private static readonly channels = new Map<string, Set<TestBroadcastChannel>>();
  private readonly listeners = new Set<(event: MessageEvent<{ exp?: number }>) => void>();

  constructor(private readonly name: string) {
    const listeners = TestBroadcastChannel.channels.get(name) ?? new Set<TestBroadcastChannel>();

    listeners.add(this);
    TestBroadcastChannel.channels.set(name, listeners);
  }

  public addEventListener(_type: string, listener: (event: MessageEvent<{ exp?: number }>) => void): void {
    this.listeners.add(listener);
  }

  public postMessage(data: { exp: number }): void {
    for (const channel of TestBroadcastChannel.channels.get(this.name) ?? []) {
      if (channel === this) {
        continue;
      }

      for (const listener of channel.listeners) {
        listener({ data } as MessageEvent<{ exp?: number }>);
      }
    }
  }

  public close(): void {
    TestBroadcastChannel.channels.get(this.name)?.delete(this);
  }
}

describe('SessionLifecycle', () => {
  let lifecycle: SessionLifecycle;
  let sessions: { refresh: jest.Mock };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    Object.defineProperty(globalThis, 'BroadcastChannel', { configurable: true, value: TestBroadcastChannel });

    sessions = {
      refresh: jest.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        SessionLifecycle,
        {
          provide: SessionService,
          useValue: sessions,
        },
      ],
    });

    lifecycle = TestBed.inject(SessionLifecycle);
  });

  afterEach(() => {
    lifecycle.endSession();
    jest.useRealTimers();
    Reflect.deleteProperty(navigator, 'locks');
  });

  it('resolves bootstrap as anonymous and schedules nothing when refresh returns 401', async () => {
    sessions.refresh.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));

    await expect(lifecycle.bootstrap()).resolves.toBeUndefined();

    expect(lifecycle.isAnonymous()).toBe(true);

    jest.advanceTimersByTime(60 * 60 * 1000);

    expect(sessions.refresh).toHaveBeenCalledTimes(1);
  });

  it('schedules the next refresh from the returned expiry', async () => {
    const exp = Math.floor(Date.now() / 1000) + 15 * 60;

    sessions.refresh.mockReturnValue(of({ exp }));

    await lifecycle.bootstrap();

    expect(sessions.refresh).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(12 * 60 * 1000 - 1);
    expect(sessions.refresh).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(1);
    await Promise.resolve();

    expect(sessions.refresh).toHaveBeenCalledTimes(2);
  });

  it('refreshes when the tab becomes visible only after 80% of the lifetime', async () => {
    const exp = Math.floor(Date.now() / 1000) + 15 * 60;

    sessions.refresh.mockReturnValue(of({ exp }));

    await lifecycle.bootstrap();

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));

    expect(sessions.refresh).toHaveBeenCalledTimes(1);

    jest.setSystemTime(Date.now() + 12 * 60 * 1000 - 1);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(sessions.refresh).toHaveBeenCalledTimes(1);

    jest.setSystemTime(Date.now() + 1);
    document.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();

    expect(sessions.refresh).toHaveBeenCalledTimes(2);
  });

  it('shares one refresh across overlapping callers', async () => {
    const pending = new Subject<{ exp: number }>();

    sessions.refresh.mockReturnValue(pending);

    const first = lifecycle.refresh();
    const second = lifecycle.refresh();

    pending.next({ exp: 1_800_000_000 });
    pending.complete();

    await expect(Promise.all([first, second])).resolves.toEqual([1_800_000_000, 1_800_000_000]);
    expect(sessions.refresh).toHaveBeenCalledTimes(1);
  });

  it('skips the refresh request when another tab broadcasts a later expiry', async () => {
    let release: (value: number) => void = () => undefined;
    const locks = {
      request: (_name: string, callback: () => Promise<number>) =>
        new Promise<number>((resolve) => {
          release = () => {
            resolve(callback());
          };
        }),
    };

    Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });

    const pending = lifecycle.refresh();
    const otherTab = new BroadcastChannel('sg-auth-refresh');
    const exp = Math.floor(Date.now() / 1000) + 15 * 60;

    otherTab.postMessage({ exp });
    await Promise.resolve();
    release(exp);

    await expect(pending).resolves.toBe(exp);
    expect(sessions.refresh).not.toHaveBeenCalled();

    otherTab.close();
  });

  it('clears the scheduled refresh when the session ends', async () => {
    const exp = Math.floor(Date.now() / 1000) + 15 * 60;

    sessions.refresh.mockReturnValue(of({ exp }));

    await lifecycle.bootstrap();
    lifecycle.endSession();

    jest.advanceTimersByTime(15 * 60 * 1000);

    expect(sessions.refresh).toHaveBeenCalledTimes(1);
    expect(lifecycle.isAnonymous()).toBe(true);
  });
});
