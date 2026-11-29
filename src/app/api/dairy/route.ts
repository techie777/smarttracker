import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('dairy_logs')

    const logs = await collection.find({}).sort({ date: -1 }).toArray()
    const sanitized = logs.map(doc => ({
      ...doc,
      id: doc.id || doc._id.toString(),
      _id: doc._id.toString()
    }))
    return NextResponse.json({ success: true, logs: sanitized })
  } catch (error: any) {
    console.error('Error fetching dairy logs from MongoDB:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    if (!body.date) {
      return NextResponse.json({ success: false, error: 'Date is required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('dairy_logs')

    const docId = body.id || `dairy_${Date.now()}`
    const updateData = {
      ...body,
      id: docId,
      updatedAt: new Date()
    }
    delete (updateData as any)._id

    await collection.updateOne(
      { date: body.date },
      { $set: updateData },
      { upsert: true }
    )

    return NextResponse.json({ success: true, log: updateData })
  } catch (error: any) {
    console.error('Error saving dairy log to MongoDB:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    const date = searchParams.get('date')

    if (!id && !date) {
      return NextResponse.json({ success: false, error: 'ID or date is required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('dairy_logs')

    const filter: any = {}
    if (id) filter.id = id
    if (date) filter.date = date

    await collection.deleteOne(filter)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting dairy log from MongoDB:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
