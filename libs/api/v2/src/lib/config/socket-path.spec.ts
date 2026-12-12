import { hostSocketEnginePath } from './socket-path';

describe('hostSocketEnginePath', () => {
  it('uses the api prefix when the env var is unset', () => {
    expect(hostSocketEnginePath(undefined)).toBe('/api/socket.io');
  });

  it('uses the configured prefix', () => {
    expect(hostSocketEnginePath('v2')).toBe('/v2/socket.io');
  });

  it('strips extra slashes', () => {
    expect(hostSocketEnginePath('/api/')).toBe('/api/socket.io');
  });

  it('treats an empty prefix like the data API bootstrap', () => {
    expect(hostSocketEnginePath('')).toBe('/api/socket.io');
  });
});
