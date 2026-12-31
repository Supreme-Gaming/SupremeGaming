import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CdkCopyToClipboard } from '@angular/cdk/clipboard';

@Component({
    selector: 'supremegaming-copy',
    templateUrl: './copy.component.html',
    styleUrls: ['./copy.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [CdkCopyToClipboard]
})
export class CopyComponent {
  @Input()
  public text: string;
}
