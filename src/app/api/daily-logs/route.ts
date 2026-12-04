import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { createAdminNotification } from '@/lib/notifications'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import { SyncPulse } from '@/lib/sync-pulse'
import { autoFinalizeExpiredShiftTimers, finalizeUserShiftTimer, getISTDateString } from '@/lib/shift-timer'
import { safeObjectId } from '@/lib/db-utils'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const vehiclePlate = searchParams.get('vehiclePlate')
    const driverId = searchParams.get('driverId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const client = await clientPromise
    const db = client.db('smarttracker')

    // Auto-close any forgotten shift at 11:59 PM IST before returning Admin logs
    await autoFinalizeExpiredShiftTimers(db)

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
    console.error('Database error on daily_logs GET:', error)
    return NextResponse.json([], { status: 500 })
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

    const isOffDuty = Boolean(body.isOffDuty || body.status === 'off_duty' || body.status === 'holiday')
    const offDutyReason = body.offDutyReason || body.notes || 'छुट्टी / काम बंद (Holiday / Off Duty)'

    const sKm = isOffDuty ? 0 : (Number(startKm) || 0)
    const eKm = isOffDuty ? 0 : (Number(endKm) || 0)
    const totalKm = isOffDuty ? 0 : Math.max(0, eKm - sKm)

    const rEarn = isOffDuty ? 0 : (Number(earnings?.rapido) || 0)
    const oEarn = isOffDuty ? 0 : (Number(earnings?.ola) || 0)
    const uEarn = isOffDuty ? 0 : (Number(earnings?.uber) || 0)
    const offEarn = isOffDuty ? 0 : (Number(earnings?.offline) || 0)
    const totalEarnings = rEarn + oEarn + uEarn + offEarn

    const cngExp = isOffDuty ? 0 : (Number(expenses?.cng) || 0)
    const puncExp = isOffDuty ? 0 : (Number(expenses?.puncture) || 0)
    const maintExp = isOffDuty ? 0 : (Number(expenses?.maintenance) || 0)
    const tollExp = isOffDuty ? 0 : (Number(expenses?.toll) || 0)
    const passExp = isOffDuty ? 0 : (Number(expenses?.driverPass) || 0)
    const othExp = isOffDuty ? 0 : (Number(expenses?.other) || 0)
    const totalExpenses = cngExp + puncExp + maintExp + tollExp + passExp + othExp

    const dRent = Number(dailyRent) || 465
    const dTarget = Number(dailyTarget) || 2000

    const netProfit = totalEarnings - totalExpenses
    const netAfterRent = netProfit - dRent
    const profitPerKm = totalKm > 0 ? Number((netProfit / totalKm).toFixed(2)) : 0
    const targetAchieved = !isOffDuty && totalEarnings >= dTarget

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
      isOffDuty,
      offDutyReason: isOffDuty ? offDutyReason : '',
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
      status: isOffDuty ? 'off_duty' : (body.status || 'submitted'),
      notes: notes || '',
      updatedAt: new Date()
    }

    try {
      const client = await clientPromise
      const db = client.db('smarttracker')

      // If driver has an active running shift timer for this same date (including a restarted timer
      // after earlier stop(s)), stop it now and roll the accumulated duty duration into this daily log.
      const driverLookupId = safeObjectId(logRecord.driverId || session.user.id) as any
      const driverUser = driverLookupId
        ? await db.collection('users').findOne({ _id: driverLookupId })
        : null

      let finalizedTimerResult: any = null
      if (driverUser?.activeShiftTimer?.isRunning && driverUser.activeShiftTimer.startedAt) {
        const runningShiftDate = (driverUser.activeShiftTimer.date || getISTDateString()).slice(0, 10)
        if (runningShiftDate === String(logRecord.date).slice(0, 10)) {
          finalizedTimerResult = await finalizeUserShiftTimer(db, driverUser, {
            stopAt: new Date(),
            autoStopped: false,
            skipNotification: true
          })
        }
      }

      // Preserve accumulated/tracked shift-timer duty hours from finalized timer or existing log
      const existingShiftLog = await db.collection('daily_logs').findOne({
        vehiclePlate: logRecord.vehiclePlate,
        date: logRecord.date
      })

      const dutySource = finalizedTimerResult?.dutyRecord || existingShiftLog
      const resolvedWorkingSeconds = Number(
        body.workingSeconds ?? dutySource?.workingSeconds ?? existingShiftLog?.workingSeconds ?? 0
      )
      const resolvedWorkingMinutes = body.workingMinutes !== undefined
        ? Number(body.workingMinutes)
        : (dutySource?.workingMinutes ?? existingShiftLog?.workingMinutes ?? (resolvedWorkingSeconds > 0 ? Math.max(1, Math.round(resolvedWorkingSeconds / 60)) : 0))
      const resolvedWorkingHours = body.workingHours !== undefined
        ? Number(body.workingHours)
        : (dutySource?.workingHours ?? existingShiftLog?.workingHours ?? (resolvedWorkingSeconds > 0 ? Number((resolvedWorkingSeconds / 3600).toFixed(2)) : 0))

      const enrichedLogRecord: any = {
        ...logRecord,
        ...(resolvedWorkingSeconds > 0 || resolvedWorkingMinutes > 0 ? {
          workingSeconds: resolvedWorkingSeconds,
          workingMinutes: resolvedWorkingMinutes,
          workingHours: resolvedWorkingHours,
          workingDurationLabel: body.workingDurationLabel || dutySource?.workingDurationLabel || existingShiftLog?.workingDurationLabel || '',
          dutyStartTime: body.dutyStartTime || dutySource?.dutyStartTime || existingShiftLog?.dutyStartTime || '',
          dutyEndTime: body.dutyEndTime || dutySource?.dutyEndTime || existingShiftLog?.dutyEndTime || '',
          dutySessions: Array.isArray(body.dutySessions)
            ? body.dutySessions
            : (dutySource?.dutySessions || existingShiftLog?.dutySessions || [])
        } : {})
      }

      // Upsert: One log per vehicle per date
      const result = await db.collection('daily_logs').findOneAndUpdate(
        { vehiclePlate: logRecord.vehiclePlate, date: logRecord.date },
        { 
          $set: enrichedLogRecord,
          $setOnInsert: { createdAt: new Date() }
        },
        { upsert: true, returnDocument: 'after' }
      )

      // Notify Admin in real-time (include tracked/auto-stopped duty hours if present)
      const formattedDate = formatDateDDMMYYYY(logRecord.date)
      const dutyNote = (resolvedWorkingSeconds > 0 || resolvedWorkingMinutes > 0) && enrichedLogRecord.workingDurationLabel
        ? ` • कुल ड्यूटी: ${enrichedLogRecord.workingDurationLabel} (${resolvedWorkingHours} घंटे${finalizedTimerResult ? ', काउंटर स्वतः स्टॉप' : ''})`
        : ''

      if (isOffDuty) {
        await createAdminNotification({
          type: 'daily_log',
          priority: 'low',
          title: `🏖️ छुट्टी / काम बंद दर्ज: ${logRecord.driverName}`,
          message: `${logRecord.driverName} (${logRecord.vehiclePlate}) ने तारीख ${formattedDate} को छुट्टी / काम बंद (Holiday / Off Duty) दर्ज किया। ${offDutyReason ? `कारण: ${offDutyReason}` : ''}${dutyNote}`,
          targetId: logRecord.vehiclePlate,
          targetType: 'daily_log',
          vendorName: logRecord.driverName,
          vendorRole: 'cab_vendor'
        })
      } else {
        await createAdminNotification({
          type: 'daily_log',
          priority: 'medium',
          title: `🚖 दैनिक शिफ्ट डेटा दर्ज: ${logRecord.driverName}`,
          message: `${logRecord.driverName} (${logRecord.vehiclePlate}) ने तारीख ${formattedDate} का शिफ्ट डाटा दर्ज किया: ${logRecord.totalKm} KM रन, कमाई ₹${totalEarnings.toLocaleString('en-IN')}, खर्च ₹${totalExpenses.toLocaleString('en-IN')}, शुद्ध लाभ ₹${netProfit.toLocaleString('en-IN')}${dutyNote}।`,
          targetId: logRecord.vehiclePlate,
          targetType: 'daily_log',
          vendorName: logRecord.driverName,
          vendorRole: 'cab_vendor'
        })
      }

      await SyncPulse.bump()

      return NextResponse.json({
        message: 'Daily log saved successfully',
        timerAutoStopped: Boolean(finalizedTimerResult),
        data: result || { ...enrichedLogRecord, _id: new ObjectId().toString() }
      })
    } catch (dbError) {
      console.error('Database write failed for daily_logs:', dbError)
      return NextResponse.json({ error: 'Failed to save daily log to database' }, { status: 500 })
    }
  } catch (error) {
    console.error('Error submitting daily log:', error)
    return NextResponse.json({ error: 'Failed to submit daily log' }, { status: 500 })
  }
}
