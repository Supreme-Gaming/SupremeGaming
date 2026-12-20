import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';

import { CreateGameServerPayload, HostServerRecord } from '@supremegaming/common/interfaces';

import { mongoIdValidator, requiredPortValidators } from './server-form.validators';

@Component({
  selector: 'supremegaming-ark-server-form',
  templateUrl: './ark-server-form.component.html',
  styleUrls: ['./server-form.scss'],
})
export class ArkServerFormComponent implements OnChanges {
  @Input()
  public game: 'ark-ascended' | 'ark-evolved' = 'ark-ascended';

  @Input()
  public hosts: HostServerRecord[] = [];

  @Input()
  public disabled = false;

  @Output()
  public submitted = new EventEmitter<CreateGameServerPayload>();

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

  public ngOnChanges(): void {
    if (this.disabled) {
      this.form.disable({ emitEvent: false });
      return;
    }

    this.form.enable({ emitEvent: false });
  }

  public get canSubmit(): boolean {
    return this.form.valid && !this.disabled;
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
