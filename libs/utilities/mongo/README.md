# utilities-mongo

Shared Mongoose helpers (`@supremegaming/utilities/mongo`).

## Index sync

`syncMongoIndexes` makes collection indexes match the current schemas. It drops stale indexes, including a same-key index whose `unique` or `partialFilterExpression` changed, and creates missing ones. `_id_` stays. When every index already matches, it returns an empty list.

Connect with `autoIndex: false` so Mongoose does not create indexes before this sync.

```ts
import { syncMongoIndexes } from '@supremegaming/utilities/mongo';

const dropped = await syncMongoIndexes(connection);
```

## Running tests

Run `nx test utilities-mongo` to execute the tests via [Jest](https://jestjs.io).

Unit tests mock the Mongoose connection. `sync-mongo-indexes.integration.spec.ts` connects to local MongoDB, recreates the old non-partial unique indexes, and checks that `syncMongoIndexes` replaces them with the current partial unique indexes. Start MongoDB first, for example the `sg-mongo` container on `localhost:27017`. If MongoDB is unreachable, the integration test fails with a connection error. Set `MONGO_TEST_URI` to override the default `mongodb://localhost:27017/?directConnection=true` URI.
