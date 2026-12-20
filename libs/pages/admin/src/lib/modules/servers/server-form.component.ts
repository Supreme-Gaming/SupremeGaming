import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import {
  AdminGameServerRecord,
  CreateGameServerPayload,
  HostServerRecord,
  UpdateGameServerPayload,
} from '@supremegaming/common/interfaces';
import { SessionService } from '@supremegaming/common/ngx/auth';
import { GameServersService, HostServersService } from '@supremegaming/data-access';

type AdminGame = 'ark-ascended' | 'ark-evolved' | 'atlas';

@Component({
  selector: 'supremegaming-admin-server-form',
  templateUrl: './server-form.component.html',
  styleUrls: ['./server-form.component.scss'],
})
export class AdminServerFormComponent implements OnInit {
  public hosts: HostServerRecord[] = [];
  public server?: AdminGameServerRecord;
  public selectedGame: AdminGame | '' = '';
  public isCreate = true;
  public canSave = false;
  public sessionReady = false;
  public errorMessage = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly gameServers: GameServersService,
    private readonly hostServers: HostServersService,
    private readonly sessions: SessionService
  ) {}

  public ngOnInit(): void {
    const serverId = this.route.snapshot.paramMap.get('id');
    this.isCreate = serverId == null;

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
    }
  }

  public get arkGame(): 'ark-ascended' | 'ark-evolved' {
    if (this.selectedGame === 'ark-evolved') {
      return 'ark-evolved';
    }

    return 'ark-ascended';
  }

  public selectGame(game: AdminGame): void {
    this.selectedGame = game;
    this.errorMessage = '';
  }

  public saveServer(payload: CreateGameServerPayload): void {
    this.errorMessage = '';

    if (this.isCreate) {
      this.gameServers.createServer(payload).subscribe({
        next: () => this.router.navigate(['/admin/servers']),
        error: (error: HttpErrorResponse) => {
          this.errorMessage = error.error?.message || error.message || 'Unable to create server';
        },
      });
      return;
    }

    if (!this.server) {
      throw new Error('Admin server record is required to save edits');
    }

    const update: UpdateGameServerPayload = payload;
    this.gameServers.updateServer(this.server.id, update).subscribe({
      next: () => this.router.navigate(['/admin/servers']),
      error: (error: HttpErrorResponse) => {
        this.errorMessage = error.error?.message || error.message || 'Unable to update server';
      },
    });
  }

  public cancel(): void {
    this.router.navigate(['/admin/servers']);
  }

  private asAdminGame(game: string): AdminGame {
    if (game === 'ark-ascended' || game === 'ark-evolved' || game === 'atlas') {
      return game;
    }

    throw new Error(`Unsupported game type: ${game}`);
  }
}
