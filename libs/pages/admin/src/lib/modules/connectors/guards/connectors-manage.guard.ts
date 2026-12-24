import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { SessionService } from '@supremegaming/common/ngx/auth';

@Injectable({
  providedIn: 'root',
})
export class ConnectorsManageGuard implements CanActivate {
  constructor(private readonly sessions: SessionService, private readonly router: Router) {}

  public canActivate(): Observable<boolean | UrlTree> {
    return this.sessions.current().pipe(
      map((session) => {
        if (session?.permissions.includes('connectors.manage')) {
          return true;
        }

        return this.router.createUrlTree(['/admin/hosts']);
      })
    );
  }
}
