import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { IntegrationRecord, UpsertIntegrationPayload } from '@supremegaming/common/interfaces';
import { IntegrationsService } from '@supremegaming/data-access';

import { apiErrorMessage } from '../../api-error-message';
import {
  DonationIntegrationSlot,
  INTEGRATION_FORM_DEFAULTS,
  donationIntegrationSlot,
} from '../../donation-integration-slots';

@Component({
  selector: 'supremegaming-admin-integration-form',
  templateUrl: './integration-form.component.html',
  styleUrls: ['./integration-form.component.scss'],
})
export class AdminIntegrationFormComponent implements OnInit {
  public slot!: DonationIntegrationSlot;
  public record?: IntegrationRecord;
  public errorMessage = '';
  public statusMessage = '';
  public loadReady = false;
  public loadFailed = false;

  public readonly form = this.fb.group({
    host: [INTEGRATION_FORM_DEFAULTS.host, Validators.required],
    port: [INTEGRATION_FORM_DEFAULTS.port, [Validators.required, Validators.min(1), Validators.max(65535)]],
    username: [INTEGRATION_FORM_DEFAULTS.username, Validators.required],
    password: [''],
    database: ['', Validators.required],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly integrations: IntegrationsService
  ) {}

  public ngOnInit(): void {
    const key = this.route.snapshot.paramMap.get('key');

    if (!key) {
      throw new Error('Donation integration key is required');
    }

    this.slot = donationIntegrationSlot(key);
    this.form.patchValue({ database: this.slot.database });
    this.form.controls.password.setValidators([Validators.required]);
    this.form.controls.password.updateValueAndValidity({ emitEvent: false });
    this.form.disable({ emitEvent: false });

    this.integrations.get(this.slot.key).subscribe({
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
        this.errorMessage = apiErrorMessage(error, 'Unable to load integration');
      },
    });
  }

  public get canSubmit(): boolean {
    return this.loadReady && !this.loadFailed && this.form.valid;
  }

  public save(): void {
    if (!this.canSubmit) {
      throw new Error('Integration form is not submittable');
    }

    this.errorMessage = '';
    this.statusMessage = '';
    this.integrations.save(this.slot.key, this.payload()).subscribe({
      next: () => this.router.navigate(['/admin/integrations']),
      error: (error: HttpErrorResponse) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to save integration');
      },
    });
  }

  public test(): void {
    if (!this.canSubmit) {
      throw new Error('Integration form is not ready to test');
    }

    this.errorMessage = '';
    this.statusMessage = '';
    this.integrations.test(this.slot.key, this.payload()).subscribe({
      next: () => {
        this.statusMessage = 'Connection succeeded';
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to test integration');
      },
    });
  }

  public cancel(): void {
    this.router.navigate(['/admin/integrations']);
  }

  private payload(): UpsertIntegrationPayload {
    const value = this.form.getRawValue();
    const payload: UpsertIntegrationPayload = {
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
