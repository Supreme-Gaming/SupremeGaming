import { TimeAgoPipe } from './time-ago.pipe';

describe('TimeAgoPipe', () => {
  const now = Date.parse('2026-12-20T12:00:00.000Z');
  let pipe: TimeAgoPipe;

  beforeEach(() => {
    pipe = new TimeAgoPipe();
  });

  it('returns now when the timestamp is less than 10 seconds ago', () => {
    expect(pipe.transform('2026-12-20T11:59:50.001Z', now)).toBe('Now');
    expect(pipe.transform('2026-12-20T11:59:59.000Z', now)).toBe('Now');
  });

  it('returns seconds ago from 10 seconds onward', () => {
    expect(pipe.transform('2026-12-20T11:59:50.000Z', now)).toBe('10 Seconds Ago');
    expect(pipe.transform('2026-12-20T11:59:01.000Z', now)).toBe('59 Seconds Ago');
  });

  it('returns minutes, hours, and days ago for larger ages', () => {
    expect(pipe.transform('2026-12-20T11:59:00.000Z', now)).toBe('1 Minute Ago');
    expect(pipe.transform('2026-12-20T11:01:00.000Z', now)).toBe('59 Minutes Ago');
    expect(pipe.transform('2026-12-20T11:00:00.000Z', now)).toBe('1 Hour Ago');
    expect(pipe.transform('2026-12-19T13:00:00.000Z', now)).toBe('23 Hours Ago');
    expect(pipe.transform('2026-12-19T12:00:00.000Z', now)).toBe('1 Day Ago');
    expect(pipe.transform('2026-12-17T12:00:00.000Z', now)).toBe('3 Days Ago');
  });

  it('throws when the timestamp is missing or invalid', () => {
    expect(() => pipe.transform('', now)).toThrow('Heartbeat timestamp is required');
    expect(() => pipe.transform('not-a-date', now)).toThrow('Heartbeat timestamp is invalid');
  });
});
