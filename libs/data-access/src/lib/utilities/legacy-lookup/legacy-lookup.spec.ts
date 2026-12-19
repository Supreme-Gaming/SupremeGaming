import { GameServerPlayer, GameServerTribe } from '@supremegaming/common/interfaces';

import { legacyOnlinePlayerToLookup, legacyPlayerToLookup, legacyTribeToLookup } from './legacy-lookup';

describe('legacy lookup mapping', () => {
  it('uses the Ark guid as the player id and FileUpdated as last online', () => {
    const lookup = legacyPlayerToLookup(
      player({
        Guid: 'ark-guid',
        Id: 12,
        FileUpdated: 1_700_000_000_000,
        LastOnline: 1_600_000_000_000,
        TribeGuid: 'tribe-guid',
        TribeId: 4,
      }),
      'ark'
    );

    expect(lookup.id).toBe('ark-guid');
    expect(lookup.tribeDocumentId).toBe('tribe-guid');
    expect(lookup.fileUpdated).toBe(new Date(1_700_000_000_000).toISOString());
  });

  it('falls back to the Ark player id when guid is missing', () => {
    const lookup = legacyPlayerToLookup(player({ Guid: '', Id: 12, TribeGuid: '', TribeId: 4 }), 'ark');

    expect(lookup.id).toBe('12');
    expect(lookup.tribeDocumentId).toBe('4');
  });

  it('uses LastOnline and the Atlas tribe id for an Atlas player', () => {
    const lookup = legacyPlayerToLookup(
      player({
        Guid: 'atlas-guid',
        Id: 21,
        FileUpdated: 1_600_000_000_000,
        LastOnline: 1_700_000_000_000,
        TribeGuid: 'ignored-tribe-guid',
        TribeId: 8,
      }),
      'atlas'
    );

    expect(lookup.id).toBe('atlas-guid');
    expect(lookup.tribeDocumentId).toBe('8');
    expect(lookup.fileUpdated).toBe(new Date(1_700_000_000_000).toISOString());
  });

  it('clears id and tribe document id for an online player', () => {
    const lookup = legacyOnlinePlayerToLookup(player({ Guid: 'ark-guid', Id: 12, TribeGuid: 'tribe-guid' }), 'ark');

    expect(lookup.id).toBe('');
    expect(lookup.tribeDocumentId).toBeNull();
    expect(lookup.playerId).toBe(12);
  });

  it('uses the Atlas tribe id and the Ark tribe guid', () => {
    const atlasTribe = legacyTribeToLookup(tribe({ Guid: 'ignored-guid', Id: 9, Name: '', TribeName: 'Company' }), 'atlas');
    const arkTribe = legacyTribeToLookup(tribe({ Guid: 'ark-tribe', Id: 9, Name: 'Tribe' }), 'ark');

    expect(atlasTribe.id).toBe('9');
    expect(atlasTribe.name).toBe('Company');
    expect(arkTribe.id).toBe('ark-tribe');
    expect(arkTribe.name).toBe('Tribe');
  });
});

function player(overrides: Partial<GameServerPlayer>): GameServerPlayer {
  return {
    Admin: 0,
    AvatarUrl: '',
    Banned: 0,
    CharacterName: 'Ada',
    CommunityBanned: 0,
    DataPort: '',
    DaysSinceLastBan: 0,
    Engrams: 0,
    FileCreated: 0,
    FileUpdated: 0,
    Guid: '',
    Host: '',
    Id: 1,
    Level: 1,
    NumberOfGameBans: 0,
    NumberOfVACBans: 0,
    PlayMap: 'TheIsland',
    ProfileUrl: '',
    SteamId: '76561198000000000',
    SteamName: 'ada',
    TribeGuid: '',
    TribeId: 0,
    TribeName: '',
    VACBanned: 0,
    LastOnline: 0,
    ...overrides,
  };
}

function tribe(overrides: Partial<GameServerTribe>): GameServerTribe {
  return {
    DataPort: '',
    FileCreated: 0,
    FileUpdated: 0,
    Guid: '',
    Host: '',
    Id: 1,
    Members: [],
    Name: '',
    OwnerId: 1,
    PlayMap: 'TheIsland',
    TribeLog: '',
    TribeName: '',
    ...overrides,
  };
}
