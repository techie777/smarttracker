import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')

    const logs = await db
      .collection('login_logs')
      .find({
        $or: [
          { userId: session.user.id },
          ...(session.user.username ? [{ username: session.user.username.toLowerCase() }] : [])
        ]
      })
      .sort({ loginAt: -1 })
      .limit(20)
      .toArray()

    return NextResponse.json({
      success: true,
      logs: logs.map((l) => ({
        ...l,
        _id: l._id.toString()
      }))
    })
  } catch (error) {
    console.error('Failed to fetch login activity:', error)
    return NextResponse.json({ success: false, logs: [] }, { status: 500 })
  }
}
