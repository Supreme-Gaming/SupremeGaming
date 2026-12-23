import 'reflect-metadata';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { TestIntegrationDto } from './test-integration.dto';

describe('TestIntegrationDto', () => {
  it('accepts an empty payload', async () => {
    const dto = plainToInstance(TestIntegrationDto, {});

    expect(await validate(dto)).toHaveLength(0);
  });

  it('accepts a partial MariaDB payload', async () => {
    const dto = plainToInstance(TestIntegrationDto, { host: '127.0.0.1', port: 3307 });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejects a provided type other than mariadb', async () => {
    const dto = plainToInstance(TestIntegrationDto, { type: 'mysql' });

    expect(await validate(dto)).not.toHaveLength(0);
  });
});
