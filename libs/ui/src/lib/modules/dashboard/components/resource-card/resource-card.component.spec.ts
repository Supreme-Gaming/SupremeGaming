import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResourceCardComponent } from './resource-card.component';

@Component({
  template: `
    <supremegaming-resource-card title="box-1">
      <span class="status">ready</span>
      <span class="metrics">8 GB free</span>
    </supremegaming-resource-card>
  `,
})
class ResourceCardHostComponent {}

describe('ResourceCardComponent', () => {
  let fixture: ComponentFixture<ResourceCardHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ResourceCardComponent, ResourceCardHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ResourceCardHostComponent);
    fixture.detectChanges();
  });

  it('renders the card title and projected content', () => {
    expect(fixture.nativeElement.textContent).toContain('box-1');
    expect(fixture.nativeElement.textContent).toContain('ready');
    expect(fixture.nativeElement.textContent).toContain('8 GB free');
  });
});
