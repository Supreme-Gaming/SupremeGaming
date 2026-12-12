/**
 * Engine.IO path for the host-agent namespace.
 * It sits under the REST global prefix so a proxy that only forwards `/api` also forwards the handshake.
 * An empty prefix matches `API_GLOBAL_PREFIX || 'api'` in the data API bootstrap.
 */
export function hostSocketEnginePath(prefix = process.env.API_GLOBAL_PREFIX): string {
  const normalized = (prefix || 'api').replace(/^\/+|\/+$/g, '');

  return normalized ? `/${normalized}/socket.io` : '/socket.io';
}
