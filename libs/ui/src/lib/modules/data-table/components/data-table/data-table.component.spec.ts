import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DataTableColumn } from './data-table.component';
import { DataTableComponent } from './data-table.component';
import { DataTableCellDirective } from '../data-table-cell/data-table-cell.directive';

@Component({
  standalone: true,
  imports: [DataTableComponent, DataTableCellDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <supremegaming-data-table
      [data]="rows"
      [columns]="columns"
      [showCount]="true"
      [virtualScroll]="virtualScroll"
      (rowClick)="clicked = $event"
      (nearEnd)="nearEndCount = nearEndCount + 1"
    >
      <ng-template supremegamingDataTableCell="name" let-row>{{ row.name }}</ng-template>
    </supremegaming-data-table>
  `,
})
class HostComponent {
  public rows = [
    { id: '1', name: 'Aberration', port: 27017 },
    { id: '2', name: 'Astraeos', port: 27018 },
  ];
  public columns: DataTableColumn[] = [
    { key: 'name', label: 'Map' },
    { key: 'port', label: 'Port' },
  ];
  public virtualScroll = false;
  public clicked: { id: string; name: string; port: number } | null = null;
  public nearEndCount = 0;
}

describe('DataTableComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('renders every row in full-list mode and no virtual viewport', () => {
    expect(fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Aberration');
    expect(fixture.nativeElement.textContent).toContain('Astraeos');
    expect(fixture.nativeElement.textContent).toContain('27017');
    expect(fixture.nativeElement.textContent).toContain('Map');
    expect(fixture.nativeElement.textContent).toContain('1.');
  });

  it('emits the row record when a full-list row is clicked', () => {
    fixture.nativeElement.querySelector('tbody tr').click();

    expect(fixture.componentInstance.clicked?.name).toBe('Aberration');
  });

  it('renders a virtual viewport when virtualScroll is true', async () => {
    fixture.componentInstance.virtualScroll = true;
    fixture.detectChanges();
    await fixture.whenStable();

    const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;
    Object.defineProperty(viewportEl, 'clientHeight', { configurable: true, value: 400 });
    viewportEl.getBoundingClientRect = () =>
      ({
        height: 400,
        width: 800,
        top: 0,
        left: 0,
        bottom: 400,
        right: 800,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    const table = fixture.debugElement.children[0].componentInstance as DataTableComponent;
    table.viewport?.checkViewportSize();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Aberration');
  });
});
