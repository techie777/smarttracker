import { NextRequest, NextResponse } from 'next/server'

const BASE_COOKIE_NAMES = [
  'next-auth.session-token',
  '__Secure-next-auth.session-token',
  'next-auth.csrf-token',
  '__Host-next-auth.csrf-token',
  'next-auth.callback-url',
  '__Secure-next-auth.callback-url',
]

export async function POST(request: NextRequest) {
  const response = NextResponse.json(
    { ok: true },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  )

  // Collect every auth-related cookie currently sent by the client + all known variants/chunks
  const namesToClear = new Set<string>(BASE_COOKIE_NAMES)
  for (const name of BASE_COOKIE_NAMES) {
    if (name.includes('session-token')) {
      for (let i = 0; i <= 4; i++) {
        namesToClear.add(`${name}.${i}`)
      }
    }
  }
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name.includes('next-auth') || cookie.name.includes('authjs')) {
      namesToClear.add(cookie.name)
    }
  }

  for (const name of namesToClear) {
    const isSecurePrefix = name.startsWith('__Secure-') || name.startsWith('__Host-')
    response.cookies.set(name, '', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
      expires: new Date(0),
      secure: isSecurePrefix,
    })
  }

  return response
}
