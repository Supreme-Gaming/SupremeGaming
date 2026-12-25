import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UiHelmComponent } from './ui-helm.component';

describe('UiHelmComponent', () => {
  let component: UiHelmComponent;
  let fixture: ComponentFixture<UiHelmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UiHelmComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(UiHelmComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
