# utilities-mongo

Shared Mongoose helpers (`@supremegaming/utilities/mongo`).

## Index sync

`syncMongoIndexes` makes collection indexes match the current schemas. It drops stale indexes, including a same-key index whose `unique` or `partialFilterExpression` changed, and creates missing ones. `_id_` stays. When every index already matches, it returns an empty list.

Connect with `autoIndex: false` so Mongoose does not create indexes before this sync.

```ts
import { syncMongoIndexes } from '@supremegaming/utilities/mongo';

const dropped = await syncMongoIndexes(connection);
```

## Running unit tests

Run `nx test utilities-mongo` to execute the unit tests via [Jest](https://jestjs.io).
