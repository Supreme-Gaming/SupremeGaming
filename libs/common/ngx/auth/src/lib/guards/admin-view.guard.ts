import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { SessionService } from '../session/session.service';

@Injectable({
  providedIn: 'root',
})
export class AdminViewGuard implements CanActivate {
  constructor(private readonly sessions: SessionService, private readonly router: Router) {}

  public canActivate(): Observable<boolean | UrlTree> {
    return this.sessions.current().pipe(
      map((session) => {
        if (session?.permissions.includes('admin.view')) {
          return true;
        }

        return this.router.createUrlTree(['/']);
      })
    );
  }
}
