import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { safeObjectId } from '@/lib/db-utils'
import { createAdminNotification } from '@/lib/notifications'
import { formatDateDDMMYYYY, formatTime12hIST, formatWorkingHours } from '@/lib/date-format'
import { SyncPulse } from '@/lib/sync-pulse'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => ({}))
    const action = body?.action as 'start' | 'stop'
    if (action !== 'start' && action !== 'stop') {
      return NextResponse.json({ error: 'Invalid action (must be start or stop)' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const userId = safeObjectId(session.user.id) as any

    const user = await db.collection('users').findOne({ _id: userId })
    if (!user) {
      return NextResponse.json({ error: 'Driver account not found' }, { status: 404 })
    }

    const vehicle = await db.collection('vehicles').findOne({
      $or: [{ driverId: userId }, { driverId: session.user.id }]
    })

    const driverName = user?.profile?.name || session.user.name || session.user.username || 'Driver'
    const vehiclePlate = (vehicle?.registrationNumber || session.user.assignedVehicleReg || 'MP09DS6685').toUpperCase().trim()
    const vehicleModel = vehicle ? `${vehicle.make || ''} ${vehicle.model || ''}`.trim() : 'Maruti Suzuki Swift Dzire'
    const now = new Date()
    const istTodayStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
    const reqDate = (typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(body.date))
      ? body.date.slice(0, 10)
      : istTodayStr

    if (action === 'start') {
      const existingTimer = user.activeShiftTimer
      if (existingTimer?.isRunning && existingTimer?.startedAt) {
        return NextResponse.json({
          message: 'Shift timer is already running',
          activeShiftTimer: existingTimer
        })
      }

      const existingLog = await db.collection('daily_logs').findOne({ vehiclePlate, date: reqDate })
      const firstStart = existingLog?.dutyStartTime || now.toISOString()

      const activeShiftTimer = {
        isRunning: true,
        date: reqDate,
        startedAt: now.toISOString(),
        firstStartTime: firstStart
      }

      await db.collection('users').updateOne(
        { _id: userId },
        { $set: { activeShiftTimer, updatedAt: now } }
      )

      await createAdminNotification({
        type: 'daily_log',
        priority: 'low',
        title: `🟢 ड्यूटी शुरू: ${driverName}`,
        message: `${driverName} (${vehiclePlate}) ने तारीख ${formatDateDDMMYYYY(reqDate)} को ${formatTime12hIST(now)} पर अपनी ड्यूटी शुरू की।`,
        targetId: session.user.id,
        targetType: 'daily_log',
        vendorName: driverName,
        vendorRole: 'cab_vendor'
      })

      await SyncPulse.bump()

      return NextResponse.json({
        message: 'Shift duty timer started',
        activeShiftTimer
      })
    }

    // STOP ACTION
    const activeTimer = user.activeShiftTimer
    if (!activeTimer?.isRunning || !activeTimer?.startedAt) {
      return NextResponse.json({ error: 'No active shift timer is currently running' }, { status: 400 })
    }

    const shiftDateStr = activeTimer.date || reqDate
    const startedMs = new Date(activeTimer.startedAt).getTime()
    const elapsedSeconds = Math.max(1, Math.floor((now.getTime() - startedMs) / 1000))

    const existingLog = await db.collection('daily_logs').findOne({ vehiclePlate, date: shiftDateStr })
    const prevSeconds = Number(existingLog?.workingSeconds) || 0
    const totalSeconds = prevSeconds + elapsedSeconds
    const totalMinutes = Math.max(1, Math.round(totalSeconds / 60))
    const totalHours = Number((totalSeconds / 3600).toFixed(2))
    const durationLabel = formatWorkingHours(totalSeconds)
    const dutyStartTime = existingLog?.dutyStartTime || activeTimer.firstStartTime || activeTimer.startedAt
    const dutyEndTime = now.toISOString()

    const prevSessions = Array.isArray(existingLog?.dutySessions) ? existingLog.dutySessions : []
    const newSession = {
      start: activeTimer.startedAt,
      stop: dutyEndTime,
      durationSeconds: elapsedSeconds
    }
    const dutySessions = [...prevSessions, newSession]

    // Upsert into daily_logs preserving any earnings/expenses/km already logged
    await db.collection('daily_logs').updateOne(
      { vehiclePlate, date: shiftDateStr },
      {
        $set: {
          driverId: session.user.id,
          driverName,
          vehiclePlate,
          vehicleModel,
          date: shiftDateStr,
          workingSeconds: totalSeconds,
          workingMinutes: totalMinutes,
          workingHours: totalHours,
          workingDurationLabel: durationLabel,
          dutyStartTime,
          dutyEndTime,
          dutySessions,
          updatedAt: now
        },
        $setOnInsert: {
          startKm: 0,
          endKm: 0,
          totalKm: 0,
          isOffDuty: false,
          earnings: { rapido: 0, ola: 0, uber: 0, offline: 0, total: 0 },
          expenses: { cng: 0, puncture: 0, maintenance: 0, toll: 0, driverPass: 0, other: 0, otherNote: '', total: 0 },
          dailyTarget: 2000,
          dailyRent: 465,
          netProfit: 0,
          netAfterRent: -465,
          profitPerKm: 0,
          targetAchieved: false,
          status: 'in_progress',
          notes: '',
          createdAt: now
        }
      },
      { upsert: true }
    )

    const stoppedTimer = {
      isRunning: false,
      date: shiftDateStr,
      lastStoppedAt: dutyEndTime
    }

    await db.collection('users').updateOne(
      { _id: userId },
      { $set: { activeShiftTimer: stoppedTimer, updatedAt: now } }
    )

    await createAdminNotification({
      type: 'daily_log',
      priority: 'medium',
      title: `⏱️ ड्यूटी पूरी (${durationLabel}): ${driverName}`,
      message: `${driverName} (${vehiclePlate}) ने तारीख ${formatDateDDMMYYYY(shiftDateStr)} को ${formatTime12hIST(dutyStartTime)} से ${formatTime12hIST(dutyEndTime)} तक कुल ${durationLabel} (${totalHours} घंटे) काम किया।`,
      targetId: session.user.id,
      targetType: 'daily_log',
      vendorName: driverName,
      vendorRole: 'cab_vendor'
    })

    await SyncPulse.bump()

    return NextResponse.json({
      message: 'Shift duty timer stopped and working hours stamped',
      activeShiftTimer: stoppedTimer,
      dutyRecord: {
        date: shiftDateStr,
        workingSeconds: totalSeconds,
        workingMinutes: totalMinutes,
        workingHours: totalHours,
        workingDurationLabel: durationLabel,
        dutyStartTime,
        dutyEndTime,
        dutySessions
      }
    })
  } catch (error) {
    console.error('Shift timer error:', error)
    return NextResponse.json({ error: 'Failed to update shift duty timer' }, { status: 500 })
  }
}
