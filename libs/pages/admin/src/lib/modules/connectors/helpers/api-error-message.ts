/** Reads a Nest or HTTP error message, falling back when the response has none. */
export function apiErrorMessage(
  error: { error?: { message?: string | string[] }; message?: string },
  fallback: string
): string {
  const message = error.error?.message;

  if (Array.isArray(message) && message.length > 0) {
    return message.join(', ');
  }

  if (typeof message === 'string' && message) {
    return message;
  }

  return error.message || fallback;
}
