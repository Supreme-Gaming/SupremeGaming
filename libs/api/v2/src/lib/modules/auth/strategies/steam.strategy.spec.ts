import { Permission } from '../enum/permissions.enum';
import { SteamStrategy } from './steam.strategy';
import { AuthModuleOptions, ISteamProfile } from '../types/types';

const options: AuthModuleOptions = {
  jwt: { secret: 'test-secret' },
  jwtStrategy: {
    jwtFromRequest: () => null,
    secretOrKey: 'test-secret',
    ignoreExpiration: false,
  },
  steamStrategy: {
    returnURL: 'http://localhost/auth/steam/return',
    realm: 'http://localhost/',
    apiKey: 'steam-key',
  },
  session: {
    accessCookie: 'sg_access',
    refreshCookie: 'sg_refresh',
    cookieSecure: false,
    accessCookiePath: '/api',
    authCookiePath: '/api/auth',
    refreshTtlMs: 1000,
    returnCookie: 'sg_auth_return',
    returnTtlMs: 600_000,
    returnOrigins: [],
  },
  redis: {
    host: 'localhost',
    port: 6379,
  },
};

function profile(steamId: string, displayName: string, extra: Record<string, unknown> = {}): ISteamProfile {
  return {
    provider: 'steam',
    id: steamId,
    displayName,
    _json: {
      steamid: steamId,
      personaname: displayName,
      avatar: 'avatar',
      avatarfull: 'avatarfull',
      avatarhash: 'hash',
      avatarmedium: 'avatarmedium',
      profileurl: 'https://steamcommunity.com/id/example',
      communityvisibilitystate: 3,
      profilestate: 1,
      personastate: false,
      personastateflags: false,
      lastlogoff: 0,
      commentpermission: 0,
      primaryclanid: '0',
      loccountrycode: '',
      locstatecode: '',
      realname: 'Real Name',
      ...extra,
    } as ISteamProfile['_json'],
  };
}

function createModels() {
  const users: any[] = [];
  const links: any[] = [];
  let nextId = 1;

  const userModel = {
    countDocuments: jest.fn(async () => users.length),
    create: jest.fn(async (data: Record<string, unknown>) => {
      const _id = `user-${nextId++}`;
      const doc = {
        ...data,
        _id,
        id: _id,
        save: jest.fn(async () => doc),
      };

      users.push(doc);

      return doc;
    }),
    findById: jest.fn(async (id: unknown) => users.find((user) => user._id === id) ?? null),
  };

  const userLinkModel = {
    findOne: jest.fn(async (query: { steamId: string }) => links.find((link) => link.steamId === query.steamId) ?? null),
    create: jest.fn(async (data: Record<string, unknown>) => {
      const doc = {
        ...data,
        save: jest.fn(async () => doc),
      };

      links.push(doc);

      return doc;
    }),
  };

  return { users, links, userModel, userLinkModel };
}

describe('SteamStrategy', () => {
  function createStrategy() {
    const models = createModels();
    const strategy = new SteamStrategy(models.userModel as any, models.userLinkModel as any, options);

    return { strategy, ...models };
  }

  it('creates the first user with every permission and a matching user link', async () => {
    const { strategy, users, links, userModel, userLinkModel } = createStrategy();
    const done = jest.fn();
    const steamProfile = profile('76561198000000001', 'First Admin', { avatar: 'first-avatar' });

    await strategy.validate({ ip: '203.0.113.10' }, 'openid-1', steamProfile, done);

    expect(userModel.countDocuments).toHaveBeenCalledTimes(1);
    expect(users).toHaveLength(1);
    expect(users[0].permissions).toEqual(Object.values(Permission));
    expect(users[0].lastIp).toBe('203.0.113.10');
    expect(users[0].username).toBeUndefined();
    expect(users[0].email).toBeUndefined();
    expect(users[0].firstName).toBeUndefined();
    expect(users[0].lastName).toBeUndefined();
    expect(users[0].steamId).toBeUndefined();

    expect(userLinkModel.create).toHaveBeenCalledTimes(1);
    expect(links).toHaveLength(1);
    expect(links[0].user).toBe(users[0]._id);
    expect(links[0].provider).toBe('steam');
    expect(links[0].steamId).toBe('76561198000000001');
    expect(links[0].steamName).toBe('First Admin');
    expect(links[0].profile).toEqual(expect.objectContaining({ avatar: 'first-avatar', personaname: 'First Admin' }));
    expect(done).toHaveBeenCalledWith(null, users[0]);
  });

  it('creates a later user with empty permissions and its own link', async () => {
    const { strategy, users, links } = createStrategy();
    const firstDone = jest.fn();
    const secondDone = jest.fn();

    await strategy.validate({ ip: '203.0.113.10' }, 'openid-1', profile('76561198000000001', 'First Admin'), firstDone);

    const secondProfile = profile('76561198000000002', '');
    secondProfile.displayName = '';
    secondProfile._json.personaname = 'Persona Two';

    await strategy.validate({}, 'openid-2', secondProfile, secondDone);

    expect(users).toHaveLength(2);
    expect(users[1].permissions).toEqual([]);
    expect(users[1].lastIp).toBe('');
    expect(users[1].username).toBeUndefined();
    expect(links).toHaveLength(2);
    expect(links[1].user).toBe(users[1]._id);
    expect(links[1].user).not.toBe(users[0]._id);
    expect(links[1].steamId).toBe('76561198000000002');
    expect(links[1].steamName).toBe('Persona Two');
    expect(links[1].provider).toBe('steam');
    expect(secondDone).toHaveBeenCalledWith(null, users[1]);
  });

  it('refreshes steam name, profile, and lastIp without changing permissions or username', async () => {
    const { strategy, users, links, userModel, userLinkModel } = createStrategy();
    const done = jest.fn();

    await strategy.validate({ ip: '203.0.113.10' }, 'openid-1', profile('76561198000000001', 'First Admin'), done);

    const user = users[0];
    const link = links[0];
    const keptPermissions = ['commands'];

    user.username = 'kept-name';
    user.permissions = keptPermissions;
    user.email = 'kept@example.com';
    user.firstName = 'Kept';
    user.lastName = 'Name';

    const refreshed = profile('76561198000000001', 'Renamed', { avatarfull: 'new-full', realname: 'New Name' });

    userModel.create.mockClear();
    userLinkModel.create.mockClear();
    done.mockClear();

    await strategy.validate({ ip: '198.51.100.20' }, 'openid-1', refreshed, done);

    expect(userModel.create).not.toHaveBeenCalled();
    expect(userLinkModel.create).not.toHaveBeenCalled();
    expect(link.steamName).toBe('Renamed');
    expect(link.profile).toEqual(
      expect.objectContaining({ avatarfull: 'new-full', realname: 'New Name', personaname: 'Renamed' })
    );
    expect(link.save).toHaveBeenCalled();
    expect(user.lastIp).toBe('198.51.100.20');
    expect(user.save).toHaveBeenCalled();
    expect(user.permissions).toBe(keptPermissions);
    expect(user.username).toBe('kept-name');
    expect(user.email).toBe('kept@example.com');
    expect(user.firstName).toBe('Kept');
    expect(user.lastName).toBe('Name');
    expect(done).toHaveBeenCalledWith(null, user);
  });
});
