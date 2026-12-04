import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { safeObjectId } from '@/lib/db-utils'
import { autoFinalizeExpiredShiftTimers } from '@/lib/shift-timer'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !['driver', 'cab_vendor'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const userId = safeObjectId(session.user.id) as any

    // Auto-close any unstopped shift at 11:59 PM of its day before serving driver data
    await autoFinalizeExpiredShiftTimers(db, session.user.id)

    const user = await db.collection('users').findOne({ _id: userId })
    
    if (!user) {
      return NextResponse.json({ error: 'Driver not found' }, { status: 404 })
    }

    // Parallel fetch of all related data
    const [vehicles, loans, earnings, collections] = await Promise.all([
      db.collection('vehicles').find({ $or: [{ driverId: userId }, { driverId: userId.toString() }] }).toArray(),
      db.collection('loans').find({ 
        $or: [
          { driverId: userId }, 
          { driverId: userId.toString() },
          ...(user?.profile?.loanDetails?.loanId ? [{ _id: safeObjectId(user.profile.loanDetails.loanId) }] : [])
        ]
      }).toArray(),
      db.collection('earnings').find({ $or: [{ driverId: userId }, { driverId: userId.toString() }] }).toArray(),
      db.collection('collections').find({ $or: [{ riderId: session.user.id }, { riderId: userId }] }).toArray()
    ]) as any[]

    const primaryVehicle = vehicles[0] || null
    const vPlate = primaryVehicle?.registrationNumber

    // Fetch daily logs, challans, and recent login activity
    const [dailyLogs, challans, recentLogins] = await Promise.all([
      db.collection('daily_logs').find({
        $or: [
          { driverId: session.user.id },
          { driverId: userId },
          ...(vPlate ? [{ vehiclePlate: vPlate }] : [])
        ]
      }).sort({ date: -1 }).toArray(),
      vPlate ? db.collection('challans').find({ vehiclePlate: vPlate }).sort({ date: -1 }).toArray() : [],
      db.collection('login_logs').find({
        $or: [
          { userId: session.user.id },
          ...(user.username ? [{ username: String(user.username).toLowerCase() }] : [])
        ]
      }).sort({ loginAt: -1 }).limit(20).toArray()
    ])

    const activeLoan = loans[0] || null
    const { password, ...safeUser } = user || {} as any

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
      recentLogins: recentLogins || []
    })
  } catch (error) {
    console.error('Driver self-fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch driver data' }, { status: 500 })
  }
}

