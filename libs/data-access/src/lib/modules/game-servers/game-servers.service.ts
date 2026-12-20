import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  CreateGameServerPayload,
  RegisteredGameServer,
  SupremeGamingEnvironment,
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
}
