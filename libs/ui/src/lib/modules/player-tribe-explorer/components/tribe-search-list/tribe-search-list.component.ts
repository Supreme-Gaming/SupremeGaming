import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { UntypedFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';

import { TribeLookup } from '@supremegaming/common/interfaces';
import { TribesService } from '@supremegaming/data-access';
import { HlmInputImports } from '@supremegaming/ui/helm/input';

import { AbstractSearchListComponent } from '../abstract-search-list/abstract-search-list.component';
import { TribeTableComponent } from '../tribe-table/tribe-table.component';

@Component({
    selector: 'supremegaming-tribe-search-list',
    templateUrl: './tribe-search-list.component.html',
    styleUrls: ['./tribe-search-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ReactiveFormsModule, TribeTableComponent, HlmInputImports]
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
    return this.ts.searchTribes(this.game, term, offset);
  }
}
