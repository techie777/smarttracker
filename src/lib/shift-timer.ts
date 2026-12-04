import { Db } from 'mongodb'
import { createAdminNotification } from './notifications'
import { formatDateDDMMYYYY, formatTime12hIST, formatWorkingHours } from './date-format'
import { SyncPulse } from './sync-pulse'
import { safeObjectId } from './db-utils'

/**
 * Returns YYYY-MM-DD in Asia/Kolkata timezone.
 */
export function getISTDateString(d: Date = new Date()): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

/**
 * Returns 11:59:00 PM IST Date object for a given YYYY-MM-DD date string.
 */
export function getSameDayCutoffIST(dateStr: string): Date {
  return new Date(`${dateStr.slice(0, 10)}T23:59:00.000+05:30`)
}

/**
 * Finalizes an active shift timer for a user and stamps working hours onto daily_logs.
 * Used both for manual Stop and automatic 11:59 PM same-day validation cutoff.
 */
export async function finalizeUserShiftTimer(
  db: Db,
  user: any,
  options: { stopAt?: Date; autoStopped?: boolean; skipNotification?: boolean } = {}
) {
  const activeTimer = user?.activeShiftTimer
  if (!activeTimer?.isRunning || !activeTimer?.startedAt) return null

  const userId = user._id
  const userIdStr = user._id?.toString()
  const shiftDateStr = (activeTimer.date || getISTDateString()).slice(0, 10)
  const cutoffDate = getSameDayCutoffIST(shiftDateStr)
  const now = new Date()

  let stopDate = options.stopAt || now
  const isAuto = Boolean(options.autoStopped)

  // Ensure cutoff stops never spill past 11:59 PM of the shift's own calendar date
  if (isAuto || now.getTime() > cutoffDate.getTime()) {
    stopDate = cutoffDate
  }

  const startedMs = new Date(activeTimer.startedAt).getTime()
  // Guard against edge case where startedAt was between 23:59:00 and 23:59:59
  const effectiveStopMs = Math.max(startedMs + 1000, stopDate.getTime())
  const effectiveStopDate = new Date(effectiveStopMs)

  const elapsedSeconds = Math.max(1, Math.floor((effectiveStopMs - startedMs) / 1000))

  const vehicle = await db.collection('vehicles').findOne({
    $or: [{ driverId: userId }, { driverId: userIdStr }]
  })

  const driverName = user?.profile?.name || user?.name || user?.username || 'Driver'
  const vehiclePlate = (vehicle?.registrationNumber || user?.assignedVehicleReg || 'MP09DS6685').toUpperCase().trim()
  const vehicleModel = vehicle ? `${vehicle.make || ''} ${vehicle.model || ''}`.trim() : 'Maruti Suzuki Swift Dzire'

  const existingLog = await db.collection('daily_logs').findOne({ vehiclePlate, date: shiftDateStr })
  const prevSeconds = Number(existingLog?.workingSeconds) || 0
  const totalSeconds = prevSeconds + elapsedSeconds
  const totalMinutes = Math.max(1, Math.round(totalSeconds / 60))
  const totalHours = Number((totalSeconds / 3600).toFixed(2))
  const durationLabel = formatWorkingHours(totalSeconds)
  const dutyStartTime = existingLog?.dutyStartTime || activeTimer.firstStartTime || activeTimer.startedAt
  const dutyEndTime = effectiveStopDate.toISOString()

  const prevSessions = Array.isArray(existingLog?.dutySessions) ? existingLog.dutySessions : []
  const newSession = {
    start: activeTimer.startedAt,
    stop: dutyEndTime,
    durationSeconds: elapsedSeconds,
    ...(isAuto ? { autoStopped: true } : {})
  }
  const dutySessions = [...prevSessions, newSession]

  await db.collection('daily_logs').updateOne(
    { vehiclePlate, date: shiftDateStr },
    {
      $set: {
        driverId: userIdStr,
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
        autoStoppedAtMidnight: isAuto || Boolean(existingLog?.autoStoppedAtMidnight),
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
    lastStoppedAt: dutyEndTime,
    autoStopped: isAuto
  }

  await db.collection('users').updateOne(
    { _id: userId },
    { $set: { activeShiftTimer: stoppedTimer, updatedAt: now } }
  )

  if (!options.skipNotification) {
    await createAdminNotification({
      type: 'daily_log',
      priority: isAuto ? 'high' : 'medium',
      title: isAuto
        ? `⏰ ऑटो ड्यूटी समाप्त (11:59 PM • ${durationLabel}): ${driverName}`
        : `⏱️ ड्यूटी पूरी (${durationLabel}): ${driverName}`,
      message: isAuto
        ? `${driverName} (${vehiclePlate}) ने तारीख ${formatDateDDMMYYYY(shiftDateStr)} को ड्यूटी स्टॉप करना भूल गए थे, इसलिए रात 11:59 PM पर शिफ्ट ऑटो-एंड होकर कुल ${durationLabel} (${totalHours} घंटे) अपडेट हो गए।`
        : `${driverName} (${vehiclePlate}) ने तारीख ${formatDateDDMMYYYY(shiftDateStr)} को ${formatTime12hIST(dutyStartTime)} से ${formatTime12hIST(dutyEndTime)} तक कुल ${durationLabel} (${totalHours} घंटे) काम किया।`,
      targetId: userIdStr,
      targetType: 'daily_log',
      vendorName: driverName,
      vendorRole: 'cab_vendor'
    })
  }

  await SyncPulse.bump()

  return {
    activeShiftTimer: stoppedTimer,
    dutyRecord: {
      date: shiftDateStr,
      workingSeconds: totalSeconds,
      workingMinutes: totalMinutes,
      workingHours: totalHours,
      workingDurationLabel: durationLabel,
      dutyStartTime,
      dutyEndTime,
      dutySessions,
      autoStoppedAtMidnight: isAuto
    }
  }
}

/**
 * Checks if any running shift timer(s) have reached or passed 11:59 PM IST of their own start date,
 * and automatically closes them at 11:59 PM of that same day.
 */
export async function autoFinalizeExpiredShiftTimers(db: Db, specificUserId?: string): Promise<number> {
  try {
    const query: any = { 'activeShiftTimer.isRunning': true }
    if (specificUserId) {
      query._id = safeObjectId(specificUserId) as any
    }

    const activeUsers = await db.collection('users').find(query).toArray()
    if (!activeUsers.length) return 0

    const nowMs = Date.now()
    let finalizedCount = 0

    for (const user of activeUsers) {
      const shiftDateStr = user?.activeShiftTimer?.date
      if (!shiftDateStr || !/^\d{4}-\d{2}-\d{2}/.test(shiftDateStr)) continue

      const cutoffDate = getSameDayCutoffIST(shiftDateStr)
      if (nowMs >= cutoffDate.getTime()) {
        const res = await finalizeUserShiftTimer(db, user, {
          stopAt: cutoffDate,
          autoStopped: true
        })
        if (res) finalizedCount++
      }
    }

    return finalizedCount
  } catch (err) {
    console.error('Auto-finalize shift timers error:', err)
    return 0
  }
}
