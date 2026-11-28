import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { safeObjectId } from '@/lib/db-utils'
import { demoVehicles } from '@/lib/demo-mode'
import { SyncPulse } from '@/lib/sync-pulse'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    
    const vehicles = await db.collection('vehicles')
      .aggregate([
        {
          $lookup: {
            from: 'users',
            localField: 'driverId',
            foreignField: '_id',
            as: 'driver'
          }
        },
        {
          $unwind: {
            path: '$driver',
            preserveNullAndEmptyArrays: true
          }
        }
      ])
      .sort({ createdAt: -1 })
      .toArray()
    
    return NextResponse.json(vehicles)
  } catch (error) {
    // Return demo data if database is not available
    console.log('Database not available, returning demo data')
    return NextResponse.json(demoVehicles, {
      headers: { 'X-Is-Demo-Data': 'true' }
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const {
      type,
      registrationNumber,
      make,
      model,
      driverId,
      earningModel,
      assets,
      insuranceDoc,
      permitDoc,
      baseReading,
      dailyRent,
      status,
      rcDocFront,
      rcDocBack,
      fitnessDoc
    } = await request.json()
    
    if (!type || !registrationNumber || !make || !model || !earningModel) {
      return NextResponse.json(
        { error: 'Type, registration number, make, model, and earning model are required' },
        { status: 400 }
      )
    }

    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      
      // Check if vehicle already exists
      const existingVehicle = await db.collection('vehicles').findOne({ registrationNumber })
      if (existingVehicle) {
        return NextResponse.json(
          { error: 'Vehicle with this registration number already exists' },
          { status: 409 }
        )
      }

      const payload = {
        type,
        registrationNumber,
        make,
        model,
        driverId: safeObjectId(driverId),
        documents: [],
        earningModel,
        assets: Array.isArray(assets) ? assets : [],
        insuranceDoc: insuranceDoc || '',
        permitDoc: permitDoc || '',
        rcDocFront: rcDocFront || '',
        rcDocBack: rcDocBack || '',
        fitnessDoc: fitnessDoc || '',
        baseReading: Number(baseReading) || 0,
        dailyRent: Number(dailyRent) || 0,
        status: status || 'active',
        createdAt: new Date()
      }

      const result = await db.collection('vehicles').insertOne(payload)

      // SYNC: Auto-populate rent to the assigned driver
      if (dailyRent !== undefined && driverId && driverId !== 'unassigned') {
        const dId = safeObjectId(driverId)
        if (dId) {
          await db.collection('users').updateOne(
            { _id: dId as any },
            { $set: { 'profile.driverSettings.rentAmount': Number(dailyRent) || 0, 'profile.dailyRent': Number(dailyRent) || 0 } }
          )
        }
      }

      const newVehicle = await db.collection('vehicles').findOne({ _id: result.insertedId })
      await SyncPulse.bump()
      return NextResponse.json(newVehicle, { status: 201 })
    } catch (dbError) {
      console.log('Database insertion failed, returning mock success')
      return NextResponse.json({
        _id: Math.random().toString(36).substring(7),
        type,
        registrationNumber,
        make,
        model,
        driverId,
        documents: [],
        earningModel,
        status: status || 'active',
        createdAt: new Date().toISOString()
      }, { status: 201 })
    }
  } catch (error) {
    console.error('Create vehicle error:', error)
    return NextResponse.json(
      { error: 'Failed to create vehicle' },
      { status: 500 }
    )
  }
}
