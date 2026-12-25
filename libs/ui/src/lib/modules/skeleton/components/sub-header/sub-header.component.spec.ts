import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubHeaderComponent } from './sub-header.component';

describe('SubHeaderComponent', () => {
  let component: SubHeaderComponent;
  let fixture: ComponentFixture<SubHeaderComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [SubHeaderComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SubHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders a Helm navigation host around projected links', () => {
    const fixture = TestBed.createComponent(SubHeaderComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-slot]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.container12')).toBeNull();
  });
});
