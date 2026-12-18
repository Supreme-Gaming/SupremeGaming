import { Component, OnInit } from '@angular/core';
import { UntypedFormBuilder } from '@angular/forms';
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
  constructor(public readonly fb: UntypedFormBuilder, private readonly ps: PlayersService) {
    super(fb);
  }

  public getData() {
    const { search } = this.form.getRawValue();

    if (this.game === 'atlas') {
      return this.ps.searchPlayersForGame(this.game, search, true).pipe(
        map((players) => players.map((player) => legacyPlayerToLookup(player, this.game)))
      );
    }

    return this.ps.searchPlayers(this.game, search);
  }
}
