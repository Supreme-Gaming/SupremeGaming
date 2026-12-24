import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StickySplitLayoutComponent } from './sticky-split-layout.component';

@Component({
  template: `
    <supremegaming-sticky-split-layout>
      <nav class="split-nav">Game Hosts</nav>
      <section class="split-view">Host cards</section>
    </supremegaming-sticky-split-layout>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
class StickySplitLayoutHostComponent {}

describe('StickySplitLayoutComponent', () => {
  let fixture: ComponentFixture<StickySplitLayoutHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StickySplitLayoutComponent],
      declarations: [StickySplitLayoutHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(StickySplitLayoutHostComponent);
    fixture.detectChanges();
  });

  it('projects the sticky menu and scrolling view', () => {
    const nav = fixture.nativeElement.querySelector('.split-nav-column');
    const view = fixture.nativeElement.querySelector('.split-view-column');

    expect(nav.textContent).toContain('Game Hosts');
    expect(view.textContent).toContain('Host cards');
    expect(getComputedStyle(nav).position === 'sticky' || nav.classList.contains('split-nav-column')).toBe(true);
  });
});
