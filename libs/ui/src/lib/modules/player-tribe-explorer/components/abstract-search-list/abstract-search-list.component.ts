import { Component, Input, OnDestroy, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { ActivatedRoute, NavigationEnd, NavigationStart, Router } from '@angular/router';
import { Observable, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, filter, startWith, takeUntil } from 'rxjs/operators';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

/** Matches the API default page size. The client omits `limit` and uses this to detect a full page. */
export const SEARCH_PAGE_LIMIT = 25;

@Component({
    template: '',
    changeDetection: ChangeDetectionStrategy.Eager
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

  @Input()
  public label = '';

  public form: UntypedFormGroup;

  public rows: Array<D> = [];

  public loading = false;

  public term = '';

  @ViewChild('results')
  private results?: AbstractResourceTableComponent<D>;

  private hasMore = false;

  private scrollOffset = 0;

  private restoreScroll = false;

  private listPath = '';

  private requestId = 0;

  private readonly destroyed = new Subject<void>();

  constructor(public fb: UntypedFormBuilder, private readonly router: Router, private readonly route: ActivatedRoute) {
    super();
  }

  public ngOnInit() {
    const search = this.route.snapshot.queryParamMap.get('search') ?? '';

    this.form = this.fb.group({
      search,
    });

    this.term = search;
    this.listPath = pathFrom(this.route);

    this.form
      .get('search')
      .valueChanges.pipe(debounceTime(500), startWith(search), distinctUntilChanged(), takeUntil(this.destroyed))
      .subscribe((term: string) => {
        this.term = term;
        this.persistSearch(term);
        this.loadPage(term, 0);
      });

    this.router.events
      .pipe(
        filter(
          (event): event is NavigationStart | NavigationEnd =>
            event instanceof NavigationStart || event instanceof NavigationEnd
        ),
        takeUntil(this.destroyed)
      )
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          this.captureScroll(event.url);
          return;
        }

        this.restoreSearchParam();
        this.restoreListScroll();
      });
  }

  public ngOnDestroy() {
    this.destroyed.next();
    this.destroyed.complete();
  }

  public loadMore(): void {
    if (this.loading || !this.hasMore) {
      return;
    }

    this.loadPage(this.term, this.rows.length);
  }

  public get showEmpty(): boolean {
    return !this.loading && this.rows.length === 0 && (this.term.trim().length > 0 || this.canPage());
  }

  public get showResults(): boolean {
    return this.rows.length > 0 || (this.loading && (this.term.trim().length > 0 || this.canPage()));
  }

  public abstract getPage(term: string, offset: number): Observable<Array<D>>;

  protected canPage(): boolean {
    return true;
  }

  private loadPage(term: string, offset: number): void {
    const requestId = ++this.requestId;

    this.loading = true;

    if (offset === 0) {
      this.rows = [];
      this.hasMore = false;
    }

    this.getPage(term, offset)
      .pipe(takeUntil(this.destroyed))
      .subscribe({
        next: (page) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.rows = offset === 0 ? page : [...this.rows, ...page];
          this.hasMore = this.canPage() && page.length === SEARCH_PAGE_LIMIT;
          this.loading = false;
        },
        error: () => {
          if (requestId !== this.requestId) {
            return;
          }

          this.loading = false;
          this.hasMore = false;
        },
      });
  }

  private captureScroll(targetUrl: string): void {
    if (!this.isListUrlActive() || this.isListPath(targetUrl)) {
      return;
    }

    this.scrollOffset = this.results?.captureScrollOffset() ?? this.scrollOffset;
    this.restoreScroll = true;
  }

  private restoreListScroll(): void {
    if (!this.restoreScroll || !this.isListUrlActive()) {
      return;
    }

    this.restoreScroll = false;
    this.results?.restoreScrollOffset(this.scrollOffset);
  }

  private restoreSearchParam(): void {
    if (!this.form || !this.isListUrlActive()) {
      return;
    }

    this.persistSearch(this.form.get('search').value ?? '');
  }

  private isListUrlActive(): boolean {
    return this.isListPath(this.router.url);
  }

  private isListPath(url: string): boolean {
    const path = url.split(/[?#]/)[0].replace(/^\//, '');

    return path === this.listPath;
  }

  private persistSearch(term: string) {
    const next = term.trim() === '' ? null : term;
    const current = new URLSearchParams(this.router.url.split('?')[1] ?? '').get('search');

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

function pathFrom(route: ActivatedRoute): string {
  return route.snapshot.pathFromRoot
    .flatMap((snapshot) => snapshot.url.map((segment) => segment.path))
    .filter((segment) => segment.length > 0)
    .join('/');
}
