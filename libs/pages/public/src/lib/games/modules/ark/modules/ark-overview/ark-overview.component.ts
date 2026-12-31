import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Observable } from 'rxjs';

import { GameServer } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';
import { ServerListComponent } from '@supremegaming/ui';
import { AsyncPipe } from '@angular/common';

@Component({
    selector: 'supremegaming-ark-overview',
    templateUrl: './ark-overview.component.html',
    styleUrls: ['./ark-overview.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ServerListComponent, AsyncPipe]
})
export class ArkOverviewComponent implements OnInit {
  public servers: Observable<Array<GameServer>>;

  constructor(private ss: ServersService) {}

  public ngOnInit() {
    this.servers = this.ss.getServers('ark');
  }
}
