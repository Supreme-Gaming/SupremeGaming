import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { SessionService, UserSession } from '@supremegaming/common/ngx/auth';

import { ConnectorsManageGuard } from './connectors-manage.guard';

describe('ConnectorsManageGuard', () => {
  let guard: ConnectorsManageGuard;
  let sessions: { current: jest.Mock };
  let router: Router;

  beforeEach(() => {
    sessions = {
      current: jest.fn(),
    };

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [ConnectorsManageGuard, { provide: SessionService, useValue: sessions }],
    });

    guard = TestBed.inject(ConnectorsManageGuard);
    router = TestBed.inject(Router);
  });

  it('allows a session with connectors.manage', (done) => {
    const session: UserSession = {
      id: 'user-1',
      permissions: ['admin.view', 'connectors.manage'],
      displayName: 'Edgar',
    };
    sessions.current.mockReturnValue(of(session));

    guard.canActivate().subscribe((result) => {
      expect(result).toBe(true);
      done();
    });
  });

  it('redirects a session without connectors.manage', (done) => {
    const session: UserSession = { id: 'user-1', permissions: ['admin.view'], displayName: 'Edgar' };
    sessions.current.mockReturnValue(of(session));

    guard.canActivate().subscribe((result) => {
      expect(result).toEqual(router.createUrlTree(['/admin/hosts']));
      done();
    });
  });

  it('redirects an anonymous session', (done) => {
    sessions.current.mockReturnValue(of(null));

    guard.canActivate().subscribe((result) => {
      expect(result instanceof UrlTree).toBe(true);
      expect(result).toEqual(router.createUrlTree(['/admin/hosts']));
      done();
    });
  });
});
