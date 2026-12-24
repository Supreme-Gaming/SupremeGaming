import { Component, Input } from '@angular/core';

@Component({
    selector: 'supremegaming-copy',
    templateUrl: './copy.component.html',
    styleUrls: ['./copy.component.scss'],
    standalone: false
})
export class CopyComponent {
  @Input()
  public text: string;
}
