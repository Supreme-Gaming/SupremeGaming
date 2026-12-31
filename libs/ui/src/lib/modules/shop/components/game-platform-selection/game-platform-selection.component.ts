import { Component, EventEmitter, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { catchError, of } from 'rxjs';

import { DonationService } from '@supremegaming/data-access';

import { IDonationGame } from '../../interfaces/shop.interfaces';
import { CardComponent } from '../../../layout/components/card/card.component';

const DONATION_GAME_CARDS: Record<string, IDonationGame> = {
  atlas: { name: 'ATLAS', iconPath: 'assets/images/games/atlas.png', game: 'atlas' },
  'ark-evolved': { name: 'Ark', iconPath: 'assets/images/games/ark.png', game: 'ark-evolved' },
  'ark-ascended': { name: 'ARK: Survival Ascended', iconPath: 'assets/images/games/ark-asa.png', game: 'ark-ascended' },
};

@Component({
    selector: 'supremegaming-game-platform-selection',
    templateUrl: './game-platform-selection.component.html',
    styleUrls: ['./game-platform-selection.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [CardComponent]
})
export class GamePlatformSelectionComponent implements OnInit {
  @Output() public gameSelected = new EventEmitter<IDonationGame>();

  @Input() public savedGame: IDonationGame;

  public games: Array<IDonationGame> = [];

  constructor(private readonly donationService: DonationService) {}

  public ngOnInit() {
    this.donationService
      .donationGames()
      .pipe(catchError(() => of([])))
      .subscribe((availableGames) => {
        this.games = availableGames.map((availableGame) => DONATION_GAME_CARDS[availableGame.game]);
      });
  }

  public setActiveGame(game: IDonationGame) {
    this.gameSelected.emit(game);
  }
}
