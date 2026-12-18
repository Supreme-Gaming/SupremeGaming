import { Component, OnInit } from '@angular/core';
import { UntypedFormBuilder } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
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

  public getData() {
    const { search } = this.form.getRawValue();

    if (this.game === 'atlas') {
      return this.ts
        .searchTribesForGame(this.game, search)
        .pipe(map((tribes) => tribes.map((tribe) => legacyTribeToLookup(tribe, this.game))));
    }

    return this.ts.searchTribes(this.game, search);
  }
}
