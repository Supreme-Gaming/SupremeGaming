import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { UntypedFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { PlayersService } from '@supremegaming/data-access';

import { AbstractSearchListComponent } from '../abstract-search-list/abstract-search-list.component';
import { PlayerTableComponent } from '../player-table/player-table.component';
import { CardComponent } from '../../../layout/components/card/card.component';
import { InputComponent } from '../../../forms/components/input/input.component';

@Component({
    selector: 'supremegaming-player-search-list',
    templateUrl: './player-search-list.component.html',
    styleUrls: ['./player-search-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ReactiveFormsModule, PlayerTableComponent, CardComponent, InputComponent]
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
    return this.ps.searchPlayers(this.game, term, offset);
  }
}
