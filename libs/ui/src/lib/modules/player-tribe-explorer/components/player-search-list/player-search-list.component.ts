import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { UntypedFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { PlayersService } from '@supremegaming/data-access';
import { HlmInputImports } from '@supremegaming/ui/helm/input';

import { AbstractSearchListComponent } from '../abstract-search-list/abstract-search-list.component';
import { PlayerTableComponent } from '../player-table/player-table.component';

@Component({
    selector: 'supremegaming-player-search-list',
    templateUrl: './player-search-list.component.html',
    styleUrls: ['./player-search-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ReactiveFormsModule, PlayerTableComponent, HlmInputImports]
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
