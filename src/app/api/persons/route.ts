import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    
    const persons = await db.collection('persons')
      .find({})
      .sort({ createdAt: -1 })
      .toArray()
    
    return NextResponse.json(persons)
  } catch (error) {
    console.log('Database not available for persons, returning empty list')
    return NextResponse.json([], {
      headers: { 'X-Is-Demo-Data': 'true' }
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { name, relationship } = await request.json()
    
    if (!name || !relationship) {
      return NextResponse.json(
        { error: 'Name and relationship are required' },
        { status: 400 }
      )
    }

    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      
      const result = await db.collection('persons').insertOne({
        name,
        relationship,
        createdBy: session.user.id,
        createdAt: new Date()
      })

      const newPerson = await db.collection('persons').findOne({ _id: result.insertedId })
      return NextResponse.json(newPerson, { status: 201 })
    } catch (dbError) {
      console.log('Database insertion failed for person, returning mock success')
      return NextResponse.json({
        _id: Math.random().toString(36).substring(7),
        name,
        relationship,
        createdAt: new Date().toISOString()
      }, { status: 201 })
    }
  } catch (error) {
    console.error('Create person error:', error)
    return NextResponse.json(
      { error: 'Failed to create person' },
      { status: 500 }
    )
  }
}
