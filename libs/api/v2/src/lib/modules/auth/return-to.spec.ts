import { resolveReturnTo } from './return-to';

const origins = ['http://localhost:4200', 'https://supremegaming.gg'];

describe('resolveReturnTo', () => {
  it('accepts an absolute url on an allowed origin', () => {
    expect(resolveReturnTo('http://localhost:4200/games/ark?x=1', origins)).toBe(
      'http://localhost:4200/games/ark?x=1'
    );
    expect(resolveReturnTo('https://supremegaming.gg/donate', origins)).toBe('https://supremegaming.gg/donate');
  });

  it('rejects other origins, protocol-relative urls, and malformed values', () => {
    expect(resolveReturnTo('https://evil.example/phish', origins)).toBeNull();
    expect(resolveReturnTo('//evil.example/phish', origins)).toBeNull();
    expect(resolveReturnTo('/games/ark', origins)).toBeNull();
    expect(resolveReturnTo('not a url', origins)).toBeNull();
    expect(resolveReturnTo(undefined, origins)).toBeNull();
    expect(resolveReturnTo('http://localhost:4200/games', [])).toBeNull();
  });
});
