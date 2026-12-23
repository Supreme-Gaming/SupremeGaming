import {
  mapDonation,
  mapHoneypotConfiguration,
  mapTicket,
  mapTicketAttachment,
  mapTicketConfiguration,
  mapTicketMessage,
  parseJsonColumn,
  resolveTicketAttachments,
  resolveTicketMessages,
} from './document-mappers';

describe('parseJsonColumn', () => {
  it('parses JSON text into an object or array', () => {
    expect(parseJsonColumn('[{"amount":"10.00"}]', 'OrderDetails')).toEqual([{ amount: '10.00' }]);
    expect(parseJsonColumn('{"email":"a@b.c"}', 'Payer')).toEqual({ email: 'a@b.c' });
  });

  it('throws when JSON text is invalid', () => {
    expect(() => parseJsonColumn('{', 'OrderDetails')).toThrow('OrderDetails is not valid JSON');
  });
});

describe('mapDonation', () => {
  it('maps camelCase fields and omits Id and Guid', () => {
    const document = mapDonation({
      Id: 1420,
      Guid: '9980f063-a956-4526-b330-dfadc3e7e805',
      Added: 1662556325376,
      TimeProcessed: 1662556326338,
      PpId: 'PAYID-1',
      ClientId: 'CLIENT-1',
      OrderDetails: '[{"amount":{"total":"50.00"}}]',
      Payer: '{"email_address":"a@b.c"}',
      Total: '50.00',
      Processed: 'true',
      Game: 'atlas',
      CharacterName: 'Alpha Ratx',
      PlayerGuid: '76561198150100598-57576',
      TribeName: null,
      TribeGuid: null,
      Map: 'F4',
    });

    expect(document._id).toBeDefined();
    expect(document).toMatchObject({
      added: 1662556325376,
      timeProcessed: 1662556326338,
      ppId: 'PAYID-1',
      clientId: 'CLIENT-1',
      orderDetails: [{ amount: { total: '50.00' } }],
      payer: { email_address: 'a@b.c' },
      total: '50.00',
      processed: 'true',
      game: 'atlas',
      characterName: 'Alpha Ratx',
      playerGuid: '76561198150100598-57576',
      tribeName: null,
      tribeGuid: null,
      map: 'F4',
    });
    expect(document).not.toHaveProperty('id');
    expect(document).not.toHaveProperty('guid');
    expect(document).not.toHaveProperty('Id');
    expect(document).not.toHaveProperty('Guid');
  });

  it('coerces string bigint Added and TimeProcessed to numbers', () => {
    const document = mapDonation({
      Id: 1420,
      Guid: '9980f063-a956-4526-b330-dfadc3e7e805',
      Added: '1662556325376',
      TimeProcessed: '1662556326338',
      PpId: 'PAYID-1',
      ClientId: 'CLIENT-1',
      OrderDetails: '[{"amount":{"total":"50.00"}}]',
      Payer: '{"email_address":"a@b.c"}',
      Total: '50.00',
      Processed: 'true',
      Game: 'atlas',
      CharacterName: 'Alpha Ratx',
      PlayerGuid: '76561198150100598-57576',
      TribeName: null,
      TribeGuid: null,
      Map: 'F4',
    });

    expect(document.added).toBe(1662556325376);
    expect(document.timeProcessed).toBe(1662556326338);
    expect(typeof document.added).toBe('number');
    expect(typeof document.timeProcessed).toBe('number');
  });
});

describe('discord mappers', () => {
  const addedAt = new Date('2019-08-24T23:51:39.000Z');
  const updatedAt = new Date('2019-08-24T23:52:13.000Z');

  it('maps a ticket without the MySQL id and keeps snowflakes as strings', () => {
    const ticket = mapTicket({
      id: 1,
      ticketId: '87bf5b25-815e-49a1-a4eb-dcc180bbe72f',
      serverId: '255064535222714368',
      serverSequence: '1',
      createdBy: '319354261685141500',
      channelId: '614894611663421400',
      status: 'closed',
      addedAt,
      updatedAt,
    });

    expect(ticket).toMatchObject({
      ticketId: '87bf5b25-815e-49a1-a4eb-dcc180bbe72f',
      serverId: '255064535222714368',
      serverSequence: '1',
      createdBy: '319354261685141500',
      channelId: '614894611663421400',
      status: 'closed',
      addedAt,
      updatedAt,
    });
    expect(ticket).not.toHaveProperty('id');
  });

  it('rewrites ticket message and attachment parents to ObjectIds', () => {
    const ticket = mapTicket({
      id: 1,
      ticketId: '87bf5b25-815e-49a1-a4eb-dcc180bbe72f',
      serverId: '255064535222714368',
      serverSequence: '1',
      createdBy: '319354261685141500',
      channelId: '614894611663421400',
      status: 'closed',
      addedAt,
      updatedAt,
    });
    const pendingMessage = mapTicketMessage({
      id: 1,
      serverId: '255064535222714368',
      ticketId: '87bf5b25-815e-49a1-a4eb-dcc180bbe72f',
      createdBy: '319354261685141500',
      authorName: 'Edgar',
      messageId: '614894667674288184',
      content: 'Noice',
      edited: 0,
      deleted: 0,
      addedAt,
      updatedAt: null,
    });
    const [message] = resolveTicketMessages([pendingMessage], [ticket]);
    const pendingAttachment = mapTicketAttachment({
      id: 1,
      serverId: '255064535222714368',
      messageId: '614894667674288184',
      name: 'unknown.png',
      cdnUrl: 'https://cdn.example/unknown.png',
      proxyUrl: 'https://media.example/unknown.png',
      addedAt,
      updatedAt: null,
    });
    const [attachment] = resolveTicketAttachments([pendingAttachment], [message]);

    expect(String(message.ticket)).toBe(String(ticket._id));
    expect(message.messageId).toBe('614894667674288184');
    expect(message.edited).toBe(false);
    expect(message).not.toHaveProperty('ticketId');
    expect(String(attachment.message)).toBe(String(message._id));
    expect(attachment.messageId).toBe('614894667674288184');
  });

  it('throws when a child row has no parent', () => {
    const pendingMessage = mapTicketMessage({
      id: 1,
      serverId: '255064535222714368',
      ticketId: 'missing-ticket',
      createdBy: '1',
      authorName: 'Edgar',
      messageId: '2',
      content: 'Noice',
      edited: 0,
      deleted: 0,
      addedAt,
      updatedAt: null,
    });

    expect(() => resolveTicketMessages([pendingMessage], [])).toThrow(
      'ticket message 255064535222714368/2 has no matching ticket missing-ticket'
    );
  });

  it('parses ticket and honeypot config JSON', () => {
    expect(
      mapTicketConfiguration({
        id: 1,
        serverId: '255064535222714368',
        config: '{"category":"tickets"}',
        addedAt,
        updatedAt,
      }).config
    ).toEqual({ category: 'tickets' });

    expect(
      mapHoneypotConfiguration({
        id: 1,
        serverId: '255064535222714368',
        config: '{"honeypotChannelId":"1500741219532406885"}',
        addedAt,
        updatedAt,
      }).config
    ).toEqual({ honeypotChannelId: '1500741219532406885' });
  });
});
