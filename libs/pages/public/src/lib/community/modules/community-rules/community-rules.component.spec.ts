import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CommunityRulesComponent } from './community-rules.component';

describe('CommunityRulesComponent', () => {
  let component: CommunityRulesComponent;
  let fixture: ComponentFixture<CommunityRulesComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommunityRulesComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CommunityRulesComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http
      .expectOne('https://raw.githubusercontent.com/Proantagonist/SupremeGamingRules/staging/Community/rules.md')
      .flush('# **COMMUNITY AND DISCORD RULES**');
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the rules heading without 1140 grid chrome', () => {
    const fragment = fixture.nativeElement.querySelector('supremegaming-content-fragment');

    expect(fixture.nativeElement.textContent).toContain('COMMUNITY AND DISCORD RULES');
    expect(fragment.getAttribute('url')).toBe(
      'https://raw.githubusercontent.com/Proantagonist/SupremeGamingRules/staging/Community/rules.md'
    );
    expect(fixture.nativeElement.querySelector('.container12')).toBeNull();
  });
});
