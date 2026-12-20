import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { SessionService, UserSession } from '../session/session.service';
import { AdminViewGuard } from './admin-view.guard';

describe('AdminViewGuard', () => {
  let guard: AdminViewGuard;
  let sessions: { current: jest.Mock };
  let router: Router;

  beforeEach(() => {
    sessions = {
      current: jest.fn(),
    };

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [AdminViewGuard, { provide: SessionService, useValue: sessions }],
    });

    guard = TestBed.inject(AdminViewGuard);
    router = TestBed.inject(Router);
  });

  it('allows a session with admin.view', (done) => {
    const session: UserSession = { id: 'user-1', permissions: ['admin.view'], displayName: 'Edgar' };
    sessions.current.mockReturnValue(of(session));

    guard.canActivate().subscribe((result) => {
      expect(result).toBe(true);
      done();
    });
  });

  it('rejects a session without admin.view', (done) => {
    const session: UserSession = { id: 'user-1', permissions: ['server.create'], displayName: 'Edgar' };
    sessions.current.mockReturnValue(of(session));

    guard.canActivate().subscribe((result) => {
      expect(result).toEqual(router.createUrlTree(['/']));
      done();
    });
  });

  it('rejects an anonymous session', (done) => {
    sessions.current.mockReturnValue(of(null));

    guard.canActivate().subscribe((result) => {
      expect(result instanceof UrlTree).toBe(true);
      expect(result).toEqual(router.createUrlTree(['/']));
      done();
    });
  });
});
