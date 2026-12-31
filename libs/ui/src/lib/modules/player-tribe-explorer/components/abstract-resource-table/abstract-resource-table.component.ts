import { Component, EventEmitter, Input, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';

import { DataTableComponent } from '../../../data-table/components/data-table/data-table.component';

import { AbstractRoutableResourceComponent } from '../abstract-routable-resource/abstract-routable-resource.component';

@Component({
    template: '',
    changeDetection: ChangeDetectionStrategy.Eager
})
export abstract class AbstractResourceTableComponent<T> extends AbstractRoutableResourceComponent {
  public readonly rowHeight = 50;

  @Input()
  public data: Array<T>;

  @Input()
  public columnsVisible: Array<string>;

  @Input()
  public columnLabels: Array<string>;

  @Input()
  public showCount = true;

  @Input()
  public showAvatar = true;

  @Input()
  public virtualScroll = false;

  @Output()
  public nearEnd = new EventEmitter<void>();

  @ViewChild(DataTableComponent)
  public dataTable?: DataTableComponent;

  public get columnTemplate(): string {
    const count = this.showCount ? '4.5rem ' : '';
    const columns = this.columnLabels?.length ?? 0;

    return `${count}repeat(${columns}, minmax(0, 1fr))`;
  }

  public captureScrollOffset(): number {
    return this.dataTable?.captureScrollOffset() ?? 0;
  }

  public restoreScrollOffset(offset: number): void {
    this.dataTable?.restoreScrollOffset(offset);
  }
}
