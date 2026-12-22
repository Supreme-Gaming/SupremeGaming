export interface MigrationConfig {
  mysqlHost: string;
  mysqlPort: number;
  mysqlUser: string;
  mysqlPassword: string;
  mongoUri: string;
}

function requireEnv(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];

  if (value === undefined || value === '') {
    throw new Error(`${name} is required`);
  }

  return value;
}

export function loadMigrationConfig(env: NodeJS.ProcessEnv): MigrationConfig {
  const mysqlPort = Number(requireEnv(env, 'MYSQL_PORT'));

  if (!Number.isInteger(mysqlPort) || mysqlPort <= 0) {
    throw new Error('MYSQL_PORT must be a positive integer');
  }

  return {
    mysqlHost: requireEnv(env, 'MYSQL_HOST'),
    mysqlPort,
    mysqlUser: requireEnv(env, 'MYSQL_USER'),
    mysqlPassword: requireEnv(env, 'MYSQL_PASSWORD'),
    mongoUri: requireEnv(env, 'MONGO_URI'),
  };
}
