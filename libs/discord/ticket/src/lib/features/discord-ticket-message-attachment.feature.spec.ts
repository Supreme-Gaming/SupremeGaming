import { TicketStore } from '../ticket-store';
import { DiscordServerTicketMessageAttachment } from './discord-ticket-message-attachment.feature';

jest.mock('../ticket-store', () => ({
  TicketStore: {
    fromConnection: jest.fn(),
  },
}));

describe('DiscordServerTicketMessageAttachment', () => {
  const store = {
    createAttachments: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (TicketStore.fromConnection as jest.Mock).mockReturnValue(store);
    store.createAttachments.mockResolvedValue([]);
  });

  it('inserts attachments through TicketStore', async () => {
    const feature = new DiscordServerTicketMessageAttachment('guild-1', 'msg-1', [
      { name: 'a.png', url: 'cdn', proxyURL: 'proxy' },
    ] as never);

    await feature.insert();

    expect(store.createAttachments).toHaveBeenCalledWith('guild-1', 'msg-1', [
      { name: 'a.png', cdnUrl: 'cdn', proxyUrl: 'proxy' },
    ]);
  });
});
