import {
  HttpContextToken,
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, from, throwError } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';

import { SupremeGamingEnvironment } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { SessionLifecycle } from './session-lifecycle.service';

const AUTH_RETRY = new HttpContextToken<boolean>(() => false);

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private readonly apiUrl = this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl').replace(/\/$/, '');

  constructor(private readonly env: EnvironmentService, private readonly lifecycle: SessionLifecycle) {}

  public intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (!req.url.startsWith(this.apiUrl)) {
      return next.handle(req);
    }

    const credentialed = req.clone({ withCredentials: true });
    const path = credentialed.url.slice(this.apiUrl.length).split('?')[0];

    return next.handle(credentialed).pipe(
      tap(() => {
        if (credentialed.method === 'POST' && path === '/auth/logout') {
          this.lifecycle.endSession();
        }
      }),
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
          return throwError(() => error);
        }

        if (path === '/auth/refresh') {
          this.lifecycle.endSession();
          return throwError(() => error);
        }

        if (
          path === '/auth/logout' ||
          path === '/auth/steam' ||
          credentialed.context.get(AUTH_RETRY) ||
          this.lifecycle.isAnonymous()
        ) {
          return throwError(() => error);
        }

        return from(this.lifecycle.refresh()).pipe(
          switchMap(() =>
            next.handle(
              credentialed.clone({
                context: credentialed.context.set(AUTH_RETRY, true),
              })
            )
          ),
          catchError(() => throwError(() => error))
        );
      })
    );
  }
}
