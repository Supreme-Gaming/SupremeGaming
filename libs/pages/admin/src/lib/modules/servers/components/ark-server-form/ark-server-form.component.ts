import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';

import {
  AdminGameServerRecord,
  CreateGameServerPayload,
  HostServerRecord,
  UpdateGameServerPayload,
} from '@supremegaming/common/interfaces';
import { HlmButtonImports } from '@supremegaming/ui/helm/button';
import { HlmCheckboxImports } from '@supremegaming/ui/helm/checkbox';
import { HlmFieldImports } from '@supremegaming/ui/helm/field';
import { HlmInputImports } from '@supremegaming/ui/helm/input';
import { HlmNativeSelectImports } from '@supremegaming/ui/helm/native-select';

import { mongoIdValidator, requiredPortValidators } from '../../validators/server-form.validators';

@Component({
  selector: 'supremegaming-ark-server-form',
  templateUrl: './ark-server-form.component.html',
  styleUrls: ['../../styles/server-form.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ReactiveFormsModule,
    HlmButtonImports,
    HlmCheckboxImports,
    HlmFieldImports,
    HlmInputImports,
    HlmNativeSelectImports,
  ],
})
export class ArkServerFormComponent implements OnChanges {
  @Input()
  public game: 'ark-ascended' | 'ark-evolved' = 'ark-ascended';

  @Input()
  public hosts: HostServerRecord[] = [];

  @Input()
  public disabled = false;

  @Input()
  public server?: AdminGameServerRecord;

  @Input()
  public restoredValues?: Record<string, unknown> | null;

  @Input()
  public submitLabel = 'Create server';

  @Output()
  public submitted = new EventEmitter<CreateGameServerPayload | UpdateGameServerPayload>();

  @Output()
  public cancelled = new EventEmitter<void>();

  private static nextId = 0;
  public readonly fieldId = `ark-server-form-${ArkServerFormComponent.nextId++}`;

  public readonly form = this.fb.group({
    host: ['', mongoIdValidator],
    port: [null as number | null, requiredPortValidators],
    rconport: [null as number | null, requiredPortValidators],
    rconpass: ['', Validators.required],
    mapName: [''],
    shouldProcess: [false],
    serverDirectory: [''],
    serverAltDir: [''],
  });

  constructor(private readonly fb: FormBuilder) {}

  public ngOnChanges(changes: SimpleChanges): void {
    if (changes['server'] && this.server) {
      this.form.patchValue({
        host: this.server.host,
        port: this.server.port,
        rconport: this.server.rconport,
        rconpass: '',
        mapName: this.server.mapName || '',
        shouldProcess: this.server.shouldProcess === true,
        serverDirectory: this.server.serverDirectory || '',
        serverAltDir: this.server.serverAltDir || '',
      });
      this.form.controls.rconpass.clearValidators();
      this.form.controls.rconpass.updateValueAndValidity({ emitEvent: false });
    } else if (changes['restoredValues'] && this.restoredValues) {
      this.form.patchValue(this.restoredValues);
    }

    if (this.disabled) {
      this.form.disable({ emitEvent: false });
      return;
    }

    this.form.enable({ emitEvent: false });
  }

  public get canSubmit(): boolean {
    return this.form.valid && !this.disabled;
  }

  public cancel(): void {
    this.cancelled.emit();
  }

  public submit(): void {
    if (!this.canSubmit) {
      throw new Error('ARK server form is not submittable');
    }

    const value = this.form.getRawValue();
    const payload: CreateGameServerPayload | UpdateGameServerPayload = {
      host: value.host as string,
      port: Number(value.port),
      rconport: Number(value.rconport),
      game: this.game,
      mapName: value.mapName || undefined,
      shouldProcess: value.shouldProcess === true,
      serverDirectory: value.serverDirectory || undefined,
      serverAltDir: value.serverAltDir || undefined,
    };

    if (!this.server || value.rconpass) {
      payload.rconpass = value.rconpass as string;
    }

    this.submitted.emit(payload);
  }
}
