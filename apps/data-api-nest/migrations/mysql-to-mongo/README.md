# MySQL to Mongo migration

Copies `administration.donations` into the main Mongo database and every MySQL `discord_tickets` table into a `discord_tickets` database on the same Mongo instance.

Each run drops and recreates only those target collections. Pass connection values on the command line; the script does not load `.env`.

Required variables:

- `MYSQL_HOST`
- `MYSQL_PORT`
- `MYSQL_USER`
- `MYSQL_PASSWORD`
- `MONGO_URI`

From the repo root:

```bash
MYSQL_HOST=host.docker.internal MYSQL_PORT=3306 MYSQL_USER=root MYSQL_PASSWORD=localdev MONGO_URI='mongodb://host.docker.internal:27018/supremegaming?directConnection=true' npx ts-node apps/data-api-nest/migrations/mysql-to-mongo/mysql-to-mongo.ts
```

On success the script prints the inserted collection counts.
