import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  DonationIntegrationKey,
  IntegrationRecord,
  SupremeGamingEnvironment,
  UpsertIntegrationPayload,
} from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

@Injectable({
  providedIn: 'root',
})
export class IntegrationsService {
  private readonly v2Url = `${this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl')}/integrations`;

  constructor(private readonly env: EnvironmentService, private readonly http: HttpClient) {}

  public list(): Observable<IntegrationRecord[]> {
    return this.http.get<IntegrationRecord[]>(this.v2Url);
  }

  public get(key: DonationIntegrationKey): Observable<IntegrationRecord> {
    return this.http.get<IntegrationRecord>(`${this.v2Url}/${key}`);
  }

  public save(key: DonationIntegrationKey, payload: UpsertIntegrationPayload): Observable<IntegrationRecord> {
    return this.http.put<IntegrationRecord>(`${this.v2Url}/${key}`, payload);
  }

  public test(key: DonationIntegrationKey, payload: UpsertIntegrationPayload): Observable<void> {
    return this.http.post<void>(`${this.v2Url}/${key}/test`, payload);
  }

  public remove(key: DonationIntegrationKey): Observable<void> {
    return this.http.delete<void>(`${this.v2Url}/${key}`);
  }
}
