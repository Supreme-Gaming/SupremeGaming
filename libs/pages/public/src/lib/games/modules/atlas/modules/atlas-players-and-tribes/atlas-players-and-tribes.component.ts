import { Component, ChangeDetectionStrategy, DestroyRef, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';

import { HlmTabsImports } from '@supremegaming/ui/helm/tabs';

@Component({
    selector: 'supremegaming-atlas-players-and-tribes',
    templateUrl: './atlas-players-and-tribes.component.html',
    styleUrls: ['./atlas-players-and-tribes.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, RouterOutlet, HlmTabsImports]
})
export class AtlasPlayersAndTribesComponent implements OnInit {
  public activeTab = 'online';

  constructor(
    private readonly router: Router,
    private readonly destroyRef: DestroyRef
  ) {}

  public ngOnInit(): void {
    this.syncTab(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.syncTab(event.urlAfterRedirects);
      });
  }

  private syncTab(url: string): void {
    if (url.includes('/pathfinders')) {
      this.activeTab = 'pathfinders';
      return;
    }

    if (url.includes('/companies')) {
      this.activeTab = 'companies';
      return;
    }

    this.activeTab = 'online';
  }

  /** Opens the focused explorer tab the same way a click does. */
  public openFocusedTab(event: Event): void {
    const trigger = (event.target as HTMLElement | null)?.closest('a');

    if (!trigger) {
      return;
    }

    event.preventDefault();
    trigger.click();
  }
}
