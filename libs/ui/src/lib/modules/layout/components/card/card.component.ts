import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'supremegaming-card',
  templateUrl: './card.component.html',
  styleUrls: ['./card.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    '[class.hover]': 'hover',
    '[class.selected]': 'selected',
  },
})
export class CardComponent {
  @Input()
  public hover = false;

  @Input()
  public selected = false;
}
