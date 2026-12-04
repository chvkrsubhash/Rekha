import { MongoClient, Db, Collection, Document } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGODB_URL || '';
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || 'rekha';

interface GlobalMongoCache {
  client: MongoClient | null;
  promise: Promise<MongoClient> | null;
  indexesCreated: boolean;
}

const globalForMongo = globalThis as unknown as { __rekhaMongo?: GlobalMongoCache };
if (!globalForMongo.__rekhaMongo) {
  globalForMongo.__rekhaMongo = { client: null, promise: null, indexesCreated: false };
}

export async function getDatabase(): Promise<Db> {
  if (!MONGODB_URI) {
    throw new Error(
      'MONGODB_URI environment variable is not set. Add MONGODB_URI in Vercel Project Settings -> Environment Variables.'
    );
  }

  const cache = globalForMongo.__rekhaMongo!;

  if (!cache.client) {
    if (!cache.promise) {
      const client = new MongoClient(MONGODB_URI, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      });
      cache.promise = client.connect().then((connected) => {
        cache.client = connected;
        return connected;
      });
    }
    await cache.promise;
  }

  const db = cache.client!.db(MONGODB_DB_NAME);

  if (!cache.indexesCreated) {
    cache.indexesCreated = true;
    // Create essential indexes in the background without blocking first request
    void Promise.all([
      db.collection('users').createIndex({ email: 1 }, { unique: true }),
      db.collection('classrooms').createIndex({ code: 1 }, { unique: true }),
      db.collection('classrooms').createIndex({ teacher_id: 1 }),
      db.collection('classroom_members').createIndex({ classroom_id: 1, user_id: 1 }, { unique: true }),
      db.collection('whiteboards').createIndex({ teacher_id: 1, updated_at: -1 }),
      db.collection('whiteboard_pages').createIndex({ whiteboard_id: 1, order: 1 }),
      db.collection('canvas_objects').createIndex({ whiteboard_id: 1, page_id: 1 }),
      db.collection('lessons').createIndex({ teacher_id: 1, updated_at: -1 }),
    ]).catch(() => {
      cache.indexesCreated = false;
    });
  }

  return db;
}

export async function getCollection<T extends Document = Document>(name: string): Promise<Collection<T>> {
  const db = await getDatabase();
  return db.collection<T>(name);
}

