import { NextResponse } from 'next/server'
import { SyncPulse } from '@/lib/sync-pulse'

export async function GET() {
  const version = await SyncPulse.getVersion()
  return NextResponse.json({ version }, {
    headers: {
      'Cache-Control': 'no-store, max-age=0'
    }
  })
}
