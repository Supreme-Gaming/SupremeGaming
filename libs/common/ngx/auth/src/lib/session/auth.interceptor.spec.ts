import { HTTP_INTERCEPTORS, HttpClient } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { AuthInterceptor } from './auth.interceptor';
import { SessionLifecycle } from './session-lifecycle.service';

describe('AuthInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let lifecycle: { isAnonymous: jest.Mock; refresh: jest.Mock; endSession: jest.Mock };

  beforeEach(() => {
    lifecycle = {
      isAnonymous: jest.fn(() => false),
      refresh: jest.fn(() => Promise.resolve(1_800_000_000)),
      endSession: jest.fn(),
    };

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: EnvironmentService,
          useValue: {
            value: (key: string) => (key === 'v2ApiUrl' ? 'http://api' : ''),
          },
        },
        {
          provide: SessionLifecycle,
          useValue: lifecycle,
        },
        {
          provide: HTTP_INTERCEPTORS,
          useClass: AuthInterceptor,
          multi: true,
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('sends v2 requests with credentials', () => {
    http.get('http://api/players').subscribe();

    const request = httpMock.expectOne('http://api/players');

    expect(request.request.withCredentials).toBe(true);
    request.flush([]);
  });

  it('refreshes once and retries a 401', async () => {
    let body: unknown;

    http.get('http://api/players').subscribe((value) => {
      body = value;
    });

    httpMock.expectOne('http://api/players').flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    await Promise.resolve();

    expect(lifecycle.refresh).toHaveBeenCalledTimes(1);

    const retry = httpMock.expectOne('http://api/players');

    expect(retry.request.withCredentials).toBe(true);
    retry.flush([{ id: 'player-1' }]);

    expect(body).toEqual([{ id: 'player-1' }]);
  });

  it('does not refresh when the session is already anonymous', () => {
    lifecycle.isAnonymous.mockReturnValue(true);

    http.get('http://api/auth/steam/info').subscribe({ error: () => undefined });

    httpMock
      .expectOne('http://api/auth/steam/info')
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(lifecycle.refresh).not.toHaveBeenCalled();
  });

  it('does not refresh the refresh request itself', () => {
    http.post('http://api/auth/refresh', null).subscribe({ error: () => undefined });

    httpMock
      .expectOne('http://api/auth/refresh')
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(lifecycle.refresh).not.toHaveBeenCalled();
    expect(lifecycle.endSession).toHaveBeenCalled();
  });

  it('ends the session after logout', () => {
    http.post('http://api/auth/logout', null).subscribe();

    httpMock.expectOne('http://api/auth/logout').flush(null);

    expect(lifecycle.endSession).toHaveBeenCalled();
  });
});
