import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { DonationService } from '@supremegaming/data-access';
import { ICartItem, IDonationGame, IDonationPackageEvent, ShopService, GamePlatformSelectionComponent, DonationPackageSelectionComponent, DonationRecipientSelectionComponent, DonationSelectionsReviewComponent } from '@supremegaming/ui';
import { HlmAlertImports } from '@supremegaming/ui/helm/alert';

@Component({
    selector: 'supremegaming-donate-paypal',
    templateUrl: './donate-paypal.component.html',
    styleUrls: ['./donate-paypal.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, GamePlatformSelectionComponent, DonationPackageSelectionComponent, DonationRecipientSelectionComponent, DonationSelectionsReviewComponent, AsyncPipe, HlmAlertImports]
})
export class DonatePaypalComponent implements OnInit {
  public selectedGame: Observable<IDonationGame> = this.ss.game;
  public cartItems: Observable<Array<ICartItem>> = this.ss.cart;
  public recipient: Observable<PlayerLookup> = this.ss.recipient;
  public donationsUnavailable = false;
  public donationsLoaded = false;

  constructor(private readonly ss: ShopService, private readonly ds: DonationService) {}

  public ngOnInit() {
    this.ds.donationGames().subscribe({
      next: (games) => {
        this.donationsLoaded = true;
        this.donationsUnavailable = games.length === 0;
      },
      error: () => {
        this.donationsLoaded = true;
        this.donationsUnavailable = true;
      },
    });
  }

  public saveGame(game: IDonationGame) {
    this.ss.saveGame(game);
  }

  public savePackage(pkg: IDonationPackageEvent) {
    this.ss.updateCart(pkg);
  }

  public saveRecipient(recipient: PlayerLookup) {
    this.ss.saveRecipient(recipient);
  }
}
