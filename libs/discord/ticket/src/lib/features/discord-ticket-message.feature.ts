import { Message, TextChannel, Attachment, PartialMessage } from 'discord.js';

import { TicketStore } from '../ticket-store';

import { DiscordServerTicketMessageAttachment } from './discord-ticket-message-attachment.feature';

export class TicketMessage {
  private _type: DiscordTicketMessageConstructorOptions['type'];

  private _messageContent: string;
  private _messageAttachments: Array<Attachment>;
  private _messageId: string;
  private _createdBy: string;
  private _authorName: string;
  private _channelId: string;
  private _serverId: string;

  private _channelName: string;

  constructor(message: Message | PartialMessage, type: DiscordTicketMessageConstructorOptions['type']) {
    this._type = type;

    this.applyMetadata(message);
  }

  public async init() {
    // Check if message originated from a ticket channel.
    // We don't care about messages outside ticket channels.
    if (!this.originTicketChannel()) {
      return;
    }

    if (this._type === 'create') {
      await this.createTicketMessage();
    } else if (this._type === 'edit') {
      await this.updateTicketMessage();
    } else if (this._type === 'delete') {
      await this.deleteTicketMessage();
    }
  }

  private async applyMetadata(message: Message | PartialMessage) {
    this._channelName = (message.channel as TextChannel).name;

    this._messageId = message.id;
    this._messageContent = message.cleanContent;

    this._messageAttachments = message.attachments.map((a) => a);

    this._channelId = message.channel.id;
    this._serverId = message.guild.id;

    // Check if the message has a valid author. Bot's might not populate this property.
    if (message.author === null) {
      return;
    }

    if (message.author.partial) {
      await message.author.fetch();
    }

    this._createdBy = message.author.id;
    this._authorName = message.author.username;
  }

  private async createTicketMessage() {
    try {
      await TicketStore.fromConnection().createMessage({
        serverId: this._serverId,
        channelId: this._channelId,
        createdBy: this._createdBy,
        authorName: this._authorName,
        messageId: this._messageId,
        content: this._messageContent,
      });

      // Process any attachments in the message
      if (this._messageAttachments.length > 0) {
        await new DiscordServerTicketMessageAttachment(this._serverId, this._messageId, this._messageAttachments).insert();
      }
    } catch (err) {
      console.log(err);
      throw new Error('Error creating ticket message row.');
    }
  }

  /**
   * Attempts to update the `edited` column of an existing db ticket message.
   *
   * This also updates the content field.
   */
  private async updateTicketMessage() {
    try {
      await TicketStore.fromConnection().markMessageEdited(this._serverId, this._messageId, this._messageContent);
    } catch (err) {
      console.log(err);
      throw new Error('Error updating ticket message.');
    }
  }

  /**
   * Attempts to update the `deleted` column of an existing db ticket message.
   */
  private async deleteTicketMessage() {
    try {
      await TicketStore.fromConnection().markMessageDeleted(this._serverId, this._messageId);
    } catch (err) {
      console.log(err);
      throw new Error('Error deleting ticket message.');
    }
  }

  /**
   * Checks if the channel name contains a prefix.
   *
   * Since all ticket channels are named with a known prefix, if the message
   * channel name contains the prefix, we should treat the message as actionable
   * by this class.
   *
   */
  private originTicketChannel() {
    return this._channelName.includes('ticket-');
  }
}

export interface DiscordTicketMessageConstructorOptions {
  type: 'create' | 'edit' | 'delete';
}
