import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { ArkComponent } from './ark.component';

describe('ArkComponent', () => {
  let component: ArkComponent;
  let fixture: ComponentFixture<ArkComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, ArkComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the ark links without 1140 grid chrome', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Ark');
    expect(text).toContain('Rules');
    expect(text).toContain('Settings');
    expect(text).toContain('Players & Tribes');
    expect(text).toContain('Mods');
    expect(text).toContain('Plugins');
    expect(text).toContain('Supply Drops');
    expect(text).toContain('Shop Rewards');
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
  });
});
