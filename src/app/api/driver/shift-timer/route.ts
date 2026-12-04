import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { safeObjectId } from '@/lib/db-utils'
import { createAdminNotification } from '@/lib/notifications'
import { formatDateDDMMYYYY, formatTime12hIST } from '@/lib/date-format'
import { SyncPulse } from '@/lib/sync-pulse'
import {
  autoFinalizeExpiredShiftTimers,
  finalizeUserShiftTimer,
  getISTDateString,
  getSameDayCutoffIST
} from '@/lib/shift-timer'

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

    // Auto-close any prior active shift that already passed 11:59 PM IST of its date
    await autoFinalizeExpiredShiftTimers(db, session.user.id)

    const user = await db.collection('users').findOne({ _id: userId })
    if (!user) {
      return NextResponse.json({ error: 'Driver account not found' }, { status: 404 })
    }

    const now = new Date()
    const istTodayStr = getISTDateString(now)
    const reqDate = (typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(body.date))
      ? body.date.slice(0, 10)
      : istTodayStr

    if (action === 'start') {
      // Validation: Prevent starting a shift at/after 11:59 PM on the same day
      const todayCutoff = getSameDayCutoffIST(istTodayStr)
      if (now.getTime() >= todayCutoff.getTime()) {
        return NextResponse.json(
          { error: 'रात 11:59 PM के बाद आज की शिफ्ट शुरू नहीं की जा सकती (11:59 PM ऑटो-कटऑफ़ नियम)।' },
          { status: 400 }
        )
      }

      const existingTimer = user.activeShiftTimer
      if (existingTimer?.isRunning && existingTimer?.startedAt) {
        return NextResponse.json({
          message: 'Shift timer is already running',
          activeShiftTimer: existingTimer
        })
      }

      const vehicle = await db.collection('vehicles').findOne({
        $or: [{ driverId: userId }, { driverId: session.user.id }]
      })
      const driverName = user?.profile?.name || session.user.name || session.user.username || 'Driver'
      const vehiclePlate = (vehicle?.registrationNumber || session.user.assignedVehicleReg || 'MP09DS6685').toUpperCase().trim()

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
      // Check if it was just auto-finalized by 11:59 PM validation above
      if (activeTimer?.autoStopped && activeTimer?.date) {
        const autoLog = await db.collection('daily_logs').findOne({
          date: activeTimer.date,
          $or: [{ driverId: session.user.id }, { driverId: userId }]
        })
        return NextResponse.json({
          message: 'Shift automatically finalized at 11:59 PM',
          activeShiftTimer: activeTimer,
          dutyRecord: autoLog || null
        })
      }
      return NextResponse.json({ error: 'No active shift timer is currently running' }, { status: 400 })
    }

    const finalized = await finalizeUserShiftTimer(db, user, {
      stopAt: now,
      autoStopped: Boolean(body?.autoCloseAtCutoff)
    })

    return NextResponse.json({
      message: finalized?.dutyRecord?.autoStoppedAtMidnight
        ? 'Shift duty auto-ended at 11:59 PM and working hours updated'
        : 'Shift duty timer stopped and working hours stamped',
      activeShiftTimer: finalized?.activeShiftTimer,
      dutyRecord: finalized?.dutyRecord
    })
  } catch (error) {
    console.error('Shift timer error:', error)
    return NextResponse.json({ error: 'Failed to update shift duty timer' }, { status: 500 })
  }
}
