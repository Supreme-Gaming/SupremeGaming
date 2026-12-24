import { Component, Input } from '@angular/core';

@Component({
    selector: 'supremegaming-usage-bar',
    templateUrl: './usage-bar.component.html',
    styleUrls: ['./usage-bar.component.scss'],
    standalone: false
})
export class UsageBarComponent {
  @Input()
  public label = '';

  @Input()
  public usedPercent = 0;

  @Input()
  public caption = '';
}
