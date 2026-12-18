import { Component, Input, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { map, shareReplay, switchMap } from 'rxjs/operators';

import { PlayerLookup, TribeLookup } from '@supremegaming/common/interfaces';
import { TribesService } from '@supremegaming/data-access';

import { legacyTribeToLookup } from '../../legacy-lookup';
import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
  selector: 'supremegaming-tribe-details',
  templateUrl: './tribe-details.component.html',
  styleUrls: ['../player-details/player-details.component.scss', './tribe-details.component.scss'],
})
export class TribeDetailsComponent extends AbstractResourceTableComponent<TribeLookup> implements OnInit {
  @Input()
  public tribeId: Observable<string>;

  @Input()
  public game: string;

  public tribe: Observable<TribeLookup | null>;
  public tribeOwner: Observable<PlayerLookup | undefined>;
  public tribeMembers: Observable<Array<PlayerLookup>>;

  constructor(private readonly ts: TribesService) {
    super();
  }

  public ngOnInit(): void {
    this.tribe = this.tribeId.pipe(
      switchMap((id) => {
        if (this.game === 'atlas') {
          return this.ts.searchTribesForGame(this.game, id).pipe(
            map((tribes) => (tribes[0] ? legacyTribeToLookup(tribes[0], this.game) : null))
          );
        }

        return this.ts.getTribe(id);
      }),
      shareReplay()
    );

    this.tribeMembers = this.tribe.pipe(map((tribe) => tribe?.members ?? []));

    this.tribeOwner = this.tribe.pipe(
      map((tribe) => tribe?.members?.find((member) => member.playerId === tribe.ownerId))
    );
  }
}
