import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { from, Observable } from 'rxjs';
import { mergeMap, scan } from 'rxjs/operators';

import { GameServer, PlayerLookup } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';
import { PlayerTableComponent } from '../player-table/player-table.component';
import { CardComponent } from '../../../layout/components/card/card.component';
import { AsyncPipe } from '@angular/common';

@Component({
    selector: 'supremegaming-online-player-list',
    templateUrl: './online-player-list.component.html',
    styleUrls: ['./online-player-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [PlayerTableComponent, CardComponent, AsyncPipe]
})
export class OnlinePlayerListComponent extends AbstractResourceTableComponent<PlayerLookup> implements OnInit {
  @Input()
  public servers: Array<GameServer>;

  @Input()
  public game: string;

  public players: Observable<Array<PlayerLookup>>;

  constructor(private readonly ss: ServersService) {
    super();
  }

  public ngOnInit() {
    this.players = from(this.servers).pipe(
      mergeMap((server) => this.ss.getOnlinePlayers(server)),
      scan((acc, curr) => {
        const newPlayersNotInList = curr.filter((player) => {
          return acc.find((existing) => existing.steamId === player.steamId) === undefined;
        });

        return [...acc, ...newPlayersNotInList];
      }, [] as Array<PlayerLookup>)
    );
  }
}
