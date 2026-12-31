import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { InputComponent } from './input.component';

@Component({
  imports: [ReactiveFormsModule, InputComponent],
  template: `<supremegaming-input [formControl]="control" label="Name"></supremegaming-input>`,
})
class InputHostComponent {
  public readonly control = new FormControl('Ada');
}

function accessibleName(control: HTMLElement): string {
  const labelledBy = control.getAttribute('aria-labelledby');

  if (labelledBy) {
    return labelledBy
      .split(/\s+/)
      .map((id) => control.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
      .join(' ')
      .trim();
  }

  return control.getAttribute('aria-label') ?? '';
}

describe('InputComponent', () => {
  let fixture: ComponentFixture<InputHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InputHostComponent);
    fixture.detectChanges();
  });

  it('reads and writes a form value', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

    expect(input.value).toBe('Ada');

    input.value = 'Grace';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBe('Grace');
  });

  it('uses the legend as the prompt and omits the native placeholder', () => {
    expect(fixture.nativeElement.querySelector('input').hasAttribute('placeholder')).toBe(false);
    expect(fixture.nativeElement.querySelector('legend').textContent).toContain('Name');
  });

  it('names a labeled input with its label', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(accessibleName(input)).toBe('Name');
  });

  it('floats the label when the field has a value', () => {
    const fieldset: HTMLFieldSetElement = fixture.nativeElement.querySelector('fieldset');
    expect(fieldset.classList.contains('floated')).toBe(true);
  });

  it('does not float the label on empty focus', () => {
    const hostFixture = TestBed.createComponent(InputHostComponent);
    hostFixture.componentInstance.control.setValue('');
    hostFixture.detectChanges();

    const input: HTMLInputElement = hostFixture.nativeElement.querySelector('input');
    const fieldset: HTMLFieldSetElement = hostFixture.nativeElement.querySelector('fieldset');

    expect(fieldset.classList.contains('floated')).toBe(false);

    input.dispatchEvent(new Event('focus'));
    hostFixture.detectChanges();

    expect(fieldset.classList.contains('floated')).toBe(false);
  });

  it('returns the label when the value is cleared', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const fieldset: HTMLFieldSetElement = fixture.nativeElement.querySelector('fieldset');

    input.value = '';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fieldset.classList.contains('floated')).toBe(false);
  });

  it('leaves an unlabeled input without a legend', () => {
    const hostFixture = TestBed.createComponent(InputComponent);
    hostFixture.componentInstance.placeholder = 'Search players';
    hostFixture.detectChanges();

    expect(hostFixture.nativeElement.querySelector('legend')).toBeNull();
    expect(hostFixture.nativeElement.querySelector('input').placeholder).toBe('Search players');
  });

  it('renders a textarea when type is textarea', () => {
    const hostFixture = TestBed.createComponent(InputComponent);
    hostFixture.componentInstance.type = 'textarea';
    hostFixture.componentInstance.label = 'Notes';
    hostFixture.detectChanges();

    expect(hostFixture.nativeElement.querySelector('textarea')).not.toBeNull();
    expect(hostFixture.nativeElement.querySelector('input')).toBeNull();
    expect(hostFixture.nativeElement.querySelector('textarea').hasAttribute('placeholder')).toBe(false);
    expect(accessibleName(hostFixture.nativeElement.querySelector('textarea'))).toBe('Notes');
  });

  it('does not expose an appearance input', () => {
    expect('appearance' in fixture.debugElement.children[0].componentInstance).toBe(false);
  });
});
