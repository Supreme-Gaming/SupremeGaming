import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Observable } from 'rxjs';

import { ICartItem, IDonationGame, IDonationPackageEvent, ShopService } from '@supremegaming/ui';
import { PlayerLookup } from '@supremegaming/common/interfaces';
import { DonationService } from '@supremegaming/data-access';

@Component({
    selector: 'supremegaming-donate-paypal',
    templateUrl: './donate-paypal.component.html',
    styleUrls: ['./donate-paypal.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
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
