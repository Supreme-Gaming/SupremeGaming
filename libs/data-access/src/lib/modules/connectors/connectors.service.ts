import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  ConnectorRecord,
  DonationConnectorKey,
  SupremeGamingEnvironment,
  UpsertConnectorPayload,
} from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

@Injectable({
  providedIn: 'root',
})
export class ConnectorsService {
  private readonly v2Url = `${this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl')}/connectors`;

  constructor(private readonly env: EnvironmentService, private readonly http: HttpClient) {}

  public list(): Observable<ConnectorRecord[]> {
    return this.http.get<ConnectorRecord[]>(this.v2Url);
  }

  public get(key: DonationConnectorKey): Observable<ConnectorRecord> {
    return this.http.get<ConnectorRecord>(`${this.v2Url}/${key}`);
  }

  public save(key: DonationConnectorKey, payload: UpsertConnectorPayload): Observable<ConnectorRecord> {
    return this.http.put<ConnectorRecord>(`${this.v2Url}/${key}`, payload);
  }

  public test(key: DonationConnectorKey, payload: UpsertConnectorPayload): Observable<void> {
    return this.http.post<void>(`${this.v2Url}/${key}/test`, payload);
  }

  public remove(key: DonationConnectorKey): Observable<void> {
    return this.http.delete<void>(`${this.v2Url}/${key}`);
  }
}
