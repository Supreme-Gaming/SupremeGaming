import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, shareReplay, switchMap } from 'rxjs/operators';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { PlayersService } from '@supremegaming/data-access';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';
import { RouterLink } from '@angular/router';
import { PlayerTableComponent } from '../player-table/player-table.component';
import { CardComponent } from '../../../layout/components/card/card.component';
import { AsyncPipe, DatePipe } from '@angular/common';

@Component({
    selector: 'supremegaming-player-details',
    templateUrl: './player-details.component.html',
    styleUrls: ['./player-details.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, PlayerTableComponent, CardComponent, AsyncPipe, DatePipe]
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
      switchMap((id) => this.ps.getPlayer(id)),
      shareReplay()
    );

    this.entities = this.player.pipe(
      switchMap((player) => {
        if (!player?.steamId) {
          return of([]);
        }

        return this.ps
          .searchPlayersBySteamId(this.game, player.steamId)
          .pipe(map((players) => players.filter((item) => item.id !== player.id)));
      }),
      shareReplay()
    );
  }
}
