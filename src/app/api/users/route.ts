import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import bcrypt from 'bcryptjs'
import { SyncPulse } from '@/lib/sync-pulse'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    
    const users = await db.collection('users')
      .find({})
      .project({ password: 0 }) // Exclude password from response
      .toArray()
    
    return NextResponse.json(users)
  } catch (error) {
    console.error('Database error on users GET:', error)
    return NextResponse.json([], { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { username, password, role, profile } = await request.json()
    
    if (!username || !password || !role) {
      return NextResponse.json(
        { error: 'Username, password, and role are required' },
        { status: 400 }
      )
    }

    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      
      // Check if user already exists
      const existingUser = await db.collection('users').findOne({ username })
      if (existingUser) {
        return NextResponse.json(
          { error: 'User already exists' },
          { status: 409 }
        )
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10)

      // Create user
      const result = await db.collection('users').insertOne({
        username,
        password: hashedPassword,
        role,
        profile: profile || {},
        createdAt: new Date()
      })

      const newUser = await db.collection('users').findOne({ _id: result.insertedId })
      
      // Return user without password
      const { password: _, ...userWithoutPassword } = newUser as any
      
      // Bump Global Pulse
      await SyncPulse.bump()
      
      return NextResponse.json(userWithoutPassword, { status: 201 })
    } catch (dbError) {
      console.error('Database insertion failed for user:', dbError)
      return NextResponse.json(
        { error: 'Failed to create user in database' },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Create user error:', error)
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    )
  }
}
