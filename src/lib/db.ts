import { MongoClient, MongoClientOptions } from 'mongodb'

const uri = process.env.MONGODB_URI
const options: MongoClientOptions = {
  maxPoolSize: 10,
  minPoolSize: 0,
  connectTimeoutMS: 5000,
  serverSelectionTimeoutMS: 5000,
  maxIdleTimeMS: 60000,
}

let indexesEnsured = false

async function ensureDbIndexes(client: MongoClient) {
  if (indexesEnsured) return client
  indexesEnsured = true
  try {
    const db = client.db('smarttracker')
    await Promise.all([
      db.collection('daily_logs').createIndex({ vehiclePlate: 1, date: -1 }),
      db.collection('daily_logs').createIndex({ driverId: 1, date: -1 }),
      db.collection('earnings').createIndex({ driverId: 1, date: -1 }),
      db.collection('collections').createIndex({ riderId: 1, date: -1 }),
      db.collection('notifications').createIndex({ createdAt: -1 }),
      db.collection('notifications').createIndex({ isRead: 1, createdAt: -1 }),
      db.collection('credit_card_spends').createIndex({ driverId: 1, date: -1 }),
      db.collection('service_records').createIndex({ vehiclePlate: 1, date: -1 }),
      db.collection('vehicles').createIndex({ driverId: 1 }),
      db.collection('loans').createIndex({ driverId: 1 }),
      db.collection('login_logs').createIndex({ userId: 1, loginAt: -1 }),
    ])
  } catch {
    // Non-fatal: index creation may be skipped during read-only or build steps
  }
  return client
}

let clientPromise: Promise<MongoClient>

if (!uri) {
  clientPromise = Promise.reject(new Error('MONGODB_URI is not defined'))
} else {
  if (process.env.NODE_ENV === 'development') {
    let globalWithMongo = global as typeof global & {
      _mongoClientPromise?: Promise<MongoClient>
    }

    if (!globalWithMongo._mongoClientPromise) {
      const client = new MongoClient(uri, options)
      globalWithMongo._mongoClientPromise = client.connect().then(connected => {
        void ensureDbIndexes(connected)
        return connected
      }).catch(err => {
        console.error('MongoDB connection failed:', err.message);
        throw err;
      })
    }
    clientPromise = globalWithMongo._mongoClientPromise
  } else {
    const client = new MongoClient(uri, options)
    clientPromise = client.connect().then(connected => {
      void ensureDbIndexes(connected)
      return connected
    }).catch(err => {
      console.error('MongoDB connection failed:', err.message);
      throw err;
    })
  }
}

export default clientPromise
