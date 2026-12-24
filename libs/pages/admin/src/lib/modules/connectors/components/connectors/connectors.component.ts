import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';

import { ConnectorRecord, DonationConnectorKey } from '@supremegaming/common/interfaces';
import { ConnectorsService } from '@supremegaming/data-access';
import { HlmAlertImports } from '@supremegaming/ui/helm/alert';
import { HlmButtonImports } from '@supremegaming/ui/helm/button';
import { HlmCardImports } from '@supremegaming/ui/helm/card';

import { apiErrorMessage } from '../../helpers/api-error-message';
import { DONATION_CONNECTOR_SLOTS } from '../../helpers/donation-connector-slots';

@Component({
  selector: 'supremegaming-admin-connectors',
  templateUrl: './connectors.component.html',
  styleUrls: ['./connectors.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [HlmAlertImports, HlmButtonImports, HlmCardImports],
})
export class AdminConnectorsComponent implements OnInit {
  public readonly slots = DONATION_CONNECTOR_SLOTS;
  public records: ConnectorRecord[] = [];
  public errorMessage = '';

  constructor(private readonly connectors: ConnectorsService, private readonly router: Router) {}

  public ngOnInit(): void {
    this.load();
  }

  public recordFor(key: DonationConnectorKey): ConnectorRecord | undefined {
    return this.records.find((record) => record.key === key);
  }

  public configure(key: DonationConnectorKey): void {
    this.router.navigate(['/admin/connectors', key]);
  }

  public remove(key: DonationConnectorKey): void {
    const slot = this.slots.find((entry) => entry.key === key);

    if (!slot) {
      throw new Error(`Unknown donation connector key: ${key}`);
    }

    if (!window.confirm(`Delete the ${slot.label} shop connector?`)) {
      return;
    }

    this.errorMessage = '';
    this.connectors.remove(key).subscribe({
      next: () => this.load(),
      error: (error: HttpErrorResponse) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to delete connector');
      },
    });
  }

  private load(): void {
    this.connectors.list().subscribe({
      next: (records) => {
        this.records = records;
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to load connectors');
      },
    });
  }
}
