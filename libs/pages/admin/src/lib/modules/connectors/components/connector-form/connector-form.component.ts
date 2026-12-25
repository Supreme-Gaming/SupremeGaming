import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { ConnectorRecord, UpsertConnectorPayload } from '@supremegaming/common/interfaces';
import { ConnectorsService } from '@supremegaming/data-access';
import { HlmAlertImports } from '@supremegaming/ui/helm/alert';
import { HlmButtonImports } from '@supremegaming/ui/helm/button';
import { HlmFieldImports } from '@supremegaming/ui/helm/field';
import { HlmInputImports } from '@supremegaming/ui/helm/input';
import { HlmLabelImports } from '@supremegaming/ui/helm/label';

import { apiErrorMessage } from '../../helpers/api-error-message';
import {
  CONNECTOR_FORM_DEFAULTS,
  DonationConnectorSlot,
  donationConnectorSlot,
} from '../../helpers/donation-connector-slots';

@Component({
  selector: 'supremegaming-admin-connector-form',
  templateUrl: './connector-form.component.html',
  styleUrls: ['./connector-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ReactiveFormsModule,
    HlmAlertImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
  ],
})
export class AdminConnectorFormComponent implements OnInit {
  public slot!: DonationConnectorSlot;
  public record?: ConnectorRecord;
  public errorMessage = '';
  public statusMessage = '';
  public loadReady = false;
  public loadFailed = false;

  private static nextId = 0;
  public readonly fieldId = `connector-form-${AdminConnectorFormComponent.nextId++}`;

  public readonly form = this.fb.group({
    host: [CONNECTOR_FORM_DEFAULTS.host, Validators.required],
    port: [CONNECTOR_FORM_DEFAULTS.port, [Validators.required, Validators.min(1), Validators.max(65535)]],
    username: [CONNECTOR_FORM_DEFAULTS.username, Validators.required],
    password: [''],
    database: ['', Validators.required],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly connectors: ConnectorsService
  ) {}

  public ngOnInit(): void {
    const key = this.route.snapshot.paramMap.get('key');

    if (!key) {
      throw new Error('Donation connector key is required');
    }

    this.slot = donationConnectorSlot(key);
    this.form.patchValue({ database: this.slot.database });
    this.form.controls.password.setValidators([Validators.required]);
    this.form.controls.password.updateValueAndValidity({ emitEvent: false });
    this.form.disable({ emitEvent: false });

    this.connectors.get(this.slot.key).subscribe({
      next: (record) => {
        this.record = record;
        this.form.patchValue({
          host: record.host,
          port: record.port,
          username: record.username,
          password: '',
          database: record.database,
        });
        this.form.controls.password.clearValidators();
        this.form.controls.password.updateValueAndValidity({ emitEvent: false });
        this.form.enable({ emitEvent: false });
        this.loadReady = true;
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 404) {
          this.form.enable({ emitEvent: false });
          this.loadReady = true;
          return;
        }

        this.loadFailed = true;
        this.errorMessage = apiErrorMessage(error, 'Unable to load connector');
      },
    });
  }

  public get canSubmit(): boolean {
    return this.loadReady && !this.loadFailed && this.form.valid;
  }

  public save(): void {
    if (!this.canSubmit) {
      throw new Error('Connector form is not submittable');
    }

    this.errorMessage = '';
    this.statusMessage = '';
    this.connectors.save(this.slot.key, this.payload()).subscribe({
      next: () => this.router.navigate(['/admin/connectors']),
      error: (error: HttpErrorResponse) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to save connector');
      },
    });
  }

  public test(): void {
    if (!this.canSubmit) {
      throw new Error('Connector form is not ready to test');
    }

    this.errorMessage = '';
    this.statusMessage = '';
    this.connectors.test(this.slot.key, this.payload()).subscribe({
      next: () => {
        this.statusMessage = 'Connection succeeded';
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to test connector');
      },
    });
  }

  public cancel(): void {
    this.router.navigate(['/admin/connectors']);
  }

  private payload(): UpsertConnectorPayload {
    const value = this.form.getRawValue();
    const payload: UpsertConnectorPayload = {
      type: 'mariadb',
      host: value.host as string,
      port: Number(value.port),
      username: value.username as string,
      database: value.database as string,
    };
    const password = (value.password as string)?.trim();

    if (password) {
      payload.password = password;
    }

    return payload;
  }
}
