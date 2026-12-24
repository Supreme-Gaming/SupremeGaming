import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { Subject, of, throwError } from 'rxjs';

import { ConnectorRecord } from '@supremegaming/common/interfaces';
import { ConnectorsService } from '@supremegaming/data-access';

import { AdminConnectorFormComponent } from './connector-form.component';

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

  it('renders host, port, username, database, password, Test, and Save on Helm fields', async () => {
    await render();

    expect(fixture.nativeElement.querySelector('[formcontrolname="host"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="port"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="username"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="database"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="password"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[hlmField], [data-slot="field"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('button[hlmBtn]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-button')).toBeNull();
    expect(buttonByLabel('Test')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('button[type="submit"]')?.textContent).toContain('Save');
  });

  it('prefills ASE defaults when the connector is missing', async () => {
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
    connectorsService.get.mockReturnValue(
      throwError(() => ({ status: 404, error: { message: 'Donation connector atlas-donations was not found' } }))
    );
    await render();

    expect((fixture.nativeElement.querySelector('[formcontrolname="database"]') as HTMLInputElement).value).toBe('shop');
  });

  it('prefills ASA database asa_shop', async () => {
    routeKey = 'asa-donations';
    connectorsService.get.mockReturnValue(
      throwError(() => ({ status: 404, error: { message: 'Donation connector asa-donations was not found' } }))
    );
    await render();

    expect((fixture.nativeElement.querySelector('[formcontrolname="database"]') as HTMLInputElement).value).toBe(
      'asa_shop'
    );
  });

  it('keeps the password input write-only and empty', async () => {
    routeKey = 'asa-donations';
    connectorsService.get.mockReturnValue(
      of({ ...storedAsa, secretCiphertext: 'cipher-should-not-render' } as ConnectorRecord)
    );
    await render();

    const password: HTMLInputElement = fixture.nativeElement.querySelector('[formcontrolname="password"]');

    expect(password.type).toBe('password');
    expect(password.value).toBe('');
    expect(fixture.nativeElement.textContent).not.toContain('secret');
    expect(fixture.nativeElement.textContent).not.toContain('secretCiphertext');
    expect(fixture.nativeElement.textContent).not.toContain('cipher-should-not-render');
    expect((fixture.nativeElement.querySelector('[formcontrolname="host"]') as HTMLInputElement).value).toBe(
      'db.internal'
    );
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
    expect(fixture.nativeElement.querySelector('hlm-alert, [hlmAlert], [data-slot="alert"]')).toBeTruthy();
  });

  it('shows the API error when test fails', async () => {
    connectorsService.test.mockReturnValue(throwError(() => ({ error: { message: 'connect ECONNREFUSED' } })));
    await render();

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.componentInstance.test();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('connect ECONNREFUSED');
    expect(fixture.nativeElement.querySelector('hlm-alert, [hlmAlert], [data-slot="alert"]')).toBeTruthy();
  });

  it('shows a successful test result in a Helm alert', async () => {
    await render();

    fixture.componentInstance.form.patchValue({ password: 'shop-secret' });
    fixture.componentInstance.test();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Connection succeeded');
    expect(fixture.nativeElement.querySelector('hlm-alert, [hlmAlert], [data-slot="alert"]')).toBeTruthy();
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
    const testButton = buttonByLabel('Test');

    expect(save.disabled).toBe(true);
    expect(testButton.disabled).toBe(true);
    expect(() => fixture.componentInstance.save()).toThrow();
    expect(() => fixture.componentInstance.test()).toThrow();
    expect(connectorsService.save).not.toHaveBeenCalled();
    expect(connectorsService.test).not.toHaveBeenCalled();

    pending.next(storedAsa);
    pending.complete();
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('[formcontrolname="host"]') as HTMLInputElement).value).toBe(
      'db.internal'
    );
    expect(save.disabled).toBe(false);
  });

  it('does not offer a create form when loading the connector fails', async () => {
    routeKey = 'asa-donations';
    connectorsService.get.mockReturnValue(
      throwError(() => ({ status: 500, error: { message: 'Unable to decrypt stored connector' } }))
    );
    await render();

    expect(fixture.nativeElement.textContent).toContain('Unable to decrypt stored connector');
    expect(fixture.nativeElement.querySelector('hlm-alert, [hlmAlert], [data-slot="alert"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(connectorsService.save).not.toHaveBeenCalled();
  });

  function buttonByLabel(label: string): HTMLButtonElement {
    const button = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(
      (entry) => entry.textContent?.includes(label)
    );

    if (!button) {
      throw new Error(`Button labeled ${label} is required`);
    }

    return button;
  }
});
