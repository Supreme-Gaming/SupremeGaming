import { Component, OnInit, ViewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { CreateGameServerPayload, HostServerRecord, RegisteredGameServer } from '@supremegaming/common/interfaces';
import { SessionService } from '@supremegaming/common/ngx/auth';
import { GameServersService, HostServersService } from '@supremegaming/data-access';

import { ArkServerFormComponent } from './ark-server-form.component';

type AdminGame = 'ark-ascended' | 'ark-evolved' | 'atlas';

@Component({
  selector: 'supremegaming-admin-servers',
  templateUrl: './servers.component.html',
  styleUrls: ['./servers.component.scss'],
})
export class AdminServersComponent implements OnInit {
  public servers: RegisteredGameServer[] = [];
  public hosts: HostServerRecord[] = [];
  public selectedGame: AdminGame | '' = '';
  public canCreate = false;
  public errorMessage = '';

  @ViewChild(ArkServerFormComponent)
  public arkFormComponent?: ArkServerFormComponent;

  constructor(
    private readonly gameServers: GameServersService,
    private readonly hostServers: HostServersService,
    private readonly sessions: SessionService
  ) {}

  public get arkForm() {
    return this.arkFormComponent?.form;
  }

  public ngOnInit(): void {
    this.reload();
    this.sessions.current().subscribe((session) => {
      this.canCreate = session?.permissions.includes('server.create') === true;
    });
  }

  public selectGame(game: AdminGame): void {
    this.selectedGame = game;
    this.errorMessage = '';
  }

  public get arkGame(): 'ark-ascended' | 'ark-evolved' {
    if (this.selectedGame === 'ark-evolved') {
      return 'ark-evolved';
    }

    return 'ark-ascended';
  }

  public hostLabel(hostId: string): string {
    const host = this.hosts.find((entry) => entry.id === hostId);

    return host?.hostname || host?.agentId || hostId;
  }

  public createServer(payload: CreateGameServerPayload): void {
    this.errorMessage = '';
    this.gameServers.createServer(payload).subscribe({
      next: () => this.reload(),
      error: (error: HttpErrorResponse) => {
        this.errorMessage = error.error?.message || error.message || 'Unable to create server';
      },
    });
  }

  private reload(): void {
    this.gameServers.getServers().subscribe((servers) => {
      this.servers = servers;
    });
    this.hostServers.getHosts().subscribe((hosts) => {
      this.hosts = hosts;
    });
  }
}
