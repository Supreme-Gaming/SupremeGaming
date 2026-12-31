import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { Subject, of, throwError } from 'rxjs';

import { ConnectorRecord } from '@supremegaming/common/interfaces';
import { ConnectorsService } from '@supremegaming/data-access';

import { AdminConnectorFormComponent } from './connector-form.component';

function nativeField(root: HTMLElement, name: string): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  const host = root.querySelector(`[formcontrolname="${name}"]`);
  const native = host?.querySelector('input, select, textarea') as
    | HTMLInputElement
    | HTMLSelectElement
    | HTMLTextAreaElement
    | null;

  if (!native) {
    throw new Error(`Missing native control for ${name}`);
  }

  return native;
}

function fieldValue(root: HTMLElement, name: string): string {
  return nativeField(root, name).value;
}

describe('AdminConnectorFormComponent', () => {
  let fixture: ComponentFixture<AdminConnectorFormComponent>;
  let connectorsService: { get: jest.Mock; save: jest.Mock; test: jest.Mock };
  let routeKey: string;

  const storedAsa: ConnectorRecord = {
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
      imports: [CommonModule, ReactiveFormsModule, RouterTestingModule, AdminConnectorFormComponent],
      providers: [
        { provide: ConnectorsService, useValue: connectorsService },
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

    fixture = TestBed.createComponent(AdminConnectorFormComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    routeKey = 'ase-donations';
    connectorsService = {
      get: jest.fn(() => throwError(() => ({ status: 404, error: { message: 'Donation connector ase-donations was not found' } }))),
      save: jest.fn(() => of(storedAsa)),
      test: jest.fn(() => of(undefined)),
    };
  });

  it('prefills ASE defaults when the connector is missing', async () => {
    await render();

    expect(fieldValue(fixture.nativeElement, 'host')).toBe('host.docker.internal');
    expect(fieldValue(fixture.nativeElement, 'port')).toBe('3307');
    expect(fieldValue(fixture.nativeElement, 'username')).toBe('root');
    expect(fieldValue(fixture.nativeElement, 'database')).toBe('shop');
  });

  it('prefills Atlas database shop', async () => {
    routeKey = 'atlas-donations';
    connectorsService.get.mockReturnValue(
      throwError(() => ({ status: 404, error: { message: 'Donation connector atlas-donations was not found' } }))
    );
    await render();

    expect(fieldValue(fixture.nativeElement, 'database')).toBe('shop');
  });

  it('prefills ASA database asa_shop', async () => {
    routeKey = 'asa-donations';
    connectorsService.get.mockReturnValue(
      throwError(() => ({ status: 404, error: { message: 'Donation connector asa-donations was not found' } }))
    );
    await render();

    expect(fieldValue(fixture.nativeElement, 'database')).toBe('asa_shop');
  });

  it('keeps the password input write-only and empty', async () => {
    routeKey = 'asa-donations';
    connectorsService.get.mockReturnValue(of(storedAsa));
    await render();

    const password = nativeField(fixture.nativeElement, 'password') as HTMLInputElement;

    expect(password.type).toBe('password');
    expect(password.value).toBe('');
    expect(fixture.nativeElement.textContent).not.toContain('secret');
    expect(fieldValue(fixture.nativeElement, 'host')).toBe('db.internal');
  });

  it('saves the connector', async () => {
    await render();

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(connectorsService.save).toHaveBeenCalledWith('ase-donations', {
      type: 'mariadb',
      host: 'host.docker.internal',
      port: 3307,
      username: 'root',
      password: 'shop-secret',
      database: 'shop',
    });
  });

  it('omits a blank password when updating a stored connector', async () => {
    routeKey = 'asa-donations';
    connectorsService.get.mockReturnValue(of(storedAsa));
    await render();

    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(connectorsService.save).toHaveBeenCalledWith('asa-donations', {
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

    expect(connectorsService.test).toHaveBeenCalledWith('ase-donations', {
      type: 'mariadb',
      host: 'host.docker.internal',
      port: 3307,
      username: 'root',
      password: 'shop-secret',
      database: 'shop',
    });
  });

  it('shows the API error when save fails', async () => {
    connectorsService.save.mockReturnValue(
      throwError(() => ({ error: { message: 'Password is required to create a donation connector' } }))
    );
    await render();

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Password is required to create a donation connector');
  });

  it('shows the API error when test fails', async () => {
    connectorsService.test.mockReturnValue(throwError(() => ({ error: { message: 'connect ECONNREFUSED' } })));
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

    expect(router.navigate).toHaveBeenCalledWith(['/admin/connectors']);
  });

  it('blocks save and test until the connector load finishes', async () => {
    const pending = new Subject<ConnectorRecord>();
    routeKey = 'asa-donations';
    connectorsService.get.mockReturnValue(pending.asObservable());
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
    expect(connectorsService.save).not.toHaveBeenCalled();
    expect(connectorsService.test).not.toHaveBeenCalled();

    pending.next(storedAsa);
    pending.complete();
    fixture.detectChanges();

    expect(fieldValue(fixture.nativeElement, 'host')).toBe('db.internal');
    expect(save.disabled).toBe(false);
  });

  it('does not offer a create form when loading the connector fails', async () => {
    routeKey = 'asa-donations';
    connectorsService.get.mockReturnValue(
      throwError(() => ({ status: 500, error: { message: 'Unable to decrypt stored connector' } }))
    );
    await render();

    expect(fixture.nativeElement.textContent).toContain('Unable to decrypt stored connector');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(connectorsService.save).not.toHaveBeenCalled();
  });

  it('renders the connector form in the card group and keeps actions in the form', async () => {
    await render();

    const actions: HTMLElement = fixture.nativeElement.querySelector('.form-actions');
    const labels = Array.from(actions.querySelectorAll('supremegaming-button')).map((button: HTMLElement) =>
      button.textContent?.replace(/\s+/g, ' ').trim()
    );

    expect(fixture.nativeElement.querySelector('supremegaming-card-group')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-card-group-header')?.textContent).toContain('ASE');
    expect(fixture.nativeElement.querySelector('supremegaming-card-group-header button')).toBeNull();
    expect(labels[0]).toContain('Cancel');
    expect(labels[1]).toContain('Test');
    expect(labels[2]).toContain('Save');
  });
});
