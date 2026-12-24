import { Dialog } from '@angular/cdk/dialog';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { HostServerRecord, RegisteredGameServer } from '@supremegaming/common/interfaces';
import { GameServersService, HostServersService } from '@supremegaming/data-access';

import { ServerImportDialogComponent } from '../server-import-dialog/server-import-dialog.component';
import { ButtonComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-admin-servers',
    templateUrl: './servers.component.html',
    styleUrls: ['./servers.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ButtonComponent, RouterLink]
})
export class AdminServersComponent implements OnInit {
  public servers: RegisteredGameServer[] = [];
  public hosts: HostServerRecord[] = [];

  constructor(
    private readonly gameServers: GameServersService,
    private readonly hostServers: HostServersService,
    private readonly router: Router,
    private readonly dialog: Dialog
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
    this.dialog.open(ServerImportDialogComponent);
  }
}
