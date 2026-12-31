import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CardComponent } from '../card/card.component';
import { CardGroupHeaderComponent } from '../card-group-header/card-group-header.component';
import { CardGroupComponent } from './card-group.component';

@Component({
  imports: [CardGroupComponent, CardGroupHeaderComponent, CardComponent],
  template: `
    <supremegaming-card-group>
      <supremegaming-card-group-header title="Game Hosts"></supremegaming-card-group-header>
      <supremegaming-card>Host body</supremegaming-card>
    </supremegaming-card-group>
  `,
})
class CardGroupHostComponent {}

describe('CardGroupComponent', () => {
  let fixture: ComponentFixture<CardGroupHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardGroupHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CardGroupHostComponent);
    fixture.detectChanges();
  });

  it('projects the header, body, and nested card content', () => {
    const text = fixture.nativeElement.textContent;
    const body = fixture.nativeElement.querySelector('.card-group-body');

    expect(fixture.nativeElement.querySelector('supremegaming-card-group-header')).not.toBeNull();
    expect(text).toContain('Game Hosts');
    expect(text).toContain('Host body');
    expect(body).not.toBeNull();
    expect(body.textContent).toContain('Host body');
    expect(body.querySelector('supremegaming-card-group-header')).toBeNull();
  });
});
