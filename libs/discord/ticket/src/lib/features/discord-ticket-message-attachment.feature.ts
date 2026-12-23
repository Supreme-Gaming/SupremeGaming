import { Attachment } from 'discord.js';

import { TicketStore } from '../ticket-store';

export class DiscordServerTicketMessageAttachment {
  private _serverId: string;
  private _messageId: string;

  private _attachments: Attachment[];

  constructor(serverId: string, messageId: string, attachments: Attachment[]) {
    this._serverId = serverId;
    this._messageId = messageId;
    this._attachments = attachments;
  }

  public async insert() {
    await TicketStore.fromConnection().createAttachments(
      this._serverId,
      this._messageId,
      this._attachments.map((attachment) => {
        return {
          name: attachment.name,
          cdnUrl: attachment.url,
          proxyUrl: attachment.proxyURL,
        };
      })
    );
  }
}
