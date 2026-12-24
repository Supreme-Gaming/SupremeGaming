import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { AtlasPlayersAndTribesComponent } from './atlas-players-and-tribes.component';

@Component({
  template: '',
  standalone: true,
})
class BlankRouteComponent {}

describe('AtlasPlayersAndTribesComponent', () => {
  let component: AtlasPlayersAndTribesComponent;
  let fixture: ComponentFixture<AtlasPlayersAndTribesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([
          { path: '', component: BlankRouteComponent },
          { path: 'pathfinders', component: BlankRouteComponent },
          { path: 'companies', component: BlankRouteComponent },
        ]),
        AtlasPlayersAndTribesComponent,
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AtlasPlayersAndTribesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders Helm tabs and keeps the Atlas explorer labels', () => {
    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('[hlmTabs], [data-slot="tabs"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[hlmTabsList], [data-slot="tabs-list"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('[hlmTabsTrigger], [data-slot="tabs-trigger"]').length).toBe(3);
    expect(text).toContain('Online Players');
    expect(text).toContain('Pathfinders');
    expect(text).toContain('Companies');
    expect(fixture.nativeElement.querySelector('.tabs')).toBeNull();
    expect(fixture.nativeElement.querySelector('.tab')).toBeNull();
  });

  it('stops updating the active tab from router events after destroy', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/pathfinders');
    expect(component.activeTab).toBe('pathfinders');

    fixture.destroy();

    await router.navigateByUrl('/companies');
    expect(component.activeTab).toBe('pathfinders');
  });
});
