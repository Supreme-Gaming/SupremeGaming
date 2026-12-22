import { loadMigrationConfig } from './migration-config';

describe('loadMigrationConfig', () => {
  const validEnv = {
    MYSQL_HOST: '127.0.0.1',
    MYSQL_PORT: '3306',
    MYSQL_USER: 'root',
    MYSQL_PASSWORD: 'localdev',
    MONGO_URI: 'mongodb://localhost:27017/supremegaming',
  };

  it('returns parsed MySQL settings and the Mongo URI', () => {
    expect(loadMigrationConfig(validEnv)).toEqual({
      mysqlHost: '127.0.0.1',
      mysqlPort: 3306,
      mysqlUser: 'root',
      mysqlPassword: 'localdev',
      mongoUri: 'mongodb://localhost:27017/supremegaming',
    });
  });

  it('throws when a required env var is missing', () => {
    expect(() => loadMigrationConfig({ ...validEnv, MYSQL_HOST: '' })).toThrow('MYSQL_HOST is required');
    expect(() => loadMigrationConfig({ ...validEnv, MONGO_URI: undefined })).toThrow('MONGO_URI is required');
  });

  it('throws when MYSQL_PORT is not a positive integer', () => {
    expect(() => loadMigrationConfig({ ...validEnv, MYSQL_PORT: 'abc' })).toThrow('MYSQL_PORT must be a positive integer');
  });
});
