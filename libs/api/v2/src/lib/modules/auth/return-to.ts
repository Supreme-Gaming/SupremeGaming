const HTTP_PROTOCOLS = new Set(['http:', 'https:']);

export function resolveReturnTo(value: string | undefined, origins: string[]): string | null {
  if (!value || origins.length === 0 || value.startsWith('//')) {
    return null;
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (!HTTP_PROTOCOLS.has(url.protocol) || !origins.includes(url.origin)) {
    return null;
  }

  return url.toString();
}
