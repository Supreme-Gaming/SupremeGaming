import { Dialog } from '@angular/cdk/dialog';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { HostServerRecord, RegisteredGameServer } from '@supremegaming/common/interfaces';
import { GameServersService, HostServersService } from '@supremegaming/data-access';
import {
  ButtonComponent,
  CardGroupComponent,
  CardGroupHeaderComponent,
  DataTableCellDirective,
  DataTableColumn,
  DataTableComponent,
} from '@supremegaming/ui';

import { ServerImportDialogComponent } from '../server-import-dialog/server-import-dialog.component';

@Component({
  selector: 'supremegaming-admin-servers',
  templateUrl: './servers.component.html',
  styleUrls: ['./servers.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ButtonComponent,
    CardGroupComponent,
    CardGroupHeaderComponent,
    DataTableComponent,
    DataTableCellDirective,
    RouterLink,
  ],
})
export class AdminServersComponent implements OnInit {
  public servers: RegisteredGameServer[] = [];
  public hosts: HostServerRecord[] = [];
  public readonly columns: DataTableColumn[] = [
    { key: 'mapName', label: 'Map' },
    { key: 'game', label: 'Game' },
    { key: 'port', label: 'Port' },
    { key: 'host', label: 'Host' },
  ];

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

  public editServerRow(server: RegisteredGameServer): void {
    this.editServer(server.id);
  }

  public openImport(): void {
    this.dialog.open(ServerImportDialogComponent);
  }
}
