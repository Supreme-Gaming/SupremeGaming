import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { compile } from 'sass';

import { HeroComponent } from './hero.component';

describe('HeroComponent', () => {
  let fixture: ComponentFixture<HeroComponent>;
  let styleElement: HTMLStyleElement;
  let compiledCss: string;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeroComponent, RouterTestingModule],
    }).compileComponents();

    const heroStyles = compile(join(__dirname, 'hero.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    compiledCss = heroStyles.css;
    const buttonStyles = compile(join(__dirname, '../../../forms/components/button/button.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });

    styleElement = document.createElement('style');
    styleElement.textContent = `${heroStyles.css}\n${buttonStyles.css.replace(/:host/g, 'supremegaming-button')}`;
    document.head.appendChild(styleElement);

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

  afterEach(() => {
    styleElement.remove();
  });

  it('renders the heading, body, and games call to action', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Keep The');
    expect(text).toContain('Lights On');
    expect(text).toContain('Community contributions keep the servers online.');
    expect(text).toContain('View Games');
    expect(fixture.nativeElement.querySelector('.hero-cta')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-button a').getAttribute('href')).toBe('/games');
    expect(fixture.nativeElement.querySelector('supremegaming-button .material-icons').textContent.trim()).toBe(
      'north_east'
    );
  });

  it('names the games call to action on the link', () => {
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('supremegaming-button a');

    expect(link.textContent).toContain('View Games');
  });

  it('draws a halo outline around the hero panel', () => {
    const hero: HTMLElement = fixture.nativeElement.querySelector('.hero');
    const styles = getComputedStyle(hero);

    expect(['0px', 'none', '']).toContain(styles.borderTopWidth);
    expect(compiledCss).toMatch(/\.hero\s*\{[^}]*outline:\s*1px solid #262626/);
    expect(compiledCss).toMatch(/\.hero\s*\{[^}]*outline-offset:\s*1px/);
  });

  it('keeps the games call to action free of the hero panel padding', () => {
    const button: HTMLElement = fixture.nativeElement.querySelector('supremegaming-button');
    const styles = getComputedStyle(button);

    expect(button.matches('.hero')).toBe(false);
    expect(styles.paddingTop).toBe('0px');
    expect(styles.paddingRight).toBe('0px');
    expect(styles.backgroundColor === 'rgba(0, 0, 0, 0)' || styles.backgroundColor === 'transparent').toBe(true);
  });
});
