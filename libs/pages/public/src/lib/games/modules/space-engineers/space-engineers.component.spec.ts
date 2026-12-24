import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { SpaceEngineersComponent } from './space-engineers.component';

describe('SpaceEngineersComponent', () => {
  let component: SpaceEngineersComponent;
  let fixture: ComponentFixture<SpaceEngineersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, SpaceEngineersComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SpaceEngineersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the space engineers links without 1140 grid chrome', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Space Engineers');
    expect(text).toContain('Rules');
    expect(text).toContain('Settings');
    expect(text).toContain('Mods');
    expect(text).toContain('FAQs');
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
  });
});
