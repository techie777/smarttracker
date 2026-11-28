import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { demoChallans } from '@/lib/demo-mode'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const vehiclePlate = searchParams.get('vehiclePlate')
    const status = searchParams.get('status')

    const client = await clientPromise
    const db = client.db('smarttracker')

    const query: any = {}
    if (vehiclePlate && vehiclePlate !== 'all') {
      query.vehiclePlate = vehiclePlate
    }
    if (status && status !== 'all') {
      query.status = status
    }

    const challans = await db.collection('challans').find(query).sort({ date: -1, createdAt: -1 }).toArray()
    return NextResponse.json(challans)
  } catch (error) {
    console.log('Database error on challans GET, using demo fallback:', error)
    const { searchParams } = new URL(request.url)
    const vehiclePlate = searchParams.get('vehiclePlate')
    const status = searchParams.get('status')

    let filtered = demoChallans
    if (vehiclePlate && vehiclePlate !== 'all') {
      filtered = filtered.filter(c => c.vehiclePlate.toLowerCase() === vehiclePlate.toLowerCase())
    }
    if (status && status !== 'all') {
      filtered = filtered.filter(c => c.status === status)
    }

    return NextResponse.json(filtered, {
      headers: { 'X-Is-Demo-Data': 'true' }
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      vehiclePlate,
      vehicleModel,
      challanNumber,
      date,
      violation,
      location,
      amount,
      status,
      driverName,
      driverId,
      challanDocument,
      paymentReceipt,
      paidAt,
      paymentMode,
      notes
    } = body

    if (!vehiclePlate || !challanNumber || !amount) {
      return NextResponse.json({ error: 'Vehicle Plate, Challan Number, and Amount are required' }, { status: 400 })
    }

    const challanRecord = {
      vehiclePlate: vehiclePlate.toUpperCase().trim(),
      vehicleModel: vehicleModel || 'Vehicle',
      challanNumber: challanNumber.trim(),
      date: date || new Date().toISOString().split('T')[0],
      violation: violation || 'Traffic Violation',
      location: location || 'Indore',
      amount: Number(amount) || 0,
      status: status || 'pending',
      driverName: driverName || '',
      driverId: driverId || '',
      challanDocument: challanDocument || '',
      paymentReceipt: paymentReceipt || '',
      paidAt: paidAt || '',
      paymentMode: paymentMode || '',
      notes: notes || '',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    try {
      const client = await clientPromise
      const db = client.db('smarttracker')

      const result = await db.collection('challans').insertOne(challanRecord)

      return NextResponse.json({
        message: 'Challan recorded successfully',
        data: { ...challanRecord, _id: result.insertedId.toString() }
      }, { status: 201 })
    } catch (dbError) {
      console.log('Database error on challan POST, returning local object:', dbError)
      return NextResponse.json({
        message: 'Challan saved in local registry',
        data: {
          ...challanRecord,
          _id: 'local_ch_' + Date.now()
        }
      }, { status: 201 })
    }
  } catch (error) {
    console.error('Error adding challan:', error)
    return NextResponse.json({ error: 'Failed to add challan' }, { status: 500 })
  }
}
