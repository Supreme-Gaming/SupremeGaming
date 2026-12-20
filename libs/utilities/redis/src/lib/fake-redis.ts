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

interface LrangeCall {
  key: string;
  start: number;
  stop: number;
  count: number;
}

/**
 * In-memory Redis stand-in that paginates SCAN and HSCAN independently of COUNT.
 * LRANGE returns the requested range, matching Redis.
 */
export class FakeRedis {
  public readonly scanCalls: ScanCall[] = [];
  public readonly hscanCalls: HscanCall[] = [];
  public readonly lrangeCalls: LrangeCall[] = [];
  public quitCalls = 0;
  public maxInFlight = 0;

  private inFlight = 0;
  private readonly strings = new Map<string, string>();
  private readonly hashes = new Map<string, Record<string, string>>();
  private readonly lists = new Map<string, string[]>();
  private readonly scanPageSize: number;
  private readonly hscanPageSize: number;
  private readonly delayMs: number;

  public constructor(options?: { scanPageSize?: number; hscanPageSize?: number; delayMs?: number }) {
    this.scanPageSize = options?.scanPageSize ?? 1;
    this.hscanPageSize = options?.hscanPageSize ?? 2;
    this.delayMs = options?.delayMs ?? 0;
  }

  public setString(key: string, value: string): void {
    this.strings.set(key, value);
  }

  public setHash(key: string, value: Record<string, string>): void {
    this.hashes.set(key, { ...value });
  }

  public setList(key: string, value: string[]): void {
    this.lists.set(key, [...value]);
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
    await this.trackDelay();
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

    this.releaseDelay();

    return [nextCursor, page];
  }

  public async get(key: string): Promise<string | null> {
    await this.trackDelay();
    const value = this.strings.get(key) ?? null;
    this.releaseDelay();

    return value;
  }

  public async lrange(key: string, start: number, stop: number): Promise<string[]> {
    await this.trackDelay();
    const values = this.lists.get(key) ?? [];
    const end = stop < 0 ? values.length + stop : stop;
    const page = values.slice(start, end + 1);

    this.lrangeCalls.push({
      key,
      start,
      stop,
      count: page.length,
    });

    this.releaseDelay();

    return page;
  }

  public async quit(): Promise<'OK'> {
    this.quitCalls += 1;

    return 'OK';
  }

  private allKeys(): string[] {
    return [...this.strings.keys(), ...this.hashes.keys(), ...this.lists.keys()].sort();
  }

  private async trackDelay(): Promise<void> {
    this.inFlight += 1;
    this.maxInFlight = Math.max(this.maxInFlight, this.inFlight);

    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }
  }

  private releaseDelay(): void {
    this.inFlight -= 1;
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
