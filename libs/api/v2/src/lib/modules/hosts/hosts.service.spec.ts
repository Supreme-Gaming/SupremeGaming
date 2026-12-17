import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';

import { HostsService } from './hosts.service';
import { HostServer } from './schemas/host-server.schema';

describe('HostsService', () => {
  let service: HostsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [HostsService, { provide: getModelToken(HostServer.name), useValue: {} }],
    }).compile();

    service = module.get<HostsService>(HostsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns the host whose key is this agent before another host that reused the id', async () => {
    const owned = { key: 'agent-a', agentId: 'agent-a' };
    const findOne = jest.fn().mockImplementation((query: { key?: string }) => ({
      exec: async () => (query.key === 'agent-a' ? owned : { key: 'agent-b', agentId: 'agent-a' }),
    }));
    const lookup = new HostsService({ findOne } as never);

    await expect(lookup.getHostByAgentId('agent-a')).resolves.toBe(owned);
    expect(findOne).toHaveBeenCalledTimes(1);
    expect(findOne).toHaveBeenCalledWith({ key: 'agent-a' });
  });

  it('records the connected agent id on register so it cannot keep pointing at someone else', async () => {
    const host = {
      key: 'agent-a',
      agentId: 'agent-b',
      save: jest.fn().mockResolvedValue(undefined),
    };
    const findOne = jest.fn().mockReturnValue({ exec: async () => host });
    const lookup = new HostsService({ findOne } as never);

    await lookup.registerHost({ key: 'agent-a', hostname: 'box-a', system: {}, timestamp: 't' });

    expect(host.agentId).toBe('agent-a');
    expect(host.save).toHaveBeenCalled();
  });
});
