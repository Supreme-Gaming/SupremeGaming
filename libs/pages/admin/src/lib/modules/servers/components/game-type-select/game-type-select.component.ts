import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { HlmNativeSelectImports } from '@supremegaming/ui/helm/native-select';

export type AdminGame = 'ark-ascended' | 'ark-evolved' | 'atlas';

@Component({
  selector: 'supremegaming-admin-game-type-select',
  templateUrl: './game-type-select.component.html',
  styleUrls: ['./game-type-select.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, HlmNativeSelectImports],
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
