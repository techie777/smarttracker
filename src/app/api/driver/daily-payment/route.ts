import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { safeObjectId } from '@/lib/db-utils'
import { createAdminNotification } from '@/lib/notifications'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import { SyncPulse } from '@/lib/sync-pulse'

export async function POST(request: NextRequest) {
  let session = null;
  let body: any = {};
  try {
    session = await getServerSession(authOptions)
    try { body = await request.json(); } catch (e) {}

    if (!session) {
      return NextResponse.json({ error: 'Session Required' }, { status: 401 })
    }

    const { date, method, amount, status } = body;
    
    const client = await clientPromise
    const db = client.db('smarttracker')
    const userId = safeObjectId(session.user.id) as any

    // Preserve exact YYYY-MM-DD without IST->UTC day shifting!
    const dateStr = (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(date))
      ? date.slice(0, 10)
      : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
    const paymentDate = new Date(`${dateStr}T00:00:00.000Z`)

    const numAmount = Number(amount) || 0
    const rider = await db.collection('users').findOne({ _id: userId })
    const vehicle = await db.collection('vehicles').findOne({
      $or: [{ driverId: userId }, { driverId: session.user.id }]
    })

    const driverName = rider?.profile?.name || session.user.name || session.user.username || 'Driver'
    const vehiclePlate = (vehicle?.registrationNumber || session.user.assignedVehicleReg || 'MP09DS6685').toUpperCase().trim()
    const vehicleModel = vehicle ? `${vehicle.make || ''} ${vehicle.model || ''}`.trim() : 'Swift Dzire'

    const paymentRecord = {
      _id: new ObjectId().toString(),
      driverId: userId,
      date: paymentDate,
      dateStr,
      amount: numAmount,
      method: method || 'Daily_Earning_Update',
      status: status || 'paid',
      type: method === 'Daily_Earning_Update' ? 'daily_earning' : 'rent_payment',
      createdAt: new Date()
    }

    // Upsert earnings using exact YYYY-MM-DD / UTC midnight
    await db.collection('earnings').updateOne(
      { driverId: userId, date: paymentDate },
      { $set: paymentRecord },
      { upsert: true }
    )

    // Sync with Collections (Admin View)
    await db.collection('collections').updateOne(
      { riderId: session.user.id, date: dateStr },
      { 
        $set: { 
          riderId: session.user.id,
          riderName: driverName,
          vehicle: vehiclePlate,
          amount: numAmount,
          date: dateStr,
          status: status || 'paid',
          updatedAt: new Date()
        } 
      },
      { upsert: true }
    )

    // Sync with Daily Logs (Master Admin Driver Shift Logs & Daily Earnings)
    const dTarget = 2000
    const existingLog = await db.collection('daily_logs').findOne({ vehiclePlate, date: dateStr })
    const existingExpensesTotal = Number(existingLog?.expenses?.total) || 0
    const computedNetProfit = numAmount - existingExpensesTotal

    await db.collection('daily_logs').updateOne(
      { vehiclePlate, date: dateStr },
      {
        $set: {
          driverId: session.user.id,
          driverName,
          vehiclePlate,
          vehicleModel,
          date: dateStr,
          'earnings.total': numAmount,
          'earnings.offline': existingLog?.earnings?.total
            ? (Number(existingLog.earnings.offline) || 0)
            : numAmount,
          netProfit: computedNetProfit,
          netAfterRent: computedNetProfit - (Number(existingLog?.dailyRent) || 465),
          dailyTarget: dTarget,
          dailyRent: Number(existingLog?.dailyRent) || 465,
          targetAchieved: numAmount >= dTarget,
          status: 'submitted',
          updatedAt: new Date()
        },
        $setOnInsert: {
          startKm: 0,
          endKm: 0,
          totalKm: 0,
          isOffDuty: false,
          expenses: { cng: 0, puncture: 0, maintenance: 0, toll: 0, driverPass: 0, other: 0, total: 0 },
          createdAt: new Date()
        }
      },
      { upsert: true }
    )

    // Notify Master Admin
    await createAdminNotification({
      type: 'daily_log',
      priority: 'medium',
      title: `💰 दैनिक कमाई अपडेट: ${driverName}`,
      message: `${driverName} (${vehiclePlate}) ने तारीख ${formatDateDDMMYYYY(dateStr)} की दैनिक कमाई ₹${numAmount.toLocaleString('en-IN')} दर्ज की।`,
      targetId: session.user.id,
      targetType: 'daily_log',
      vendorName: driverName,
      vendorRole: 'cab_vendor'
    })

    await SyncPulse.bump()

    return NextResponse.json({ 
      message: 'Daily earning registered successfully', 
      data: paymentRecord 
    }, { status: 201 })
    
  } catch (error) {
    console.error('Daily payment error:', error)
    return NextResponse.json({ error: 'Failed to save daily earning' }, { status: 500 })
  }
}
