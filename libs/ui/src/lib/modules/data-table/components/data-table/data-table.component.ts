import { CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf } from '@angular/cdk/scrolling';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ContentChildren,
  EventEmitter,
  Input,
  Output,
  QueryList,
  ViewChild,
} from '@angular/core';

import { DataTableCellDirective } from '../data-table-cell/data-table-cell.directive';

export interface DataTableColumn {
  key: string;
  label: string;
}

@Component({
  selector: 'supremegaming-data-table',
  templateUrl: './data-table.component.html',
  styleUrls: ['./data-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf, NgTemplateOutlet],
})
export class DataTableComponent<T extends object = object> {
  public readonly rowHeight = 50;

  @Input()
  public data: T[] = [];

  @Input()
  public columns: DataTableColumn[] = [];

  @Input()
  public showCount = false;

  @Input()
  public virtualScroll = false;

  @Output()
  public nearEnd = new EventEmitter<void>();

  @Output()
  public rowClick = new EventEmitter<T>();

  @ViewChild(CdkVirtualScrollViewport)
  public viewport?: CdkVirtualScrollViewport;

  @ContentChildren(DataTableCellDirective)
  public cellTemplates?: QueryList<DataTableCellDirective>;

  public get columnTemplate(): string {
    const count = this.showCount ? '4.5rem ' : '';

    return `${count}repeat(${this.columns.length}, minmax(0, 1fr))`;
  }

  public cellTemplate(key: string): DataTableCellDirective | undefined {
    return this.cellTemplates?.find((cell) => cell.key === key);
  }

  public cellValue(row: T, key: string): unknown {
    return (row as Record<string, unknown>)[key];
  }

  public onRowClick(row: T): void {
    this.rowClick.emit(row);
  }

  public onScrolledIndex(start: number): void {
    if (!this.virtualScroll || !this.data?.length || !this.viewport) {
      return;
    }

    const visible = Math.ceil(this.viewport.getViewportSize() / this.rowHeight);

    if (start + visible >= this.data.length - 5) {
      this.nearEnd.emit();
    }
  }

  public captureScrollOffset(): number {
    if (!this.viewport) {
      return 0;
    }

    return this.viewport.measureScrollOffset('top');
  }

  public restoreScrollOffset(offset: number): void {
    const attempt = (remaining: number) => {
      const viewport = this.viewport;
      const element = viewport?.getElementRef().nativeElement;

      if (!viewport || !element?.isConnected || element.clientHeight === 0) {
        if (remaining > 0) {
          requestAnimationFrame(() => attempt(remaining - 1));
        }

        return;
      }

      element.scrollTop = offset;
      viewport.checkViewportSize();
    };

    requestAnimationFrame(() => attempt(8));
  }
}
