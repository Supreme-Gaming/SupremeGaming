import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';

import { AdminGameServerRecord, CreateGameServerPayload, HostServerRecord } from '@supremegaming/common/interfaces';

import { mongoIdValidator, requiredPortValidators } from '../../validators/server-form.validators';
import { ButtonComponent, CheckboxComponent, InputComponent, SelectComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-ark-server-form',
    templateUrl: './ark-server-form.component.html',
    styleUrls: ['../../styles/server-form.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ReactiveFormsModule, ButtonComponent, InputComponent, SelectComponent, CheckboxComponent]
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
  public submitted = new EventEmitter<CreateGameServerPayload>();

  @Output()
  public cancelled = new EventEmitter<void>();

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
        rconpass: this.server.rconpass,
        mapName: this.server.mapName || '',
        shouldProcess: this.server.shouldProcess === true,
        serverDirectory: this.server.serverDirectory || '',
        serverAltDir: this.server.serverAltDir || '',
      });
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

  public get submitIcon(): string {
    return this.submitLabel === 'Save server' ? 'save' : 'add';
  }

  public cancel(): void {
    this.cancelled.emit();
  }

  public submit(): void {
    if (!this.canSubmit) {
      throw new Error('ARK server form is not submittable');
    }

    const value = this.form.getRawValue();

    this.submitted.emit({
      host: value.host as string,
      port: Number(value.port),
      rconport: Number(value.rconport),
      game: this.game,
      rconpass: value.rconpass as string,
      mapName: value.mapName || undefined,
      shouldProcess: value.shouldProcess === true,
      serverDirectory: value.serverDirectory || undefined,
      serverAltDir: value.serverAltDir || undefined,
    });
  }
}
