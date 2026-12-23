import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import { DonationIntegrationKey, IntegrationRecord } from '@supremegaming/common/interfaces';
import { IntegrationsService } from '@supremegaming/data-access';

import { apiErrorMessage } from '../../api-error-message';
import { DONATION_INTEGRATION_SLOTS, DonationIntegrationSlot } from '../../donation-integration-slots';

@Component({
  selector: 'supremegaming-admin-integrations',
  templateUrl: './integrations.component.html',
  styleUrls: ['./integrations.component.scss'],
})
export class AdminIntegrationsComponent implements OnInit {
  public readonly slots = DONATION_INTEGRATION_SLOTS;
  public records: IntegrationRecord[] = [];
  public errorMessage = '';

  constructor(private readonly integrations: IntegrationsService, private readonly router: Router) {}

  public ngOnInit(): void {
    this.load();
  }

  public recordFor(key: DonationIntegrationKey): IntegrationRecord | undefined {
    return this.records.find((record) => record.key === key);
  }

  public configure(key: DonationIntegrationKey): void {
    this.router.navigate(['/admin/integrations', key]);
  }

  public remove(key: DonationIntegrationKey): void {
    const slot = this.slots.find((entry) => entry.key === key);

    if (!slot) {
      throw new Error(`Unknown donation integration key: ${key}`);
    }

    if (!window.confirm(`Delete the ${slot.label} shop integration?`)) {
      return;
    }

    this.errorMessage = '';
    this.integrations.remove(key).subscribe({
      next: () => this.load(),
      error: (error: HttpErrorResponse) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to delete integration');
      },
    });
  }

  public slotStatus(slot: DonationIntegrationSlot): string {
    return this.recordFor(slot.key) ? 'Configured' : 'Not configured';
  }

  private load(): void {
    this.integrations.list().subscribe({
      next: (records) => {
        this.records = records;
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to load integrations');
      },
    });
  }
}
