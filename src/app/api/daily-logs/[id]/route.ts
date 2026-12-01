import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { ObjectId } from 'mongodb'
import { safeObjectId } from '@/lib/db-utils'
import { SyncPulse } from '@/lib/sync-pulse'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const client = await clientPromise
    const db = client.db('smarttracker')

    const log = await db.collection('daily_logs').findOne({
      $or: [{ _id: safeObjectId(id) as any }, { _id: id as any }]
    })

    if (!log) {
      return NextResponse.json({ error: 'Daily log not found' }, { status: 404 })
    }

    return NextResponse.json(log)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch daily log' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await request.json()
    const client = await clientPromise
    const db = client.db('smarttracker')

    const { _id, ...updateData } = body
    updateData.updatedAt = new Date()

    const result = await db.collection('daily_logs').findOneAndUpdate(
      { $or: [{ _id: safeObjectId(id) as any }, { _id: id as any }] },
      { $set: updateData },
      { returnDocument: 'after' }
    )

    await SyncPulse.bump()

    return NextResponse.json(result || { ...body, _id: id })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update daily log' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const client = await clientPromise
    const db = client.db('smarttracker')

    const existing = await db.collection('daily_logs').findOne({
      $or: [{ _id: safeObjectId(id) as any }, { _id: id as any }]
    })

    await db.collection('daily_logs').deleteOne({
      $or: [{ _id: safeObjectId(id) as any }, { _id: id as any }]
    })

    if (existing?.date) {
      const dateStr = String(existing.date).slice(0, 10)
      const utcMidnight = new Date(`${dateStr}T00:00:00.000Z`)
      const istStart = new Date(`${dateStr}T00:00:00+05:30`)
      const istEnd = new Date(istStart.getTime() + 86400000)
      const dIdObj = existing.driverId ? safeObjectId(existing.driverId) : null

      await Promise.all([
        db.collection('collections').deleteMany({
          date: dateStr,
          ...(existing.driverId ? { riderId: { $in: [existing.driverId, ...(dIdObj ? [dIdObj] : [])] } } : {})
        }),
        db.collection('earnings').deleteMany({
          ...(existing.driverId ? { driverId: { $in: [existing.driverId, ...(dIdObj ? [dIdObj] : [])] } } : {}),
          $or: [
            { dateStr },
            { date: dateStr },
            { date: utcMidnight },
            { date: { $gte: istStart, $lt: istEnd } }
          ]
        })
      ])
    }

    await SyncPulse.bump()

    return NextResponse.json({ message: 'Daily log deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete daily log' }, { status: 500 })
  }
}
