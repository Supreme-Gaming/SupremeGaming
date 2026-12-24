import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { CommunityComponent } from './community.component';

describe('CommunityComponent', () => {
  let component: CommunityComponent;
  let fixture: ComponentFixture<CommunityComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, CommunityComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CommunityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the community links without 1140 grid chrome', () => {
    const text = fixture.nativeElement.textContent;
    const links = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];

    expect(text).toContain('Community Rules');
    expect(text).toContain('Support');
    expect(text).toContain('Reddit');
    expect(text).toContain('Forums');
    expect(links.find((link) => link.textContent?.includes('Reddit'))?.getAttribute('href')).toBe(
      'https://www.reddit.com/r/SupremeGaming/'
    );
    expect(links.find((link) => link.textContent?.includes('Forums'))?.getAttribute('href')).toBe(
      'https://supremegaming.gg/forums/'
    );
    expect(fixture.nativeElement.querySelector('.container12')).toBeNull();
  });
});
