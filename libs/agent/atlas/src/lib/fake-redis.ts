interface ScanCall {
  cursor: string;
  pattern: string;
  nextCursor: string;
  keys: string[];
}

interface HscanCall {
  key: string;
  cursor: string;
  nextCursor: string;
}

/**
 * In-memory Redis stand-in that paginates SCAN and HSCAN independently of COUNT.
 */
export class FakeRedis {
  public readonly scanCalls: ScanCall[] = [];
  public readonly hscanCalls: HscanCall[] = [];
  public quitCalls = 0;

  private readonly strings = new Map<string, string>();
  private readonly hashes = new Map<string, Record<string, string>>();
  private readonly scanPageSize: number;
  private readonly hscanPageSize: number;

  public constructor(options?: { scanPageSize?: number; hscanPageSize?: number }) {
    this.scanPageSize = options?.scanPageSize ?? 1;
    this.hscanPageSize = options?.hscanPageSize ?? 2;
  }

  public setString(key: string, value: string): void {
    this.strings.set(key, value);
  }

  public setHash(key: string, value: Record<string, string>): void {
    this.hashes.set(key, { ...value });
  }

  public async scan(cursor: string | number, matchToken: 'MATCH', pattern: string): Promise<[string, string[]]> {
    if (matchToken !== 'MATCH') {
      throw new Error('FakeRedis SCAN requires MATCH');
    }

    const keys = this.allKeys();
    const start = Number(cursor);
    const page = keys.slice(start, start + this.scanPageSize);
    const nextIndex = start + this.scanPageSize;
    const nextCursor = nextIndex >= keys.length ? '0' : String(nextIndex);
    const matched = page.filter((key) => matchesPattern(key, pattern));

    this.scanCalls.push({
      cursor: String(cursor),
      pattern,
      nextCursor,
      keys: matched,
    });

    return [nextCursor, matched];
  }

  public async hscan(key: string, cursor: string | number): Promise<[string, string[]]> {
    const entries = flattenHash(this.hashes.get(key) ?? {});
    const start = Number(cursor);
    const page = entries.slice(start, start + this.hscanPageSize);
    const nextIndex = start + this.hscanPageSize;
    const nextCursor = nextIndex >= entries.length ? '0' : String(nextIndex);

    this.hscanCalls.push({
      key,
      cursor: String(cursor),
      nextCursor,
    });

    return [nextCursor, page];
  }

  public async get(key: string): Promise<string | null> {
    return this.strings.get(key) ?? null;
  }

  public async quit(): Promise<'OK'> {
    this.quitCalls += 1;

    return 'OK';
  }

  private allKeys(): string[] {
    return [...this.strings.keys(), ...this.hashes.keys()].sort();
  }
}

function flattenHash(hash: Record<string, string>): string[] {
  return Object.entries(hash).flatMap(([field, value]) => [field, value]);
}

function matchesPattern(key: string, pattern: string): boolean {
  if (pattern.endsWith('*')) {
    return key.startsWith(pattern.slice(0, -1));
  }

  return key === pattern;
}
