import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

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
});
