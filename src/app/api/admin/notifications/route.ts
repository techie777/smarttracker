import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { VigilanceEngine } from '@/lib/vigilance-engine'
import { safeObjectId } from '@/lib/db-utils'

/**
 * GET: Fetch notifications and trigger a background scan to ensure fresh data.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const onlyUnread = searchParams.get('unread') === 'true'

    const client = await clientPromise
    const db = client.db('smarttracker')

    // Trigger a fresh scan in the background
    VigilanceEngine.scanAndNotify().catch(err => console.error('[Vigilance] Background scan failed:', err))

    const query: any = {}
    if (onlyUnread) query.isRead = false

    const notifications = await db.collection('notifications')
      .find(query)
      .sort({ priority: -1, createdAt: -1 })
      .limit(50)
      .toArray()

    return NextResponse.json(notifications)
  } catch (error) {
    console.error('Fetch notifications error:', error)
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 })
  }
}

/**
 * PATCH: Mark a notification as read or dismiss it.
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id, isRead } = await request.json()
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

    const client = await clientPromise
    const db = client.db('smarttracker')

    await db.collection('notifications').updateOne(
      { _id: safeObjectId(id) },
      { $set: { isRead, updatedAt: new Date() } }
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Update notification error:', error)
    return NextResponse.json({ error: 'Failed to update notification' }, { status: 500 })
  }
}

/**
 * DELETE: Clear all read notifications
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')

    const { searchParams } = new URL(request.url)
    const clearAll = searchParams.get('all') === 'true'

    if (clearAll) {
      await db.collection('notifications').deleteMany({})
    } else {
      await db.collection('notifications').deleteMany({ isRead: true })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Clear notifications error:', error)
    return NextResponse.json({ error: 'Failed to clear notifications' }, { status: 500 })
  }
}
