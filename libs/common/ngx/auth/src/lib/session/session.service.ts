import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { SupremeGamingEnvironment } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

export interface UserSession {
  id: string;
  permissions: string[];
  displayName?: string;
}

@Injectable({
  providedIn: 'root',
})
export class SessionService {
  private readonly apiUrl = `${this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl')}/auth`;

  constructor(private readonly env: EnvironmentService, private readonly http: HttpClient) {}

  public current(): Observable<UserSession | null> {
    return this.http
      .get<UserSession>(`${this.apiUrl}/steam/info`, { withCredentials: true })
      .pipe(catchError(() => of(null)));
  }

  public logout(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/logout`, null, { withCredentials: true });
  }

  public refresh(): Observable<{ exp: number }> {
    return this.http.post<{ exp: number }>(`${this.apiUrl}/refresh`, null, { withCredentials: true });
  }

  /** Steam login URL that returns the browser to `returnTo` after the API sets the session cookies. */
  public steamLoginHref(returnTo: string): string {
    return `${this.apiUrl}/steam?returnTo=${encodeURIComponent(returnTo)}`;
  }

  public hasPermission(permission: string): Observable<boolean> {
    return this.current().pipe(map((session) => session?.permissions.includes(permission) === true));
  }
}
