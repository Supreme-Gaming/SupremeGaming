import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'supremegaming-copy',
    templateUrl: './copy.component.html',
    styleUrls: ['./copy.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class CopyComponent {
  @Input()
  public text: string;
}
