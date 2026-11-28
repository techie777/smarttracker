import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('dairy_logs')

    const count = await collection.countDocuments()
    if (count === 0) {
      // Seed initial benchmark data
      const initialLogs = [
        {
          id: 'log-1',
          date: '2026-11-28',
          loggedBy: 'सौरभ सिंह परमार',
          b1Morning: 5.0,
          b1Evening: 5.0,
          b1Total: 10.0,
          b2Morning: 2.5,
          b2Evening: 2.5,
          b2Total: 5.0,
          calfMilk: 1.0,
          totalYield: 15.0,
          soldMilk: 14.0,
          sellingRate: 60,
          grossRevenue: 840,
          haraCharaMorning: 40,
          haraCharaEvening: 40,
          sukhaCharaMorning: 50,
          sukhaCharaEvening: 50,
          danaMorning: 70,
          danaEvening: 70,
          totalFeedCost: 320,
          medicineCost: 0,
          mineralMixtureCost: 20,
          otherMiscCost: 0,
          totalMiscCost: 20,
          totalDailyCost: 340,
          netProfit: 500,
          partner1Share: 250,
          partner2Share: 250,
          notes: 'दोनों कटड़ियों को पर्याप्त दूध दिया, स्वस्थ स्थिति'
        },
        {
          id: 'log-2',
          date: '2026-11-27',
          loggedBy: 'सौरभ सिंह परमार',
          b1Morning: 5.0,
          b1Evening: 5.0,
          b1Total: 10.0,
          b2Morning: 2.5,
          b2Evening: 2.5,
          b2Total: 5.0,
          calfMilk: 1.0,
          totalYield: 15.0,
          soldMilk: 14.0,
          sellingRate: 60,
          grossRevenue: 840,
          haraCharaMorning: 40,
          haraCharaEvening: 40,
          sukhaCharaMorning: 50,
          sukhaCharaEvening: 50,
          danaMorning: 70,
          danaEvening: 70,
          totalFeedCost: 320,
          medicineCost: 0,
          mineralMixtureCost: 20,
          otherMiscCost: 0,
          totalMiscCost: 20,
          totalDailyCost: 340,
          netProfit: 500,
          partner1Share: 250,
          partner2Share: 250,
          notes: 'सामान्य दिनचर्या, दुग्ध उत्पादन स्थिर'
        },
        {
          id: 'log-3',
          date: '2026-11-26',
          loggedBy: 'सौरभ सिंह परमार',
          b1Morning: 4.8,
          b1Evening: 5.0,
          b1Total: 9.8,
          b2Morning: 2.5,
          b2Evening: 2.5,
          b2Total: 5.0,
          calfMilk: 1.0,
          totalYield: 14.8,
          soldMilk: 13.8,
          sellingRate: 60,
          grossRevenue: 828,
          haraCharaMorning: 40,
          haraCharaEvening: 40,
          sukhaCharaMorning: 50,
          sukhaCharaEvening: 50,
          danaMorning: 70,
          danaEvening: 70,
          totalFeedCost: 320,
          medicineCost: 0,
          mineralMixtureCost: 20,
          otherMiscCost: 0,
          totalMiscCost: 20,
          totalDailyCost: 340,
          netProfit: 488,
          partner1Share: 244,
          partner2Share: 244,
          notes: 'शाम को हल्का तापमान परिवर्तन'
        },
        {
          id: 'log-4',
          date: '2026-11-25',
          loggedBy: 'सौरभ सिंह परमार',
          b1Morning: 5.0,
          b1Evening: 5.2,
          b1Total: 10.2,
          b2Morning: 2.5,
          b2Evening: 2.5,
          b2Total: 5.0,
          calfMilk: 1.0,
          totalYield: 15.2,
          soldMilk: 14.2,
          sellingRate: 60,
          grossRevenue: 852,
          haraCharaMorning: 40,
          haraCharaEvening: 40,
          sukhaCharaMorning: 50,
          sukhaCharaEvening: 50,
          danaMorning: 70,
          danaEvening: 70,
          totalFeedCost: 320,
          medicineCost: 0,
          mineralMixtureCost: 20,
          otherMiscCost: 0,
          totalMiscCost: 20,
          totalDailyCost: 340,
          netProfit: 512,
          partner1Share: 256,
          partner2Share: 256,
          notes: 'भैंस 1 का उत्पादन बढ़ा'
        },
        {
          id: 'log-5',
          date: '2026-11-24',
          loggedBy: 'सौरभ सिंह परमार',
          b1Morning: 5.0,
          b1Evening: 5.0,
          b1Total: 10.0,
          b2Morning: 2.5,
          b2Evening: 2.5,
          b2Total: 5.0,
          calfMilk: 1.0,
          totalYield: 15.0,
          soldMilk: 14.0,
          sellingRate: 60,
          grossRevenue: 840,
          haraCharaMorning: 40,
          haraCharaEvening: 40,
          sukhaCharaMorning: 50,
          sukhaCharaEvening: 50,
          danaMorning: 70,
          danaEvening: 70,
          totalFeedCost: 320,
          medicineCost: 0,
          mineralMixtureCost: 20,
          otherMiscCost: 0,
          totalMiscCost: 20,
          totalDailyCost: 340,
          netProfit: 500,
          partner1Share: 250,
          partner2Share: 250,
          notes: 'संतुलित आहार व्यवस्था'
        },
        {
          id: 'log-6',
          date: '2026-11-23',
          loggedBy: 'सौरभ सिंह परमार',
          b1Morning: 4.9,
          b1Evening: 5.0,
          b1Total: 9.9,
          b2Morning: 2.5,
          b2Evening: 2.4,
          b2Total: 4.9,
          calfMilk: 1.0,
          totalYield: 14.8,
          soldMilk: 13.8,
          sellingRate: 60,
          grossRevenue: 828,
          haraCharaMorning: 40,
          haraCharaEvening: 40,
          sukhaCharaMorning: 50,
          sukhaCharaEvening: 50,
          danaMorning: 70,
          danaEvening: 70,
          totalFeedCost: 320,
          medicineCost: 0,
          mineralMixtureCost: 20,
          otherMiscCost: 0,
          totalMiscCost: 20,
          totalDailyCost: 340,
          netProfit: 488,
          partner1Share: 244,
          partner2Share: 244,
          notes: 'नियमित स्वास्थ्य जांच'
        },
        {
          id: 'log-7',
          date: '2026-11-22',
          loggedBy: 'सौरभ सिंह परमार',
          b1Morning: 5.0,
          b1Evening: 5.0,
          b1Total: 10.0,
          b2Morning: 2.5,
          b2Evening: 2.5,
          b2Total: 5.0,
          calfMilk: 1.0,
          totalYield: 15.0,
          soldMilk: 14.0,
          sellingRate: 60,
          grossRevenue: 840,
          haraCharaMorning: 40,
          haraCharaEvening: 40,
          sukhaCharaMorning: 50,
          sukhaCharaEvening: 50,
          danaMorning: 70,
          danaEvening: 70,
          totalFeedCost: 320,
          medicineCost: 0,
          mineralMixtureCost: 20,
          otherMiscCost: 0,
          totalMiscCost: 20,
          totalDailyCost: 340,
          netProfit: 500,
          partner1Share: 250,
          partner2Share: 250,
          notes: 'साप्ताहिक हिसाब व स्टॉक चेक'
        }
      ]
      await collection.insertMany(initialLogs as any)
      return NextResponse.json({ success: true, logs: initialLogs })
    }

    const logs = await collection.find({}).sort({ date: -1 }).toArray()
    const sanitized = logs.map(doc => ({
      ...doc,
      id: doc.id || doc._id.toString(),
      _id: doc._id.toString()
    }))
    return NextResponse.json({ success: true, logs: sanitized })
  } catch (error: any) {
    console.error('Error fetching dairy logs from MongoDB:', error)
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
    const collection = db.collection('dairy_logs')

    const docId = body.id || `dairy_${Date.now()}`
    const updateData = {
      ...body,
      id: docId,
      updatedAt: new Date()
    }
    delete (updateData as any)._id

    await collection.updateOne(
      { date: body.date },
      { $set: updateData },
      { upsert: true }
    )

    return NextResponse.json({ success: true, log: updateData })
  } catch (error: any) {
    console.error('Error saving dairy log to MongoDB:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    const date = searchParams.get('date')

    if (!id && !date) {
      return NextResponse.json({ success: false, error: 'ID or date is required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('dairy_logs')

    const filter: any = {}
    if (id) filter.id = id
    if (date) filter.date = date

    await collection.deleteOne(filter)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting dairy log from MongoDB:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
