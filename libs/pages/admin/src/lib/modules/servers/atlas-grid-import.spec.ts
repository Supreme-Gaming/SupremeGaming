import { parseAtlasGridImport } from './atlas-grid-import';

const serverGrid = {
  WorldAtlasId: '258456753159469',
  servers: [
    { gridX: 1, gridY: 2, port: 57518, gamePort: 5718, seamlessDataPort: 27018 },
    { gridX: 0, gridY: 0, port: 57500, gamePort: 5700, seamlessDataPort: 27000 },
  ],
};

const serverOnly = {
  DatabaseConnections: [
    { Name: 'TribeDB', URL: '10.0.0.9', Port: 6380, Password: 'other' },
    { Name: 'Default', URL: '10.0.0.111', Port: 6379, Password: 'redis-secret' },
  ],
};

function parse(
  grid: unknown = serverGrid,
  only: unknown = serverOnly,
  gridName = 'ServerGrid.json',
  onlyName = 'ServerGrid.ServerOnly.json'
): ReturnType<typeof parseAtlasGridImport> {
  return parseAtlasGridImport(gridName, JSON.stringify(grid), onlyName, JSON.stringify(only));
}

describe('parseAtlasGridImport', () => {
  it('maps query port, cell id, cluster key, and Default Redis onto drafts in grid order', () => {
    expect(parse()).toEqual([
      {
        game: 'atlas',
        port: 57500,
        mapName: 'A1',
        clusterKey: '258456753159469',
        shouldProcess: false,
        atlasRedisHost: '10.0.0.111',
        atlasRedisPort: 6379,
        atlasRedisPassword: 'redis-secret',
      },
      {
        game: 'atlas',
        port: 57518,
        mapName: 'B3',
        clusterKey: '258456753159469',
        shouldProcess: false,
        atlasRedisHost: '10.0.0.111',
        atlasRedisPort: 6379,
        atlasRedisPassword: 'redis-secret',
      },
    ]);
  });

  it('omits an empty Default Redis password', () => {
    const drafts = parse(serverGrid, {
      DatabaseConnections: [{ Name: 'Default', URL: '10.0.0.111', Port: 6379, Password: '' }],
    });

    expect(drafts[0].atlasRedisPassword).toBeUndefined();
  });

  it('rejects a ServerGrid file with the wrong name', () => {
    expect(() => parse(serverGrid, serverOnly, 'grid.json', 'ServerGrid.ServerOnly.json')).toThrow(
      'ServerGrid.json is required'
    );
  });

  it('rejects a ServerOnly file with the wrong name', () => {
    expect(() => parse(serverGrid, serverOnly, 'ServerGrid.json', 'server-only.json')).toThrow(
      'ServerGrid.ServerOnly.json is required'
    );
  });

  it('rejects invalid ServerGrid JSON', () => {
    expect(() =>
      parseAtlasGridImport('ServerGrid.json', '{', 'ServerGrid.ServerOnly.json', JSON.stringify(serverOnly))
    ).toThrow('ServerGrid.json is not valid JSON');
  });

  it('rejects invalid ServerOnly JSON', () => {
    expect(() =>
      parseAtlasGridImport('ServerGrid.json', JSON.stringify(serverGrid), 'ServerGrid.ServerOnly.json', '{')
    ).toThrow('ServerGrid.ServerOnly.json is not valid JSON');
  });

  it('rejects a missing servers array', () => {
    expect(() => parse({ WorldAtlasId: '258456753159469' })).toThrow('ServerGrid.json has no servers');
  });

  it('rejects an empty servers array', () => {
    expect(() => parse({ WorldAtlasId: '258456753159469', servers: [] })).toThrow('ServerGrid.json has no servers');
  });

  it('rejects a grid missing query port', () => {
    expect(() =>
      parse({
        WorldAtlasId: '258456753159469',
        servers: [{ gridX: 0, gridY: 0 }],
      })
    ).toThrow('Atlas grid A1 is missing query port');
  });

  it('rejects gridX outside A-Z', () => {
    expect(() =>
      parse({
        WorldAtlasId: '258456753159469',
        servers: [{ gridX: 26, gridY: 0, port: 57500 }],
      })
    ).toThrow('Atlas gridX must be between 0 and 25');
  });

  it('rejects a negative gridY', () => {
    expect(() =>
      parse({
        WorldAtlasId: '258456753159469',
        servers: [{ gridX: 0, gridY: -1, port: 57500 }],
      })
    ).toThrow('Atlas gridY must be 0 or greater');
  });

  it('rejects a missing WorldAtlasId', () => {
    expect(() => parse({ servers: serverGrid.servers })).toThrow('WorldAtlasId is required');
  });

  it('rejects a WorldAtlasId that contains a colon', () => {
    expect(() => parse({ ...serverGrid, WorldAtlasId: 'bad:id' })).toThrow('WorldAtlasId cannot contain :');
  });

  it('rejects a missing Default Redis connection', () => {
    expect(() => parse(serverGrid, { DatabaseConnections: [{ Name: 'TribeDB', URL: '10.0.0.1', Port: 6379 }] })).toThrow(
      'Default Redis connection is required'
    );
  });

  it('rejects duplicate cell ids', () => {
    expect(() =>
      parse({
        WorldAtlasId: '258456753159469',
        servers: [
          { gridX: 0, gridY: 0, port: 57500 },
          { gridX: 0, gridY: 0, port: 57502 },
        ],
      })
    ).toThrow('Duplicate Atlas cell A1');
  });
});
