import { setServers } from "node:dns";
import { MongoClient, type Db } from "mongodb";

const dbName = process.env.MONGODB_DB ?? "agenda_virtual";

let clientPromise: Promise<MongoClient>;

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("Falta configurar MONGODB_URI en .env.local");
  }

  if (uri.startsWith("mongodb+srv://")) {
    setServers(["8.8.8.8", "1.1.1.1"]);
  }

  if (process.env.NODE_ENV === "development") {
    if (!global._mongoClientPromise) {
      const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
      global._mongoClientPromise = client.connect().catch((error) => {
        global._mongoClientPromise = undefined;
        throw error;
      });
    }
    clientPromise = global._mongoClientPromise;
  } else {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
    clientPromise = client.connect();
  }

  const mongoClient = await clientPromise;
  return mongoClient.db(dbName);
}
