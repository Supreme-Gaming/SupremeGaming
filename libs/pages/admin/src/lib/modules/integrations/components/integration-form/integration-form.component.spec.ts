import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { Subject, of, throwError } from 'rxjs';

import { IntegrationRecord } from '@supremegaming/common/interfaces';
import { IntegrationsService } from '@supremegaming/data-access';
import { UIFormsModule } from '@supremegaming/ui';

import { AdminIntegrationFormComponent } from './integration-form.component';

describe('AdminIntegrationFormComponent', () => {
  let fixture: ComponentFixture<AdminIntegrationFormComponent>;
  let integrationsService: { get: jest.Mock; save: jest.Mock; test: jest.Mock };
  let routeKey: string;

  const storedAsa: IntegrationRecord = {
    key: 'asa-donations',
    type: 'mariadb',
    host: 'db.internal',
    port: 3306,
    username: 'shop',
    database: 'asa_shop',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };

  async function render(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CommonModule, ReactiveFormsModule, RouterTestingModule, UIFormsModule],
      declarations: [AdminIntegrationFormComponent],
      providers: [
        { provide: IntegrationsService, useValue: integrationsService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ key: routeKey }),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminIntegrationFormComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    routeKey = 'ase-donations';
    integrationsService = {
      get: jest.fn(() => throwError(() => ({ status: 404, error: { message: 'Donation integration ase-donations was not found' } }))),
      save: jest.fn(() => of(storedAsa)),
      test: jest.fn(() => of(undefined)),
    };
  });

  it('prefills ASE defaults when the integration is missing', async () => {
    await render();

    expect((fixture.nativeElement.querySelector('[formcontrolname="host"]') as HTMLInputElement).value).toBe(
      'host.docker.internal'
    );
    expect((fixture.nativeElement.querySelector('[formcontrolname="port"]') as HTMLInputElement).value).toBe('3307');
    expect((fixture.nativeElement.querySelector('[formcontrolname="username"]') as HTMLInputElement).value).toBe('root');
    expect((fixture.nativeElement.querySelector('[formcontrolname="database"]') as HTMLInputElement).value).toBe('shop');
  });

  it('prefills Atlas database shop', async () => {
    routeKey = 'atlas-donations';
    integrationsService.get.mockReturnValue(
      throwError(() => ({ status: 404, error: { message: 'Donation integration atlas-donations was not found' } }))
    );
    await render();

    expect((fixture.nativeElement.querySelector('[formcontrolname="database"]') as HTMLInputElement).value).toBe('shop');
  });

  it('prefills ASA database asa_shop', async () => {
    routeKey = 'asa-donations';
    integrationsService.get.mockReturnValue(
      throwError(() => ({ status: 404, error: { message: 'Donation integration asa-donations was not found' } }))
    );
    await render();

    expect((fixture.nativeElement.querySelector('[formcontrolname="database"]') as HTMLInputElement).value).toBe(
      'asa_shop'
    );
  });

  it('keeps the password input write-only and empty', async () => {
    routeKey = 'asa-donations';
    integrationsService.get.mockReturnValue(of(storedAsa));
    await render();

    const password: HTMLInputElement = fixture.nativeElement.querySelector('[formcontrolname="password"]');

    expect(password.type).toBe('password');
    expect(password.value).toBe('');
    expect(fixture.nativeElement.textContent).not.toContain('secret');
    expect((fixture.nativeElement.querySelector('[formcontrolname="host"]') as HTMLInputElement).value).toBe(
      'db.internal'
    );
  });

  it('saves the integration', async () => {
    await render();

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(integrationsService.save).toHaveBeenCalledWith('ase-donations', {
      type: 'mariadb',
      host: 'host.docker.internal',
      port: 3307,
      username: 'root',
      password: 'shop-secret',
      database: 'shop',
    });
  });

  it('omits a blank password when updating a stored integration', async () => {
    routeKey = 'asa-donations';
    integrationsService.get.mockReturnValue(of(storedAsa));
    await render();

    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(integrationsService.save).toHaveBeenCalledWith('asa-donations', {
      type: 'mariadb',
      host: 'db.internal',
      port: 3306,
      username: 'shop',
      database: 'asa_shop',
    });
  });

  it('tests the connection', async () => {
    await render();

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.detectChanges();
    fixture.componentInstance.test();

    expect(integrationsService.test).toHaveBeenCalledWith('ase-donations', {
      type: 'mariadb',
      host: 'host.docker.internal',
      port: 3307,
      username: 'root',
      password: 'shop-secret',
      database: 'shop',
    });
  });

  it('shows the API error when save fails', async () => {
    integrationsService.save.mockReturnValue(
      throwError(() => ({ error: { message: 'Password is required to create a donation integration' } }))
    );
    await render();

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Password is required to create a donation integration');
  });

  it('shows the API error when test fails', async () => {
    integrationsService.test.mockReturnValue(throwError(() => ({ error: { message: 'connect ECONNREFUSED' } })));
    await render();

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.componentInstance.test();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('connect ECONNREFUSED');
  });

  it('returns to the list after a successful save', async () => {
    await render();
    const router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/integrations']);
  });

  it('blocks save and test until the integration load finishes', async () => {
    const pending = new Subject<IntegrationRecord>();
    routeKey = 'asa-donations';
    integrationsService.get.mockReturnValue(pending.asObservable());
    await render();

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.detectChanges();

    const save: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    const testButton: HTMLButtonElement = Array.from(
      fixture.nativeElement.querySelectorAll('supremegaming-button') as NodeListOf<HTMLElement>
    )
      .find((button) => button.textContent?.includes('Test'))
      ?.querySelector('button') as HTMLButtonElement;

    expect(save.disabled).toBe(true);
    expect(testButton.disabled).toBe(true);
    expect(() => fixture.componentInstance.save()).toThrow();
    expect(() => fixture.componentInstance.test()).toThrow();
    expect(integrationsService.save).not.toHaveBeenCalled();
    expect(integrationsService.test).not.toHaveBeenCalled();

    pending.next(storedAsa);
    pending.complete();
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('[formcontrolname="host"]') as HTMLInputElement).value).toBe(
      'db.internal'
    );
    expect(save.disabled).toBe(false);
  });

  it('does not offer a create form when loading the integration fails', async () => {
    routeKey = 'asa-donations';
    integrationsService.get.mockReturnValue(
      throwError(() => ({ status: 500, error: { message: 'Unable to decrypt stored integration' } }))
    );
    await render();

    expect(fixture.nativeElement.textContent).toContain('Unable to decrypt stored integration');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(integrationsService.save).not.toHaveBeenCalled();
  });
});
