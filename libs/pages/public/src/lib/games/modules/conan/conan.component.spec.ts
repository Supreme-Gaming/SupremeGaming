import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { ConanComponent } from './conan.component';

describe('ConanComponent', () => {
  let component: ConanComponent;
  let fixture: ComponentFixture<ConanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, ConanComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ConanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the conan links without 1140 grid chrome', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Conan');
    expect(text).toContain('Rules');
    expect(text).toContain('Settings');
    expect(text).toContain('Mods');
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
  });
});
