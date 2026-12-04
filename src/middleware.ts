import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

function getHomePathForRole(role?: unknown): string {
  if (role === 'cab_vendor' || role === 'driver') return '/driver'
  if (role === 'milk_vendor') return '/dashboard/dairy-farming/ledger'
  if (role === 'home') return '/dashboard/documents'
  return '/dashboard'
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Always allow API routes
  if (pathname.startsWith('/api')) {
    return NextResponse.next()
  }

  // Handle both HTTPS (__Secure-next-auth.session-token) and HTTP (next-auth.session-token) cookies
  // seamlessly across Vercel, custom domains, reverse proxies, and localhost.
  const isHttps =
    request.nextUrl.protocol === 'https:' ||
    request.headers.get('x-forwarded-proto') === 'https'
  let token = await getToken({ req: request, secureCookie: isHttps })
  if (!token) {
    token = await getToken({ req: request, secureCookie: !isHttps })
  }

  // Persistent PWA UX: if already signed in and opening root '/' or '/login',
  // jump straight into the user's portal without asking for login again.
  if (pathname === '/' || pathname.startsWith('/login')) {
    if (token) {
      return NextResponse.redirect(new URL(getHomePathForRole(token.role), request.url))
    }
    return NextResponse.next()
  }

  // Redirect unauthenticated users to login
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/',
    '/login',
    '/dashboard',
    '/dashboard/:path*',
    '/driver',
    '/driver/:path*'
  ]
}
