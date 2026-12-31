import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { PlayerLookup } from '@supremegaming/common/interfaces';

import { PlayerTableComponent } from './player-table.component';

describe('PlayerTableComponent', () => {
  let fixture: ComponentFixture<PlayerTableComponent>;

  const player: PlayerLookup = {
    id: 'p1',
    serverId: 'server',
    game: 'ark-evolved',
    playerId: 1,
    characterName: 'BigPathas',
    tribeName: 'Tribe of BigPathas',
    tribeDocumentId: 't1',
    tribeId: 2,
    level: 350,
    mapName: 'Ragnarok',
    fileUpdated: '2026-12-31T00:00:00.000Z',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlayerTableComponent, RouterTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(PlayerTableComponent);
    fixture.componentInstance.data = [player];
    fixture.componentInstance.columnsVisible = ['characterName', 'level', 'tribeName', 'mapName'];
    fixture.componentInstance.columnLabels = ['Survivor Name', 'Level', 'Tribe Name', 'Map'];
    fixture.componentInstance.playerDetailsRoute = '/survivors';
    fixture.componentInstance.tribeDetailsRoute = '/tribes';
    fixture.detectChanges();
  });

  it('renders a full list with the player name and no virtual viewport by default', () => {
    expect(fixture.nativeElement.querySelector('supremegaming-data-table')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('BigPathas');
    expect(fixture.nativeElement.textContent).toContain('Tribe of BigPathas');
    expect(fixture.nativeElement.querySelector('a')?.getAttribute('href')).toContain('/survivors/p1');
  });

  it('renders a virtual viewport when virtualScroll is true', () => {
    fixture.componentInstance.virtualScroll = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport')).not.toBeNull();
  });
});
