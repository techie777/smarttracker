import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { createAdminNotification } from '@/lib/notifications'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import { SyncPulse } from '@/lib/sync-pulse'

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
    if (!session || !['driver', 'cab_vendor'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { uber, ola, rapido, other, startKm, endKm, date } = await request.json()
    
    const client = await clientPromise
    const db = client.db('smarttracker')
    const userId = new ObjectId(session.user.id)

    const dateStr = (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(date))
      ? date.slice(0, 10)
      : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
    const earningDate = new Date(`${dateStr}T00:00:00.000Z`)

    const earningRecord = {
      driverId: userId,
      date: earningDate,
      dateStr,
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

    // Notify Admin about driver earnings update
    const dName = session.user.name || session.user.username || 'चालक'
    await createAdminNotification({
      type: 'daily_log',
      priority: 'medium',
      title: `📊 प्लेटफार्म कमाई दर्ज: ${dName}`,
      message: `${dName} ने तारीख ${formatDateDDMMYYYY(dateStr)} की कमाई ₹${earningRecord.total.toLocaleString('en-IN')} (Ola/Uber/Rapido) दर्ज की।`,
      targetId: session.user.id,
      targetType: 'daily_log',
      vendorName: dName,
      vendorRole: 'cab_vendor'
    })

    await SyncPulse.bump()

    return NextResponse.json({ message: 'Earnings submitted successfully', data: earningRecord })
  } catch (error) {
    console.error('Submit earnings error:', error)
    return NextResponse.json({ error: 'Failed to submit earnings' }, { status: 500 })
  }
}
