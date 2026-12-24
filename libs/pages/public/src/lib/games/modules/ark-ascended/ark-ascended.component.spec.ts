import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { ArkAscendedComponent } from './ark-ascended.component';

describe('ArkAscendedComponent', () => {
  let component: ArkAscendedComponent;
  let fixture: ComponentFixture<ArkAscendedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, ArkAscendedComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkAscendedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the ark ascended links without 1140 grid chrome', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Players & Tribes');
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
  });
});
