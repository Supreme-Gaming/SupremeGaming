import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { HeroComponent } from './hero.component';

describe('HeroComponent', () => {
  let fixture: ComponentFixture<HeroComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeroComponent, RouterTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(HeroComponent);
    fixture.componentInstance.headingLine1 = 'Keep The';
    fixture.componentInstance.headingLine2 = 'Lights On';
    fixture.componentInstance.body = 'Community contributions keep the servers online.';
    fixture.componentInstance.imageSrc = 'assets/images/redesign/hero-card.png';
    fixture.componentInstance.imageAlt = 'Community servers';
    fixture.componentInstance.imageTag = 'Community';
    fixture.componentInstance.imageCtaLabel = 'View Games';
    fixture.componentInstance.imageCtaLink = ['/games'];
    fixture.detectChanges();
  });

  it('renders the heading, body, and games call to action', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Keep The');
    expect(text).toContain('Lights On');
    expect(text).toContain('Community contributions keep the servers online.');
    expect(text).toContain('View Games');
    expect(fixture.nativeElement.querySelector('.hero-cta')).toBeNull();
    expect(fixture.nativeElement.querySelector('.hero-card-link').getAttribute('href')).toBe('/games');
    expect(fixture.nativeElement.querySelector('.hero-card-link-icon').textContent.trim()).toBe('north_east');
  });
});
