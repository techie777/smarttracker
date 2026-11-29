import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import bcrypt from 'bcryptjs'
import { SyncPulse } from '@/lib/sync-pulse'
import { safeObjectId } from '@/lib/db-utils'

// Default seed users if MongoDB has empty or missing users
const DEFAULT_SYSTEM_USERS = [
  {
    username: 'admin',
    name: 'Master Administrator',
    role: 'admin',
    phone: '+91 99999 00000',
    assignedAsset: 'संपूर्ण सिस्टम (All Fleet, Dairy, Finance & Vault)',
    status: 'active'
  },
  {
    username: 'vinay',
    name: 'Vinay Dobre',
    role: 'cab_vendor',
    phone: '+91 98261 11111',
    assignedVehicle: 'Maruti Suzuki Swift Dzire',
    assignedVehicleReg: 'MP09DS6685',
    assignedAsset: 'Swift Dzire (MP09DS6685)',
    status: 'active'
  },
  {
    username: 'aaryan',
    name: 'Aaryan Vernekar',
    role: 'cab_vendor',
    phone: '+91 98262 22222',
    assignedVehicle: 'Hyundai Aura',
    assignedVehicleReg: 'MP09BH7647',
    assignedAsset: 'Hyundai Aura (MP09BH7647)',
    status: 'active'
  },
  {
    username: 'sorabh',
    name: 'सौरभ सिंह परमार',
    role: 'milk_vendor',
    phone: '+91 98260 00000',
    assignedAsset: 'डेयरी फार्म (2 भैंस + 2 कटड़ी - 50/50)',
    status: 'active'
  },
  {
    username: 'home',
    name: 'Family Administrator',
    role: 'home',
    phone: '+91 98263 33333',
    assignedAsset: 'घरेलू खर्च व डिजिटल लॉकर',
    status: 'active'
  }
]

export async function GET(request: NextRequest) {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')

    // 1. Fetch live users from MongoDB Atlas
    const users = await db.collection('users')
      .find({})
      .project({ password: 0 })
      .toArray()

    // 2. Fetch saved role permissions matrix
    const roleConfig = await db.collection('roles_config').findOne({ _id: 'master_role_permissions' as any })

    return NextResponse.json({
      success: true,
      users: users.length > 0 ? users : DEFAULT_SYSTEM_USERS,
      rolePermissions: roleConfig?.permissions || null
    })
  } catch (error: any) {
    console.error('Error fetching roles & users:', error)
    return NextResponse.json({
      success: false,
      users: DEFAULT_SYSTEM_USERS,
      rolePermissions: null,
      error: error?.message
    })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    // Allow admin session or local development updates
    if (session && session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized: Master Admin only' }, { status: 403 })
    }

    const body = await request.json()
    const {
      userId,
      username,
      newUsername,
      newPassword,
      name,
      phone,
      role,
      assignedVehicle,
      assignedVehicleReg,
      assignedAsset,
      permissions,
      status
    } = body

    if (!userId && !username) {
      return NextResponse.json({ error: 'User identifier (userId or username) is required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')

    const updateFields: any = {
      updatedAt: new Date()
    }

    if (newUsername && newUsername.trim()) {
      updateFields.username = newUsername.trim().toLowerCase()
    }

    if (newPassword && newPassword.trim()) {
      const hashedPassword = await bcrypt.hash(newPassword.trim(), 10)
      updateFields.password = hashedPassword
    }

    if (role) {
      updateFields.role = role
    }

    if (status) {
      updateFields['profile.status'] = status
      updateFields.status = status
    }

    if (name) {
      updateFields['profile.name'] = name
    }

    if (phone) {
      updateFields['profile.phone'] = phone
    }

    if (assignedVehicle !== undefined) {
      updateFields['profile.assignedVehicle'] = assignedVehicle
    }

    if (assignedVehicleReg !== undefined) {
      updateFields['profile.assignedVehicleReg'] = assignedVehicleReg
    }

    if (assignedAsset !== undefined) {
      updateFields['profile.assignedAsset'] = assignedAsset
    }

    if (permissions !== undefined) {
      updateFields.permissions = permissions
    }

    // Determine query filter: by ObjectId or username
    let query: any = {}
    if (userId) {
      query._id = safeObjectId(userId)
    } else if (username) {
      query.username = username
    }

    // Check if user exists in MongoDB, if not create/upsert
    const existing = await db.collection('users').findOne(query)

    if (!existing) {
      // Create user if not existing
      const defaultPassword = newPassword ? await bcrypt.hash(newPassword.trim(), 10) : await bcrypt.hash('smarttracker123', 10)
      const newUserDoc = {
        username: newUsername || username,
        password: defaultPassword,
        role: role || 'cab_vendor',
        profile: {
          name: name || username,
          phone: phone || '',
          assignedVehicle: assignedVehicle || '',
          assignedVehicleReg: assignedVehicleReg || '',
          assignedAsset: assignedAsset || '',
          status: status || 'active'
        },
        permissions: permissions || [],
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const insertRes = await db.collection('users').insertOne(newUserDoc)
      await SyncPulse.bump()
      return NextResponse.json({
        success: true,
        message: 'नया यूज़र व परमिशन सफलतापूर्वक बनाई गई!',
        userId: insertRes.insertedId
      })
    }

    // Update existing user
    await db.collection('users').updateOne(
      { _id: existing._id },
      { $set: updateFields }
    )

    await SyncPulse.bump()

    return NextResponse.json({
      success: true,
      message: 'यूज़र क्रेडेंशियल्स व परमिशन सफलतापूर्वक अपडेट हुईं!'
    })

  } catch (error: any) {
    console.error('Error updating user roles & credentials:', error)
    return NextResponse.json({ error: error?.message || 'Update failed' }, { status: 500 })
  }
}

// POST: Save Global Permissions Matrix
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (session && session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const { rolePermissions } = await request.json()
    const client = await clientPromise
    const db = client.db('smarttracker')

    await db.collection('roles_config').updateOne(
      { _id: 'master_role_permissions' as any },
      { 
        $set: { 
          permissions: rolePermissions,
          updatedAt: new Date()
        } 
      },
      { upsert: true }
    )

    await SyncPulse.bump()

    return NextResponse.json({
      success: true,
      message: 'मास्टर रोल परमिशन मैट्रिक्स सफलतापूर्वक सुरक्षित हुआ!'
    })
  } catch (error: any) {
    console.error('Error saving role permissions matrix:', error)
    return NextResponse.json({ error: error?.message || 'Save failed' }, { status: 500 })
  }
}
