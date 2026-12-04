import { NextRequest, NextResponse } from 'next/server'
import { ObjectId } from 'mongodb'
import clientPromise from '@/lib/db'

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid file id' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const doc: any = await db.collection('uploads').findOne({ _id: new ObjectId(id) })

    if (!doc || !doc.data) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    let bytes: Uint8Array
    if (doc.data.buffer && typeof doc.data.length === 'function') {
      // MongoDB Binary instance
      bytes = new Uint8Array(doc.data.buffer.slice(0, doc.data.length()))
    } else if (Buffer.isBuffer(doc.data)) {
      bytes = new Uint8Array(doc.data)
    } else if (doc.data?.buffer) {
      bytes = new Uint8Array(doc.data.buffer)
    } else if (typeof doc.data === 'string') {
      bytes = new Uint8Array(Buffer.from(doc.data, 'base64'))
    } else {
      return NextResponse.json({ error: 'Corrupt file payload' }, { status: 500 })
    }

    const safeName = String(doc.filename || 'file').replace(/[^a-zA-Z0-9._-]/g, '_')
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        'Content-Type': doc.contentType || 'application/octet-stream',
        'Content-Length': String(bytes.byteLength),
        'Content-Disposition': `inline; filename="${safeName}"`,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('File serve error:', error)
    return NextResponse.json({ error: 'Failed to serve file' }, { status: 500 })
  }
}
