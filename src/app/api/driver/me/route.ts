import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { safeObjectId } from '@/lib/db-utils'
import { finalizeUserShiftTimer, getSameDayCutoffIST } from '@/lib/shift-timer'

export async function GET() {
  try {
    // Run session decode & DB connect concurrently instead of sequentially
    const [session, client] = await Promise.all([
      getServerSession(authOptions),
      clientPromise
    ])

    if (!session || !['driver', 'cab_vendor'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const db = client.db('smarttracker')
    const userIdStr = String(session.user.id || '')
    const userId = safeObjectId(userIdStr) as any
    const assignedReg = session.user.assignedVehicleReg
      ? String(session.user.assignedVehicleReg).toUpperCase().trim()
      : ''
    const username = (session.user as any)?.username
      ? String((session.user as any).username).toLowerCase()
      : ''

    // Single parallel batch fetching core user & related collections
    const [
      user,
      vehicles,
      initialLoans,
      earnings,
      collections,
      initialDailyLogs,
      initialChallans,
      recentLogins,
      cardSpends,
      initialServiceRecords
    ] = await Promise.all([
      db.collection('users').findOne({ _id: userId }),
      db.collection('vehicles').find({ $or: [{ driverId: userId }, { driverId: userIdStr }] }).toArray(),
      db.collection('loans').find({ $or: [{ driverId: userId }, { driverId: userIdStr }] }).toArray(),
      db.collection('earnings').find({ $or: [{ driverId: userId }, { driverId: userIdStr }] }).toArray(),
      db.collection('collections').find({ $or: [{ riderId: userIdStr }, { riderId: userId }] }).toArray(),
      db.collection('daily_logs').find({
        $or: [
          { driverId: userIdStr },
          { driverId: userId },
          ...(assignedReg ? [{ vehiclePlate: assignedReg }] : [])
        ]
      }).sort({ date: -1 }).limit(400).toArray(),
      assignedReg
        ? db.collection('challans').find({ vehiclePlate: assignedReg }).sort({ date: -1 }).limit(100).toArray()
        : Promise.resolve([]),
      db.collection('login_logs').find({
        $or: [
          { userId: userIdStr },
          ...(username ? [{ username }] : [])
        ]
      }).sort({ loginAt: -1 }).limit(20).toArray(),
      db.collection('credit_card_spends').find(
        username ? {
          $or: [
            { driverId: userIdStr },
            { driverName: { $regex: username === 'jitendra' ? 'jitendra' : 'vinay', $options: 'i' } }
          ]
        } : { driverId: userIdStr }
      ).sort({ date: -1, createdAt: -1 }).limit(200).toArray(),
      db.collection('service_records').find({
        $or: [
          { driverId: userIdStr },
          ...(assignedReg ? [{ vehiclePlate: assignedReg }] : [])
        ]
      }).sort({ date: -1, createdAt: -1 }).limit(100).toArray()
    ]) as any[]

    if (!user) {
      return NextResponse.json({ error: 'Driver not found' }, { status: 404 })
    }

    // Check active shift expiry in memory; only touch DB if a cutoff is actually due
    let updatedTimer = user.activeShiftTimer || null
    let timerAutoClosed = false
    if (updatedTimer?.isRunning && updatedTimer?.date && /^\d{4}-\d{2}-\d{2}/.test(updatedTimer.date)) {
      const cutoffDate = getSameDayCutoffIST(updatedTimer.date)
      if (Date.now() >= cutoffDate.getTime()) {
        const finalized = await finalizeUserShiftTimer(db, user, {
          stopAt: cutoffDate,
          autoStopped: true
        })
        if (finalized) {
          updatedTimer = finalized.activeShiftTimer
          timerAutoClosed = true
        }
      }
    }

    const primaryVehicle = vehicles[0] || null
    const actualPlate = primaryVehicle?.registrationNumber
      ? String(primaryVehicle.registrationNumber).toUpperCase().trim()
      : ''

    // Only run supplemental queries if primaryVehicle plate wasn't known upfront,
    // a linked loan ID exists outside driverId, or an auto-cutoff just stamped daily_logs
    const needPlateFallback = Boolean(actualPlate && actualPlate !== assignedReg)
    const linkedLoanId = user?.profile?.loanDetails?.loanId
    const needLinkedLoan = Boolean(
      linkedLoanId && !initialLoans.some((l: any) => l._id?.toString() === String(linkedLoanId))
    )

    let loans = initialLoans
    let dailyLogs = initialDailyLogs
    let challans = initialChallans
    let serviceRecords = initialServiceRecords

    if (needPlateFallback || needLinkedLoan || timerAutoClosed) {
      const [extraLoans, extraLogs, extraChallans, extraServices] = await Promise.all([
        needLinkedLoan
          ? db.collection('loans').find({ _id: safeObjectId(linkedLoanId) as any }).toArray()
          : Promise.resolve(null),
        (needPlateFallback || timerAutoClosed)
          ? db.collection('daily_logs').find({
              $or: [
                { driverId: userIdStr },
                { driverId: userId },
                ...(actualPlate ? [{ vehiclePlate: actualPlate }] : [])
              ]
            }).sort({ date: -1 }).limit(400).toArray()
          : Promise.resolve(null),
        needPlateFallback
          ? db.collection('challans').find({ vehiclePlate: actualPlate }).sort({ date: -1 }).limit(100).toArray()
          : Promise.resolve(null),
        needPlateFallback
          ? db.collection('service_records').find({
              $or: [{ driverId: userIdStr }, { vehiclePlate: actualPlate }]
            }).sort({ date: -1, createdAt: -1 }).limit(100).toArray()
          : Promise.resolve(null)
      ])

      if (extraLoans) loans = [...initialLoans, ...extraLoans]
      if (extraLogs) dailyLogs = extraLogs
      if (extraChallans) challans = extraChallans
      if (extraServices) serviceRecords = extraServices
    }

    const activeLoan = loans[0] || null
    const { password, ...safeUser } = (user || {}) as any
    if (timerAutoClosed) {
      safeUser.activeShiftTimer = updatedTimer
    }

    return NextResponse.json({
      profile: safeUser,
      vehicle: primaryVehicle,
      vehicles: vehicles || [],
      loan: activeLoan,
      loans: loans || [],
      earnings: earnings || [],
      collections: collections || [],
      dailyLogs: dailyLogs || [],
      challans: challans || [],
      recentLogins: recentLogins || [],
      cardSpends: (cardSpends || []).map((s: any) => ({ ...s, _id: s._id?.toString(), id: s.id || s._id?.toString() })),
      serviceRecords: (serviceRecords || []).map((r: any) => ({ ...r, _id: r._id?.toString(), id: r.id || r._id?.toString() }))
    })
  } catch (error) {
    console.error('Driver self-fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch driver data' }, { status: 500 })
  }
}
