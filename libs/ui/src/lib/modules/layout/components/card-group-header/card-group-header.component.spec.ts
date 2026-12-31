import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CardGroupHeaderComponent } from './card-group-header.component';

@Component({
  imports: [CardGroupHeaderComponent],
  template: `
    <supremegaming-card-group-header title="Game Servers">
      <button type="button">Import</button>
      <button type="button">Add</button>
    </supremegaming-card-group-header>
  `,
})
class CardGroupHeaderHostComponent {}

describe('CardGroupHeaderComponent', () => {
  let fixture: ComponentFixture<CardGroupHeaderHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardGroupHeaderHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CardGroupHeaderHostComponent);
    fixture.detectChanges();
  });

  it('renders the title and projected actions', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Game Servers');
    expect(text).toContain('Import');
    expect(text).toContain('Add');
  });
});
