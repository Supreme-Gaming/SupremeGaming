import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { TribeLookup } from '@supremegaming/common/interfaces';
import { TribesService } from '@supremegaming/data-access';

import { SEARCH_PAGE_LIMIT } from '../abstract-search-list/abstract-search-list.component';
import { TribeSearchListComponent } from './tribe-search-list.component';

describe('TribeSearchListComponent', () => {
  let component: TribeSearchListComponent;
  let fixture: ComponentFixture<TribeSearchListComponent>;
  let tribesService: {
    searchTribes: jest.Mock;
    searchTribesForGame: jest.Mock;
  };

  const tribe = (id: string): TribeLookup => ({
    id,
    serverId: 'server',
    game: 'atlas',
    tribeId: 1,
    members: [],
  });

  beforeEach(async () => {
    tribesService = {
      searchTribes: jest.fn().mockReturnValue(of([])),
      searchTribesForGame: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterTestingModule, TribeSearchListComponent],
      providers: [{ provide: TribesService, useValue: tribesService }],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(TribeSearchListComponent);
    component = fixture.componentInstance;
    component.game = 'atlas';
  });

  it('searches atlas companies with the v2 page API', () => {
    component.getPage('Alpha', 25).subscribe();

    expect(tribesService.searchTribes).toHaveBeenCalledWith('atlas', 'Alpha', 25);
    expect(tribesService.searchTribesForGame).not.toHaveBeenCalled();
  });

  it('uses the shared public card component for search results', () => {
    tribesService.searchTribes.mockReturnValue(of([tribe('t1')]));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('supremegaming-card')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });

  it('pages atlas companies when the search term is empty', () => {
    fixture.detectChanges();

    expect(tribesService.searchTribes).toHaveBeenCalledWith('atlas', '', 0);
    expect(tribesService.searchTribesForGame).not.toHaveBeenCalled();
    expect(component.showEmpty).toBe(true);
  });

  it('loads the next atlas company page after a full result page', () => {
    const firstPage = Array.from({ length: SEARCH_PAGE_LIMIT }, (_, index) => tribe(`t${index}`));

    tribesService.searchTribes.mockReturnValueOnce(of(firstPage)).mockReturnValueOnce(of([tribe('next')]));

    fixture.detectChanges();
    component.loadMore();

    expect(tribesService.searchTribes).toHaveBeenNthCalledWith(1, 'atlas', '', 0);
    expect(tribesService.searchTribes).toHaveBeenNthCalledWith(2, 'atlas', '', SEARCH_PAGE_LIMIT);
    expect(component.rows).toHaveLength(SEARCH_PAGE_LIMIT + 1);
  });

  it('renders the shared search input', () => {
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('supremegaming-input input') as HTMLInputElement;

    expect(input).not.toBeNull();
    expect(fixture.nativeElement.querySelector('form > div.search-container > input')).toBeNull();
  });

  it('renders the search label', () => {
    component.label = 'Search Ark tribes by name, tribe id, etc.';
    component.placeholder = 'Search Ark tribes by name, tribe id, etc.';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('legend').textContent).toContain(
      'Search Ark tribes by name, tribe id, etc.'
    );
    expect(fixture.nativeElement.querySelector('input').hasAttribute('placeholder')).toBe(false);
  });
});
