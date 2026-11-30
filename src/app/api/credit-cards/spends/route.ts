import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { ObjectId } from 'mongodb'
import { SyncPulse } from '@/lib/sync-pulse'
import { createAdminNotification } from '@/lib/notifications'

const DEFAULT_SPENDS = [
  {
    date: '2026-11-28',
    vehiclePlate: 'MP09BH7647',
    driverName: 'Jitendra Goswami',
    driverId: '6b09477b51929ef0a8c2190d',
    merchant: 'Aavantika Gas CNG Station, Bypass',
    purpose: 'CNG Gas Refill (फुल टैंक)',
    category: 'CNG Fuel',
    cardName: 'Jupiter CSB Bank',
    amount: 850,
    receiptUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
    status: 'verified',
    billingDate: '26 Nov 2026',
    createdAt: new Date('2026-11-28T10:30:00Z'),
    updatedAt: new Date('2026-11-28T10:30:00Z')
  },
  {
    date: '2026-11-27',
    vehiclePlate: 'MP09DS6685',
    driverName: 'Vinay Dobre',
    driverId: '6b09477b51929ef0a8c2190c',
    merchant: 'Indian Oil CNG Pump, Bhawarkua',
    purpose: 'CNG Gas Refill (शिफ्ट रन)',
    category: 'CNG Fuel',
    cardName: 'Jupiter CSB Bank',
    amount: 720,
    receiptUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=600',
    status: 'verified',
    billingDate: '26 Nov 2026',
    createdAt: new Date('2026-11-27T18:20:00Z'),
    updatedAt: new Date('2026-11-27T18:20:00Z')
  },
  {
    date: '2026-11-26',
    vehiclePlate: 'MP09DS6685',
    driverName: 'Vinay Dobre',
    driverId: '6b09477b51929ef0a8c2190c',
    merchant: 'Apollo Tyres Service Hub',
    purpose: 'रियर टायर पंचर व वाल्व रिप्लेसमेंट',
    category: 'Tyre Repair / Valve',
    cardName: 'Jupiter CSB Bank',
    amount: 350,
    receiptUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=600',
    status: 'verified',
    billingDate: '26 Nov 2026',
    createdAt: new Date('2026-11-26T14:15:00Z'),
    updatedAt: new Date('2026-11-26T14:15:00Z')
  },
  {
    date: '2026-11-22',
    vehiclePlate: 'MP09DS6685',
    driverName: 'Vinay Dobre',
    driverId: '6b09477b51929ef0a8c2190c',
    merchant: 'Radha Motors Parts Counter',
    purpose: 'बॉश वाइपर ब्लेड व हेडलाइट बल्ब',
    category: 'Wiper Blades & Bulb',
    cardName: 'Corporate Expense Card (HDFC 1104)',
    amount: 680,
    receiptUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
    status: 'verified',
    billingDate: '26 Nov 2026',
    createdAt: new Date('2026-11-22T16:00:00Z'),
    updatedAt: new Date('2026-11-22T16:00:00Z')
  },
  {
    date: '2026-11-18',
    vehiclePlate: 'MP09DS6685',
    driverName: 'Vinay Dobre',
    driverId: '6b09477b51929ef0a8c2190c',
    merchant: 'NHAI Fastag Toll Recharge',
    purpose: 'फास्टैग ऑटो रिचार्ज (बायपास ट्रिप)',
    category: 'Toll / Fastag',
    cardName: 'Fleet Fuel Card (ICICI 4088)',
    amount: 500,
    receiptUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
    status: 'verified',
    billingDate: '26 Nov 2026',
    createdAt: new Date('2026-11-18T11:45:00Z'),
    updatedAt: new Date('2026-11-18T11:45:00Z')
  }
]

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const driverId = searchParams.get('driverId')
    const vehiclePlate = searchParams.get('vehiclePlate')
    const cardName = searchParams.get('cardName')

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('credit_card_spends')

    const count = await collection.countDocuments()
    if (count === 0) {
      await collection.insertMany(DEFAULT_SPENDS)
    }

    const query: any = {}
    if (driverId) query.driverId = driverId
    if (vehiclePlate) query.vehiclePlate = vehiclePlate
    if (cardName) query.cardName = cardName

    const spends = await collection.find(query).sort({ date: -1, createdAt: -1 }).toArray()

    const serialized = spends.map(s => ({
      ...s,
      _id: s._id.toString(),
      id: s.id || s._id.toString()
    }))

    return NextResponse.json(serialized)
  } catch (error) {
    console.error('Failed to fetch credit card spends:', error)
    // Fallback gracefully to default seed
    return NextResponse.json(DEFAULT_SPENDS.map((s, i) => ({ ...s, _id: `csp-seed-${i}`, id: `csp-seed-${i}` })))
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      date,
      amount,
      purpose,
      merchant,
      category,
      cardName,
      vehiclePlate,
      driverName,
      driverId,
      receiptUrl,
      status,
      notes
    } = body

    if (!amount || (!purpose && !merchant)) {
      return NextResponse.json(
        { error: 'Amount and purpose/merchant are required' },
        { status: 400 }
      )
    }

    const client = await clientPromise
    const db = client.db('smarttracker')

    const cleanAmount = Math.max(0, Number(amount) || 0)
    const cleanDate = date || new Date().toISOString().split('T')[0]
    const cleanPurpose = purpose || merchant || category || 'क्रेडिट कार्ड खर्च'
    const cleanDriver = driverName || 'Vinay Dobre'
    const cleanPlate = vehiclePlate || 'MP09DS6685'
    const cleanCard = cardName || 'Jupiter CSB Bank'

    const payload = {
      date: cleanDate,
      amount: cleanAmount,
      purpose: cleanPurpose,
      merchant: merchant || cleanPurpose,
      category: category || 'General Spend',
      cardName: cleanCard,
      vehiclePlate: cleanPlate,
      driverName: cleanDriver,
      driverId: driverId || '6b09477b51929ef0a8c2190c',
      receiptUrl: receiptUrl || '',
      status: status || 'verified',
      billingDate: '26 ' + new Date(cleanDate).toLocaleString('en-US', { month: 'short', year: 'numeric' }),
      notes: notes || '',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await db.collection('credit_card_spends').insertOne(payload)
    const newSpend = {
      _id: result.insertedId.toString(),
      id: result.insertedId.toString(),
      ...payload
    }

    // 1. Send High-Priority Notification to Master Admin
    try {
      await createAdminNotification({
        type: 'expense',
        priority: 'high',
        title: `क्रेडिट कार्ड खर्च दर्ज: ₹${cleanAmount.toLocaleString('en-IN')}`,
        message: `चालक ${cleanDriver} (${cleanPlate}) ने ${cleanCard} से ₹${cleanAmount.toLocaleString('en-IN')} का खर्च दर्ज किया (${cleanPurpose})।`,
        targetType: 'expense',
        vendorName: cleanDriver,
        vendorRole: 'cab_vendor'
      })
    } catch (notifErr) {
      console.warn('Failed to emit notification for card spend:', notifErr)
    }

    // 2. Global SyncPulse Bump
    await SyncPulse.bump()

    return NextResponse.json(newSpend, { status: 201 })
  } catch (error) {
    console.error('Create credit card spend error:', error)
    return NextResponse.json(
      { error: 'Failed to create credit card spend' },
      { status: 500 }
    )
  }
}
