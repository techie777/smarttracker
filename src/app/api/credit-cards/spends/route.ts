import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { SyncPulse } from '@/lib/sync-pulse'
import { createAdminNotification } from '@/lib/notifications'
import { formatDateDDMMYYYY } from '@/lib/date-format'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const driverId = searchParams.get('driverId')
    const vehiclePlate = searchParams.get('vehiclePlate')
    const cardName = searchParams.get('cardName')

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('credit_card_spends')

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
    return NextResponse.json([], { status: 500 })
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
        message: `चालक ${cleanDriver} (${cleanPlate}) ने तारीख ${formatDateDDMMYYYY(cleanDate)} को ${cleanCard} से ₹${cleanAmount.toLocaleString('en-IN')} का खर्च दर्ज किया (${cleanPurpose})।`,
        targetId: newSpend._id,
        targetType: 'credit_card',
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
