import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ObjectId } from 'mongodb'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    
    const earnings = await db.collection('earnings').find({}).toArray()
    return NextResponse.json(earnings)
  } catch (error) {
    console.error('Fetch earnings error:', error)
    return NextResponse.json({ error: 'Failed to fetch earnings' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'driver') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { uber, ola, rapido, other, startKm, endKm, date } = await request.json()
    
    const client = await clientPromise
    const db = client.db('smarttracker')
    const userId = new ObjectId(session.user.id)

    const earningDate = date ? new Date(date) : new Date()
    // Reset time to midnight for consistent date-based lookup
    earningDate.setHours(0, 0, 0, 0)

    const earningRecord = {
      driverId: userId,
      date: earningDate,
      platforms: {
        uber: Number(uber) || 0,
        ola: Number(ola) || 0,
        rapido: Number(rapido) || 0,
        other: Number(other) || 0
      },
      kms: {
        start: Number(startKm) || 0,
        end: Number(endKm) || 0
      },
      total: (Number(uber) || 0) + (Number(ola) || 0) + (Number(rapido) || 0) + (Number(other) || 0),
      createdAt: new Date()
    }

    // Upsert: replace if same date and driver
    await db.collection('earnings').updateOne(
      { driverId: userId, date: earningDate },
      { $set: earningRecord },
      { upsert: true }
    )

    return NextResponse.json({ message: 'Earnings submitted successfully', data: earningRecord })
  } catch (error) {
    console.error('Submit earnings error:', error)
    return NextResponse.json({ error: 'Failed to submit earnings' }, { status: 500 })
  }
}
