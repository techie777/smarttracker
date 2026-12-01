import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { safeObjectId } from '@/lib/db-utils'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !['driver', 'cab_vendor'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = await request.json()
    const client = await clientPromise
    const db = client.db('smarttracker')
    const userId = safeObjectId(session.user.id)

    // Update the KYC documents within the profile object
    const updateData: any = {}
    Object.keys(payload).forEach(key => {
      updateData[`profile.kycDocuments.${key}`] = payload[key]
    })

    const result = await db.collection('users').updateOne(
      { _id: userId },
      { $set: updateData }
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Driver not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'KYC updated successfully' })
  } catch (error) {
    console.error('Update KYC error:', error)
    return NextResponse.json({ error: 'Failed to update KYC' }, { status: 500 })
  }
}
