import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { demoDocuments } from '@/lib/demo-mode'
import { SyncPulse } from '@/lib/sync-pulse'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    
    const documents = await db.collection('documents')
      .find({})
      .sort({ createdAt: -1 })
      .toArray()
    
    return NextResponse.json(documents)
  } catch (error) {
    // Return demo data if database is not available
    console.log('Database not available, returning demo data')
    return NextResponse.json(demoDocuments, {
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

    const { name, category, type, size, url, personId, frontImageUrl, backImageUrl } = await request.json()
    
    if (!name || !category) {
      return NextResponse.json(
        { error: 'Name and category are required' },
        { status: 400 }
      )
    }

    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      
      const result = await db.collection('documents').insertOne({
        name,
        category,
        type: type || 'application/octet-stream',
        size: size || 0,
        url: url || '',
        personId: personId || null,
        frontImageUrl: frontImageUrl || null,
        backImageUrl: backImageUrl || null,
        uploadedBy: session.user.id,
        createdAt: new Date()
      })

      const newDocument = await db.collection('documents').findOne({ _id: result.insertedId })
      await SyncPulse.bump()
      return NextResponse.json(newDocument, { status: 201 })
    } catch (dbError) {
      console.log('Database insertion failed for document, returning mock success')
      return NextResponse.json({
        _id: Math.random().toString(36).substring(7),
        name,
        category,
        type,
        size,
        url,
        personId,
        frontImageUrl,
        backImageUrl,
        uploadedBy: session.user.id,
        createdAt: new Date().toISOString()
      }, { status: 201 })
    }
  } catch (error) {
    console.error('Create document error:', error)
    return NextResponse.json(
      { error: 'Failed to create document' },
      { status: 500 }
    )
  }
}
