import { Component, Input, OnInit } from '@angular/core';
import { from, Observable } from 'rxjs';
import { map, mergeMap, scan } from 'rxjs/operators';

import { GameServer, PlayerLookup } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';

import { legacyOnlinePlayerToLookup } from '../../legacy-lookup';
import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
  selector: 'supremegaming-online-player-list',
  templateUrl: './online-player-list.component.html',
  styleUrls: ['./online-player-list.component.scss'],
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
      mergeMap((server) => {
        return this.ss.getOnlinePlayers(server).pipe(
          map((players) => players.map((player) => legacyOnlinePlayerToLookup(player, this.game)))
        );
      }),
      scan((acc, curr) => {
        const newPlayersNotInList = curr.filter((player) => {
          return acc.find((existing) => existing.steamId === player.steamId) === undefined;
        });

        return [...acc, ...newPlayersNotInList];
      }, [] as Array<PlayerLookup>)
    );
  }
}
