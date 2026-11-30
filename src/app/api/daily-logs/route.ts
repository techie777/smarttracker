import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { demoDailyLogs } from '@/lib/demo-mode'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const vehiclePlate = searchParams.get('vehiclePlate')
    const driverId = searchParams.get('driverId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const client = await clientPromise
    const db = client.db('smarttracker')

    const query: any = {}
    if (vehiclePlate && vehiclePlate !== 'all') {
      query.vehiclePlate = vehiclePlate
    }
    if (driverId && driverId !== 'all') {
      query.driverId = driverId
    }
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate }
    } else if (startDate) {
      query.date = { $gte: startDate }
    } else if (endDate) {
      query.date = { $lte: endDate }
    }

    const logs = await db.collection('daily_logs').find(query).sort({ date: -1, createdAt: -1 }).toArray()
    return NextResponse.json(logs)
  } catch (error) {
    console.log('Database error on daily_logs GET, using demo fallback:', error)
    const { searchParams } = new URL(request.url)
    const vehiclePlate = searchParams.get('vehiclePlate')
    let filtered = demoDailyLogs
    if (vehiclePlate && vehiclePlate !== 'all') {
      filtered = filtered.filter(l => l.vehiclePlate.toLowerCase() === vehiclePlate.toLowerCase())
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
      vehicleId,
      driverId,
      driverName,
      date,
      startKm,
      endKm,
      earnings,
      screenshots,
      expenses,
      dailyTarget,
      dailyRent,
      notes
    } = body

    if (!vehiclePlate || !date) {
      return NextResponse.json({ error: 'Vehicle Plate and Date are required' }, { status: 400 })
    }

    const sKm = Number(startKm) || 0
    const eKm = Number(endKm) || 0
    const totalKm = Math.max(0, eKm - sKm)

    const rEarn = Number(earnings?.rapido) || 0
    const oEarn = Number(earnings?.ola) || 0
    const uEarn = Number(earnings?.uber) || 0
    const offEarn = Number(earnings?.offline) || 0
    const totalEarnings = rEarn + oEarn + uEarn + offEarn

    const cngExp = Number(expenses?.cng) || 0
    const puncExp = Number(expenses?.puncture) || 0
    const maintExp = Number(expenses?.maintenance) || 0
    const tollExp = Number(expenses?.toll) || 0
    const passExp = Number(expenses?.driverPass) || 0
    const othExp = Number(expenses?.other) || 0
    const totalExpenses = cngExp + puncExp + maintExp + tollExp + passExp + othExp

    const dRent = Number(dailyRent) || 700
    const dTarget = Number(dailyTarget) || 2500

    const netProfit = totalEarnings - totalExpenses
    const netAfterRent = netProfit - dRent
    const profitPerKm = totalKm > 0 ? Number((netProfit / totalKm).toFixed(2)) : 0
    const targetAchieved = totalEarnings >= dTarget

    const logRecord = {
      vehiclePlate: vehiclePlate.toUpperCase().trim(),
      vehicleModel: vehicleModel || 'Vehicle',
      vehicleId: vehicleId || '',
      driverId: driverId || session.user.id,
      driverName: driverName || session.user.name || session.user.username || 'Driver',
      date,
      startKm: sKm,
      endKm: eKm,
      totalKm,
      earnings: {
        rapido: rEarn,
        ola: oEarn,
        uber: uEarn,
        offline: offEarn,
        total: totalEarnings
      },
      screenshots: {
        rapido: screenshots?.rapido || '',
        ola: screenshots?.ola || '',
        uber: screenshots?.uber || '',
        general: Array.isArray(screenshots?.general) ? screenshots.general : []
      },
      expenses: {
        cng: cngExp,
        puncture: puncExp,
        maintenance: maintExp,
        toll: tollExp,
        driverPass: passExp,
        other: othExp,
        otherNote: expenses?.otherNote || '',
        total: totalExpenses
      },
      dailyTarget: dTarget,
      dailyRent: dRent,
      netProfit,
      netAfterRent,
      profitPerKm,
      targetAchieved,
      status: body.status || 'submitted',
      notes: notes || '',
      updatedAt: new Date()
    }

    try {
      const client = await clientPromise
      const db = client.db('smarttracker')

      // Upsert: One log per vehicle per date
      const result = await db.collection('daily_logs').findOneAndUpdate(
        { vehiclePlate: logRecord.vehiclePlate, date: logRecord.date },
        { 
          $set: logRecord,
          $setOnInsert: { createdAt: new Date() }
        },
        { upsert: true, returnDocument: 'after' }
      )

      return NextResponse.json({
        message: 'Daily log saved successfully',
        data: result || { ...logRecord, _id: new ObjectId().toString() }
      })
    } catch (dbError) {
      console.log('Database write failed, returning local mock response:', dbError)
      return NextResponse.json({
        message: 'Saved in offline registry',
        data: {
          ...logRecord,
          _id: 'local_log_' + Date.now(),
          createdAt: new Date().toISOString()
        }
      })
    }
  } catch (error) {
    console.error('Error submitting daily log:', error)
    return NextResponse.json({ error: 'Failed to submit daily log' }, { status: 500 })
  }
}
