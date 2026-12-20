# Admin Density, Host Cards, and Server List/Edit

## Goal

Tighten the authenticated Admin UI, make host telemetry easier to scan, and replace the Game Servers card list plus bottom create form with list, create, and edit views.

## Library ownership

- **`pages-admin`** (`libs/pages/admin`, `@supremegaming/pages/admin`): Admin shell spacing, host cards, servers table, create view, and edit view.
- **`ui`** (`libs/ui`, `@supremegaming/ui`): denser sticky split layout defaults, status-dot atom, and usage-bar atom.
- **`data-access`** (`libs/data-access`, `@supremegaming/data-access`): admin server GET and PATCH clients.
- **`common-interfaces`** (`libs/common/interfaces`, `@supremegaming/common/interfaces`): admin server record that includes secrets.
- **`api-v2`** (`libs/api/v2`, `@supremegaming/api/v2`): authenticated `GET /servers/:id/admin`.
- **`apps/supremegaming-angular`**: no new behavior; it already lazy-loads `pages-admin`.

Public pages keep their current spacing. This pass does not restyle the rest of the site.

## Decisions already confirmed

- Use approach 1: Admin-only density, list/edit routes, and a secret-bearing admin GET.
- Create starts from an Add button on the Game Servers list and opens the same form used for edit.
- Edit loads the current RCON password and other secrets.
- Public `GET /servers` and `GET /servers/:id` stay public and still omit secrets.
- The authenticated admin GET requires JWT and `admin.view`.
- Create submit still requires `server.create`. Edit submit requires `server.update`.

## Admin shell

Admin stays on the existing 1140 two-column grid with a sticky left TOC.

- Right-column vertical padding and gaps between blocks get smaller.
- TOC links drop to about `0.85rem`.
- TOC vertical padding gets smaller so the menu reads as a compact index.
- `Game Hosts` and `Game Servers` keep the current heading size.
- Page titles get more space above the heading and a clearer gap before the first card or table.

## Game Hosts

Hosts still poll `GET /hosts` every 5 seconds. That request still requires `host.view`.

Each host stays a card, with smaller padding, heading size, and body type. Cards sit closer together.

- Card title is the hostname.
- Agent id appears once, as a metric.
- If hostname is missing, the title falls back to agent id, then host id.
- The `Ready` badge is replaced by the same status-dot marker used on public server cards:
  - `ready` maps to online, green
  - `offline` maps to offline, red
  - `register` or unknown maps to busy, yellow
- The dot sits beside the hostname, with a tooltip for the host state.
- CPU, public IP, OS, last heartbeat, and agent id stay compact label/value pairs.
- RAM and each disk become usage bars. The bar shows used capacity. The caption shows free vs total, for example `8.0 GB free / 16.0 GB`.
- Missing telemetry omits the bar and shows `Unavailable`.

## Game Servers list

`/admin/servers` is a compact table.

Columns:

- map
- game
- port
- host
- right-most edit icon

An Add button sits with the page title and opens create. The game picker and form at the bottom of the list are removed.

The list still loads public `GET /servers` and `GET /hosts` so each row can show the owning host label. Host listing still requires `host.view`.

## Create and edit views

- Add goes to `/admin/servers/new`.
- The row icon goes to `/admin/servers/:id`.
- Both views use the same ARK and Atlas forms.
- Create still starts with the game picker, then the matching form.
- Edit loads the existing server, locks the game type, and prefills the matching form.
- ARK forms are used for `ark-ascended` and `ark-evolved`. Atlas forms are used for `atlas`.
- Save on create uses `POST /servers`.
- Save on edit uses `PATCH /servers/:id`.
- Users who can open Admin but lack the matching write permission still see the form, disabled.
- Cancel or a successful save returns to `/admin/servers` and reloads the table.

ARK form fields stay: host, port, rconport, rconpass, optional mapName, shouldProcess, serverDirectory, serverAltDir.

Atlas form fields stay: host, Redis Host port, rconport, rconpass, grid cell as mapName, optional clusterKey, shouldProcess, atlasRedisHost, atlasRedisPort, atlasRedisPassword.

Validators stay: Mongo host id, ports 1-65535, non-empty rconpass, Atlas `clusterKey` without `:`, and Atlas Redis port range.

## Admin server GET

Add `GET /servers/:id/admin`.

- Requires JWT and `admin.view`.
- Declared so it is not captured by public `GET /servers/:id`.
- Returns the public server fields plus `rconpass`, `shouldProcess`, `serverDirectory`, `serverAltDir`, `clusterKey`, `atlasRedisHost`, `atlasRedisPort`, and `atlasRedisPassword`.
- Missing ids return 404.

Public `GET /servers` and `GET /servers/:id` keep `GameServerResponseDto` and still omit secrets.

## Permissions

- `/admin` still requires `admin.view`.
- `GET /hosts` still requires `host.view`.
- `POST /hosts` still requires `host.create`.
- `GET /servers/:id/admin` requires `admin.view`.
- `POST /servers` still requires `server.create`.
- `PATCH /servers/:id` still requires `server.update`.
- `DELETE /servers/:id` still requires `server.delete`.
- Host commands, server commands, and agent routes stay unchanged.

## Errors

- Missing `admin.view` still redirects away from `/admin`.
- A missing or invalid server id on the edit route returns to the list.
- API 409/422 stay on the form with the server message.
- Host poll failures keep the last good snapshot.

## Testing

- `api-v2`: admin GET requires `admin.view`, returns secrets, and public GETs still omit them.
- `data-access`: admin GET and PATCH hit the v2 URLs.
- `ui`: status dot and usage bar render the expected states.
- `pages-admin`: denser host cards, no duplicate agent heading, servers table, Add and edit routes, ARK/Atlas field split, and disabled forms without the matching write permission.
- Run unit tests and lint on the touched projects.
- Browser-check hosts, the servers table, create, and edit.

## Out of scope

- Public game pages, legacy status, and online players
- Host create/edit UI
- Server delete UI
- Agent command console
- Live game-server query status
- User/permission management UI
- Site-wide density changes
