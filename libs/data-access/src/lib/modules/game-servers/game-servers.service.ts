import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  AdminGameServerRecord,
  CreateGameServerPayload,
  CreateGameServersPayload,
  RegisteredGameServer,
  SupremeGamingEnvironment,
  UpdateGameServerPayload,
} from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

@Injectable({
  providedIn: 'root',
})
export class GameServersService {
  private readonly v2Url = `${this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl')}/servers`;

  constructor(private readonly env: EnvironmentService, private readonly http: HttpClient) {}

  public getServers(): Observable<RegisteredGameServer[]> {
    return this.http.get<RegisteredGameServer[]>(this.v2Url);
  }

  public createServer(payload: CreateGameServerPayload): Observable<RegisteredGameServer> {
    return this.http.post<RegisteredGameServer>(this.v2Url, payload);
  }

  public createServers(payload: CreateGameServersPayload): Observable<RegisteredGameServer[]> {
    return this.http.post<RegisteredGameServer[]>(`${this.v2Url}/bulk`, payload);
  }

  public getAdminServer(id: string): Observable<AdminGameServerRecord> {
    return this.http.get<AdminGameServerRecord>(`${this.v2Url}/${id}/admin`);
  }

  public updateServer(id: string, payload: UpdateGameServerPayload): Observable<RegisteredGameServer> {
    return this.http.patch<RegisteredGameServer>(`${this.v2Url}/${id}`, payload);
  }
}
