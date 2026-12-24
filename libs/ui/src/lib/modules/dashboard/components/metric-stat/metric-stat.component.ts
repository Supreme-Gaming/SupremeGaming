import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'supremegaming-metric-stat',
    templateUrl: './metric-stat.component.html',
    styleUrls: ['./metric-stat.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class MetricStatComponent {
  @Input()
  public label = '';

  @Input()
  public value = '';

  @Input()
  public uppercase = true;
}
