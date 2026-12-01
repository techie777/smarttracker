import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')

    // Perform parallel counts/sums for accuracy
    const [vehicleCount, loanAgg, driverCount, docCount] = await Promise.all([
      db.collection('vehicles').countDocuments({}),
      db.collection('loans').aggregate([
        { $group: { _id: null, total: { $sum: "$remainingBalance" } } }
      ]).toArray(),
      db.collection('users').countDocuments({ role: { $in: ['driver', 'cab_vendor'] } }),
      db.collection('documents').countDocuments({})
    ])

    return NextResponse.json({
      totalOutstanding: loanAgg[0]?.total || 0,
      activeVehicles: vehicleCount || 0,
      totalDrivers: driverCount || 0,
      totalDocuments: docCount || 0,
      timestamp: new Date()
    })


  } catch (error) {
    console.error('Stats aggregation failed:', error)
    return NextResponse.json({ error: 'Data aggregation failure' }, { status: 500 })
  }
}
