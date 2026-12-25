import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewChecked, Component, OnDestroy, OnInit, QueryList, ViewChild, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import {
  AdminGameServerRecord,
  CreateGameServerPayload,
  HostServerRecord,
  UpdateGameServerPayload,
} from '@supremegaming/common/interfaces';
import { SessionService } from '@supremegaming/common/ngx/auth';
import { GameServersService, HostServersService } from '@supremegaming/data-access';
import { HlmAccordionImports } from '@supremegaming/ui/helm/accordion';
import { HlmAlertImports } from '@supremegaming/ui/helm/alert';
import { HlmButtonImports } from '@supremegaming/ui/helm/button';

import { AtlasImportDraft } from '../../atlas-grid-import';
import { AtlasImportSession } from '../../atlas-import.session';
import { ArkServerFormComponent } from '../ark-server-form/ark-server-form.component';
import { AtlasServerFormComponent } from '../atlas-server-form/atlas-server-form.component';
import { AdminGame, AdminGameTypeSelectComponent } from '../game-type-select/game-type-select.component';

@Component({
  selector: 'supremegaming-admin-server-form',
  templateUrl: './server-form.component.html',
  styleUrls: ['./server-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    HlmAccordionImports,
    HlmAlertImports,
    HlmButtonImports,
    AtlasServerFormComponent,
    AdminGameTypeSelectComponent,
    ArkServerFormComponent,
  ],
})
export class AdminServerFormComponent implements OnInit, AfterViewChecked, OnDestroy {
  @ViewChildren(AtlasServerFormComponent)
  public atlasForms?: QueryList<AtlasServerFormComponent>;

  @ViewChild(ArkServerFormComponent)
  public arkForm?: ArkServerFormComponent;

  public hosts: HostServerRecord[] = [];
  public server?: AdminGameServerRecord;
  public selectedGame: AdminGame | '' = '';
  public isCreate = true;
  public isImport = false;
  public importDrafts: AtlasImportDraft[] = [];
  public createValues: Record<string, unknown> | null = null;
  public canSave = false;
  public sessionReady = false;
  public errorMessage = '';

  private formWatch = new Subscription();
  private boundFormCount = -1;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly gameServers: GameServersService,
    private readonly hostServers: HostServersService,
    private readonly sessions: SessionService,
    private readonly importSession: AtlasImportSession
  ) {}

  public ngOnInit(): void {
    const serverId = this.route.snapshot.paramMap.get('id');
    this.isCreate = serverId == null;
    this.importDrafts = [];
    this.isImport = false;

    this.hostServers.getHosts().subscribe((hosts) => {
      this.hosts = hosts;
    });

    this.sessions.current().subscribe((session) => {
      const permission = this.isCreate ? 'server.create' : 'server.update';
      this.canSave = session?.permissions.includes(permission) === true;
      this.sessionReady = true;
    });

    if (serverId) {
      this.gameServers.getAdminServer(serverId).subscribe({
        next: (server) => {
          this.server = server;
          this.selectedGame = this.asAdminGame(server.game);
        },
        error: () => {
          this.router.navigate(['/admin/servers']);
        },
      });
      return;
    }

    const drafts = this.importSession.getDrafts();

    if (drafts.length > 0) {
      this.isImport = true;
      this.importDrafts = drafts;
      return;
    }

    if (this.route.snapshot.queryParamMap.get('import') === 'atlas') {
      this.router.navigate(['/admin/servers']);
      return;
    }

    const createDraft = this.importSession.getCreateDraft();

    if (createDraft) {
      this.selectedGame = createDraft.game;
      this.createValues = createDraft.values;
    }
  }

  public ngAfterViewChecked(): void {
    const formCount = (this.atlasForms?.length ?? 0) + (this.arkForm ? 1 : 0);

    if (formCount === this.boundFormCount) {
      return;
    }

    this.boundFormCount = formCount;
    this.watchDraftForms();
  }

  public ngOnDestroy(): void {
    this.formWatch.unsubscribe();
  }

  private watchDraftForms(): void {
    this.formWatch.unsubscribe();
    this.formWatch = new Subscription();

    this.atlasForms?.forEach((form) => {
      this.formWatch.add(form.form.valueChanges.subscribe(() => this.persistCurrentDraft()));
    });

    if (this.arkForm) {
      this.formWatch.add(this.arkForm.form.valueChanges.subscribe(() => this.persistCurrentDraft()));
    }
  }

  private persistCurrentDraft(): void {
    if (!this.isCreate) {
      return;
    }

    if (this.isImport && this.atlasForms) {
      if (this.atlasForms.length !== this.importDrafts.length) {
        return;
      }

      this.importSession.setDrafts(this.atlasForms.map((form) => form.readDraft()));
      return;
    }

    const form = this.selectedGame === 'atlas' ? this.atlasForms?.first : this.arkForm;

    if (!form) {
      return;
    }

    this.importSession.setCreateDraft({
      game: this.selectedGame,
      values: form.form.getRawValue(),
    });
  }

  public get arkGame(): 'ark-ascended' | 'ark-evolved' {
    if (this.selectedGame === 'ark-evolved') {
      return 'ark-evolved';
    }

    return 'ark-ascended';
  }

  public get canSaveImport(): boolean {
    if (!this.canSave || !this.atlasForms || this.atlasForms.length === 0) {
      return false;
    }

    return this.atlasForms.toArray().every((form) => form.canSubmit);
  }

  public selectGame(game: AdminGame | ''): void {
    this.selectedGame = game;
    this.errorMessage = '';

    if (this.isCreate && !this.isImport) {
      this.importSession.setCreateDraft({
        game,
        values: this.createValues ?? {},
      });
    }
  }

  public saveServer(payload: CreateGameServerPayload | UpdateGameServerPayload): void {
    this.errorMessage = '';

    if (this.isCreate) {
      this.gameServers.createServer(this.asCreatePayload(payload)).subscribe({
        next: () => {
          this.importSession.clearAll();
          this.router.navigate(['/admin/servers']);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage = error.error?.message || error.message || 'Unable to create server';
        },
      });
      return;
    }

    if (!this.server) {
      throw new Error('Admin server record is required to save edits');
    }

    const update: UpdateGameServerPayload = { ...payload };

    if (!update.rconpass) {
      delete update.rconpass;
    }

    this.gameServers.updateServer(this.server.id, update).subscribe({
      next: () => this.router.navigate(['/admin/servers']),
      error: (error: HttpErrorResponse) => {
        this.errorMessage = error.error?.message || error.message || 'Unable to update server';
      },
    });
  }

  public saveImportedServers(): void {
    if (!this.atlasForms || !this.canSaveImport) {
      throw new Error('Imported Atlas servers are not ready to save');
    }

    this.errorMessage = '';
    const servers = this.atlasForms.map((form) => this.asCreatePayload(form.readPayload()));

    this.gameServers.createServers({ servers }).subscribe({
      next: () => {
        this.importSession.clearAll();
        this.router.navigate(['/admin/servers']);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = error.error?.message || error.message || 'Unable to create servers';
      },
    });
  }

  public cancel(): void {
    if (this.isCreate) {
      this.importSession.clearAll();
    }

    this.router.navigate(['/admin/servers']);
  }

  private asAdminGame(game: string): AdminGame {
    if (game === 'ark-ascended' || game === 'ark-evolved' || game === 'atlas') {
      return game;
    }

    throw new Error(`Unsupported game type: ${game}`);
  }

  private asCreatePayload(payload: CreateGameServerPayload | UpdateGameServerPayload): CreateGameServerPayload {
    if (
      typeof payload.host !== 'string' ||
      typeof payload.port !== 'number' ||
      typeof payload.rconport !== 'number' ||
      typeof payload.game !== 'string' ||
      typeof payload.rconpass !== 'string' ||
      payload.rconpass.length === 0
    ) {
      throw new Error('Create server payload is missing required values');
    }

    return {
      host: payload.host,
      port: payload.port,
      rconport: payload.rconport,
      game: payload.game,
      rconpass: payload.rconpass,
      mapName: payload.mapName,
      clusterKey: payload.clusterKey,
      shouldProcess: payload.shouldProcess,
      serverDirectory: payload.serverDirectory,
      serverAltDir: payload.serverAltDir,
      atlasRedisHost: payload.atlasRedisHost,
      atlasRedisPort: payload.atlasRedisPort,
      atlasRedisPassword: payload.atlasRedisPassword,
    };
  }
}
