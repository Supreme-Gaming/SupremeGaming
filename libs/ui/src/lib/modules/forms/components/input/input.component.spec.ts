import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { InputComponent } from './input.component';

@Component({
  imports: [ReactiveFormsModule, InputComponent],
  template: `<supremegaming-input [formControl]="control" placeholder="Search players" label="Name"></supremegaming-input>`,
})
class InputHostComponent {
  public readonly control = new FormControl('Ada');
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

  it('shows the placeholder and label', () => {
    expect(fixture.nativeElement.querySelector('input').placeholder).toBe('Search players');
    expect(fixture.nativeElement.textContent).toContain('Name');
  });

  it('renders a textarea when type is textarea', () => {
    const hostFixture = TestBed.createComponent(InputComponent);
    hostFixture.componentInstance.type = 'textarea';
    hostFixture.detectChanges();

    expect(hostFixture.nativeElement.querySelector('textarea')).not.toBeNull();
    expect(hostFixture.nativeElement.querySelector('input')).toBeNull();
  });

  it('does not expose an appearance input', () => {
    expect('appearance' in fixture.debugElement.children[0].componentInstance).toBe(false);
  });
});
