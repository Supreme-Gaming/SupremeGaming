import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';

import { GameServer } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';

import { explorerGame } from '../../explorer-game';

@Component({
    selector: 'supremegaming-ark-online-list',
    templateUrl: './ark-online-list.component.html',
    styleUrls: ['./ark-online-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ArkOnlineListComponent implements OnInit {
  public game: string;
  public servers: Observable<Array<GameServer>>;

  constructor(private readonly route: ActivatedRoute, private readonly ps: ServersService) {
    this.game = explorerGame(route);
  }

  public ngOnInit() {
    this.servers = this.ps.getServers('ark');
  }
}
