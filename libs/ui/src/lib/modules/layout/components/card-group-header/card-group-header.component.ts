import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'supremegaming-card-group-header',
  templateUrl: './card-group-header.component.html',
  styleUrls: ['./card-group-header.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class CardGroupHeaderComponent {
  @Input()
  public title = '';
}
