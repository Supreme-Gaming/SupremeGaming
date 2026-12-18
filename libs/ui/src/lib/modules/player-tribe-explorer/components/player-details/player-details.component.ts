import { Component, Input, OnInit } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, shareReplay, switchMap } from 'rxjs/operators';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { PlayersService } from '@supremegaming/data-access';

import { legacyPlayerToLookup } from '../../legacy-lookup';
import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
  selector: 'supremegaming-player-details',
  templateUrl: './player-details.component.html',
  styleUrls: ['./player-details.component.scss'],
})
export class PlayerDetailsComponent extends AbstractResourceTableComponent<PlayerLookup> implements OnInit {
  @Input()
  public playerId: Observable<string>;

  @Input()
  public game: string;

  public player: Observable<PlayerLookup | null>;
  public entities: Observable<Array<PlayerLookup>>;

  constructor(private readonly ps: PlayersService) {
    super();
  }

  public ngOnInit(): void {
    this.player = this.playerId.pipe(
      switchMap((id) => {
        if (this.game === 'atlas') {
          return this.ps.searchPlayersForGame(this.game, id).pipe(
            map((players) => (players[0] ? legacyPlayerToLookup(players[0], this.game) : null))
          );
        }

        return this.ps.getPlayer(id);
      }),
      shareReplay()
    );

    this.entities = this.player.pipe(
      switchMap((player) => {
        if (!player?.steamId) {
          return of([]);
        }

        if (this.game === 'atlas') {
          return this.ps.searchPlayersForGame(this.game, player.steamId, true).pipe(
            map((players) =>
              players
                .filter((item) => (item.Guid ? item.Guid : String(item.Id)) !== player.id)
                .map((item) => legacyPlayerToLookup(item, this.game))
            )
          );
        }

        return this.ps.searchPlayersBySteamId(this.game, player.steamId).pipe(
          map((players) => players.filter((item) => item.id !== player.id))
        );
      }),
      shareReplay()
    );
  }
}
