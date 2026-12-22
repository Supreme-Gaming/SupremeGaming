import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { HostServerRecord, SupremeGamingEnvironment } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

@Injectable({
  providedIn: 'root',
})
export class HostServersService {
  private readonly v2Url = `${this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl')}/hosts`;

  constructor(private readonly env: EnvironmentService, private readonly http: HttpClient) {}

  public getHosts(): Observable<HostServerRecord[]> {
    return this.http.get<HostServerRecord[]>(this.v2Url);
  }
}
