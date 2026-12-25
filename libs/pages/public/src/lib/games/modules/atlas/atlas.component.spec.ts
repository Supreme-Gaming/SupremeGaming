import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { AtlasComponent } from './atlas.component';

describe('AtlasComponent', () => {
  let component: AtlasComponent;
  let fixture: ComponentFixture<AtlasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, AtlasComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AtlasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the atlas links without 1140 grid chrome', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Atlas');
    expect(text).toContain('Rules');
    expect(text).toContain('Settings');
    expect(text).toContain('Players & Companies');
    expect(text).toContain('Mods');
    expect(text).toContain('Plugins');
    expect(text).toContain('Shop Rewards');
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
  });
});
