const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not defined');
  process.exit(1);
}

async function inspect() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('smarttracker');
    const vehiclesCollection = db.collection('vehicles');

    const vehicles = await vehiclesCollection.find({}).toArray();
    console.log(`Total vehicles in DB: ${vehicles.length}`);
    vehicles.forEach(v => {
      console.log(`- _id: ${v._id}, reg: ${v.registrationNumber}, make: ${v.make}, model: ${v.model}, driverId: ${v.driverId || 'unassigned'}`);
    });
  } catch (e) {
    console.error(e);
  } finally {
    await client.close();
  }
}

inspect();
