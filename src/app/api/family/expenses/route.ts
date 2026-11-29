import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'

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

// शुरुआती मानक महीने के घरेलू खर्च का वास्तविक डेटा (Sample benchmarks)
const INITIAL_EXPENSE_LOGS: HomeExpenseLog[] = [
  {
    id: 'exp-2026-11-28',
    month: '2026-11',
    date: '2026-11-28',
    grocery: 4500,
    vegetables: 850,
    electricity: 1850,
    gas: 950,
    milk: 2400,
    misc: 650,
    total: 11200,
    notes: 'महीने का मुख्य राशन, रसोई गैस सिलेंडर व बिजली बिल भुगतान',
    paymentMode: 'UPI',
    loggedBy: 'मास्टर एडमिन'
  },
  {
    id: 'exp-2026-11-15',
    month: '2026-11',
    date: '2026-11-15',
    grocery: 1200,
    vegetables: 600,
    electricity: 0,
    gas: 0,
    milk: 1200,
    misc: 350,
    total: 3350,
    notes: 'मध्य-माह की ताजी सब्जियां, फल व अतिरिक्त घरेलू जरूरतें',
    paymentMode: 'UPI',
    loggedBy: 'मास्टर एडमिन'
  },
  {
    id: 'exp-2026-10-30',
    month: '2026-10',
    date: '2026-10-30',
    grocery: 5200,
    vegetables: 1100,
    electricity: 2100,
    gas: 950,
    milk: 2400,
    misc: 1250,
    total: 13000,
    notes: 'अक्टूबर माह का संपूर्ण घरेलू खर्च व त्योहार खरीदारी',
    paymentMode: 'UPI',
    loggedBy: 'मास्टर एडमिन'
  }
]

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month') // e.g. "2026-11"

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('home_expenses')

    const count = await collection.countDocuments()
    if (count === 0) {
      const docsToInsert = INITIAL_EXPENSE_LOGS.map(log => ({
        ...log,
        createdAt: new Date(),
        updatedAt: new Date()
      }))
      await collection.insertMany(docsToInsert)
    }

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

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID is required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('home_expenses')

    await collection.deleteOne({ id })
    return NextResponse.json({ success: true, message: 'Expense deleted' })
  } catch (error: any) {
    console.error('Error deleting home expense:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
