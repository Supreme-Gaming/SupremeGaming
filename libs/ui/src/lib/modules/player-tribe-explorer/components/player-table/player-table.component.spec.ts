import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';

import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

import { PlayerLookup } from '@supremegaming/common/interfaces';

import { PlayerTableComponent } from './player-table.component';

describe('PlayerTableComponent', () => {
  let component: PlayerTableComponent;
  let fixture: ComponentFixture<PlayerTableComponent>;

  const player: PlayerLookup = {
    id: 'player-doc',
    serverId: 'server',
    game: 'ark-evolved',
    playerId: 1,
    characterName: 'Ada',
    level: 42,
    tribeId: 9,
    tribeName: 'Pack',
    tribeDocumentId: 'tribe-doc',
    mapName: 'TheIsland',
    fileUpdated: '2026-12-24T12:00:00.000Z',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, PlayerTableComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PlayerTableComponent);
    component = fixture.componentInstance;
    component.data = [player];
    component.columnsVisible = ['characterName', 'level', 'tribeName', 'mapName'];
    component.columnLabels = ['Survivor Name', 'Level', 'Tribe Name', 'Map'];
    component.playerDetailsRoute = './survivors';
    component.tribeDetailsRoute = './tribes';
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders player rows in a Helm table and keeps the current column labels', () => {
    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(text).toContain('Survivor Name');
    expect(text).toContain('Level');
    expect(text).toContain('Tribe Name');
    expect(text).toContain('Map');
    expect(text).toContain('Ada');
    expect(text).toContain('Pack');
    expect(text).toContain('TheIsland');
  });

  it('keeps virtual scroll and the current column labels', () => {
    component.virtualScroll = true;
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport')).not.toBeNull();
    expect(text).toContain('Survivor Name');
    expect(text).toContain('Level');
    expect(text).toContain('Tribe Name');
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
