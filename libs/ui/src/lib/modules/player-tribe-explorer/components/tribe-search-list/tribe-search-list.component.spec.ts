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
    }).compileComponents();

    fixture = TestBed.createComponent(TribeSearchListComponent);
    component = fixture.componentInstance;
    component.game = 'atlas';
    component.placeholder = 'Type to search Atlas companys by name, company id, etc.';
    component.columnsVisible = ['name', 'memberCount'];
    component.columnLabels = ['Company', 'Members'];
  });

  it('searches atlas companies with the v2 page API', () => {
    component.getPage('Alpha', 25).subscribe();

    expect(tribesService.searchTribes).toHaveBeenCalledWith('atlas', 'Alpha', 25);
    expect(tribesService.searchTribesForGame).not.toHaveBeenCalled();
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

  it('renders a Helm search input and keeps the current placeholder', () => {
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]') as HTMLInputElement;

    expect(input).not.toBeNull();
    expect(input.getAttribute('placeholder')).toBe('Type to search Atlas companys by name, company id, etc.');
    expect(fixture.nativeElement.querySelector('.search-container')).toBeNull();
  });

  it('renders search results in a Helm table and keeps the current column labels', () => {
    tribesService.searchTribes.mockReturnValue(of([tribe('t1')]));
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(text).toContain('Company');
    expect(text).toContain('Members');
  });
});
