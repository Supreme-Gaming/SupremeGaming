import 'reflect-metadata';

import { Expose, plainToInstance } from 'class-transformer';

import { ToIsoDate, ToStringId, TrimString } from './transforms';

class TransformSampleDto {
  @Expose()
  @TrimString()
  public name?: unknown;

  @Expose()
  @ToStringId()
  public id?: string;

  @Expose()
  @ToStringId()
  public host?: string;

  @Expose()
  @ToIsoDate()
  public createdAt?: unknown;
}

describe('transforms', () => {
  it('trims string values and leaves other values unchanged', () => {
    const trimmed = plainToInstance(TransformSampleDto, { name: '  Ada  ' });
    const untouched = plainToInstance(TransformSampleDto, { name: 12 });

    expect(trimmed.name).toBe('Ada');
    expect(untouched.name).toBe(12);
  });

  it('stringifies Mongo ids from _id, nested ids, and raw values', () => {
    const fromMongoId = plainToInstance(TransformSampleDto, { _id: { toString: () => 'abc' }, id: 'ignored' });
    const fromNestedHost = plainToInstance(TransformSampleDto, { host: { _id: 'host-1' } });
    const fromRawHost = plainToInstance(TransformSampleDto, { host: 42 });
    const missing = plainToInstance(TransformSampleDto, {});

    expect(fromMongoId.id).toBe('abc');
    expect(fromNestedHost.host).toBe('host-1');
    expect(fromRawHost.host).toBe('42');
    expect(missing.id).toBeUndefined();
  });

  it('converts Date values to ISO strings', () => {
    const createdAt = new Date('2026-12-18T00:00:00.000Z');
    const fromDate = plainToInstance(TransformSampleDto, { createdAt });
    const fromString = plainToInstance(TransformSampleDto, { createdAt: 'already-iso' });

    expect(fromDate.createdAt).toBe('2026-12-18T00:00:00.000Z');
    expect(fromString.createdAt).toBe('already-iso');
  });
});
