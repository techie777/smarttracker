import { MongoClient } from 'mongodb'
import bcrypt from 'bcryptjs'
import * as dotenv from 'dotenv'

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' })

const uri = process.env.MONGODB_URI
if (!uri) {
  console.error('MONGODB_URI is not defined in .env.local')
  process.exit(1)
}

async function seed() {
  const client = new MongoClient(uri as string)
  
  try {
    console.log('Connecting to MongoDB...')
    await client.connect()
    const db = client.db('smarttracker')
    
    console.log('Clearing existing data...')
    await db.collection('users').deleteMany({})
    await db.collection('loans').deleteMany({})
    await db.collection('vehicles').deleteMany({})
    await db.collection('earnings').deleteMany({})
    await db.collection('collections').deleteMany({})
    
    // Create admin users
    const adminPassword = await bcrypt.hash('admin123', 10)
    console.log('Creating Admin accounts...')
    await db.collection('users').insertOne({
      username: 'admin',
      password: adminPassword,
      role: 'admin',
      profile: {
        name: 'System Administrator',
        email: 'admin@smarttracker.com'
      },
      createdAt: new Date()
    })
    
    // Create Vinay (The specific Swift Dzire use case)
    const driverPassword = await bcrypt.hash('driver123', 10)
    console.log('Creating Vinay account...')
    const vinay = await db.collection('users').insertOne({
      username: 'vinay',
      password: driverPassword,
      role: 'driver',
      profile: {
        name: 'Vinay Dobre',
        phone: '+91 8305677557',
        dailyTarget: 2500,
        dailyRent: 700,
        city: 'Indore',
        status: 'active'
      },
      createdAt: new Date()
    })
    const vinayId = vinay.insertedId

    // Create Aaryan (The Hyundai Aura use case)
    console.log('Creating Aaryan account...')
    const aaryan = await db.collection('users').insertOne({
      username: 'aaryan',
      password: driverPassword,
      role: 'driver',
      profile: {
        name: 'Aaryan Vernekar',
        phone: '+91 9876543211',
        dailyTarget: 2500,
        dailyRent: 700,
        city: 'Indore',
        status: 'active'
      },
      createdAt: new Date()
    })
    const aaryanId = aaryan.insertedId

    // Create Vinay's specific loan (₹1,40,000, 36 months, fixed 6000 EMI)
    console.log('Creating Loan for Vinay...')
    await db.collection('loans').insertOne({
      driverId: vinayId,
      loanAmount: 140000,
      agreementNumber: 'LOAN-VINAY-001',
      startDate: new Date('2025-08-01'),
      firstEmiDate: new Date('2025-09-10'),
      lastEmiDate: new Date('2028-08-10'),
      monthlyEmi: 6000,
      roi: 18,
      processingFeePercent: 1,
      totalRepaymentAmount: 216000,
      totalPaid: 54000,
      remainingBalance: 162000,
      createdBy: 'admin',
      createdAt: new Date()
    })
    
    // 1st Vehicle: Swift Dzire MP09DS6685
    console.log('Creating Swift Dzire MP09DS6685...')
    await db.collection('vehicles').insertOne({
      type: 'cab',
      registrationNumber: 'MP09DS6685',
      make: 'Maruti Suzuki',
      model: 'Swift Dzire',
      driverId: vinayId,
      documents: [],
      earningModel: 'rental',
      dailyRent: 700,
      baseReading: 72000,
      photoUrl: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&q=80&w=800',
      status: 'active',
      createdAt: new Date()
    })

    // 2nd Vehicle: Hyundai Aura MP09BH7647
    console.log('Creating Hyundai Aura MP09BH7647...')
    await db.collection('vehicles').insertOne({
      type: 'cab',
      registrationNumber: 'MP09BH7647',
      make: 'Hyundai',
      model: 'Aura',
      driverId: aaryanId,
      documents: [],
      earningModel: 'rental',
      dailyRent: 700,
      baseReading: 54000,
      photoUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=800',
      status: 'active',
      createdAt: new Date()
    })

    // Seed Daily Logs for Swift Dzire & Hyundai Aura
    console.log('Creating initial Daily Running & Earning Logs...')
    await db.collection('daily_logs').deleteMany({})
    await db.collection('daily_logs').insertMany([
      {
        vehiclePlate: 'MP09DS6685',
        vehicleModel: 'Maruti Suzuki Swift Dzire',
        driverId: vinayId,
        driverName: 'Vinay Dobre',
        date: '2026-11-27',
        startKm: 72450,
        endKm: 72642,
        totalKm: 192,
        earnings: { rapido: 420, ola: 1150, uber: 980, offline: 450, total: 3000 },
        screenshots: {
          rapido: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
          ola: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=600',
          uber: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=600',
          general: []
        },
        expenses: { cng: 680, puncture: 100, maintenance: 0, toll: 80, other: 50, otherNote: 'Air & tea', total: 910 },
        dailyTarget: 2500,
        dailyRent: 700,
        netProfit: 2090,
        netAfterRent: 1390,
        profitPerKm: 10.88,
        targetAchieved: true,
        status: 'verified',
        notes: 'Good revenue day in peak hours.',
        createdAt: new Date()
      },
      {
        vehiclePlate: 'MP09BH7647',
        vehicleModel: 'Hyundai Aura',
        driverId: aaryanId,
        driverName: 'Aaryan Vernekar',
        date: '2026-11-27',
        startKm: 54120,
        endKm: 54305,
        totalKm: 185,
        earnings: { rapido: 350, ola: 980, uber: 1250, offline: 500, total: 3080 },
        screenshots: {
          uber: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=600',
          ola: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=600'
        },
        expenses: { cng: 650, puncture: 0, maintenance: 200, toll: 60, other: 0, otherNote: 'Wiper replacement', total: 910 },
        dailyTarget: 2500,
        dailyRent: 700,
        netProfit: 2170,
        netAfterRent: 1470,
        profitPerKm: 11.73,
        targetAchieved: true,
        status: 'submitted',
        notes: 'Smooth operation across bypass and Super Corridor.',
        createdAt: new Date()
      }
    ])

    // Seed Traffic Challans
    console.log('Creating initial Traffic Challans...')
    await db.collection('challans').deleteMany({})
    await db.collection('challans').insertMany([
      {
        vehiclePlate: 'MP09DS6685',
        vehicleModel: 'Maruti Suzuki Swift Dzire',
        challanNumber: 'MP09-2026-88419',
        date: '2026-11-15',
        violation: 'Red Light Jump (RLVD)',
        location: 'Bhawarkua Square, Indore',
        amount: 500,
        status: 'pending',
        driverName: 'Vinay Dobre',
        driverId: vinayId.toString(),
        challanDocument: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=600',
        notes: 'Automated camera violation at Bhawarkua signal.',
        createdAt: new Date()
      },
      {
        vehiclePlate: 'MP09DS6685',
        vehicleModel: 'Maruti Suzuki Swift Dzire',
        challanNumber: 'MP09-2026-55102',
        date: '2026-10-02',
        violation: 'Driving Without Seatbelt',
        location: 'Vijay Nagar Square, Indore',
        amount: 500,
        status: 'paid',
        driverName: 'Vinay Dobre',
        driverId: vinayId.toString(),
        paymentReceipt: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
        paidAt: '2026-10-05',
        paymentMode: 'Online Parivahan Portal',
        notes: 'Paid online via Parivahan e-challan gateway.',
        createdAt: new Date()
      },
      {
        vehiclePlate: 'MP09BH7647',
        vehicleModel: 'Hyundai Aura',
        challanNumber: 'MP09-2026-90214',
        date: '2026-11-20',
        violation: 'Improper / No Parking Zone',
        location: 'Regal Square, MG Road, Indore',
        amount: 1000,
        status: 'pending',
        driverName: 'Aaryan Vernekar',
        driverId: aaryanId.toString(),
        challanDocument: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=600',
        notes: 'Parked near bus stop during pickup wait.',
        createdAt: new Date()
      }
    ])
    
    console.log('\n✅ Database seeded successfully!')
    console.log('-------------------------------')
    console.log('Admin login:   admin  / admin123')
    console.log('Vinay (Dzire): vinay  / driver123 (Swift Dzire MP09DS6685)')
    console.log('Aaryan (Aura): aaryan / driver123 (Hyundai Aura MP09BH7647)')
    console.log('-------------------------------')
    
  } catch (error) {
    console.error('Error seeding database:', error)
  } finally {
    await client.close()
  }
}

seed().catch(console.error)
