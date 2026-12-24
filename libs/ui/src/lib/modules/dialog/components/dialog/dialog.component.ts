import { DialogRef } from '@angular/cdk/dialog';
import { Component, EventEmitter, Input, Optional, Output, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'supremegaming-dialog',
    templateUrl: './dialog.component.html',
    styleUrls: ['./dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class DialogComponent {
  @Input()
  public title = '';

  @Output()
  public closed = new EventEmitter<void>();

  constructor(@Optional() private readonly dialogRef?: DialogRef<unknown>) {}

  public close(): void {
    this.closed.emit();
    this.dialogRef?.close();
  }
}
