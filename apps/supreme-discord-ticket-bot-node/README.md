# Supreme Gaming Discord Ticket Bot (NodeJS)

This simple discord bot provides a simple ticketing bot accessible through guild slash commands that users can use to create and request individual assistance.

[See ticket feature module documentation for more details.](../../libs/discord/ticket/README.md)

## Configuration

Copy `.env.sample` to `.env` and fill in the values.

| Variable | Description |
|---|---|
| `DISCORD_API_TOKEN` | Bot token from the Discord Developer Portal |
| `DISCORD_BOT_ID` | Application/client ID of the bot |
| `DISCORD_GUILD_ID` | ID of the Discord server (used for guild-scoped slash command registration) |
| `MONGO_URI` | MongoDB connection string. Ticket data is stored in the `discord_tickets` database. |
