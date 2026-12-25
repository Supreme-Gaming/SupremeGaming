import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { HlmButton } from './hlm-button';

@Component({
  standalone: true,
  imports: [HlmButton],
  template: `<button hlmBtn>Save host</button>`,
})
class HostComponent {}

describe('HlmButton', () => {
  it('renders the projected label', async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Save host');
  });
});
