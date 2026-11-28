const { MongoClient } = require('mongodb')
const bcrypt = require('bcryptjs')
const fs = require('fs')
const path = require('path')

// Read .env.local
const envPath = path.resolve(process.cwd(), '.env.local')
let mongoUri = process.env.MONGODB_URI
if (!mongoUri && fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8')
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (trimmed.startsWith('MONGODB_URI=')) {
      mongoUri = trimmed.replace('MONGODB_URI=', '').replace(/^["']|["']$/g, '').trim()
      break
    }
  }
}

if (!mongoUri) {
  console.error('No MONGODB_URI found!')
  process.exit(1)
}

const usersToSeed = [
  {
    username: 'admin',
    plainPassword: 'admin123',
    role: 'admin',
    profile: {
      name: 'Master Administrator',
      email: 'admin@smarttracker.in',
      status: 'active'
    }
  },
  {
    username: 'sorabh',
    plainPassword: 'milk123',
    role: 'milk_vendor',
    profile: {
      name: 'सौरभ सिंह परमार',
      dairyId: 'MLK-2026-SP',
      phone: '+91 98260 00000',
      cattleCount: 2,
      partnership: '50/50',
      status: 'active'
    }
  },
  {
    username: 'vinay',
    plainPassword: 'driver123',
    role: 'cab_vendor',
    profile: {
      name: 'Vinay Dobre',
      assignedVehicle: 'Maruti Suzuki Swift Dzire',
      assignedVehicleReg: 'MP09DS6685',
      phone: '+91 98261 11111',
      status: 'active'
    }
  },
  {
    username: 'vinay_dobre',
    plainPassword: 'Vinay@#7557',
    role: 'cab_vendor',
    profile: {
      name: 'Vinay Dobre',
      assignedVehicle: 'Maruti Suzuki Swift Dzire',
      assignedVehicleReg: 'MP09DS6685',
      phone: '+91 98261 11111',
      status: 'active'
    }
  },
  {
    username: 'aaryan',
    plainPassword: 'driver123',
    role: 'cab_vendor',
    profile: {
      name: 'Aaryan Vernekar',
      assignedVehicle: 'Hyundai Aura',
      assignedVehicleReg: 'MP09BH7647',
      phone: '+91 98262 22222',
      status: 'active'
    }
  },
  {
    username: 'aaryan_ver',
    plainPassword: 'Aaryan@#777',
    role: 'cab_vendor',
    profile: {
      name: 'Aaryan Vernekar',
      assignedVehicle: 'Hyundai Aura',
      assignedVehicleReg: 'MP09BH7647',
      phone: '+91 98262 22222',
      status: 'active'
    }
  },
  {
    username: 'home',
    plainPassword: 'home123',
    role: 'home',
    profile: {
      name: 'Family Administrator',
      email: 'family@smarttracker.in',
      status: 'active'
    }
  }
]

async function seed() {
  console.log('Connecting to MongoDB Atlas...')
  const client = new MongoClient(mongoUri)
  await client.connect()
  const db = client.db('smarttracker')
  const usersCollection = db.collection('users')

  console.log('Upserting strong bcrypt-hashed credentials...')
  for (const u of usersToSeed) {
    const hashedPassword = await bcrypt.hash(u.plainPassword, 10)
    await usersCollection.updateOne(
      { username: u.username },
      {
        $set: {
          username: u.username,
          password: hashedPassword,
          role: u.role,
          profile: u.profile,
          updatedAt: new Date()
        },
        $setOnInsert: {
          createdAt: new Date()
        }
      },
      { upsert: true }
    )
    console.log(`✓ User '${u.username}' [role: ${u.role}] successfully secured in MongoDB Atlas`)
  }

  // Also check dairy_logs count
  const dairyLogsCollection = db.collection('dairy_logs')
  const count = await dairyLogsCollection.countDocuments()
  console.log(`✓ MongoDB Atlas dairy_logs collection has ${count} records`)

  const allUsers = await usersCollection.find({}, { projection: { password: 0 } }).toArray()
  console.log('All Users in Atlas:', JSON.stringify(allUsers, null, 2))

  await client.close()
  console.log('Done!')
}

seed().catch(err => {
  console.error('Error seeding users:', err)
  process.exit(1)
})
