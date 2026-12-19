const SCAN_COUNT_HINT = 100;

export interface AtlasRedisClient {
  scan(
    cursor: string | number,
    matchToken: 'MATCH',
    pattern: string,
    countToken: 'COUNT',
    count: number
  ): Promise<[string, string[]]>;
  hscan(key: string, cursor: string | number, countToken: 'COUNT', count: number): Promise<[string, string[]]>;
  get(key: string): Promise<string | null>;
  lrange(key: string, start: number, stop: number): Promise<string[]>;
  quit(): Promise<unknown>;
}

/**
 * Walk SCAN until the cursor returns to 0. COUNT is a hint, and empty MATCH pages still continue.
 */
export async function scanKeys(redis: AtlasRedisClient, pattern: string): Promise<string[]> {
  const keys: string[] = [];
  let cursor = '0';

  do {
    const [nextCursor, page] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', SCAN_COUNT_HINT);

    keys.push(...page);
    cursor = String(nextCursor);
  } while (cursor !== '0');

  return keys;
}

/**
 * Walk LRANGE until a short page so every list entry is read.
 */
export async function scanList(redis: AtlasRedisClient, key: string): Promise<string[]> {
  const values: string[] = [];

  for (let start = 0; ; start += SCAN_COUNT_HINT) {
    const page = await redis.lrange(key, start, start + SCAN_COUNT_HINT - 1);

    values.push(...page);

    if (page.length < SCAN_COUNT_HINT) {
      return values;
    }
  }
}

/**
 * Walk HSCAN until the cursor returns to 0 so every hash field is read.
 */
export async function scanHash(redis: AtlasRedisClient, key: string): Promise<Record<string, string>> {
  const fields: Record<string, string> = {};
  let cursor = '0';

  do {
    const [nextCursor, entries] = await redis.hscan(key, cursor, 'COUNT', SCAN_COUNT_HINT);

    for (let index = 0; index < entries.length; index += 2) {
      fields[entries[index]] = entries[index + 1];
    }

    cursor = String(nextCursor);
  } while (cursor !== '0');

  return fields;
}
