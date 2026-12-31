import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Observable } from 'rxjs';

import { GameServer } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';
import { ServerListComponent } from '@supremegaming/ui';
import { AsyncPipe } from '@angular/common';

@Component({
    selector: 'supremegaming-space-engineers-overview',
    templateUrl: './space-engineers-overview.component.html',
    styleUrls: ['./space-engineers-overview.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ServerListComponent, AsyncPipe]
})
export class SpaceEngineersOverviewComponent implements OnInit {
  public servers: Observable<Array<GameServer>>;

  constructor(private ss: ServersService) {}

  public ngOnInit() {
    this.servers = this.ss.getServers('space-engineers');
  }
}
