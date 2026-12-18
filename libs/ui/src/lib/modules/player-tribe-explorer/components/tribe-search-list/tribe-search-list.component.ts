import { Component, OnInit } from '@angular/core';
import { UntypedFormBuilder } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';

import { TribeLookup } from '@supremegaming/common/interfaces';
import { TribesService } from '@supremegaming/data-access';

import { legacyTribeToLookup } from '../../legacy-lookup';
import { AbstractSearchListComponent } from '../abstract-search-list/abstract-search-list.component';

@Component({
  selector: 'supremegaming-tribe-search-list',
  templateUrl: './tribe-search-list.component.html',
  styleUrls: ['./tribe-search-list.component.scss'],
})
export class TribeSearchListComponent extends AbstractSearchListComponent<TribeLookup> implements OnInit {
  constructor(
    public readonly fb: UntypedFormBuilder,
    router: Router,
    route: ActivatedRoute,
    public readonly ts: TribesService
  ) {
    super(fb, router, route);
  }

  public getPage(term: string, offset: number): Observable<Array<TribeLookup>> {
    if (this.game === 'atlas') {
      if (term.trim() === '') {
        return of([]);
      }

      return this.ts
        .searchTribesForGame(this.game, term)
        .pipe(map((tribes) => tribes.map((tribe) => legacyTribeToLookup(tribe, this.game))));
    }

    return this.ts.searchTribes(this.game, term, offset);
  }
}
