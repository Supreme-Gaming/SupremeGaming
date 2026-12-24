import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { Component, EventEmitter, Input, OnChanges, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';

import { AbstractRoutableResourceComponent } from '../abstract-routable-resource/abstract-routable-resource.component';

@Component({
    template: '',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export abstract class AbstractResourceTableComponent<T> extends AbstractRoutableResourceComponent implements OnChanges {
  public readonly rowHeight = 72;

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

  @ViewChild(CdkVirtualScrollViewport)
  public viewport?: CdkVirtualScrollViewport;

  public ngOnChanges(): void {
    if (!this.viewport) {
      return;
    }

    this.onScrolledIndex(this.viewport.getRenderedRange().start);
  }

  public get columnTemplate(): string {
    const count = this.showCount ? '4.5rem ' : '';
    const columns = this.columnLabels?.length ?? 0;

    return `${count}repeat(${columns}, minmax(0, 1fr))`;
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

  /**
   * The viewport is taken out of the document while a detail route is open. The browser drops
   * its scroll offset, and the virtual scroller keeps the previous content transform until the
   * next scroll event, which leaves the visible window empty. Remeasure once it has a height.
   */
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
