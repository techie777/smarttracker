import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { SyncPulse } from '@/lib/sync-pulse'
import { createAdminNotification } from '@/lib/notifications'
import { formatDateDDMMYYYY, formatFullDayDateTime } from '@/lib/date-format'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const riderId = searchParams.get('riderId')
    const timeRange = searchParams.get('timeRange') || 'day'
    const dateParam = searchParams.get('date')
    const referenceDate = dateParam ? new Date(dateParam) : new Date()

    const client = await clientPromise
    const db = client.db('smarttracker')

    let query: any = {}
    if (riderId && riderId !== 'all') query.riderId = riderId

    // Date Filtering Logic
    let start = new Date(referenceDate)
    let end = new Date(referenceDate)

    if (timeRange === 'day') {
      start.setHours(0, 0, 0, 0)
      end.setHours(23, 59, 59, 999)
    } else if (timeRange === 'week') {
      // Get start of week
      const day = start.getDay()
      start.setDate(start.getDate() - day)
      start.setHours(0,0,0,0)
      end.setDate(start.getDate() + 6)
      end.setHours(23, 59, 59, 999)
    } else if (timeRange === 'month') {
      start.setDate(1)
      start.setHours(0,0,0,0)
      end = new Date(start.getFullYear(), start.getMonth() + 1, 0)
      end.setHours(23, 59, 59, 999)
    } else if (timeRange === 'year') {
      start.setMonth(0, 1)
      start.setHours(0,0,0,0)
      end.setMonth(11, 31)
      end.setHours(23, 59, 59, 999)
    }

    query.date = { $gte: start.toISOString().split('T')[0], $lte: end.toISOString().split('T')[0] }

    const collections = await db.collection('collections').find(query).sort({ date: -1 }).toArray()
    return NextResponse.json(collections)
  } catch (error) {
    // SENIOR FIX: Robust fallback using LIVE driver data
    // This ensures changes to driver profiles (like dailyRent) reflect here immediately.
    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      
      const { searchParams } = new URL(request.url)
      const riderId = searchParams.get('riderId')
      const dateParam = searchParams.get('date') || new Date().toISOString().split('T')[0]

      // Fetch all active drivers / cab_vendors
      const drivers = await db.collection('users').find({
        role: { $in: ['driver', 'cab_vendor'] }
      }).toArray()
      
      // Fetch existing collections for this date
      const existingCollections = await db.collection('collections').find({ date: dateParam }).toArray()

      // Map drivers to their collection status (actual or virtual pending)
      const merged = drivers
        .filter(d => riderId === 'all' || !riderId || d._id.toString() === riderId)
        .map(d => {
          const existing = existingCollections.find(c => c.riderId === d._id.toString())
          return existing || {
            _id: `v-${d._id}`,
            riderId: d._id.toString(),
            riderName: d.profile?.name || d.username,
            amount: Number(d.profile?.dailyRent) || 465, // Dynamic target from profile
            date: dateParam,
            status: 'pending'
          }
        })

      return NextResponse.json(merged)
    } catch (fallbackError) {
      console.error('Final fallback failure:', fallbackError)
      return NextResponse.json([])
    }
  }
}

export async function POST(request: Request) {
  let body: any
  try {
    body = await request.json()
    const client = await clientPromise
    const db = client.db('smarttracker')

    const result = await db.collection('collections').updateOne(
      { riderId: body.riderId, date: body.date },
      { $set: { ...body, updatedAt: new Date() } },
      { upsert: true }
    )

    // Log the earning/payment as a system notification
    if (body.status === 'paid' || body.status === 'partial' || body.status === 'pending') {
      const formattedDate = formatDateDDMMYYYY(body.date) || 'आज'
      const timestampLabel = formatFullDayDateTime(new Date())
      await createAdminNotification({
        type: 'payment',
        priority: body.status === 'paid' ? 'medium' : 'high',
        title: `💰 दैनिक कमाई अपडेट: ${body.riderName || 'चालक'}`,
        message: `${body.riderName || 'चालक'} ने तारीख ${formattedDate} की दैनिक कमाई ₹${body.amount || 0} (${body.status === 'paid' ? 'जमा (PAID)' : body.status === 'partial' ? 'आंशिक भुगतान' : 'बाकी (PENDING)'}) दर्ज की [${timestampLabel}]।`,
        targetId: body.riderId || '',
        targetType: 'daily_log',
        vendorName: body.riderName || 'चालक',
        vendorRole: 'cab_vendor'
      })
    }

    await SyncPulse.bump()
    return NextResponse.json({ success: true, id: result.upsertedId || 'existing' })
  } catch (error) {
    console.error('Collections POST error:', error)
    return NextResponse.json({ error: 'Failed to save collection' }, { status: 500 })
  }
}
