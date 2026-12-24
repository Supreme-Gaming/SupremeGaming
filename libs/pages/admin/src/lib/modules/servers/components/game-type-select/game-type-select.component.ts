import { Component, EventEmitter, Input, Output } from '@angular/core';

export type AdminGame = 'ark-ascended' | 'ark-evolved' | 'atlas';

@Component({
    selector: 'supremegaming-admin-game-type-select',
    templateUrl: './game-type-select.component.html',
    styleUrls: ['./game-type-select.component.scss'],
    standalone: false
})
export class AdminGameTypeSelectComponent {
  @Input()
  public value: AdminGame | '' = '';

  @Output()
  public valueChange = new EventEmitter<AdminGame | ''>();

  public selectGame(game: AdminGame | ''): void {
    this.value = game;
    this.valueChange.emit(game);
  }
}
