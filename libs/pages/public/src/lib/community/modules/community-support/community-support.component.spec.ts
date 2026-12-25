import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CommunitySupportComponent } from './community-support.component';

describe('CommunitySupportComponent', () => {
  let component: CommunitySupportComponent;
  let fixture: ComponentFixture<CommunitySupportComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommunitySupportComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CommunitySupportComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http
      .expectOne('https://raw.githubusercontent.com/Proantagonist/SupremeGamingRules/staging/Community/support.md')
      .flush('# **Community Support**');
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the support heading and Discord widget without 1140 grid chrome', () => {
    const fragment = fixture.nativeElement.querySelector('supremegaming-content-fragment');
    const iframe = fixture.nativeElement.querySelector('iframe') as HTMLIFrameElement;

    expect(fixture.nativeElement.textContent).toContain('Community Support');
    expect(fragment.getAttribute('url')).toBe(
      'https://raw.githubusercontent.com/Proantagonist/SupremeGamingRules/staging/Community/support.md'
    );
    expect(iframe.getAttribute('src')).toBe('https://discord.com/widget?id=255064535222714368&theme=dark');
    expect(fixture.nativeElement.querySelector('.container12')).toBeNull();
    expect(fixture.nativeElement.querySelector('.column7')).toBeNull();
    expect(fixture.nativeElement.querySelector('.column4')).toBeNull();
  });
});
