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

import { AtlasImportDraft } from '../../atlas-grid-import';

import {
  mongoIdValidator,
  optionalClusterKeyValidator,
  optionalPortValidator,
  requiredPortValidators,
} from '../../validators/server-form.validators';

@Component({
  selector: 'supremegaming-atlas-server-form',
  templateUrl: './atlas-server-form.component.html',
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
  public submitted = new EventEmitter<CreateGameServerPayload | UpdateGameServerPayload>();

  @Output()
  public cancelled = new EventEmitter<void>();

  private static nextId = 0;
  public readonly fieldId = `atlas-server-form-${AtlasServerFormComponent.nextId++}`;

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
        rconpass: '',
        mapName: this.server.mapName || '',
        clusterKey: this.server.clusterKey || '',
        shouldProcess: this.server.shouldProcess === true,
        atlasRedisHost: this.server.atlasRedisHost || '',
        atlasRedisPort: this.server.atlasRedisPort ?? null,
        atlasRedisPassword: this.server.atlasRedisPassword || '',
      });
      this.form.controls.rconpass.clearValidators();
      this.form.controls.rconpass.updateValueAndValidity({ emitEvent: false });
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
      port: value.port == null ? null : Number(value.port),
      rconport: value.rconport == null ? null : Number(value.rconport),
      rconpass: value.rconpass || undefined,
      mapName: value.mapName || '',
      clusterKey: value.clusterKey || '',
      shouldProcess: value.shouldProcess === true,
      atlasRedisHost: value.atlasRedisHost || '',
      atlasRedisPort: value.atlasRedisPort == null ? null : Number(value.atlasRedisPort),
      atlasRedisPassword: value.atlasRedisPassword || undefined,
    };
  }

  public readPayload(): CreateGameServerPayload | UpdateGameServerPayload {
    if (!this.canSubmit) {
      throw new Error('Atlas server form is not submittable');
    }

    const value = this.form.getRawValue();
    const payload: CreateGameServerPayload | UpdateGameServerPayload = {
      host: value.host as string,
      port: Number(value.port),
      rconport: Number(value.rconport),
      game: 'atlas',
      mapName: value.mapName || undefined,
      clusterKey: value.clusterKey || undefined,
      shouldProcess: value.shouldProcess === true,
      atlasRedisHost: value.atlasRedisHost || undefined,
      atlasRedisPort: value.atlasRedisPort ? Number(value.atlasRedisPort) : undefined,
      atlasRedisPassword: value.atlasRedisPassword || undefined,
    };

    if (!this.server || value.rconpass) {
      payload.rconpass = value.rconpass as string;
    }

    return payload;
  }
}
