import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';

import { CreateGameServerPayload, HostServerRecord } from '@supremegaming/common/interfaces';

import {
  mongoIdValidator,
  optionalClusterKeyValidator,
  optionalPortValidator,
  requiredPortValidators,
} from './server-form.validators';

@Component({
  selector: 'supremegaming-atlas-server-form',
  templateUrl: './atlas-server-form.component.html',
  styleUrls: ['./server-form.scss'],
})
export class AtlasServerFormComponent implements OnChanges {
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
    clusterKey: ['', optionalClusterKeyValidator],
    shouldProcess: [false],
    atlasRedisHost: [''],
    atlasRedisPort: [null as number | null, optionalPortValidator],
    atlasRedisPassword: [''],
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
      throw new Error('Atlas server form is not submittable');
    }

    const value = this.form.getRawValue();

    this.submitted.emit({
      host: value.host as string,
      port: Number(value.port),
      rconport: Number(value.rconport),
      game: 'atlas',
      rconpass: value.rconpass as string,
      mapName: value.mapName || undefined,
      clusterKey: value.clusterKey || undefined,
      shouldProcess: value.shouldProcess === true,
      atlasRedisHost: value.atlasRedisHost || undefined,
      atlasRedisPort: value.atlasRedisPort ? Number(value.atlasRedisPort) : undefined,
      atlasRedisPassword: value.atlasRedisPassword || undefined,
    });
  }
}
