import { HoneypotDiscordModule } from './discord-honeypot';
import { connectHoneypotMongo } from './honeypot-store';

jest.mock('./honeypot-store', () => ({
  connectHoneypotMongo: jest.fn().mockResolvedValue(undefined),
}));

describe('HoneypotDiscordModule', () => {
  const originalMongoUri = process.env.MONGO_URI;

  afterEach(() => {
    if (originalMongoUri === undefined) {
      delete process.env.MONGO_URI;
    } else {
      process.env.MONGO_URI = originalMongoUri;
    }

    jest.restoreAllMocks();
    jest.mocked(connectHoneypotMongo).mockReset();
    jest.mocked(connectHoneypotMongo).mockResolvedValue(undefined);
  });

  it('connects with MONGO_URI', async () => {
    process.env.MONGO_URI = 'mongodb://localhost:27017/supremegaming';

    const module = new HoneypotDiscordModule();
    await module.connect();

    expect(connectHoneypotMongo).toHaveBeenCalledWith('mongodb://localhost:27017/supremegaming');
  });

  it('stops the process when Mongo connection fails', async () => {
    jest.mocked(connectHoneypotMongo).mockRejectedValue(new Error('connect failed'));
    const exit = jest.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
    jest.spyOn(console, 'error').mockImplementation();

    const module = new HoneypotDiscordModule();
    await module.connect();

    expect(exit).toHaveBeenCalledWith(1);
  });
});
