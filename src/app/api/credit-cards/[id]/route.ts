import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { ObjectId } from 'mongodb'
import { SyncPulse } from '@/lib/sync-pulse'
import { safeObjectId } from '@/lib/db-utils'

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await request.json()
    const { _id, createdAt, updatedAt, ...updateData } = body

    const client = await clientPromise
    const db = client.db('smarttracker')

    if (updateData.statementDate) updateData.statementDate = Number(updateData.statementDate)
    if (updateData.dueDate) updateData.dueDate = Number(updateData.dueDate)
    if (updateData.creditLimit) updateData.creditLimit = Number(updateData.creditLimit)
    if (updateData.annualCharges !== undefined) updateData.annualCharges = updateData.annualCharges
    updateData.updatedAt = new Date()

    const result = await db.collection('credit_cards').findOneAndUpdate(
      { _id: safeObjectId(id) as any },
      { $set: updateData },
      { returnDocument: 'after' }
    )

    if (!result) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 })
    }

    await SyncPulse.bump()
    return NextResponse.json(result)
  } catch (error) {
    console.error('Update card error:', error)
    return NextResponse.json(
      { error: 'Failed to update card' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const client = await clientPromise
    const db = client.db('smarttracker')

    const result = await db.collection('credit_cards').deleteOne({
      _id: safeObjectId(id) as any
    })

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 })
    }

    await SyncPulse.bump()
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete card error:', error)
    return NextResponse.json(
      { error: 'Failed to delete card' },
      { status: 500 }
    )
  }
}
