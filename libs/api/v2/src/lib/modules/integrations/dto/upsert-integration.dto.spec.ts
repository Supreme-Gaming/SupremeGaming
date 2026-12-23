import 'reflect-metadata';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UpsertIntegrationDto } from './upsert-integration.dto';

describe('UpsertIntegrationDto', () => {
  const validPayload = {
    type: 'mariadb',
    host: 'host.docker.internal',
    port: 3307,
    username: 'root',
    database: 'asa_shop',
  };

  it('accepts a MariaDB payload without a password', async () => {
    const dto = plainToInstance(UpsertIntegrationDto, validPayload);

    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejects a type other than mariadb', async () => {
    const dto = plainToInstance(UpsertIntegrationDto, { ...validPayload, type: 'mysql' });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('rejects empty host, username, or database', async () => {
    const emptyHost = plainToInstance(UpsertIntegrationDto, { ...validPayload, host: '' });
    const emptyUsername = plainToInstance(UpsertIntegrationDto, { ...validPayload, username: '' });
    const emptyDatabase = plainToInstance(UpsertIntegrationDto, { ...validPayload, database: '' });

    expect(await validate(emptyHost)).not.toHaveLength(0);
    expect(await validate(emptyUsername)).not.toHaveLength(0);
    expect(await validate(emptyDatabase)).not.toHaveLength(0);
  });

  it('rejects a non-integer port', async () => {
    const dto = plainToInstance(UpsertIntegrationDto, { ...validPayload, port: 3307.5 });

    expect(await validate(dto)).not.toHaveLength(0);
  });
});
