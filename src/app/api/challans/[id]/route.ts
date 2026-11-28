import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { safeObjectId } from '@/lib/db-utils'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const client = await clientPromise
    const db = client.db('smarttracker')

    const challan = await db.collection('challans').findOne({
      $or: [{ _id: safeObjectId(id) as any }, { _id: id as any }]
    })

    if (!challan) {
      return NextResponse.json({ error: 'Challan not found' }, { status: 404 })
    }

    return NextResponse.json(challan)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch challan' }, { status: 500 })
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

    const result = await db.collection('challans').findOneAndUpdate(
      { $or: [{ _id: safeObjectId(id) as any }, { _id: id as any }] },
      { $set: updateData },
      { returnDocument: 'after' }
    )

    return NextResponse.json(result || { ...body, _id: id })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update challan' }, { status: 500 })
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

    await db.collection('challans').deleteOne({
      $or: [{ _id: safeObjectId(id) as any }, { _id: id as any }]
    })

    return NextResponse.json({ message: 'Challan deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete challan' }, { status: 500 })
  }
}
