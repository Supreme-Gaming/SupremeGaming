import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'supremegaming-resource-card',
    templateUrl: './resource-card.component.html',
    styleUrls: ['./resource-card.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ResourceCardComponent {
  @Input()
  public title = '';
}
