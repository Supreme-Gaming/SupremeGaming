import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { map, switchMap, debounceTime, distinctUntilChanged, shareReplay, withLatestFrom, tap } from 'rxjs/operators';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { PlayersService } from '@supremegaming/data-access';
import { RouterLinkActive, RouterLink } from '@angular/router';
import { BehaviorSubject, iif, merge, Observable, of, Subscription } from 'rxjs';

import { ComboboxComponent, ComboboxOption } from '../../../forms/components/combobox/combobox.component';

@Component({
  selector: 'supremegaming-donation-recipient-selection',
  templateUrl: './donation-recipient-selection.component.html',
  styleUrls: ['./donation-recipient-selection.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLinkActive, RouterLink, ReactiveFormsModule, ComboboxComponent],
})
export class DonationRecipientSelectionComponent implements OnInit, OnDestroy {
  @Input()
  public game: string;

  @Input()
  public clearSearchOnInvalidation = false;

  @Output()
  public selectedRecipient: EventEmitter<PlayerLookup> = new EventEmitter();

  public searchTerm: FormControl = new FormControl('');

  public searchResults: Observable<Array<PlayerLookup>>;

  public lastSet: BehaviorSubject<string> = new BehaviorSubject(null);

  public recipientOptions: ComboboxOption[] = [];

  private latestResults: PlayerLookup[] = [];

  private resultsSub?: Subscription;

  constructor(private readonly ps: PlayersService) {}

  public get identityLabel(): string {
    return this.game === 'ark-ascended' ? 'EOS ID' : 'Steam ID';
  }

  public get searchPlaceholder(): string {
    return `Search by in-game name or ${this.identityLabel}`;
  }

  public ngOnInit() {
    const termChange = this.searchTerm.valueChanges.pipe(shareReplay());

    this.searchResults = merge(
      termChange.pipe(
        withLatestFrom(this.lastSet),
        tap(([currentTerm, lastSetTerm]) => {
          if (lastSetTerm && currentTerm !== lastSetTerm) {
            this.clearRecipient();
          }
        }),
        map(() => [])
      ),
      termChange.pipe(
        debounceTime(500),
        distinctUntilChanged(),
        withLatestFrom(this.lastSet),
        switchMap(([nowTerm, lastTerm]) =>
          iif(
            () => Boolean(this.game) && nowTerm.length > 0 && nowTerm !== lastTerm,
            this.ps.searchPlayers(this.game, nowTerm, 0, true).pipe(map((players) => players.slice(0, 10))),
            of([])
          )
        ),
        shareReplay()
      )
    );

    this.resultsSub = this.searchResults.subscribe((results) => {
      this.latestResults = results;
      this.recipientOptions = results.map((player) => ({
        value: player.id,
        label: `${player.characterName} (${player.tribeName} — ${player.mapName})`,
      }));
    });
  }

  public ngOnDestroy(): void {
    this.resultsSub?.unsubscribe();
  }

  public selectRecipientById(id: string): void {
    const player = this.latestResults.find((result) => result.id === id);

    if (!player) {
      throw new Error(`Donation recipient ${id} was not in the latest search results`);
    }

    this.selectRecipient(player);
  }

  public selectRecipient(player: PlayerLookup) {
    const v = `${player.characterName} (${player.tribeName}) - ${player.mapName}`;

    this.lastSet.next(v);
    this.searchTerm.patchValue(v);
    this.selectedRecipient.emit(player);
  }

  public clearRecipient() {
    this.lastSet.next(null);

    if (this.clearSearchOnInvalidation) {
      this.searchTerm.patchValue(null);
    }

    this.selectedRecipient.emit(null);
  }
}
