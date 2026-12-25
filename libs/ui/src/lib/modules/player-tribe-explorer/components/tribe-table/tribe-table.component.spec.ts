import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';

import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

import { TribeLookup } from '@supremegaming/common/interfaces';

import { TribeTableComponent } from './tribe-table.component';

describe('TribeTableComponent', () => {
  let component: TribeTableComponent;
  let fixture: ComponentFixture<TribeTableComponent>;

  const tribe: TribeLookup = {
    id: 'tribe-doc',
    serverId: 'server',
    game: 'ark-evolved',
    tribeId: 9,
    name: 'Pack',
    memberCount: 3,
    mapName: 'TheIsland',
    members: [],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, TribeTableComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TribeTableComponent);
    component = fixture.componentInstance;
    component.data = [tribe];
    component.columnsVisible = ['name', 'memberCount', 'mapName'];
    component.columnLabels = ['Tribe Name', 'Members', 'Map'];
    component.tribeDetailsRoute = './tribes';
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders tribe rows in a Helm table and keeps the current column labels', () => {
    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(text).toContain('Tribe Name');
    expect(text).toContain('Members');
    expect(text).toContain('Map');
    expect(text).toContain('Pack');
    expect(text).toContain('3');
    expect(text).toContain('TheIsland');
  });

  it('keeps virtual scroll and the current column labels', () => {
    component.virtualScroll = true;
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport')).not.toBeNull();
    expect(text).toContain('Tribe Name');
    expect(text).toContain('Members');
    expect(text).toContain('Map');
  });

  it('puts virtual headers and rows on the same column template', async () => {
    component.virtualScroll = true;
    fixture.detectChanges();

    const viewport = fixture.debugElement.query(By.directive(CdkVirtualScrollViewport));
    const viewportElement = viewport.nativeElement as HTMLElement;

    Object.defineProperty(viewportElement, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(viewportElement, 'clientWidth', { configurable: true, value: 800 });
    viewport.componentInstance.checkViewportSize();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const header = fixture.nativeElement.querySelector('.virtual-header') as HTMLElement;
    const row = fixture.nativeElement.querySelector('.virtual-row') as HTMLElement;

    expect(header).not.toBeNull();
    expect(row).not.toBeNull();
    expect(header.style.gridTemplateColumns).toBe(component.columnTemplate);
    expect(row.style.gridTemplateColumns).toBe(component.columnTemplate);
    expect(header.style.gridTemplateColumns).toBe(row.style.gridTemplateColumns);
    expect(component.rowHeight).toBe(72);
  });
});
