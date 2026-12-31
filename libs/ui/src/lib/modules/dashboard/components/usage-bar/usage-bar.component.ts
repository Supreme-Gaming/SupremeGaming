import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'supremegaming-usage-bar',
    templateUrl: './usage-bar.component.html',
    styleUrls: ['./usage-bar.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager
})
export class UsageBarComponent {
  @Input()
  public label = '';

  @Input()
  public usedPercent = 0;

  @Input()
  public caption = '';
}
