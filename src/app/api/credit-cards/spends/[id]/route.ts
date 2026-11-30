import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { safeObjectId } from '@/lib/db-utils'
import { SyncPulse } from '@/lib/sync-pulse'

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const client = await clientPromise
    const db = client.db('smarttracker')

    let query: any = { _id: safeObjectId(id) as any }
    const result = await db.collection('credit_card_spends').deleteOne(query)

    if (result.deletedCount === 0) {
      // Try string id or id field fallback
      await db.collection('credit_card_spends').deleteOne({ id } as any)
    }

    await SyncPulse.bump()
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete credit card spend error:', error)
    return NextResponse.json(
      { error: 'Failed to delete spend record' },
      { status: 500 }
    )
  }
}
