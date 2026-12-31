import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';

import { AdminGameServerRecord, CreateGameServerPayload, HostServerRecord } from '@supremegaming/common/interfaces';

import { AtlasImportDraft } from '../../atlas-grid-import';

import {
  mongoIdValidator,
  optionalClusterKeyValidator,
  optionalPortValidator,
  requiredPortValidators,
} from '../../validators/server-form.validators';
import { ButtonComponent, CheckboxComponent, InputComponent, SelectComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-atlas-server-form',
    templateUrl: './atlas-server-form.component.html',
    styleUrls: ['../../styles/server-form.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ReactiveFormsModule, ButtonComponent, InputComponent, SelectComponent, CheckboxComponent]
})
export class AtlasServerFormComponent implements OnChanges {
  @Input()
  public hosts: HostServerRecord[] = [];

  @Input()
  public disabled = false;

  @Input()
  public server?: AdminGameServerRecord;

  @Input()
  public draft?: AtlasImportDraft;

  @Input()
  public restoredValues?: Record<string, unknown> | null;

  @Input()
  public hideActions = false;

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
    clusterKey: ['', optionalClusterKeyValidator],
    shouldProcess: [false],
    atlasRedisHost: [''],
    atlasRedisPort: [null as number | null, optionalPortValidator],
    atlasRedisPassword: [''],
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
        clusterKey: this.server.clusterKey || '',
        shouldProcess: this.server.shouldProcess === true,
        atlasRedisHost: this.server.atlasRedisHost || '',
        atlasRedisPort: this.server.atlasRedisPort ?? null,
        atlasRedisPassword: this.server.atlasRedisPassword || '',
      });
    } else if (changes['draft'] && this.draft) {
      this.form.patchValue({
        host: this.draft.host || '',
        port: this.draft.port,
        rconport: this.draft.rconport ?? null,
        rconpass: this.draft.rconpass || '',
        mapName: this.draft.mapName,
        clusterKey: this.draft.clusterKey,
        shouldProcess: this.draft.shouldProcess,
        atlasRedisHost: this.draft.atlasRedisHost,
        atlasRedisPort: this.draft.atlasRedisPort,
        atlasRedisPassword: this.draft.atlasRedisPassword || '',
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
    this.submitted.emit(this.readPayload());
  }

  /** Current form values, including incomplete create and import edits. */
  public readDraft(): AtlasImportDraft {
    const value = this.form.getRawValue();

    return {
      game: 'atlas',
      host: value.host || undefined,
      port: readDraftPort(value.port),
      rconport: readDraftPort(value.rconport),
      rconpass: value.rconpass || undefined,
      mapName: value.mapName || '',
      clusterKey: value.clusterKey || '',
      shouldProcess: value.shouldProcess === true,
      atlasRedisHost: value.atlasRedisHost || '',
      atlasRedisPort: readDraftPort(value.atlasRedisPort),
      atlasRedisPassword: value.atlasRedisPassword || undefined,
    };
  }

  public readPayload(): CreateGameServerPayload {
    if (!this.canSubmit) {
      throw new Error('Atlas server form is not submittable');
    }

    const value = this.form.getRawValue();

    return {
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
    };
  }
}

/** Shared number inputs write cleared fields as `''`; treat that like `null`. */
function readDraftPort(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return Number(value);
}
