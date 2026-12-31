import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CardComponent } from './card.component';

@Component({
  imports: [CardComponent],
  template: `<supremegaming-card>Projected content</supremegaming-card>`,
})
class CardHostComponent {}

describe('CardComponent', () => {
  let fixture: ComponentFixture<CardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardComponent, CardHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CardComponent);
    fixture.detectChanges();
  });

  it('projects content onto the public card surface', () => {
    const hostFixture = TestBed.createComponent(CardHostComponent);
    hostFixture.detectChanges();

    expect(hostFixture.nativeElement.textContent).toContain('Projected content');
  });

  it('marks hover and selected cards for the raised surface', () => {
    fixture.componentInstance.hover = true;
    fixture.componentInstance.selected = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.classList.contains('hover')).toBe(true);
    expect(fixture.nativeElement.classList.contains('selected')).toBe(true);
  });
});
