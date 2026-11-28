import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { ObjectId } from 'mongodb'
import { SyncPulse } from '@/lib/sync-pulse'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    
    const cards = await db.collection('credit_cards').find({}).sort({ createdAt: -1 }).toArray()
    
    return NextResponse.json(cards)
  } catch (error) {
    console.error('Failed to fetch credit cards:', error)
    return NextResponse.json([], { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { cardName, bankName, statementDate, dueDate, creditLimit, annualCharges } = body

    const client = await clientPromise
    const db = client.db('smarttracker')

    const payload = {
      cardName,
      bankName,
      statementDate: Number(statementDate),
      dueDate: Number(dueDate),
      creditLimit: Number(creditLimit || 0),
      annualCharges: annualCharges || 'LIFETIME FREE',
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const result = await db.collection('credit_cards').insertOne(payload)
    const newCard = { _id: result.insertedId.toString(), ...payload }

    await SyncPulse.bump()
    return NextResponse.json(newCard, { status: 201 })
  } catch (error) {
    console.error('Create credit card error:', error)
    return NextResponse.json(
      { error: 'Failed to create credit card' },
      { status: 500 }
    )
  }
}
