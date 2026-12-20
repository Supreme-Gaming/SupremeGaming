import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { SessionService, UserSession } from './session.service';

describe('SessionService', () => {
  let service: SessionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: EnvironmentService,
          useValue: {
            value: (key: string) => (key === 'v2ApiUrl' ? 'http://api' : ''),
          },
        },
      ],
    });

    service = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('loads the steam session with credentials', () => {
    const expected: UserSession = { id: 'user-1', permissions: [], displayName: 'Edgar' };
    let session: UserSession | null = null;

    service.current().subscribe((value) => {
      session = value;
    });

    const request = http.expectOne('http://api/auth/steam/info');

    expect(request.request.withCredentials).toBe(true);
    request.flush(expected);
    expect(session).toEqual(expected);
  });

  it('treats a failed session request as logged out', () => {
    let session: UserSession | null = { id: 'user-1', permissions: [], displayName: 'Edgar' };

    service.current().subscribe((value) => {
      session = value;
    });

    http
      .expectOne('http://api/auth/steam/info')
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(session).toBeNull();
  });

  it('posts logout with credentials', () => {
    service.logout().subscribe();

    const request = http.expectOne('http://api/auth/logout');

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    request.flush(null);
  });

  it('posts refresh with credentials and returns the access expiry', () => {
    let exp: number | undefined;

    service.refresh().subscribe((session) => {
      exp = session.exp;
    });

    const request = http.expectOne('http://api/auth/refresh');

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ exp: 1_700_000_000 });
    expect(exp).toBe(1_700_000_000);
  });

  it('builds the steam login URL for the page to return to', () => {
    const page = 'http://localhost:4200/games?tab=ark';

    expect(service.steamLoginHref(page)).toBe(`http://api/auth/steam?returnTo=${encodeURIComponent(page)}`);
  });

  it('reports whether the current session has a permission', () => {
    let allowed: boolean | undefined;

    service.hasPermission('admin.view').subscribe((value) => {
      allowed = value;
    });

    http.expectOne('http://api/auth/steam/info').flush({
      id: 'user-1',
      permissions: ['admin.view'],
      displayName: 'Edgar',
    });

    expect(allowed).toBe(true);
  });

  it('reports a missing permission as false', () => {
    let allowed: boolean | undefined;

    service.hasPermission('admin.view').subscribe((value) => {
      allowed = value;
    });

    http.expectOne('http://api/auth/steam/info').flush({
      id: 'user-1',
      permissions: [],
      displayName: 'Edgar',
    });

    expect(allowed).toBe(false);
  });
});
