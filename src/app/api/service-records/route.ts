import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { SyncPulse } from '@/lib/sync-pulse'
import { createAdminNotification } from '@/lib/notifications'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import { safeObjectId } from '@/lib/db-utils'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const vehiclePlate = searchParams.get('vehiclePlate')
    const driverId = searchParams.get('driverId')

    const client = await clientPromise
    const db = client.db('smarttracker')
    const query: any = {}
    if (vehiclePlate && vehiclePlate !== 'all') query.vehiclePlate = vehiclePlate.toUpperCase().trim()
    if (driverId && driverId !== 'all') query.driverId = driverId

    const records = await db.collection('service_records')
      .find(query)
      .sort({ date: -1, createdAt: -1 })
      .toArray()

    const serialized = records.map(r => ({
      ...r,
      _id: r._id.toString(),
      id: r.id || r._id.toString()
    }))

    return NextResponse.json(serialized)
  } catch (error) {
    console.error('Failed to fetch service records:', error)
    return NextResponse.json([], { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      date,
      vehiclePlate,
      vehicleModel,
      driverName,
      driverId,
      serviceKm,
      workDone,
      nextServiceKm,
      nextServiceDate,
      serviceStationName,
      serviceStationPhone,
      cost,
      notes
    } = body

    if (!date || !workDone) {
      return NextResponse.json({ error: 'Date and work description are required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')

    const cleanPlate = (vehiclePlate || 'MP09DS6685').toUpperCase().trim()
    const cleanDriver = driverName || 'Driver'
    const cleanCost = Math.max(0, Number(cost) || 0)
    const cleanKm = Math.max(0, Number(serviceKm) || 0)

    const record = {
      date,
      vehiclePlate: cleanPlate,
      vehicleModel: vehicleModel || '',
      driverName: cleanDriver,
      driverId: driverId || '',
      serviceKm: cleanKm,
      workDone,
      nextServiceKm: Number(nextServiceKm) || (cleanKm > 0 ? cleanKm + 10000 : 0),
      nextServiceDate: nextServiceDate || '',
      serviceStationName: serviceStationName || '',
      serviceStationPhone: serviceStationPhone || '',
      cost: cleanCost,
      notes: notes || '',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await db.collection('service_records').insertOne(record)
    const saved = { ...record, _id: result.insertedId.toString(), id: result.insertedId.toString() }

    try {
      await createAdminNotification({
        type: 'service_book',
        priority: 'medium',
        title: `🛠️ नई वाहन सर्विस दर्ज: ${cleanPlate}`,
        message: `${cleanDriver} (${cleanPlate}) ने तारीख ${formatDateDDMMYYYY(date)} (${cleanKm.toLocaleString('en-IN')} KM) की सर्विस ₹${cleanCost.toLocaleString('en-IN')} दर्ज की: ${workDone}`,
        targetId: saved._id,
        targetType: 'service_book',
        vendorName: cleanDriver,
        vendorRole: 'cab_vendor'
      })
    } catch (e) {
      console.warn('Service notification warning:', e)
    }

    await SyncPulse.bump()
    return NextResponse.json(saved, { status: 201 })
  } catch (error) {
    console.error('Failed to save service record:', error)
    return NextResponse.json({ error: 'Failed to save service record' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    await db.collection('service_records').deleteOne({
      $or: [{ _id: safeObjectId(id) as any }, { id }]
    })

    await SyncPulse.bump()
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete service record:', error)
    return NextResponse.json({ error: 'Failed to delete service record' }, { status: 500 })
  }
}
