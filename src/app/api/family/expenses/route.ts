import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { createAdminNotification } from '@/lib/notifications'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import { SyncPulse } from '@/lib/sync-pulse'

export const dynamic = 'force-dynamic'

export interface HomeExpenseLog {
  id: string
  month: string // e.g. "2026-11"
  date: string // e.g. "2026-11-29"
  grocery: number
  vegetables: number
  electricity: number
  gas: number
  milk: number
  misc: number
  total: number
  notes?: string
  paymentMode: 'UPI' | 'Cash' | 'Card' | 'NetBanking'
  loggedBy?: string
  createdAt?: Date
  updatedAt?: Date
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month') // e.g. "2026-11"

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('home_expenses')

    const query: any = {}
    if (month && month !== 'all') {
      query.month = month
    }

    const logs = await collection.find(query).sort({ date: -1 }).toArray()
    const sanitized = logs.map(l => ({
      ...l,
      id: l.id || l._id.toString(),
      _id: l._id.toString()
    }))

    return NextResponse.json({
      success: true,
      logs: sanitized
    })
  } catch (error: any) {
    console.error('Error fetching home expenses:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    if (!body.date) {
      return NextResponse.json({ success: false, error: 'Date is required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('home_expenses')

    const grocery = Math.max(0, Number(body.grocery) || 0)
    const vegetables = Math.max(0, Number(body.vegetables) || 0)
    const electricity = Math.max(0, Number(body.electricity) || 0)
    const gas = Math.max(0, Number(body.gas) || 0)
    const milk = Math.max(0, Number(body.milk) || 0)
    const misc = Math.max(0, Number(body.misc) || 0)
    const total = grocery + vegetables + electricity + gas + milk + misc

    const month = body.month || body.date.substring(0, 7) // "YYYY-MM"
    const docId = body.id || `exp-${Date.now()}`

    const updateData: HomeExpenseLog = {
      id: docId,
      month,
      date: body.date,
      grocery,
      vegetables,
      electricity,
      gas,
      milk,
      misc,
      total,
      notes: body.notes || '',
      paymentMode: body.paymentMode || 'UPI',
      loggedBy: body.loggedBy || 'मास्टर एडमिन',
      updatedAt: new Date()
    }
    delete (updateData as any)._id

    await collection.updateOne(
      { id: docId },
      { $set: updateData },
      { upsert: true }
    )

    // Notify Admin about home expense update
    const formattedDate = formatDateDDMMYYYY(updateData.date)
    await createAdminNotification({
      type: 'expense',
      priority: 'low',
      title: `🏠 घरेलू खर्च दर्ज: ${formattedDate}`,
      message: `${updateData.loggedBy || 'सदस्य'} ने ${formattedDate} का घरेलू खर्च ₹${updateData.total.toLocaleString('en-IN')} (${updateData.paymentMode}) दर्ज किया।`,
      targetId: updateData.date,
      targetType: 'expense',
      vendorName: updateData.loggedBy || 'सदस्य',
      vendorRole: 'family'
    })

    await SyncPulse.bump()

    return NextResponse.json({ success: true, log: updateData })
  } catch (error: any) {
    console.error('Error saving home expense:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    const reset = searchParams.get('reset')

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('home_expenses')

    if (reset === 'true' || id === 'all') {
      await collection.deleteMany({})
      return NextResponse.json({ success: true, message: 'All home expenses reset successfully' })
    }

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID is required' }, { status: 400 })
    }

    await collection.deleteOne({ id })
    return NextResponse.json({ success: true, message: 'Expense deleted' })
  } catch (error: any) {
    console.error('Error deleting home expense:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
