import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { demoUsers, demoVehicles, demoLoans, demoDailyLogs, demoChallans } from '@/lib/demo-mode'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { safeObjectId } from '@/lib/db-utils'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'driver') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const userId = safeObjectId(session.user.id) as any

    let user = await db.collection('users').findOne({ _id: userId })
    
    if (!user) {
      // Check if it is a demo user
      const demoUser = demoUsers.find(u => u._id === session.user.id || u.username === session.user.username)
      if (demoUser) {
        const dVehicles = demoVehicles.filter(v => v.driverId === demoUser._id)
        const dLoans = demoLoans.filter(l => (l as any).driverId === demoUser._id)
        const vPlate = dVehicles[0]?.registrationNumber
        const dLogs = demoDailyLogs.filter(l => l.driverId === demoUser._id || (vPlate && l.vehiclePlate === vPlate))
        const dChallans = demoChallans.filter(c => vPlate && c.vehiclePlate === vPlate)
        
        return NextResponse.json({
          profile: demoUser.profile,
          vehicle: dVehicles[0] || null,
          vehicles: dVehicles,
          loan: dLoans[0] || null,
          loans: dLoans,
          earnings: [],
          dailyLogs: dLogs,
          challans: dChallans
        }, { headers: { 'X-Is-Demo-Data': 'true' } })
      }
      return NextResponse.json({ error: 'Driver not found' }, { status: 404 })
    }

    // Parallel fetch of all related data
    const [vehicles, loans, earnings] = await Promise.all([
      db.collection('vehicles').find({ $or: [{ driverId: userId }, { driverId: userId.toString() }] }).toArray(),
      db.collection('loans').find({ 
        $or: [
          { driverId: userId }, 
          { driverId: userId.toString() },
          ...(user?.profile?.loanDetails?.loanId ? [{ _id: safeObjectId(user.profile.loanDetails.loanId) }] : [])
        ]
      }).toArray(),
      db.collection('earnings').find({ $or: [{ driverId: userId }, { driverId: userId.toString() }] }).toArray()
    ]) as any[]

    const primaryVehicle = vehicles[0] || null
    const vPlate = primaryVehicle?.registrationNumber

    // Fetch daily logs and challans
    const [dailyLogs, challans] = await Promise.all([
      db.collection('daily_logs').find({
        $or: [
          { driverId: session.user.id },
          { driverId: userId },
          ...(vPlate ? [{ vehiclePlate: vPlate }] : [])
        ]
      }).sort({ date: -1 }).toArray(),
      vPlate ? db.collection('challans').find({ vehiclePlate: vPlate }).sort({ date: -1 }).toArray() : []
    ])

    // Determine single representative loan/vehicle for legacy components
    const activeLoan = loans[0] || null

    // Clean user object
    const { password, ...safeUser } = user || {} as any

    return NextResponse.json({
      profile: safeUser,
      vehicle: primaryVehicle,
      vehicles: vehicles || [],
      loan: activeLoan,
      loans: loans || [],
      earnings: earnings || [],
      dailyLogs: dailyLogs || [],
      challans: challans || []
    })
  } catch (error) {
    console.error('Driver self-fetch error:', error)
    // Fallback if db is completely unavailable
    try {
      const session = await getServerSession(authOptions)
      if (session) {
        const demoUser = demoUsers.find(u => u._id === session.user.id || u.username === session.user.username)
        if (demoUser) {
          const dVehicles = demoVehicles.filter(v => v.driverId === demoUser._id)
          const dLoans = demoLoans.filter(l => (l as any).driverId === demoUser._id)
          const vPlate = dVehicles[0]?.registrationNumber
          const dLogs = demoDailyLogs.filter(l => l.driverId === demoUser._id || (vPlate && l.vehiclePlate === vPlate))
          const dChallans = demoChallans.filter(c => vPlate && c.vehiclePlate === vPlate)
          
          return NextResponse.json({
            profile: demoUser.profile,
            vehicle: dVehicles[0] || null,
            vehicles: dVehicles,
            loan: dLoans[0] || null,
            loans: dLoans,
            earnings: [],
            dailyLogs: dLogs,
            challans: dChallans
          }, { headers: { 'X-Is-Demo-Data': 'true' } })
        }
      }
    } catch (e) {}

    return NextResponse.json({ error: 'Failed to fetch driver data' }, { status: 500 })
  }
}

