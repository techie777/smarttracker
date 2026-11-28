import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { ObjectId } from 'mongodb'
import { safeObjectId } from '@/lib/db-utils'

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

    await db.collection('daily_logs').deleteOne({
      $or: [{ _id: safeObjectId(id) as any }, { _id: id as any }]
    })

    return NextResponse.json({ message: 'Daily log deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete daily log' }, { status: 500 })
  }
}
