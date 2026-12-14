import path from 'path';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

/**
 * Shared connection setup for the seed scripts, which write straight to
 * MongoDB rather than through the API so the server exposes no public write
 * endpoint for operator/stage data.
 *
 * Reads MONGO_URI from the repo-root .env (see the matching comment in
 * src/index.ts). dotenv never overrides a variable that's already set, so
 * `MONGO_URI=<production uri> npm run seed` targets another database
 * without editing .env.
 */
export async function connectSeedDb(): Promise<void> {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
  await mongoose.connect(
    process.env.MONGO_URI ?? 'mongodb://localhost:27017/arknights-squad-builder',
  );
  // Name the target (host and db, never the credentials) so a seed run can't
  // silently land in the wrong database.
  const { host, name } = mongoose.connection;
  console.log(`Connected to MongoDB at ${host}/${name}`);
}

/** Summarises a bulkWrite upsert result as one log line. */
export function describeUpsert(label: string, result: mongoose.mongo.BulkWriteResult): string {
  const unchanged = result.matchedCount - result.modifiedCount;
  return `${label}: ${result.upsertedCount} inserted, ${result.modifiedCount} updated, ${unchanged} unchanged`;
}
