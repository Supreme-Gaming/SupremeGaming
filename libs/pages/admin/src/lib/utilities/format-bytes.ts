/** Format a byte count as a one-decimal gigabyte string. */
export function formatBytes(bytes?: number): string {
  if (bytes == null || Number.isNaN(bytes)) {
    throw new Error('Byte count is required');
  }

  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}
