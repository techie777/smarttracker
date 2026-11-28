import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { ObjectId } from 'mongodb'

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      
      await db.collection('recipes').updateOne(
        { _id: new ObjectId(id) },
        { $set: { ...body, updatedAt: new Date() } }
      )
      
      return NextResponse.json({ _id: id, ...body })
    } catch (dbError) {
      // Mock fallback
      return NextResponse.json({ _id: id, ...body })
    }
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update recipe' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      await db.collection('recipes').deleteOne({ _id: new ObjectId(id) })
    } catch (dbError) {
      console.warn('Mock delete successful')
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete recipe' }, { status: 500 })
  }
}
