import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    const documents = await db.collection('documents').find({}).toArray()
    return NextResponse.json(documents)
  } catch (error) {
    console.error('Database connection failed, returning mock documents')
    return NextResponse.json([], {
      headers: { 'X-Is-Demo-Data': 'true' }
    })
  }
}

export async function POST(request: Request) {
  // Simple mock response for document upload since real upload needs Cloudinary
  return NextResponse.json({
    _id: `mock-doc-${Date.now()}`,
    name: 'New Document',
    category: 'KYC',
    status: 'pending',
    createdAt: new Date()
  }, { status: 201 })
}
