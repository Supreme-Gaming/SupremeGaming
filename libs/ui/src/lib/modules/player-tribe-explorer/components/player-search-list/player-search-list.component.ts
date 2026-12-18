import { Component, OnInit } from '@angular/core';
import { UntypedFormBuilder } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { PlayersService } from '@supremegaming/data-access';

import { legacyPlayerToLookup } from '../../legacy-lookup';
import { AbstractSearchListComponent } from '../abstract-search-list/abstract-search-list.component';

@Component({
  selector: 'supremegaming-player-search-list',
  templateUrl: './player-search-list.component.html',
  styleUrls: ['./player-search-list.component.scss'],
})
export class PlayerSearchListComponent extends AbstractSearchListComponent<PlayerLookup> implements OnInit {
  constructor(
    public readonly fb: UntypedFormBuilder,
    router: Router,
    route: ActivatedRoute,
    private readonly ps: PlayersService
  ) {
    super(fb, router, route);
  }

  public getPage(term: string, offset: number): Observable<Array<PlayerLookup>> {
    if (this.game === 'atlas') {
      if (term.trim() === '') {
        return of([]);
      }

      return this.ps
        .searchPlayersForGame(this.game, term, true)
        .pipe(map((players) => players.map((player) => legacyPlayerToLookup(player, this.game))));
    }

    return this.ps.searchPlayers(this.game, term, offset);
  }
}
