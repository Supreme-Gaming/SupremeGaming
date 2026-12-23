import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';

import { IntegrationRecord } from '@supremegaming/common/interfaces';
import { IntegrationsService } from '@supremegaming/data-access';
import { UiDashboardModule, UIFormsModule } from '@supremegaming/ui';

import { AdminIntegrationsComponent } from './integrations.component';

describe('AdminIntegrationsComponent', () => {
  let fixture: ComponentFixture<AdminIntegrationsComponent>;
  let component: AdminIntegrationsComponent;
  let integrationsService: { list: jest.Mock; remove: jest.Mock };

  const asaRecord: IntegrationRecord = {
    key: 'asa-donations',
    type: 'mariadb',
    host: 'db.internal',
    port: 3306,
    username: 'shop',
    database: 'asa_shop',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };

  beforeEach(async () => {
    integrationsService = {
      list: jest.fn(() => of([asaRecord])),
      remove: jest.fn(() => of(undefined)),
    };

    jest.spyOn(window, 'confirm').mockReturnValue(true);

    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, UiDashboardModule, UIFormsModule],
      declarations: [AdminIntegrationsComponent],
      providers: [{ provide: IntegrationsService, useValue: integrationsService }],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminIntegrationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders ASE, Atlas, and ASA slots', () => {
    expect(fixture.nativeElement.textContent).toContain('ASE');
    expect(fixture.nativeElement.textContent).toContain('Atlas');
    expect(fixture.nativeElement.textContent).toContain('ASA');
  });

  it('deletes an integration', () => {
    component.remove('asa-donations');
    expect(integrationsService.remove).toHaveBeenCalledWith('asa-donations');
  });

  it('asks for confirmation before deleting an integration', () => {
    (window.confirm as jest.Mock).mockReturnValue(false);

    component.remove('asa-donations');

    expect(window.confirm).toHaveBeenCalled();
    expect(integrationsService.remove).not.toHaveBeenCalled();
  });

  it('shows the API error when delete fails', () => {
    integrationsService.remove.mockReturnValue(
      throwError(() => ({ error: { message: 'Donation integration asa-donations was not found' } }))
    );

    component.remove('asa-donations');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Donation integration asa-donations was not found');
  });

  it('shows stored connection details for a configured slot', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('db.internal');
    expect(text).toContain('3306');
    expect(text).toContain('asa_shop');
  });

  it('opens the form for a slot', () => {
    const router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);

    component.configure('ase-donations');

    expect(router.navigate).toHaveBeenCalledWith(['/admin/integrations', 'ase-donations']);
  });
});
