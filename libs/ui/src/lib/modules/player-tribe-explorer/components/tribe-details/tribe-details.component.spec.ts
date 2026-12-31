import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { TribeLookup } from '@supremegaming/common/interfaces';
import { TribesService } from '@supremegaming/data-access';

import { TribeDetailsComponent } from './tribe-details.component';

describe('TribeDetailsComponent', () => {
  let component: TribeDetailsComponent;
  let tribesService: {
    getTribe: jest.Mock;
    searchTribesForGame: jest.Mock;
  };

  const tribe: TribeLookup = {
    id: 'company-doc',
    serverId: 'server',
    game: 'atlas',
    tribeId: 9,
    name: 'Company',
    members: [],
  };

  beforeEach(async () => {
    tribesService = {
      getTribe: jest.fn().mockReturnValue(of(tribe)),
      searchTribesForGame: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TribeDetailsComponent],
      providers: [{ provide: TribesService, useValue: tribesService }],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    component = TestBed.createComponent(TribeDetailsComponent).componentInstance;
    component.game = 'atlas';
    component.tribeId = of(tribe.id);
  });

  it('loads an atlas company by document id', () => {
    let loaded: TribeLookup | null = null;

    component.ngOnInit();
    component.tribe.subscribe((value) => {
      loaded = value;
    });

    expect(tribesService.getTribe).toHaveBeenCalledWith(tribe.id);
    expect(tribesService.searchTribesForGame).not.toHaveBeenCalled();
    expect(loaded).toEqual(tribe);
  });

  it('uses the shared public card component for tribe members', () => {
    const fixture = TestBed.createComponent(TribeDetailsComponent);

    fixture.componentInstance.game = 'ark';
    fixture.componentInstance.tribeId = of(tribe.id);
    fixture.detectChanges();

    const card: HTMLElement = fixture.nativeElement.querySelector('supremegaming-card.membership');

    expect(card).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });
});

