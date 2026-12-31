import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';

import { ComboboxComponent } from './combobox.component';

@Component({
  imports: [ReactiveFormsModule, ComboboxComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <supremegaming-combobox
      [formControl]="control"
      placeholder="Search by in-game name or Steam ID"
      label="Search by in-game name or Steam ID"
      [options]="options"
      (optionSelected)="selected = $event"
    ></supremegaming-combobox>
  `,
})
class ComboboxHostComponent {
  public readonly control = new FormControl('zigg');
  public options = [{ value: 'player-1', label: 'zigg (Tribe of zigg — Ragnarok)' }];
  public selected = '';
}

describe('ComboboxComponent', () => {
  let fixture: ComponentFixture<ComboboxHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComboboxHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ComboboxHostComponent);
    fixture.detectChanges();
  });

  it('renders the composed input without a native placeholder', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

    expect(input.value).toBe('zigg');
    expect(input.hasAttribute('placeholder')).toBe(false);
  });

  it('passes the label through to the composed input', () => {
    expect(fixture.nativeElement.querySelector('legend').textContent).toContain(
      'Search by in-game name or Steam ID'
    );
    expect(fixture.nativeElement.querySelector('input').hasAttribute('placeholder')).toBe(false);
  });

  it('shows options and emits the selected option value', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.dispatchEvent(new Event('focusin', { bubbles: true }));
    fixture.detectChanges();

    const option: HTMLElement = fixture.nativeElement.querySelector('[data-combobox-option]');
    expect(option.textContent).toContain('zigg (Tribe of zigg — Ragnarok)');

    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.selected).toBe('player-1');
  });

  it('keeps the panel closed after selecting an option even if the option button receives focus', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.dispatchEvent(new Event('focusin', { bubbles: true }));
    fixture.detectChanges();

    const option: HTMLButtonElement = fixture.nativeElement.querySelector('[data-combobox-option]');
    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    option.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.selected).toBe('player-1');
    expect(fixture.nativeElement.querySelector('[data-combobox-option]')).toBeNull();
    expect(option.tabIndex).toBe(-1);
  });

  it('keeps the panel open when focusout has a null relatedTarget while focus is still inside the combobox', () => {
    document.body.appendChild(fixture.nativeElement);

    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.dispatchEvent(new Event('focusin', { bubbles: true }));
    fixture.detectChanges();
    input.focus();

    const combobox: HTMLElement = fixture.nativeElement.querySelector('.combobox');
    combobox.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    fixture.detectChanges();

    expect(document.activeElement).toBe(input);
    expect(fixture.nativeElement.querySelector('[data-combobox-option]')).not.toBeNull();

    fixture.nativeElement.remove();
  });

  it('reopens the panel when the still-focused field is edited and options return', () => {
    document.body.appendChild(fixture.nativeElement);

    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.dispatchEvent(new Event('focusin', { bubbles: true }));
    fixture.detectChanges();
    input.focus();

    const option: HTMLButtonElement = fixture.nativeElement.querySelector('[data-combobox-option]');
    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-combobox-option]')).toBeNull();

    fixture.componentInstance.options = [];
    fixture.detectChanges();

    input.value = 'a';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    fixture.componentInstance.options = [{ value: 'player-2', label: 'ada (Tribe of ada — The Island)' }];
    fixture.detectChanges();

    expect(document.activeElement).toBe(input);
    expect(fixture.nativeElement.querySelector('[data-combobox-option]')?.textContent).toContain(
      'ada (Tribe of ada — The Island)'
    );

    fixture.nativeElement.remove();
  });

  it('does not throw or emit a missing option when options shrink while the panel is open', () => {
    fixture.componentInstance.options = [
      { value: 'player-1', label: 'zigg (Tribe of zigg — Ragnarok)' },
      { value: 'player-2', label: 'ada (Tribe of ada — The Island)' },
    ];
    fixture.detectChanges();

    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.dispatchEvent(new Event('focusin', { bubbles: true }));
    fixture.detectChanges();

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();

    fixture.componentInstance.options = [{ value: 'player-3', label: 'grace (Tribe of grace — Ragnarok)' }];
    fixture.detectChanges();

    const combobox = fixture.debugElement.query(By.directive(ComboboxComponent)).componentInstance as ComboboxComponent;

    expect(() => {
      combobox.handleKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));
      fixture.detectChanges();
    }).not.toThrow();

    expect(fixture.componentInstance.selected).not.toBeUndefined();
    expect(['', 'player-3']).toContain(fixture.componentInstance.selected);
  });
});
