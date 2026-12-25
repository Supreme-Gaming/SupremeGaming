import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { HostServerRecord, RegisteredGameServer } from '@supremegaming/common/interfaces';
import { GameServersService, HostServersService } from '@supremegaming/data-access';
import { HlmButtonImports } from '@supremegaming/ui/helm/button';
import { HlmDialogService } from '@supremegaming/ui/helm/dialog';
import { HlmTableImports } from '@supremegaming/ui/helm/table';

import { ServerImportDialogComponent } from '../server-import-dialog/server-import-dialog.component';

@Component({
  selector: 'supremegaming-admin-servers',
  templateUrl: './servers.component.html',
  styleUrls: ['./servers.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [HlmButtonImports, HlmTableImports, RouterLink],
})
export class AdminServersComponent implements OnInit {
  public servers: RegisteredGameServer[] = [];
  public hosts: HostServerRecord[] = [];

  constructor(
    private readonly gameServers: GameServersService,
    private readonly hostServers: HostServersService,
    private readonly router: Router,
    private readonly dialog: HlmDialogService
  ) {}

  public ngOnInit(): void {
    this.gameServers.getServers().subscribe((servers) => {
      this.servers = servers;
    });
    this.hostServers.getHosts().subscribe((hosts) => {
      this.hosts = hosts;
    });
  }

  public hostLabel(hostId: string): string {
    const host = this.hosts.find((entry) => entry.id === hostId);

    return host?.hostname || host?.agentId || hostId;
  }

  public editServer(serverId: string): void {
    this.router.navigate(['/admin/servers', serverId]);
  }

  public openImport(): void {
    this.dialog.open(ServerImportDialogComponent, { contentClass: 'sm:max-w-xl' });
  }
}
