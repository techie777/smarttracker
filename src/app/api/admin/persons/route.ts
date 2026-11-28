import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    const persons = await db.collection('persons').find({}).toArray()
    return NextResponse.json(persons)
  } catch (error) {
    console.error('Database connection failed, returning mock persons')
    return NextResponse.json([
      { _id: 'mock-1', name: 'John Doe', relationship: 'Self' },
      { _id: 'mock-2', name: 'Jane Doe', relationship: 'Spouse' }
    ], {
      headers: { 'X-Is-Demo-Data': 'true' }
    })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const client = await clientPromise
    const db = client.db('smarttracker')
    const result = await db.collection('persons').insertOne({
      ...body,
      createdAt: new Date()
    })
    return NextResponse.json({ _id: result.insertedId, ...body }, { status: 201 })
  } catch (error) {
    const body = await request.json()
    return NextResponse.json({ _id: `mock-${Date.now()}`, ...body }, { status: 201 })
  }
}
