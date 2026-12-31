import { join } from 'path';

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { compile } from 'sass';

import { CardComponent } from './card.component';

@Component({
  imports: [CardComponent],
  template: `<supremegaming-card>Projected content</supremegaming-card>`,
})
class CardHostComponent {}

describe('CardComponent', () => {
  let fixture: ComponentFixture<CardComponent>;
  let styleElement: HTMLStyleElement;
  let compiledCss: string;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardComponent, CardHostComponent],
    }).compileComponents();

    const compiled = compile(join(__dirname, 'card.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    compiledCss = compiled.css;
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css.replace(/:host/g, '[data-card-host]');
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(CardComponent);
    fixture.nativeElement.setAttribute('data-card-host', '');
    fixture.detectChanges();
  });

  afterEach(() => {
    styleElement.remove();
  });

  it('projects content onto the public card surface', () => {
    const hostFixture = TestBed.createComponent(CardHostComponent);
    hostFixture.detectChanges();

    const styles = getComputedStyle(fixture.nativeElement);

    expect(hostFixture.nativeElement.textContent).toContain('Projected content');
    expect(normalizeColor(styles.backgroundColor)).toBe('rgb(26, 26, 26)');
    expect(styles.borderRadius).toBe('16px');
    expect(['0px', 'none', '']).toContain(styles.borderTopWidth);
    expect(compiledCss).toMatch(/outline:\s*1px solid #262626/);
    expect(compiledCss).toMatch(/outline-offset:\s*1px/);
  });

  it('marks hover and selected cards for the raised surface', () => {
    fixture.componentInstance.hover = true;
    fixture.componentInstance.selected = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.classList.contains('hover')).toBe(true);
    expect(fixture.nativeElement.classList.contains('selected')).toBe(true);
  });
});

function normalizeColor(value: string): string {
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    const red = parseInt(hex.slice(0, 2), 16);
    const green = parseInt(hex.slice(2, 4), 16);
    const blue = parseInt(hex.slice(4, 6), 16);

    return `rgb(${red}, ${green}, ${blue})`;
  }

  return value;
}
