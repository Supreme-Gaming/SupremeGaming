import { Component, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';

import { HlmTabsImports } from '@supremegaming/ui/helm/tabs';


@Component({
    selector: 'supremegaming-ark-players-and-tribes',
    templateUrl: './ark-players-and-tribes.component.html',
    styleUrls: ['./ark-players-and-tribes.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, RouterOutlet, HlmTabsImports]
})
export class ArkPlayersAndTribesComponent implements OnInit {
  public activeTab = 'online';

  constructor(private readonly router: Router) {}

  public ngOnInit(): void {
    this.syncTab(this.router.url);
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)).subscribe((event) => {
      this.syncTab(event.urlAfterRedirects);
    });
  }

  private syncTab(url: string): void {
    if (url.includes('/survivors')) {
      this.activeTab = 'survivors';
      return;
    }

    if (url.includes('/tribes')) {
      this.activeTab = 'tribes';
      return;
    }

    this.activeTab = 'online';
  }
}
