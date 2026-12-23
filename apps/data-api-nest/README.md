This NestJS app is the HTTP + Socket.IO control plane (`data-api-nest`). It mounts `@supremegaming/api/v2`, including host-agent presence and command delivery.

Agents connect to Socket.IO namespace `/hosts` on this process. The Engine.IO path is `/{API_GLOBAL_PREFIX}/socket.io` (default `/api/socket.io`), the same prefix as REST. The Web UI must not reach agents; it calls this API, which emits to room `agent:{agentId}`. A host row is written when the agent emits `register` on that socket, not when `POST /agents/register` issues tokens.

Command HTTP surface (see [`libs/api/v2/README.md`](../../libs/api/v2/README.md)):

- `POST /api/hosts/:agentId/commands`
- `GET /api/hosts/:agentId/commands/:requestId`
- `GET /api/hosts/:agentId/commands/:requestId/events` (SSE)

Machine auth for agents uses `MACHINE_JWT_SECRET`. If that env var is unset, gateway auth middleware is disabled (dev only).

## Required configuration

Steam sign-in and the user session JWT are configured with environment variables. `userAuthOptions()` from `@supremegaming/api/v2` reads them and throws if `USER_JWT_SECRET`, `STEAM_API_KEY`, `STEAM_REALM`, or `STEAM_RETURN_URL` is unset.

```
USER_JWT_SECRET=
USER_JWT_EXPIRES_IN=15m
USER_REFRESH_TTL_MS=2592000000
AUTH_SUCCESS_REDIRECT=
COOKIE_SECURE=
STEAM_API_KEY=
STEAM_REALM=
STEAM_RETURN_URL=
```

`STEAM_RETURN_URL` must be the full Steam callback, including the API prefix. The default prefix is `api`, so a local URL looks like `http://localhost:<port>/api/auth/steam/return`. `STEAM_REALM` is the site origin Steam should trust, for example `http://localhost:<port>/`.

`USER_JWT_EXPIRES_IN` is the stateless access token lifetime (default `15m`). The token carries the user id and permissions. API requests trust that token until it expires and do not load the user again. `active: false` blocks a new Steam login and refresh. An access token that was already issued stays valid until it expires.

The Steam callback sets two `HttpOnly` `SameSite=Lax` cookies, `sg_access` and `sg_refresh`, and does not put the tokens in the response body. When `AUTH_SUCCESS_REDIRECT` is set, the browser is redirected there after the cookies are set. `POST /api/auth/refresh` rotates the refresh token, reloads permissions, and refuses a disabled user. `POST /api/auth/logout` revokes the refresh token and clears both cookies. `COOKIE_SECURE=true` marks the cookies `Secure`. That flag is also on when `NODE_ENV` is `production`.

A bearer `Authorization` header is still accepted and takes precedence over the access cookie.

You can get a Steam API key from here:

https://steamcommunity.com/dev/apikey

Mongo connects with `autoIndex: false`. `@supremegaming/api/v2` then calls `syncMongoIndexes` from `@supremegaming/utilities/mongo` on startup so collection indexes match the current schemas.

Startup requires `MONGO_URI` and `INTEGRATIONS_ENCRYPTION_KEY`. The encryption key is required to store shop database passwords.

Shop connections now come from Admin Integrations. After boot, enter any existing `REWARDS_DB_*` values there for `ase-donations` and `atlas-donations`. A missing integration turns that game's donations off.

`AppModule` loads those options through `AuthModule.forRoot`:

```ts
import { ApiV2Module, AuthModule, userAuthOptions } from '@supremegaming/api/v2';

@Module({
  imports: [mongoDb, AuthModule.forRoot(userAuthOptions()), ApiV2Module],
})
export class AppModule {}
```
