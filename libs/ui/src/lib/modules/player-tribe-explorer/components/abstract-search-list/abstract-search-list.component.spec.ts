import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, UntypedFormBuilder } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { Observable, of } from 'rxjs';

import { AbstractSearchListComponent, SEARCH_PAGE_LIMIT } from './abstract-search-list.component';

@Component({
  template: '',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
class TestSearchListComponent extends AbstractSearchListComponent<string> {
  public pages: Record<number, Array<string>> = {};

  constructor(fb: UntypedFormBuilder, router: Router, route: ActivatedRoute) {
    super(fb, router, route);
  }

  public getPage(_term: string, offset: number): Observable<Array<string>> {
    return of(this.pages[offset] ?? []);
  }

  public pagingEnabled(): boolean {
    return this.canPage();
  }
}

describe('AbstractSearchListComponent', () => {
  let component: TestSearchListComponent;
  let fixture: ComponentFixture<TestSearchListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterTestingModule],
      declarations: [TestSearchListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestSearchListComponent);
    component = fixture.componentInstance;
    component.game = 'atlas';
  });

  it('allows paging for atlas', () => {
    expect(component.pagingEnabled()).toBe(true);
  });

  it('loads an empty atlas search and requests the next page', () => {
    component.pages[0] = Array.from({ length: SEARCH_PAGE_LIMIT }, (_, index) => `row-${index}`);
    component.pages[SEARCH_PAGE_LIMIT] = ['row-next'];

    fixture.detectChanges();

    expect(component.rows).toHaveLength(SEARCH_PAGE_LIMIT);
    expect(component.showResults).toBe(true);

    component.loadMore();

    expect(component.rows).toHaveLength(SEARCH_PAGE_LIMIT + 1);
  });
});
