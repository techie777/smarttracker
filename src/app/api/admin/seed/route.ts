import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ObjectId } from 'mongodb'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')

    // 1. Define the Missing Profiles Data
    const riders = [
      {
        _id: new ObjectId(),
        username: 'vinay_rider',
        password: 'password123', // Default password
        role: 'driver',
        profile: {
          name: 'Vinay',
          phone: '9876543210',
          dailyRent: 700,
          status: 'active'
        },
        createdAt: new Date()
      },
      {
        _id: new ObjectId(),
        username: 'aaryan_rider',
        password: 'password123',
        role: 'driver',
        profile: {
          name: 'Aaryan',
          phone: '9876543211',
          dailyRent: 700,
          status: 'active'
        },
        createdAt: new Date()
      },
      {
        _id: new ObjectId(),
        username: 'shishupal_admin', // User mentioned "I (Shishupal Singh) ... will pay 500rs"
        password: 'password123',
        role: 'driver',
        profile: {
          name: 'Shishupal Singh',
          phone: '9876543212',
          dailyRent: 500,
          status: 'active'
        },
        createdAt: new Date()
      },
      {
        _id: new ObjectId(),
        username: 'raju_brother',
        password: 'password123',
        role: 'driver',
        profile: {
          name: 'Raju brother',
          phone: '9876543213',
          dailyRent: 500,
          status: 'active'
        },
        createdAt: new Date()
      }
    ]

    const vehicles = [
      {
        _id: new ObjectId(),
        make: 'Suzuki',
        model: 'Swift Dzire',
        plateNumber: 'MP09DS6685',
        type: 'car',
        status: 'active',
        driverId: riders[0]._id,
        dailyRent: 700,
        createdAt: new Date()
      },
      {
        _id: new ObjectId(),
        make: 'Hyundai',
        model: 'Aura',
        plateNumber: 'MP09BH7647',
        type: 'car',
        status: 'active',
        driverId: riders[1]._id,
        dailyRent: 700,
        createdAt: new Date()
      },
      {
        _id: new ObjectId(),
        make: 'Ola',
        model: 'S1x',
        plateNumber: 'MP09DP5460',
        type: 'ev',
        status: 'active',
        driverId: riders[2]._id,
        dailyRent: 500,
        createdAt: new Date()
      },
      {
        _id: new ObjectId(),
        make: 'TVS',
        model: 'iqube',
        plateNumber: 'MP09DS6885',
        type: 'ev',
        status: 'active',
        driverId: riders[3]._id,
        dailyRent: 500,
        createdAt: new Date()
      }
    ]

    // 2. Clear existing (optional - user said "Add missing", so we just insert)
    // We check if they already exist by plate number or name to avoid duplicates
    for (const rider of riders) {
        await db.collection('users').updateOne(
            { "profile.name": rider.profile.name },
            { $setOnInsert: rider },
            { upsert: true }
        )
    }

    for (const vehicle of vehicles) {
        await db.collection('vehicles').updateOne(
            { plateNumber: vehicle.plateNumber },
            { $setOnInsert: vehicle },
            { upsert: true }
        )
    }

    return NextResponse.json({ 
      message: 'Missing fleet profiles (Vinay, Aaryan, Shishupal, Raju) added successfully.',
      ridersAdded: riders.length,
      vehiclesAdded: vehicles.length
    })
  } catch (error) {
    console.error('Seeding failed:', error)
    return NextResponse.json({ error: 'Failed to seed data' }, { status: 500 })
  }
}
