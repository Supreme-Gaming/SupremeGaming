import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatusDotComponent } from '../status-dot/status-dot.component';
import { ResourceCardComponent } from './resource-card.component';

@Component({
  template: `
    <supremegaming-resource-card title="box-1">
      <supremegaming-status-dot status="online" label="Host is ready"></supremegaming-status-dot>
      <span class="metrics">8 GB free</span>
    </supremegaming-resource-card>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
class ResourceCardHostComponent {}

describe('ResourceCardComponent', () => {
  let fixture: ComponentFixture<ResourceCardHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResourceCardComponent, StatusDotComponent],
      declarations: [ResourceCardHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ResourceCardHostComponent);
    fixture.detectChanges();
  });

  it('renders the card title and projected content', () => {
    expect(fixture.nativeElement.textContent).toContain('box-1');
    expect(fixture.nativeElement.textContent).toContain('8 GB free');
  });

  it('keeps the status dot beside the title in the header', () => {
    const header: HTMLElement = fixture.nativeElement.querySelector('.resource-card-header');
    const title: HTMLElement = header.querySelector('h3');
    const statusDot: HTMLElement = header.querySelector('supremegaming-status-dot');

    expect(title.nextElementSibling).toBe(statusDot);
  });
});
