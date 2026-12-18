import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, of, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, shareReplay, startWith, switchMap, takeUntil, tap } from 'rxjs/operators';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
  template: '',
})
export abstract class AbstractSearchListComponent<D> extends AbstractResourceTableComponent<D> implements OnInit, OnDestroy {
  /**
   * Game to restrict player search to. This value is included to the http
   * request so the receiving API must support it.
   */
  @Input()
  public game: string;

  @Input()
  public placeholder: string;

  public form: UntypedFormGroup;

  public searchData: Observable<Array<D>>;

  public searchTerm: Observable<string>;

  private readonly destroyed = new Subject<void>();

  constructor(public fb: UntypedFormBuilder, private readonly router: Router, private readonly route: ActivatedRoute) {
    super();
  }

  public ngOnInit() {
    const search = this.route.snapshot.queryParamMap.get('search') ?? '';

    this.form = this.fb.group({
      search,
    });

    this.searchTerm = this.form.get('search').valueChanges.pipe(
      debounceTime(500),
      startWith(search),
      distinctUntilChanged(),
      takeUntil(this.destroyed),
      tap((term: string) => this.persistSearch(term)),
      shareReplay()
    );

    this.searchData = this.searchTerm.pipe(
      switchMap((term) => {
        if (term.trim() === '') {
          return of(null);
        }

        return this.getData();
      }),
      shareReplay()
    );
  }

  public ngOnDestroy() {
    this.destroyed.next();
    this.destroyed.complete();
  }

  public abstract getData(): Observable<Array<D>>;

  private persistSearch(term: string) {
    const next = term.trim() === '' ? null : term;
    const current = this.route.snapshot.queryParamMap.get('search');

    if (current === next) {
      return;
    }

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: next },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
