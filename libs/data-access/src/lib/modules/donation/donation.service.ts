import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { DonationGameAvailability, IDonationStatus, SupremeGamingEnvironment } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

@Injectable({
  providedIn: 'root',
})
export class DonationService {
  public service: string;

  constructor(private readonly http: HttpClient, private readonly env: EnvironmentService) {
    this.service = this.env.value<SupremeGamingEnvironment, string>('v2ApiUrl') + '/payments';
  }

  public donationStatus(t_id: string) {
    return this.http.get<Partial<IDonationStatus>>(`${this.service}/status/${t_id}`);
  }

  public donationGames(): Observable<DonationGameAvailability[]> {
    return this.http.get<DonationGameAvailability[]>(`${this.service}/donation-games`);
  }
}
