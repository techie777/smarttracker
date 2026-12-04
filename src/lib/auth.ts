import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import clientPromise from '@/lib/db'
import { verifyDemoCredentials } from '@/lib/demo-auth'
import { parseDeviceName } from '@/lib/device-info'

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60

function readHeader(headers: any, key: string): string {
  if (!headers) return ''
  if (typeof headers.get === 'function') return headers.get(key) || ''
  return headers[key] || headers[key.toLowerCase()] || ''
}

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
        expectedRole: { label: 'Expected Role', type: 'text' }
      },
      async authorize(credentials, req) {
        if (!credentials?.username || !credentials?.password) {
          return null
        }

        const expectedRole = (credentials as any)?.expectedRole

        try {
          const client = await clientPromise
          const db = client.db('smarttracker')
          
          const cleanUsername = credentials.username.trim().toLowerCase()
          const user = await db.collection('users').findOne({
            $or: [
              { username: cleanUsername },
              { username: { $regex: new RegExp(`^${cleanUsername}$`, 'i') } }
            ]
          })

          if (!user) {
            // If live MongoDB is populated with users and this user is not found, reject login (user was deleted)
            const liveUserCount = await db.collection('users').countDocuments()
            if (liveUserCount > 0) {
              return null
            }
            return verifyDemoCredentials(credentials.username, credentials.password, expectedRole)
          }

          let isPasswordValid = false
          if (user.password) {
            isPasswordValid = await bcrypt.compare(credentials.password, user.password)
          }
          
          // Direct fallback if plain text password was set in profile
          if (!isPasswordValid && user.profile?.currentPassword) {
            isPasswordValid = user.profile.currentPassword === credentials.password.trim()
          }

          if (!isPasswordValid) {
            return null
          }

          if (user.profile?.status === 'paused' || user.status === 'paused') {
            throw new Error('Contact system administrator')
          }

          const actualRole = user.role === 'driver' ? 'cab_vendor' : user.role

          if (expectedRole && actualRole !== expectedRole) {
            throw new Error(`ROLE_MISMATCH:${actualRole}`)
          }

          // Record real-time login activity (Device Name, Day, Date & Time)
          try {
            const ua = readHeader(req?.headers, 'user-agent')
            const secPlatform = readHeader(req?.headers, 'sec-ch-ua-platform')
            const secMobile = readHeader(req?.headers, 'sec-ch-ua-mobile')
            const deviceName = parseDeviceName(ua, secPlatform, secMobile)

            await db.collection('login_logs').insertOne({
              userId: user._id.toString(),
              username: user.username,
              userName: user.profile?.name || user.username,
              role: actualRole,
              deviceName,
              userAgent: ua.slice(0, 300),
              loginAt: new Date()
            })
          } catch (logErr) {
            console.warn('Login activity logging skipped:', logErr)
          }

          return {
            id: user._id.toString(),
            username: user.username,
            role: actualRole,
            name: user.profile?.name || user.username,
            assignedVehicle: user.profile?.assignedVehicle,
            assignedVehicleReg: user.profile?.assignedVehicleReg,
          }
        } catch (error: any) {
          if (error?.message?.startsWith('ROLE_MISMATCH:') || error?.message === 'Contact system administrator') {
            throw error
          }
          // Fall back to demo credentials if database is not available
          console.log('Database not available, using demo authentication')
          return verifyDemoCredentials(credentials.username, credentials.password, expectedRole)
        }
      }
    })
  ],
  session: {
    strategy: 'jwt' as const,
    maxAge: ONE_YEAR_SECONDS, // Persistent until user explicitly logs out
    updateAge: 24 * 60 * 60,
  },
  jwt: {
    maxAge: ONE_YEAR_SECONDS,
  },
  cookies: {
    sessionToken: {
      name: process.env.NODE_ENV === 'production' && process.env.NEXTAUTH_URL?.startsWith('https://')
        ? '__Secure-next-auth.session-token'
        : 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax' as const,
        path: '/',
        maxAge: ONE_YEAR_SECONDS,
        secure: process.env.NODE_ENV === 'production' && process.env.NEXTAUTH_URL?.startsWith('https://'),
      },
    },
  },
  callbacks: {
    async jwt({ token, user }: any) {
      if (user) {
        token.role = user.role
        token.username = user.username
        token.name = user.name
        token.assignedVehicle = user.assignedVehicle
        token.assignedVehicleReg = user.assignedVehicleReg
      }
      return token
    },
    async session({ session, token }: any) {
      if (token) {
        session.user.id = token.sub!
        session.user.role = token.role as string
        session.user.username = token.username as string
        session.user.name = token.name as string
        session.user.assignedVehicle = token.assignedVehicle as string
        session.user.assignedVehicleReg = token.assignedVehicleReg as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
}

export default NextAuth(authOptions)
