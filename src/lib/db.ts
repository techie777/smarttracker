import { MongoClient } from 'mongodb'

const uri = process.env.MONGODB_URI
const options = {}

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
      globalWithMongo._mongoClientPromise = client.connect().catch(err => {
        console.error('MongoDB connection failed:', err.message);
        throw err;
      })
    }
    clientPromise = globalWithMongo._mongoClientPromise
  } else {
    const client = new MongoClient(uri, options)
    clientPromise = client.connect().catch(err => {
      console.error('MongoDB connection failed:', err.message);
      throw err;
    })
  }
}

export default clientPromise
